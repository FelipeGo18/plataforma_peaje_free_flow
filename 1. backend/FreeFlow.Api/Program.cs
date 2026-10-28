using FreeFlow.Api.Hubs;
using FreeFlow.Api.Seguridad;
using FreeFlow.Core.Interfaces;
using FreeFlow.Infrastructure.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Stripe;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
    });
builder.Services.AddSignalR();
builder.Services.AddOpenApi();

builder.Logging.AddFilter("System.Net.Http.HttpClient.MediaMTX", LogLevel.Warning);
builder.Logging.AddFilter("System.Net.Http.HttpClient.Jetson", LogLevel.Warning);

var mediaMtxTimeoutMs = int.TryParse(builder.Configuration["MediaMTX:TimeoutMs"], out var mtxTimeout)
    ? mtxTimeout
    : 2000;
var jetsonTimeoutMs = int.TryParse(builder.Configuration["Jetson:TimeoutMs"], out var jetsonTimeout)
    ? jetsonTimeout
    : 3000;

builder.Services.AddHttpClient("MediaMTX", client =>
{
    client.Timeout = TimeSpan.FromMilliseconds(mediaMtxTimeoutMs);
});
builder.Services.AddHttpClient("Jetson", client =>
{
    client.Timeout = TimeSpan.FromMilliseconds(jetsonTimeoutMs);
});
builder.Services.AddMemoryCache();

var supabaseUrl = builder.Configuration["Supabase:Url"];
var supabaseKey = builder.Configuration["Supabase:Key"];

builder.Services.AddScoped<Supabase.Client>(_ =>
    new Supabase.Client(
        supabaseUrl!,
        supabaseKey!,
        new Supabase.SupabaseOptions { AutoRefreshToken = true, AutoConnectRealtime = true }
    ));

// Registrar servicios
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IStaffService, StaffService>();
builder.Services.AddScoped<IRolesService, RolesService>();
builder.Services.AddScoped<IDeteccionesService, DeteccionesService>();
builder.Services.AddScoped<IVehiculosService, VehiculosService>();
builder.Services.AddScoped<ICuentaService, CuentaService>();
builder.Services.AddScoped<ITarifasService, TarifasService>();
builder.Services.AddScoped<ITransitosService, TransitosService>();
builder.Services.AddScoped<IInfraccionesService, InfraccionesService>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IStripePagosService, StripePagosService>();
builder.Services.AddScoped<IUsuarioRolService, UsuarioRolService>();
builder.Services.AddScoped<IAuthorizationHandler, RolAuthorizationHandler>();
builder.Services.AddScoped<PorticoAutorizadoFilter>();
builder.Services.AddHostedService<FreeFlow.Api.Services.RfidListenerService>();
builder.Services.AddHostedService<FreeFlow.Api.Services.MqttConsumerService>();
builder.Services.AddHostedService<FreeFlow.Api.Services.VencimientoPendientesService>();

// Configurar Stripe API Key
StripeConfiguration.ApiKey = builder.Configuration["Stripe:SecretKey"];

// Configurar autenticación JWT
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        // Usar el endpoint de Supabase para validar tokens automáticamente (soporta ECC/HS256)
        var authorityUrl = string.IsNullOrEmpty(supabaseUrl) 
            ? "https://gwmteezsgsswercbmlji.supabase.co/auth/v1" 
            : supabaseUrl.TrimEnd('/') + "/auth/v1";

        options.Authority = authorityUrl;
        options.RequireHttpsMetadata = false; // Prevenir caídas detrás del proxy SSL de Render
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = authorityUrl,
            ValidateAudience = true,
            ValidAudience = "authenticated",
            ValidateLifetime = true,
            NameClaimType = "sub",
            RoleClaimType = "role"
        };
        options.MapInboundClaims = false;

        // SignalR por WebSocket no puede mandar cabeceras: el token llega como ?access_token=
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var token = context.Request.Query["access_token"];
                if (!string.IsNullOrEmpty(token) && context.HttpContext.Request.Path.StartsWithSegments(TransitosHub.HubUrl))
                    context.Token = token;
                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddAuthorization(Politicas.Registrar);

// Orígenes permitidos en Cors:OrigenesPermitidos (lista). Sin configurar se aceptan todos, como antes.
var origenesPermitidos = builder.Configuration.GetSection("Cors:OrigenesPermitidos").Get<string[]>() ?? Array.Empty<string>();
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        if (origenesPermitidos.Length > 0)
            policy.WithOrigins(origenesPermitidos);
        else
            policy.SetIsOriginAllowed(_ => true);

        policy.AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

var app = builder.Build();

if (ModoSimulacion.EstaHabilitado(app.Configuration))
    app.Logger.LogWarning("MODO SIMULACIÓN ACTIVO: recargas sin cobro, saldo de bienvenida e ingesta sin clave de pórtico. " +
                          "Desactívalo en producción con Simulacion:Habilitada=false.");
if (origenesPermitidos.Length == 0)
    app.Logger.LogWarning("CORS sin restringir: configura Cors:OrigenesPermitidos.");

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// NOTE: UseHttpsRedirection is intentionally removed.
// Render (and most cloud reverse proxies) terminate SSL externally and forward
// requests to the container as plain HTTP. Enabling this middleware causes a
// silent 500 because the redirect loop has no valid HTTPS port to resolve to.

app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHub<TransitosHub>(TransitosHub.HubUrl);

app.Run();

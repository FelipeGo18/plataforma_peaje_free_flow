# Etapa de compilación
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copiar archivos de proyectos para restaurar dependencias
COPY ["FreeFlow.Api/FreeFlow.Api.csproj", "FreeFlow.Api/"]
COPY ["FreeFlow.Core/FreeFlow.Core.csproj", "FreeFlow.Core/"]
COPY ["FreeFlow.Domain/FreeFlow.Domain.csproj", "FreeFlow.Domain/"]
COPY ["FreeFlow.Infrastructure/FreeFlow.Infrastructure.csproj", "FreeFlow.Infrastructure/"]

# Restaurar paquetes NuGet
RUN dotnet restore "FreeFlow.Api/FreeFlow.Api.csproj"

# Copiar el resto del código y compilar
COPY . .
WORKDIR "/src/FreeFlow.Api"
RUN dotnet build "FreeFlow.Api.csproj" -c Release -o /app/build

# Etapa de publicación
FROM build AS publish
RUN dotnet publish "FreeFlow.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Imagen final de ejecución
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=publish /app/publish .

# Exponer el puerto por defecto de ASP.NET Core
EXPOSE 80
EXPOSE 8080

# Configurar variables para que escuche en todos los adaptadores en puerto 80
ENV ASPNETCORE_URLS=http://+:80

# Comando para ejecutar la API
ENTRYPOINT ["dotnet", "FreeFlow.Api.dll"]

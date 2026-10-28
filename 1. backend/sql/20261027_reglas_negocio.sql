-- =====================================================================
-- Migración 2026-10-27 — Reglas de negocio (ver 4. documentacion/reglas_de_negocio.md)
-- Aplicar en el SQL Editor de Supabase ANTES de desplegar el backend de la
-- rama fix/reglas-negocio-seguridad: el código nuevo escribe estas columnas.
-- Es idempotente: se puede ejecutar más de una vez.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Revisión previa: los índices únicos fallan si ya hay duplicados.
--    Ejecuta estas dos consultas primero; deben devolver 0 filas.
--    Si devuelven filas, resuelve los duplicados antes de seguir.
-- ---------------------------------------------------------------------
-- select transito_id, count(*) from transitos group by transito_id having count(*) > 1;
-- select placa, count(*) from vehiculos where activo group by placa having count(*) > 1;

-- ---------------------------------------------------------------------
-- 1. Tránsitos: vencimiento del pago posterior (RN-18), medio de pago,
--    bloqueo de pago en curso (RN-19) e idempotencia por transito_id (RN-03).
-- ---------------------------------------------------------------------
alter table transitos add column if not exists vence_en timestamptz;
alter table transitos add column if not exists pagado_con text;
alter table transitos add column if not exists categoria_estimada boolean not null default false;
alter table transitos add column if not exists pago_en_curso_hasta timestamptz;

create unique index if not exists ux_transitos_transito_id on transitos (transito_id);
create index if not exists ix_transitos_placa_portico_ts on transitos (placa, portico_id, "timestamp" desc);
create index if not exists ix_transitos_pendientes_vence on transitos (vence_en) where estado = 'pendiente';

-- Pendientes que ya existían: les damos 72 h desde su hora de tránsito.
update transitos
   set vence_en = "timestamp" + interval '72 hours'
 where estado = 'pendiente' and vence_en is null;

-- ---------------------------------------------------------------------
-- 2. Vehículos: placa activa única en todo el sistema (RN-23) y
--    verificación de categorías exentas (RN-10).
-- ---------------------------------------------------------------------
alter table vehiculos add column if not exists categoria_verificada boolean not null default true;

-- Las motos, oficiales y diplomáticos ya registrados quedan por verificar.
update vehiculos
   set categoria_verificada = false
 where upper(categoria) in ('MOTO', 'IE_OFICIAL', 'IE_DIPLOMATICO');

create unique index if not exists ux_vehiculos_placa_activa on vehiculos (placa) where activo;

-- ---------------------------------------------------------------------
-- 3. Movimientos: referencia única para que un tránsito se debite del
--    saldo una sola vez (RN-15, RN-17).
-- ---------------------------------------------------------------------
alter table movimientos add column if not exists referencia text;
create unique index if not exists ux_movimientos_referencia on movimientos (referencia) where referencia is not null;

-- ---------------------------------------------------------------------
-- 4. Función: debitar saldo de forma atómica e idempotente.
--    Devuelve true si el débito quedó hecho (ahora o antes con la misma
--    referencia) y false si no hay cuenta o el saldo no alcanza.
--    El saldo nunca queda negativo.
-- ---------------------------------------------------------------------
create or replace function debitar_saldo_transito(
    p_user_id    text,
    p_monto      numeric,
    p_referencia text,
    p_concepto   text
) returns boolean
language plpgsql
as $$
declare
    v_user cuenta.user_id%type;
begin
    if p_monto <= 0 then
        return false;
    end if;

    select user_id into v_user from cuenta where user_id::text = p_user_id limit 1;
    if v_user is null then
        return false;
    end if;

    begin
        insert into movimientos (id, user_id, tipo, monto, concepto, fecha, referencia)
        values (gen_random_uuid(), v_user, 'debito', p_monto, p_concepto, now(), p_referencia);
    exception when unique_violation then
        -- Ya se debitó este tránsito antes: no se cobra otra vez.
        return true;
    end;

    update cuenta
       set saldo = saldo - p_monto,
           actualizado_en = now()
     where user_id = v_user
       and saldo >= p_monto;

    if not found then
        delete from movimientos where referencia = p_referencia;
        return false;
    end if;

    return true;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Función: reservar un tránsito pendiente para cobrarlo (RN-19).
--    Solo una solicitud a la vez puede cobrar el mismo pendiente; la
--    reserva expira sola a los 2 minutos si el proceso se cae.
-- ---------------------------------------------------------------------
create or replace function reservar_transito_pendiente(p_id text)
returns boolean
language plpgsql
as $$
begin
    update transitos
       set pago_en_curso_hasta = now() + interval '2 minutes'
     where id::text = p_id
       and estado = 'pendiente'
       and (pago_en_curso_hasta is null or pago_en_curso_hasta < now());
    return found;
end;
$$;

-- Solo el backend (service_role) puede llamar estas funciones. Sin esto,
-- cualquiera con la clave anónima del frontend las podría invocar por la API.
revoke execute on function debitar_saldo_transito(text, numeric, text, text) from public, anon, authenticated;
revoke execute on function reservar_transito_pendiente(text) from public, anon, authenticated;
grant execute on function debitar_saldo_transito(text, numeric, text, text) to service_role;
grant execute on function reservar_transito_pendiente(text) to service_role;

-- ---------------------------------------------------------------------
-- 6. Catálogo de tarifas ANI 2026 (RN-07). Solo inserta las categorías
--    que no tengan ya una tarifa general vigente. Las tarifas antiguas
--    VI y VII no se borran: dejan de usarse porque el código ya no las acepta.
-- ---------------------------------------------------------------------
insert into tarifas (id, categoria, valor, portico_id, vigencia_desde, vigencia_hasta)
select gen_random_uuid(), c.categoria, c.valor, null, date '2026-01-01', null
  from (values
        ('I',               20900),
        ('II',              24400),
        ('III',             49000),
        ('IV',              58600),
        ('V',               67600),
        ('IE_GRUA',          8500),
        ('IE_REMOLQUE',     12000),
        ('IE_CARGA_PESADA', 85000),
        ('IE_EXTRA_DIM',   120000),
        ('IE_RUTA_ESP',     10700),
        ('IE_ESCOLAR',      18000)
       ) as c(categoria, valor)
 where not exists (
        select 1 from tarifas t
         where upper(t.categoria) = c.categoria
           and t.portico_id is null
           and t.vigencia_desde <= now()
           and (t.vigencia_hasta is null or t.vigencia_hasta >= now())
       );
-- MOTO, IE_OFICIAL e IE_DIPLOMATICO no necesitan fila: son exentas por código.

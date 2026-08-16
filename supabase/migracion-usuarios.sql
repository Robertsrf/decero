-- ============================================================
-- DECERO · MÓDULO DE USUARIOS
--
-- Antes, las cuentas y sus roles estaban escritos a mano en js/auth.js y en las
-- funciones de permisos. Eso obligaba a tocar el código y volver a publicar
-- cada vez que entraba o salía alguien del equipo.
--
-- Con esta migración los usuarios pasan a ser datos: viven en la tabla
-- `usuarios` y se administran desde la propia aplicación.
--
-- ¿Por qué funciones en la base de datos y no llamadas desde el navegador?
-- Porque crear o borrar una cuenta toca `auth.users`, y eso solo puede hacerse
-- con la clave secreta del proyecto. Esa clave NO puede estar en el navegador
-- (cualquiera la leería y se saltaría todos los permisos). Las funciones de
-- abajo son SECURITY DEFINER: se ejecutan con permisos elevados pero solo
-- después de comprobar que quien llama es administrador.
--
-- Ejecutar completo en: SQL Editor → New query → Run. Es seguro repetirlo.
-- ============================================================

create extension if not exists "pgcrypto" with schema extensions;

-- ============================================================
-- TABLA DE USUARIOS
-- Una fila por cuenta, enlazada a la cuenta real de autenticación.
-- ============================================================
create table if not exists usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  nombre text not null,
  rol text not null default 'editor' check (rol in ('superadmin', 'admin', 'editor', 'lectura')),
  activo boolean not null default true,
  creado_at timestamptz not null default now()
);

-- ============================================================
-- SEMILLA: pasar a la tabla las cuentas que ya existían
-- ============================================================
insert into usuarios (id, email, nombre, rol)
select
  u.id,
  u.email,
  case u.email
    when 'admin@decero.app' then 'Super Admin'
    when 'leandro@decero.app' then 'Leandro'
    else initcap(split_part(u.email, '@', 1))
  end,
  case u.email
    when 'admin@decero.app' then 'superadmin'
    when 'leandro@decero.app' then 'admin'
    else 'editor'
  end
from auth.users u
on conflict (id) do nothing;

-- ============================================================
-- FUNCIONES DE PERMISO
--
-- Son SECURITY DEFINER a propósito: leen `usuarios` saltándose RLS. Si no lo
-- hicieran, una política sobre `usuarios` que llamase a estas funciones se
-- llamaría a sí misma en bucle.
-- ============================================================
create or replace function decero_rol_actual()
returns text language sql stable security definer set search_path = public
as $$ select rol from usuarios where id = auth.uid() and activo $$;

create or replace function decero_es_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((select rol in ('superadmin', 'admin') from usuarios where id = auth.uid() and activo), false) $$;

create or replace function decero_es_superadmin()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((select rol = 'superadmin' from usuarios where id = auth.uid() and activo), false) $$;

-- Escriben todos menos las cuentas de solo lectura (y las desactivadas).
create or replace function decero_puede_escribir()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((select rol in ('superadmin', 'admin', 'editor') from usuarios where id = auth.uid() and activo), false) $$;

-- ============================================================
-- LISTA DE CUENTAS PARA EL LOGIN
--
-- Se entra solo con un código, sin escribir usuario, así que la pantalla de
-- login necesita saber contra qué cuentas probarlo. Devuelve únicamente los
-- correos internos (que no reciben correo real), nunca nombres ni roles.
-- ============================================================
create or replace function decero_cuentas_login()
returns table (email text)
language sql stable security definer set search_path = public
as $$ select u.email from usuarios u where u.activo order by u.creado_at $$;

grant execute on function decero_cuentas_login() to anon, authenticated;

-- ============================================================
-- ALTA DE USUARIO
-- ============================================================
create or replace function decero_crear_usuario(
  p_email text, p_codigo text, p_nombre text, p_rol text
) returns uuid
language plpgsql security definer set search_path = public, auth, extensions
as $$
declare
  v_id uuid := gen_random_uuid();
  v_email text := lower(trim(p_email));
begin
  if not decero_es_admin() then
    raise exception 'Solo un administrador puede crear usuarios';
  end if;
  if p_rol not in ('superadmin', 'admin', 'editor', 'lectura') then
    raise exception 'Rol no válido: %', p_rol;
  end if;
  -- Un administrador normal no puede fabricarse un superadmin.
  if p_rol = 'superadmin' and not decero_es_superadmin() then
    raise exception 'Solo un Super Admin puede crear otro Super Admin';
  end if;
  if p_codigo !~ '^[0-9]{4}$' then
    raise exception 'El código debe ser de 4 dígitos';
  end if;
  if coalesce(trim(p_nombre), '') = '' then
    raise exception 'El nombre no puede estar vacío';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Correo no válido: %', v_email;
  end if;
  if exists (select 1 from auth.users where email = v_email) then
    raise exception 'Ya existe una cuenta con el correo %', v_email;
  end if;
  -- Dos personas con el mismo código no podrían distinguirse al entrar.
  if exists (
    select 1 from auth.users u join usuarios p on p.id = u.id
    where p.activo and u.encrypted_password = extensions.crypt(p_codigo || 'decero', u.encrypted_password)
  ) then
    raise exception 'Ese código ya lo usa otra persona. Elige otro.';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
    v_email, extensions.crypt(p_codigo || 'decero', extensions.gen_salt('bf')), now(),
    now(), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    '', '', '', ''
  );

  -- Sin esta fila, algunas versiones de Supabase no dejan iniciar sesión.
  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), v_id,
    jsonb_build_object('sub', v_id::text, 'email', v_email),
    'email', v_email, now(), now(), now()
  );

  insert into usuarios (id, email, nombre, rol) values (v_id, v_email, trim(p_nombre), p_rol);
  return v_id;
end $$;

-- ============================================================
-- EDICIÓN (nombre, rol y activo)
-- ============================================================
create or replace function decero_actualizar_usuario(
  p_id uuid, p_nombre text, p_rol text, p_activo boolean
) returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_rol_previo text;
begin
  if not decero_es_admin() then
    raise exception 'Solo un administrador puede editar usuarios';
  end if;
  if p_rol not in ('superadmin', 'admin', 'editor', 'lectura') then
    raise exception 'Rol no válido: %', p_rol;
  end if;
  select rol into v_rol_previo from usuarios where id = p_id;
  if v_rol_previo is null then
    raise exception 'Ese usuario no existe';
  end if;
  -- Tocar un Super Admin (o ascender a alguien) es cosa de un Super Admin.
  if (v_rol_previo = 'superadmin' or p_rol = 'superadmin') and not decero_es_superadmin() then
    raise exception 'Solo un Super Admin puede modificar la cuenta de un Super Admin';
  end if;
  -- Nadie puede quitarse a sí mismo el acceso y quedarse fuera.
  if p_id = auth.uid() and (p_activo = false or p_rol not in ('superadmin', 'admin')) then
    raise exception 'No puedes quitarte a ti mismo el acceso de administrador';
  end if;
  -- Tiene que quedar siempre al menos un Super Admin activo.
  if v_rol_previo = 'superadmin' and (p_rol <> 'superadmin' or p_activo = false)
     and (select count(*) from usuarios where rol = 'superadmin' and activo) <= 1 then
    raise exception 'Debe quedar al menos un Super Admin activo';
  end if;

  update usuarios
     set nombre = coalesce(nullif(trim(p_nombre), ''), nombre),
         rol = p_rol,
         activo = p_activo
   where id = p_id;
end $$;

-- ============================================================
-- CAMBIAR EL CÓDIGO DE ACCESO
-- ============================================================
create or replace function decero_cambiar_codigo(p_id uuid, p_codigo text)
returns void
language plpgsql security definer set search_path = public, auth, extensions
as $$
declare
  v_rol text;
begin
  -- Cada quien puede cambiar el suyo; los administradores, el de cualquiera.
  if p_id <> auth.uid() and not decero_es_admin() then
    raise exception 'Solo un administrador puede cambiar el código de otra persona';
  end if;
  if p_codigo !~ '^[0-9]{4}$' then
    raise exception 'El código debe ser de 4 dígitos';
  end if;
  select rol into v_rol from usuarios where id = p_id;
  if v_rol is null then
    raise exception 'Ese usuario no existe';
  end if;
  if v_rol = 'superadmin' and p_id <> auth.uid() and not decero_es_superadmin() then
    raise exception 'Solo un Super Admin puede cambiar el código de otro Super Admin';
  end if;
  if exists (
    select 1 from auth.users u join usuarios p on p.id = u.id
    where p.activo and u.id <> p_id
      and u.encrypted_password = extensions.crypt(p_codigo || 'decero', u.encrypted_password)
  ) then
    raise exception 'Ese código ya lo usa otra persona. Elige otro.';
  end if;

  update auth.users
     set encrypted_password = extensions.crypt(p_codigo || 'decero', extensions.gen_salt('bf')),
         updated_at = now()
   where id = p_id;
end $$;

-- ============================================================
-- BAJA DE USUARIO
-- ============================================================
create or replace function decero_eliminar_usuario(p_id uuid)
returns void
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_rol text;
begin
  if not decero_es_admin() then
    raise exception 'Solo un administrador puede eliminar usuarios';
  end if;
  if p_id = auth.uid() then
    raise exception 'No puedes eliminar tu propia cuenta';
  end if;
  select rol into v_rol from usuarios where id = p_id;
  if v_rol is null then
    raise exception 'Ese usuario no existe';
  end if;
  if v_rol = 'superadmin' and not decero_es_superadmin() then
    raise exception 'Solo un Super Admin puede eliminar a otro Super Admin';
  end if;
  if v_rol = 'superadmin' and (select count(*) from usuarios where rol = 'superadmin' and activo) <= 1 then
    raise exception 'Debe quedar al menos un Super Admin activo';
  end if;

  -- `usuarios` cae por la clave foránea con on delete cascade.
  delete from auth.users where id = p_id;
end $$;

grant execute on function decero_crear_usuario(text, text, text, text) to authenticated;
grant execute on function decero_actualizar_usuario(uuid, text, text, boolean) to authenticated;
grant execute on function decero_cambiar_codigo(uuid, text) to authenticated;
grant execute on function decero_eliminar_usuario(uuid) to authenticated;

-- ============================================================
-- PERMISOS SOBRE LA TABLA
--
-- Leer: cualquiera que haya entrado (la app muestra nombres y roles).
-- Escribir: nadie directamente. Todo pasa por las funciones de arriba, que son
-- las que comprueban quién llama.
-- ============================================================
alter table usuarios enable row level security;
drop policy if exists "usuarios_leer" on usuarios;
create policy "usuarios_leer" on usuarios for select to authenticated using (true);

-- ============================================================
-- TIEMPO REAL
-- ============================================================
do $$
begin
  begin
    alter publication supabase_realtime add table usuarios;
  exception when others then null;
  end;
end $$;

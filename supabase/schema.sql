-- ============================================================
-- DECERO AGENCIA CREATIVA · esquema de base de datos (Supabase / Postgres)
--
-- Ejecutar completo en: Supabase -> tu proyecto -> SQL Editor -> New query -> Run
-- Se puede volver a correr sin miedo: todo es "create if not exists" y las
-- políticas se borran y se vuelven a crear.
--
-- Áreas del negocio:
--   🎁 Arreglos, detalles y regalos
--   👕 Camisas (full print)
--   ☕ Sublimación (tazas, llaveros, filtros...)
--   📱 Clientes de redes sociales (mensualidades)
--   🗑️ Pérdidas y pruebas
-- ============================================================

create extension if not exists "pgcrypto";

-- ============================================================
-- 🎁 ARREGLOS, DETALLES Y REGALOS
-- ============================================================
create table if not exists arreglos (
  id uuid primary key default gen_random_uuid(),
  cliente_nombre text not null,
  cliente_telefono text,
  cliente_notas text,
  descripcion text,
  ocasion text not null default 'otro',          -- cumpleanos | aniversario | grado | amor_amistad | dia_madre | dia_padre | nacimiento | corporativo | otro
  dedicatoria text,

  -- entrega
  entrega_tipo text not null default 'retira',   -- retira | delivery
  direccion_entrega text,
  costo_delivery numeric not null default 0,

  estado text not null default 'Pedido',
  fecha_inicio timestamptz,
  fecha_entrega timestamptz,
  fecha_estado timestamptz,
  aviso_dias int,

  abono numeric not null default 0,
  creado_at timestamptz not null default now()
);

create table if not exists arreglo_items (
  id uuid primary key default gen_random_uuid(),
  arreglo_id uuid not null references arreglos(id) on delete cascade,
  tipo text not null default 'otro',             -- arreglo_floral | caja_detalle | desayuno | globos | peluche | chocolates | ramo | personalizado | otro
  descripcion text,
  cantidad numeric not null default 1,
  precio_unitario numeric not null default 0
);

-- ============================================================
-- 👕 CAMISAS (FULL PRINT)
-- ============================================================
create table if not exists camisas (
  id uuid primary key default gen_random_uuid(),
  cliente_nombre text not null,
  cliente_telefono text,
  cliente_notas text,
  descripcion text,
  tecnica text not null default 'full_print',    -- full_print | dtf | sublimacion_parcial | vinil

  estado text not null default 'Pedido',
  fecha_inicio timestamptz,
  fecha_entrega timestamptz,
  fecha_estado timestamptz,
  aviso_dias int,

  abono numeric not null default 0,
  creado_at timestamptz not null default now()
);

create table if not exists camisa_items (
  id uuid primary key default gen_random_uuid(),
  camisa_id uuid not null references camisas(id) on delete cascade,
  genero text,
  talla text,
  descripcion text,
  cantidad int not null default 1,
  precio_unitario numeric not null default 0
);

-- ============================================================
-- ☕ SUBLIMACIÓN (tazas, llaveros, filtros...)
-- Se cobra por unidad, no por m².
-- ============================================================
create table if not exists sublimacion (
  id uuid primary key default gen_random_uuid(),
  cliente text not null,
  descripcion text,

  estado text not null default 'Pedido',
  fecha_inicio timestamptz,
  fecha_entrega timestamptz,
  fecha_estado timestamptz,
  aviso_dias int,

  abono numeric not null default 0,
  creado_at timestamptz not null default now()
);

create table if not exists sublimacion_items (
  id uuid primary key default gen_random_uuid(),
  sublimacion_id uuid not null references sublimacion(id) on delete cascade,
  articulo text not null default 'otro',         -- taza_11 | taza_magica | taza_termica | termo | llavero | filtro | gorra | mousepad | franela | rompecabezas | plato | otro
  descripcion text,
  cantidad numeric not null default 1,
  precio_unitario numeric not null default 0
);

-- ============================================================
-- 📱 CLIENTES DE REDES SOCIALES
-- Cuenta por mensualidad, no por pedido suelto.
-- ============================================================
create table if not exists redes_clientes (
  id uuid primary key default gen_random_uuid(),
  cliente text not null,
  telefono text,
  notas text,
  descripcion text,

  plan text not null default 'basico',           -- basico | intermedio | premium | personalizado
  plan_nombre text,
  monto_mensual numeric not null default 0,
  dia_corte int not null default 1,              -- día del mes en que se cobra

  fecha_inicio timestamptz,
  fecha_fin timestamptz,
  estado text not null default 'activo',         -- activo | pausado | finalizado

  -- ["instagram","facebook","tiktok","whatsapp","x","linkedin","youtube"]
  redes jsonb not null default '[]'::jsonb,
  -- {"posts":8,"reels":4,"historias":20,"disenos":6,"videos":2}
  entregables jsonb not null default '{}'::jsonb,

  creado_at timestamptz not null default now()
);

-- Una fila por cliente y por mes facturado.
create table if not exists redes_mensualidades (
  id uuid primary key default gen_random_uuid(),
  redes_id uuid not null references redes_clientes(id) on delete cascade,
  periodo text not null,                         -- 'AAAA-MM'
  monto numeric not null default 0,
  pagado boolean not null default false,
  fecha_pago timestamptz,
  -- lo que realmente se entregó ese mes: {"posts":6,"reels":4,...}
  entregado jsonb not null default '{}'::jsonb,
  notas text,
  creado_at timestamptz not null default now(),
  unique (redes_id, periodo)
);

-- ============================================================
-- 🗑️ PÉRDIDAS Y PRUEBAS
-- Taza rota, camisa mal impresa, prueba de color...
-- ============================================================
create table if not exists perdidas (
  id uuid primary key default gen_random_uuid(),
  fecha timestamptz not null,
  tipo text not null default 'perdida',          -- perdida | prueba
  area text not null default 'sublimacion',      -- arreglos | camisas | sublimacion | redes | otro
  descripcion text,
  cantidad numeric not null default 1,
  costo_unitario numeric not null default 0,
  creado_at timestamptz not null default now()
);

-- ============================================================
-- 💰 ABONOS (compartidos entre arreglos, camisas y sublimación)
-- ============================================================
create table if not exists pagos (
  id uuid primary key default gen_random_uuid(),
  entidad_tipo text not null check (entidad_tipo in ('arreglo', 'camisa', 'sublimacion')),
  entidad_id uuid not null,
  fecha timestamptz not null,
  monto numeric not null,
  creado_at timestamptz not null default now()
);

-- ============================================================
-- 💲 TARIFARIO DE REFERENCIA (contenido libre)
-- ============================================================
create table if not exists precios_config (
  id int primary key default 1,
  data jsonb not null default '{}'::jsonb,
  constraint precios_config_singleton check (id = 1)
);
insert into precios_config (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;

-- ============================================================
-- 🧩 FASES CONFIGURABLES DE LOS TABLEROS
-- ============================================================
create table if not exists tableros_config (
  id int primary key default 1,
  arreglos jsonb not null default '[
    {"id":"Pedido","nombre":"Pedido","color":"#9CA3AF"},
    {"id":"Diseño","nombre":"Diseño","color":"#FFEE00"},
    {"id":"Armado","nombre":"Armado","color":"#F59E0B"},
    {"id":"Listo","nombre":"Listo","color":"#38BDF8"},
    {"id":"Entregado","nombre":"Entregado","color":"#22C55E"}
  ]'::jsonb,
  camisas jsonb not null default '[
    {"id":"Pedido","nombre":"Pedido","color":"#9CA3AF"},
    {"id":"Diseño","nombre":"Diseño","color":"#FFEE00"},
    {"id":"Impresión","nombre":"Impresión","color":"#38BDF8"},
    {"id":"Confección","nombre":"Confección","color":"#F59E0B"},
    {"id":"Entregado","nombre":"Entregado","color":"#22C55E"}
  ]'::jsonb,
  sublimacion jsonb not null default '[
    {"id":"Pedido","nombre":"Pedido","color":"#9CA3AF"},
    {"id":"Diseño","nombre":"Diseño","color":"#FFEE00"},
    {"id":"Prensado","nombre":"Prensado","color":"#F59E0B"},
    {"id":"Entregado","nombre":"Entregado","color":"#22C55E"}
  ]'::jsonb,
  constraint tableros_singleton check (id = 1)
);
insert into tableros_config (id) values (1) on conflict (id) do nothing;

-- ============================================================
-- 🎯 METAS DE PRODUCCIÓN
-- ============================================================
create table if not exists metas_config (
  id int primary key default 1,
  data jsonb not null default '{}'::jsonb,
  constraint metas_singleton check (id = 1)
);
insert into metas_config (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;

-- Metas que estaban vigentes en cada período ya cerrado (para no reescribir el pasado).
create table if not exists metas_historial (
  periodo text not null check (periodo in ('semana', 'mes')),
  clave text not null,                            -- semana: 'AAAA-MM-DD' (lunes) · mes: 'AAAA-MM'
  data jsonb not null default '{}'::jsonb,
  creado_at timestamptz not null default now(),
  primary key (periodo, clave)
);

-- ============================================================
-- 📝 NOTAS COMPARTIDAS + 💬 CHAT + 📋 LISTAS PERSONALES + 📜 LOG
-- ============================================================
create table if not exists notas_config (
  id int primary key default 1,
  contenido text not null default '',
  actualizado_at timestamptz,
  actualizado_por text,
  constraint notas_singleton check (id = 1)
);
insert into notas_config (id, contenido) values (1, '') on conflict (id) do nothing;

create table if not exists mensajes (
  id uuid primary key default gen_random_uuid(),
  autor text not null,
  texto text not null,
  creado_at timestamptz not null default now()
);

-- Listas de control privadas: cada quien solo ve las suyas.
create table if not exists listas_personales (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo text not null default '',
  items jsonb not null default '[]'::jsonb,
  creado_at timestamptz not null default now(),
  actualizado_at timestamptz
);

create table if not exists logs (
  id uuid primary key default gen_random_uuid(),
  usuario text,
  seccion text,
  descripcion text not null,
  creado_at timestamptz not null default now()
);

-- ============================================================
-- SEGURIDAD (ROW LEVEL SECURITY)
--
-- Los usuarios y sus roles NO están escritos aquí: viven en la tabla
-- `usuarios` y se administran desde la propia aplicación (👤 Usuarios).
-- Todo el detalle está en supabase/migracion-usuarios.sql, que este archivo
-- incluye al final para que una instalación de cero quede completa.
--
--   superadmin -> todo, incluido importar y borrar todo
--   admin      -> todo el trabajo diario + metas + log + gestionar usuarios
--   editor     -> trabajo diario
--   lectura    -> solo mira, no puede escribir nada
-- ============================================================

create table if not exists usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  nombre text not null,
  rol text not null default 'editor' check (rol in ('superadmin', 'admin', 'editor', 'lectura')),
  activo boolean not null default true,
  creado_at timestamptz not null default now()
);

-- SECURITY DEFINER a propósito: leen `usuarios` saltándose RLS. Si no lo
-- hicieran, una política sobre `usuarios` que las llamase entraría en bucle.
create or replace function decero_rol_actual()
returns text language sql stable security definer set search_path = public
as $$ select rol from usuarios where id = auth.uid() and activo $$;

create or replace function decero_es_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((select rol in ('superadmin', 'admin') from usuarios where id = auth.uid() and activo), false) $$;

create or replace function decero_es_superadmin()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((select rol = 'superadmin' from usuarios where id = auth.uid() and activo), false) $$;

create or replace function decero_puede_escribir()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((select rol in ('superadmin', 'admin', 'editor') from usuarios where id = auth.uid() and activo), false) $$;

do $$
declare
  t text;
  tablas text[] := array[
    'arreglos','arreglo_items','camisas','camisa_items','sublimacion','sublimacion_items',
    'redes_clientes','redes_mensualidades','perdidas','pagos','precios_config','tableros_config'
  ];
begin
  foreach t in array tablas
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "decero_leer" on %I', t);
    execute format('drop policy if exists "decero_insert" on %I', t);
    execute format('drop policy if exists "decero_update" on %I', t);
    execute format('drop policy if exists "decero_delete" on %I', t);

    execute format('create policy "decero_leer" on %I for select to authenticated using (true)', t);
    execute format('create policy "decero_insert" on %I for insert to authenticated with check (decero_puede_escribir())', t);
    execute format('create policy "decero_update" on %I for update to authenticated using (decero_puede_escribir()) with check (decero_puede_escribir())', t);
    execute format('create policy "decero_delete" on %I for delete to authenticated using (decero_puede_escribir())', t);
  end loop;
end $$;

-- Metas: todos las ven, solo las cuentas con acceso completo las fijan.
alter table metas_config enable row level security;
drop policy if exists "metas_leer" on metas_config;
drop policy if exists "metas_escribir" on metas_config;
create policy "metas_leer" on metas_config for select to authenticated using (true);
create policy "metas_escribir" on metas_config for all to authenticated
  using (decero_es_admin()) with check (decero_es_admin());

alter table metas_historial enable row level security;
drop policy if exists "metas_hist_leer" on metas_historial;
drop policy if exists "metas_hist_crear" on metas_historial;
drop policy if exists "metas_hist_editar" on metas_historial;
drop policy if exists "metas_hist_borrar" on metas_historial;
create policy "metas_hist_leer" on metas_historial for select to authenticated using (true);
create policy "metas_hist_crear" on metas_historial for insert to authenticated with check (true);
create policy "metas_hist_editar" on metas_historial for update to authenticated
  using (decero_es_admin()) with check (decero_es_admin());
create policy "metas_hist_borrar" on metas_historial for delete to authenticated
  using (decero_es_admin());

-- Notas y chat: para todo el equipo.
alter table notas_config enable row level security;
alter table mensajes enable row level security;
drop policy if exists "notas_todos" on notas_config;
drop policy if exists "mensajes_todos" on mensajes;
create policy "notas_todos" on notas_config for all to authenticated using (true) with check (true);
create policy "mensajes_todos" on mensajes for all to authenticated using (true) with check (true);

-- Listas personales: privadas de verdad, ni el admin las ve.
alter table listas_personales enable row level security;
drop policy if exists "listas_propias" on listas_personales;
create policy "listas_propias" on listas_personales for all to authenticated
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());

-- Log: todos escriben, solo las cuentas con acceso completo lo leen.
alter table logs enable row level security;
drop policy if exists "logs_insert" on logs;
drop policy if exists "logs_select_admin" on logs;
create policy "logs_insert" on logs for insert to authenticated with check (true);
create policy "logs_select_admin" on logs for select to authenticated using (decero_es_admin());

-- ============================================================
-- TIEMPO REAL
-- Sin esto, los cambios de una persona no le llegan a las demás hasta recargar.
-- ============================================================
do $$
declare
  t text;
  tablas text[] := array[
    'arreglos','arreglo_items','camisas','camisa_items','sublimacion','sublimacion_items',
    'redes_clientes','redes_mensualidades','perdidas','pagos','precios_config','tableros_config',
    'metas_config','metas_historial','notas_config','mensajes','logs'
  ];
begin
  foreach t in array tablas
  loop
    begin
      execute format('alter publication supabase_realtime add table %I', t);
    exception when duplicate_object then
      null;
    when others then
      null;
    end;
  end loop;
end $$;

-- ============================================================
-- ÍNDICES (para que siga rápido cuando haya miles de registros)
-- ============================================================
create index if not exists idx_arreglo_items_arreglo on arreglo_items(arreglo_id);
create index if not exists idx_camisa_items_camisa on camisa_items(camisa_id);
create index if not exists idx_sublimacion_items_sub on sublimacion_items(sublimacion_id);
create index if not exists idx_redes_mens_cliente on redes_mensualidades(redes_id);
create index if not exists idx_pagos_entidad on pagos(entidad_tipo, entidad_id);
create index if not exists idx_logs_fecha on logs(creado_at desc);

-- ============================================================
-- MÓDULO DE USUARIOS
--
-- El resto del módulo (funciones de alta, edición, cambio de código y baja,
-- más la semilla de las cuentas que ya existan) está en un archivo aparte para
-- poder aplicarlo también sobre instalaciones ya en marcha.
--
-- 👉 Después de este archivo, ejecuta también:
--       supabase/migracion-usuarios.sql
--
--    Y hazlo DESPUÉS de haber creado al menos una cuenta en
--    Authentication → Users, porque esa migración es la que convierte las
--    cuentas existentes en usuarios del sistema (la primera queda como
--    Super Admin).
-- ============================================================

alter table usuarios enable row level security;
drop policy if exists "usuarios_leer" on usuarios;
create policy "usuarios_leer" on usuarios for select to authenticated using (true);

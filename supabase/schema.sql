-- Esquema SQL opcional para Proyecto Glaucostegus en Supabase (plan gratuito)
-- Permite recibir avistamientos públicos y fotos/vídeos sin requerir cuenta de Google.

create table if not exists public.sightings (
  id text primary key,
  created_at timestamptz not null default now(),
  source text not null default 'web',
  nombre text,
  telefono text,
  email text,
  fecha date,
  hora text,
  provincia text,
  localidad text,
  playa text,
  latitud double precision,
  longitud double precision,
  direccion_viento text,
  intensidad_viento text,
  claridad_agua text,
  momento_marea text,
  coeficiente integer,
  tecnica text,
  cebo text,
  linea text,
  anzuelo text,
  ejemplares text,
  sexo text,
  marca_visual text,
  tamano text,
  devuelto text,
  comentarios text,
  media_urls jsonb default '[]'::jsonb
);

-- Migración idempotente si la tabla ya existía sin la columna email
alter table public.sightings add column if not exists email text;

-- Índices útiles para filtros del panel científico
create index if not exists idx_sightings_fecha on public.sightings (fecha desc);
create index if not exists idx_sightings_provincia on public.sightings (provincia);
create index if not exists idx_sightings_localidad on public.sightings (localidad);

-- Seguridad RLS: permitir lectura/inserción/actualización para la app web estática
-- (Si deseas restringir nombres/teléfonos a nivel de servidor más adelante, crea una vista pública sin PII)
alter table public.sightings enable row level security;

drop policy if exists "Permitir insertar avistamientos públicos" on public.sightings;
drop policy if exists "Permitir lectura a usuarios autenticados (admin)" on public.sightings;
drop policy if exists "Permitir lectura pública de avistamientos" on public.sightings;
drop policy if exists "Permitir actualizar avistamientos" on public.sightings;
drop policy if exists "Permitir eliminar avistamientos" on public.sightings;

create policy "Permitir lectura pública de avistamientos"
  on public.sightings
  for select
  to anon
  using (true);

create policy "Permitir insertar avistamientos públicos"
  on public.sightings
  for insert
  to anon
  with check (true);

-- Solo el admin autenticado (Supabase Auth) actualiza y borra.
create policy "Admin autenticado lee avistamientos"
  on public.sightings
  for select
  to authenticated
  using (true);

create policy "Admin autenticado inserta avistamientos"
  on public.sightings
  for insert
  to authenticated
  with check (true);

create policy "Admin autenticado actualiza avistamientos"
  on public.sightings
  for update
  to authenticated
  using (true)
  with check (true);

create policy "Admin autenticado elimina avistamientos"
  on public.sightings
  for delete
  to authenticated
  using (true);

-- Bucket de Storage para fotos y vídeos:
-- 1. En Supabase: Storage > New Bucket > nombre: sightings-media > activar "Public bucket".
-- 2. En Policies del bucket sightings-media: añadir política que permita SELECT e INSERT a "anon".

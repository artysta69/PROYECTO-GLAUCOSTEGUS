-- Esquema SQL opcional para Proyecto Glaucostegus en Supabase (plan gratuito)
-- Permite recibir avistamientos públicos y fotos/vídeos sin requerir cuenta de Google.

create table if not exists public.sightings (
  id text primary key,
  created_at timestamptz not null default now(),
  source text not null default 'web',
  nombre text,
  telefono text,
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

-- Índices útiles para filtros del panel científico
create index if not exists idx_sightings_fecha on public.sightings (fecha desc);
create index if not exists idx_sightings_provincia on public.sightings (provincia);
create index if not exists idx_sightings_localidad on public.sightings (localidad);

-- Seguridad RLS: permitir inserciones públicas anónimas (ciencia ciudadana)
alter table public.sightings enable row level security;

create policy "Permitir insertar avistamientos públicos"
  on public.sightings
  for insert
  to anon
  with check (true);

create policy "Permitir lectura a usuarios autenticados (admin)"
  on public.sightings
  for select
  to authenticated
  using (true);

-- Bucket de Storage para fotos y vídeos (crearlo desde Storage > New Bucket: 'sightings-media', público)
-- Política recomendada: permitir INSERT a anon y SELECT público en el bucket 'sightings-media'.

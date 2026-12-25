-- ============================================================
-- Proyecto Glaucostegus — Corrección de seguridad del admin
-- Ejecutar UNA vez en Supabase: SQL Editor > New query > Run
-- ANTES de ejecutar: crea el usuario admin en
--   Authentication > Users > Add user (email + contraseña,
--   marca "Auto Confirm User") y desactiva los registros
--   públicos en Authentication > Sign In / Providers >
--   Email > "Allow new users to sign up" = OFF.
-- ============================================================

-- 1) Tabla sightings: el público lee e inserta; solo el admin
--    autenticado actualiza y borra.
drop policy if exists "Permitir actualizar avistamientos" on public.sightings;
drop policy if exists "Permitir eliminar avistamientos" on public.sightings;
drop policy if exists "Admin autenticado actualiza avistamientos" on public.sightings;
drop policy if exists "Admin autenticado elimina avistamientos" on public.sightings;
drop policy if exists "Admin autenticado inserta avistamientos" on public.sightings;
drop policy if exists "Admin autenticado lee avistamientos" on public.sightings;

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

-- (Se mantienen las políticas existentes de lectura pública e
--  inserción pública para el formulario de avistamientos.)

-- 2) Storage (bucket sightings-media): lectura pública y subida
--    pública de fotos de avistamientos; solo el admin autenticado
--    puede borrar o reemplazar objetos.
--    Primero se eliminan las políticas actuales del bucket para
--    que no quede ninguna permisiva antigua.
do $$
declare
  p record;
begin
  for p in
    select policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and (qual like '%sightings-media%' or with_check like '%sightings-media%')
  loop
    execute format('drop policy if exists %I on storage.objects', p.policyname);
  end loop;
end $$;

create policy "Lectura publica sightings-media"
  on storage.objects
  for select
  to public
  using (bucket_id = 'sightings-media');

create policy "Subida publica sightings-media"
  on storage.objects
  for insert
  to public
  with check (bucket_id = 'sightings-media');

create policy "Admin borra sightings-media"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'sightings-media');

create policy "Admin actualiza sightings-media"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'sightings-media')
  with check (bucket_id = 'sightings-media');

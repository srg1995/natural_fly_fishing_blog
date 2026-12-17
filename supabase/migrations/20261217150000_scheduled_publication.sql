-- =========================================
-- PUBLICACIÓN PROGRAMADA
-- Una entrada publicada con published_at en el futuro está programada: solo el superadmin la ve
-- hasta esa fecha. Se recrean las políticas de lectura de entries con la condición de fecha.
-- Las de las tablas de detalle, entry_images, entry_tags, tags y Storage usan
-- "exists (select 1 from entries ...)", que pasa por esta RLS: quedan cubiertas sin tocarlas.
-- =========================================

-- Como en 20261018120000: se borran TODAS las políticas de SELECT de entries, tengan el nombre que
-- tengan, para no dejar ninguna antigua que permita más. La de escritura del admin (for all) no se toca.
do $$
declare
  p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'entries' and cmd = 'SELECT'
  loop
    execute format('drop policy %I on public.entries', p.policyname);
  end loop;
end $$;

-- published_at nulo en una publicada (datos antiguos) cuenta como ya publicada.
create or replace function public.ya_publicada(fecha timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select fecha is null or fecha <= now();
$$;

-- Sin sesión: solo publicadas, públicas y con su fecha ya pasada
create policy "cualquiera lee entradas públicas"
on public.entries for select
to anon, authenticated
using (status = 'published' and visibility = 'public' and public.ya_publicada(published_at));

-- Con sesión: todas las publicadas cuya fecha ha llegado; el superadmin, también borradores y programadas
create policy "autenticados leen entradas publicadas"
on public.entries for select
to authenticated
using ((status = 'published' and public.ya_publicada(published_at)) or public.es_admin());

-- =========================================
-- COMPROBACIÓN: anon no debe ver nada que no sea público, publicado y con fecha pasada
-- =========================================
do $$
declare
  leaked int;
begin
  set local role anon;
  select count(*) into leaked from public.entries
  where not (status = 'published' and visibility = 'public' and (published_at is null or published_at <= now()));
  reset role;
  if leaked > 0 then
    raise exception 'anon todavía ve % entradas no públicas o programadas: revisa pg_policies de entries', leaked;
  end if;
end $$;

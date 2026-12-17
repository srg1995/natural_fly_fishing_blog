-- =========================================
-- BÚSQUEDA DE TEXTO COMPLETO EN ENTRADAS
-- Columna tsvector generada (configuración 'spanish') sobre título, entradilla y cuerpo, con índice GIN.
-- Se quitan las tildes antes de indexar: buscar «pardon» encuentra «Pardón». La app quita también
-- las tildes de lo que se busca. La búsqueda pasa por la RLS de entries como cualquier otra consulta.
-- =========================================

create extension if not exists unaccent with schema extensions;

-- unaccent() no es immutable (depende del search_path) y una columna generada lo exige:
-- se envuelve fijando el diccionario con su esquema.
create or replace function public.immutable_unaccent(text)
returns text
language sql
immutable
parallel safe
strict
set search_path = ''
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, $1);
$$;

-- El título pesa más que la entradilla, y esta más que el cuerpo.
alter table public.entries add column search tsvector generated always as (
  setweight(to_tsvector('spanish'::regconfig, public.immutable_unaccent(coalesce(title, ''))), 'A') ||
  setweight(to_tsvector('spanish'::regconfig, public.immutable_unaccent(coalesce(excerpt, ''))), 'B') ||
  setweight(to_tsvector('spanish'::regconfig, public.immutable_unaccent(coalesce(body, ''))), 'C')
) stored;

create index entries_search_idx on public.entries using gin (search);

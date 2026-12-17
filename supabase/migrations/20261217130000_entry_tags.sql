-- =========================================
-- ETIQUETAS
-- Agrupan entradas por río, especie o técnica, por encima de los cuatro tipos.
-- tags: una fila por etiqueta (slug único). entry_tags: relación n:m con entries.
-- La visibilidad se hereda de entries con el patrón "exists": la subconsulta pasa por su RLS.
-- =========================================

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now()
);

create table public.entry_tags (
  entry_id uuid not null references public.entries(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (entry_id, tag_id)
);

-- La clave primaria ya cubre las búsquedas por entrada; esta, las de "entradas con esta etiqueta".
create index entry_tags_tag_idx on public.entry_tags (tag_id);

alter table public.entry_tags enable row level security;

-- Se ve la relación si se ve la entrada (borrador / privada / pública).
create policy "lectura según entrada padre" on public.entry_tags for select
to anon, authenticated
using (exists (select 1 from public.entries e where e.id = entry_id));

create policy "admin gestiona etiquetas de entradas" on public.entry_tags for all
using (public.es_admin()) with check (public.es_admin());

alter table public.tags enable row level security;

-- Una etiqueta solo se ve si la lleva alguna entrada visible para quien pregunta
-- (entry_tags ya filtra por la RLS de entries): no se filtran nombres de etiquetas de entradas privadas.
-- El superadmin las ve todas, también las que se han quedado sin entradas.
create policy "lectura de etiquetas en uso" on public.tags for select
to anon, authenticated
using (
  exists (select 1 from public.entry_tags et where et.tag_id = id)
  or public.es_admin()
);

create policy "admin gestiona etiquetas" on public.tags for all
using (public.es_admin()) with check (public.es_admin());

-- =========================================
-- COMENTARIOS DE LECTORES CON MODERACIÓN
-- Cualquier usuario con sesión puede comentar una entrada que puede leer. Los comentarios
-- son texto plano y quedan pendientes (approved = false) hasta que un superadmin los aprueba.
-- =========================================
create table comments (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references entries (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null check (char_length(btrim(author_name)) between 1 and 60),
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  approved boolean not null default false,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create index comments_entry_idx on comments (entry_id, created_at);
create index comments_pending_idx on comments (created_at) where not approved;
create index comments_user_recent_idx on comments (user_id, created_at desc);

alter table comments enable row level security;

-- Leer: los aprobados de las entradas que puedes ver (la subconsulta pasa por la RLS de
-- entries, así que hereda su visibilidad), los tuyos aunque estén pendientes, y todo si eres admin.
create policy "lectura de comentarios" on comments for select
to anon, authenticated
using (
  (approved and exists (select 1 from entries e where e.id = entry_id))
  or user_id = auth.uid()
  or es_admin()
);

-- Escribir: solo con sesión, a tu nombre, pendiente y en una entrada publicada que puedes ver.
create policy "usuarios comentan" on comments for insert
to authenticated
with check (
  user_id = auth.uid()
  and not approved
  and exists (select 1 from entries e where e.id = entry_id and e.status = 'published')
);

-- Aprobar: solo superadmins. Nadie más puede editar un comentario.
create policy "admin modera comentarios" on comments for update
to authenticated
using (es_admin())
with check (es_admin());

-- Borrar: el autor o un superadmin.
create policy "autor o admin borra comentarios" on comments for delete
to authenticated
using (user_id = auth.uid() or es_admin());

revoke all on comments from anon;
grant select on comments to anon;
grant select, insert, update, delete on comments to authenticated;

-- =========================================
-- LÍMITE DE COMENTARIOS POR MINUTO
-- Como mucho 3 comentarios por usuario en 60 segundos (los superadmins no tienen límite).
-- El error lleva el código 'P0001' y el mensaje 'comment_rate_limit', que la app traduce.
-- =========================================
create or replace function comments_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if es_admin() then
    return new;
  end if;
  if (
    select count(*) from comments
    where user_id = new.user_id and created_at > now() - interval '60 seconds'
  ) >= 3 then
    raise exception 'comment_rate_limit';
  end if;
  return new;
end;
$$;

create trigger comments_rate_limit
before insert on comments
for each row execute function comments_rate_limit();

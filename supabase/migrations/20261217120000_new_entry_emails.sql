-- =========================================
-- AVISOS DE NUEVAS ENTRADAS POR EMAIL
-- Cada usuario decide si quiere un email cuando se publica una entrada que puede leer.
-- La suscripción es una fila en new_entry_email_subscriptions; RLS solo deja ver, crear
-- y borrar la propia. El token permite darse de baja desde el email sin iniciar sesión.
-- =========================================
create table new_entry_email_subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  unsubscribe_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);

alter table new_entry_email_subscriptions enable row level security;

create policy "usuarios leen su suscripción"
on new_entry_email_subscriptions for select
to authenticated
using (user_id = auth.uid());

create policy "usuarios crean su suscripción"
on new_entry_email_subscriptions for insert
to authenticated
with check (user_id = auth.uid());

create policy "usuarios borran su suscripción"
on new_entry_email_subscriptions for delete
to authenticated
using (user_id = auth.uid());

revoke all on new_entry_email_subscriptions from anon;
grant select, insert, delete on new_entry_email_subscriptions to authenticated;

-- =========================================
-- REGISTRO DE AVISOS ENVIADOS
-- Una fila por entrada anunciada, para no avisar dos veces (por ejemplo si se pasa a
-- borrador y se vuelve a publicar). Sin políticas: solo lo tocan las funciones de abajo.
-- =========================================
create table new_entry_email_log (
  entry_id uuid primary key references entries (id) on delete cascade,
  sent_at timestamptz not null default now()
);

alter table new_entry_email_log enable row level security;
revoke all on new_entry_email_log from anon, authenticated;

-- =========================================
-- DESTINATARIOS DE UNA ENTRADA RECIÉN PUBLICADA
-- Solo para superadmins. Marca la entrada como anunciada y devuelve a quién escribir;
-- si ya estaba anunciada, o no está publicada, devuelve cero filas.
-- Solo se avisa a quien puede leer la entrada: una pública la ve cualquiera y una privada
-- cualquier usuario con sesión (reader o superadmin). Los anónimos no pueden suscribirse.
-- =========================================
create or replace function claim_new_entry_email_recipients(p_entry_id uuid)
returns table (email text, unsubscribe_token uuid)
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if not es_admin() then
    return;
  end if;

  if not exists (select 1 from entries where id = p_entry_id and status = 'published') then
    return;
  end if;

  insert into new_entry_email_log (entry_id) values (p_entry_id)
  on conflict (entry_id) do nothing;
  if not found then
    return;
  end if;

  return query
    select u.email::text, s.unsubscribe_token
    from new_entry_email_subscriptions s
    join auth.users u on u.id = s.user_id
    join profiles p on p.id = s.user_id
    join entries e on e.id = p_entry_id
    where u.email is not null
      and p.role in ('reader', 'superadmin')
      and e.visibility in ('public', 'private');
end;
$$;

revoke all on function claim_new_entry_email_recipients(uuid) from public, anon;
grant execute on function claim_new_entry_email_recipients(uuid) to authenticated;

-- =========================================
-- BAJA DESDE EL EMAIL
-- Sin sesión: basta con el token del enlace. Devuelve true si había suscripción.
-- =========================================
create or replace function unsubscribe_new_entry_emails(p_token uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  delete from new_entry_email_subscriptions where unsubscribe_token = p_token;
  return found;
end;
$$;

revoke all on function unsubscribe_new_entry_emails(uuid) from public;
grant execute on function unsubscribe_new_entry_emails(uuid) to anon, authenticated;

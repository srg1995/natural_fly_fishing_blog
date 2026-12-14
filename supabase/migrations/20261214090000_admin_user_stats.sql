-- =========================================
-- ESTADÍSTICAS DE USUARIOS PARA EL PANEL DE ADMINISTRACIÓN
-- profiles solo deja leer el perfil propio, así que el panel no puede contar usuarios
-- con una consulta normal. Esta función devuelve solo recuentos (sin ids ni emails)
-- y únicamente a superadmins; a cualquier otro le devuelve cero filas.
-- =========================================
create or replace function admin_user_stats()
returns table (role user_role, total bigint, last_30_days bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.role,
    count(*) as total,
    count(*) filter (where p.created_at >= now() - interval '30 days') as last_30_days
  from profiles p
  where es_admin()
  group by p.role;
$$;

revoke all on function admin_user_stats() from public, anon;
grant execute on function admin_user_stats() to authenticated;

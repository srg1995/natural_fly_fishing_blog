-- El rol superadmin solo cuenta con el doble factor verificado en la sesión (aal2).
-- Todas las políticas de escritura (entries, tablas de detalle, entry_images y Storage), la lectura
-- de borradores y admin_user_stats() usan es_admin(), así que todas pasan a exigirlo a la vez.
-- Con solo la contraseña (aal1) un superadmin lee como un reader y no puede escribir nada.
--
-- IMPORTANTE: ejecútala solo después de desplegar la app con MFA y de haber dado de alta el TOTP
-- en /mfa; antes, el superadmin se quedaría sin poder escribir hasta configurarlo.

create or replace function es_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (
      select 1 from profiles
      where id = auth.uid() and role = 'superadmin'
    );
$$;

-- =========================================
-- COORDENADAS DE LOS ESCENARIOS
-- Punto opcional en las tablas de detalle que tienen lugar (entrenamientos, campeonatos y pesca libre),
-- para el mapa de /estadisticas. Se leen con la RLS de su entrada, como el resto del detalle.
-- location_approx: el punto se guardó redondeado (unos 5 km) para no revelar el escenario exacto.
-- La app redondea ANTES de guardar, así que la coordenada exacta no llega a la base de datos.
-- =========================================

alter table public.training_sessions
  add column latitude double precision check (latitude between -90 and 90),
  add column longitude double precision check (longitude between -180 and 180),
  add column location_approx boolean not null default true,
  add constraint training_sessions_coords_both check ((latitude is null) = (longitude is null));

alter table public.championships
  add column latitude double precision check (latitude between -90 and 90),
  add column longitude double precision check (longitude between -180 and 180),
  add column location_approx boolean not null default true,
  add constraint championships_coords_both check ((latitude is null) = (longitude is null));

alter table public.free_fishing_days
  add column latitude double precision check (latitude between -90 and 90),
  add column longitude double precision check (longitude between -180 and 180),
  add column location_approx boolean not null default true,
  add constraint free_fishing_days_coords_both check ((latitude is null) = (longitude is null));

-- =========================================
-- TEXTO ALTERNATIVO Y PIE DE FOTO
-- Cada foto puede describirse para lectores de pantalla (alt) y llevar un pie visible (caption).
-- Las dos son opcionales: si falta el alt, la web mantiene el comportamiento anterior.
-- La política "admin gestiona fotos" ya cubre el update, así que solo los superadmins las editan.
-- =========================================
alter table entry_images
  add column alt text check (char_length(alt) <= 250),
  add column caption text check (char_length(caption) <= 300);

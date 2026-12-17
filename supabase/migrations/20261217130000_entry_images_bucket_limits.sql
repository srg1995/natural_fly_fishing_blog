-- =========================================
-- LÍMITES DEL BUCKET DE FOTOS
-- Las fotos se suben desde el navegador directamente a Storage, así que el límite real lo pone
-- el bucket, no la app. La app las reduce a 2000 px en JPEG (unos cientos de KB); 5 MB deja margen
-- y corta cualquier otra cosa. Se fija de nuevo aunque 20261018010000 ya lo hiciera, porque en
-- producción el bucket pudo crearse o cambiarse desde el panel.
-- =========================================
update storage.buckets
set
  file_size_limit = 5242880, -- 5 MB
  allowed_mime_types = array['image/jpeg', 'image/webp']
where id = 'entry-images';

-- =========================================
-- SUBIDA: solo a la carpeta de una entrada que existe
-- La ruta es '<entry_id>/<archivo>' (src/lib/images.ts). Además de ser superadmin, la primera
-- carpeta tiene que ser el id de una entrada: nada de archivos sueltos ni carpetas inventadas,
-- que luego no se borrarían con su entrada.
-- =========================================
drop policy if exists "superadmin sube fotos" on storage.objects;

create policy "superadmin sube fotos" on storage.objects for insert
to authenticated
with check (
  bucket_id = 'entry-images'
  and public.es_admin()
  and array_length(storage.foldername(name), 1) = 1
  and exists (
    select 1 from public.entries e where e.id::text = (storage.foldername(name))[1]
  )
);

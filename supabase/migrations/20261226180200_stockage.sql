-- Couvertures : visibles par tous. Fichiers vendus : jamais publics, le serveur
-- créera des liens de courte durée après vérification de l'achat (phase 5).

insert into storage.buckets
  (id, name, public, file_size_limit, allowed_mime_types)
values
  ('couvertures', 'couvertures', true, 5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('fichiers', 'fichiers', false, null,
    array[
      'application/pdf', 'application/zip', 'video/mp4',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]);

create policy "Les admins gèrent couvertures et fichiers" on storage.objects
  for all to authenticated
  using (
    bucket_id in ('couvertures', 'fichiers') and (select private.is_admin())
  )
  with check (
    bucket_id in ('couvertures', 'fichiers') and (select private.is_admin())
  );

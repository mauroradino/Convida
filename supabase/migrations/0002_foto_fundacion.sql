-- Foto de perfil de las fundaciones. En la tabla va la ruta; el archivo, en el bucket público "fotos".
alter table public.fundaciones add column foto text
  constraint foto_en_carpeta_propia check (foto ~ '^[0-9a-f-]{36}/[0-9]+\.jpg$' and split_part(foto, '/', 1) = usuario_id::text);
grant update (foto) on public.fundaciones to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 1048576, array['image/jpeg']);

-- Cada fundación sube, ve y borra sólo dentro de la carpeta con su id.
create policy "fundaciones suben su foto" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.fundaciones f where f.usuario_id = (select auth.uid())));
create policy "fundaciones ven sus archivos" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "fundaciones borran su foto" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);

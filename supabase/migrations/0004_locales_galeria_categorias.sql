-- Locales en el mapa, foto de perfil para locales, galería de fotos y categorías.
-- Aplicarla antes de publicar el código que la usa. El código anterior sigue funcionando con ella.

-- 1. Categoría de cada organización, para filtrar el mapa. Cada una la puede cambiar desde Mis datos.
alter table public.fundaciones add column categoria text not null default 'fundacion'
  check (categoria in ('merendero', 'comedor', 'fundacion'));
update public.fundaciones set categoria = case
  when nombre ~* '\mmerendero' then 'merendero' when nombre ~* '\mcomedor' then 'comedor' else 'fundacion' end;
grant update (categoria) on public.fundaciones to authenticated;

-- 2. Locales en el mapa. Nadie aparece sin elegirlo: en_mapa arranca en false para los ya registrados.
alter table public.perfiles
  add column en_mapa boolean not null default false,
  add column direccion text check (char_length(direccion) <= 200),
  add column lat double precision check (lat between -37.7 and -31.9),
  add column lng double precision check (lng between -70.7 and -66.4),
  add column ubicacion_aproximada boolean not null default false,
  add column foto text,
  add constraint foto_en_carpeta_propia
    check (foto ~ '^[0-9a-f-]{36}/[0-9]+\.jpg$' and split_part(foto, '/', 1) = id::text),
  -- En el mapa: hace falta un local con nombre y ubicación. Fuera del mapa: no se guarda dónde queda.
  add constraint ubicacion_solo_en_mapa check (case when en_mapa
    then tipo = 'individual' and emprendimiento is not null and departamento is not null
      and coalesce(rubro, '') <> 'Particular' and lat is not null and lng is not null
      and (direccion is null) = ubicacion_aproximada
    else direccion is null and lat is null and lng is null end);
grant update (en_mapa, direccion, lat, lng, ubicacion_aproximada, foto) on public.perfiles to authenticated;

-- Lo único de un local que ve cualquiera. El nombre de la persona, el teléfono y la nota no salen de acá.
create function public.locales_en_mapa() returns table (id uuid, nombre text, rubro text, departamento text,
  direccion text, lat double precision, lng double precision, ubicacion_aproximada boolean, ofrece text[], foto text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.emprendimiento, p.rubro, p.departamento, p.direccion, p.lat, p.lng, p.ubicacion_aproximada, p.ofrece, p.foto
  from public.perfiles p join auth.users u on u.id = p.id
  where p.en_mapa and u.email_confirmed_at is not null
  order by p.emprendimiento
$$;
revoke execute on function public.locales_en_mapa() from public;
grant execute on function public.locales_en_mapa() to anon, authenticated;

-- El registro guarda también los datos nuevos.
create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  d jsonb := new.raw_user_meta_data;
  f jsonb := d -> 'fundacion';
begin
  insert into public.perfiles (id, tipo, nombre, emprendimiento, rubro, departamento, telefono, ofrece, nota, visible,
    en_mapa, direccion, lat, lng, ubicacion_aproximada)
  values (new.id, d ->> 'tipo', d ->> 'nombre', d ->> 'emprendimiento', d ->> 'rubro',
          d ->> 'departamento', d ->> 'telefono',
          array(select jsonb_array_elements_text(coalesce(d -> 'ofrece', '[]'))), d ->> 'nota',
          coalesce((d ->> 'visible')::boolean, false),
          coalesce((d ->> 'en_mapa')::boolean, false), d ->> 'direccion', (d ->> 'lat')::float8, (d ->> 'lng')::float8,
          coalesce((d ->> 'ubicacion_aproximada')::boolean, false));
  if d ->> 'tipo' = 'fundacion' then
    insert into public.fundaciones (usuario_id, nombre, descripcion, departamento, direccion, lat, lng,
      ubicacion_aproximada, personas, recibe, tiene_frio, horarios, contacto, whatsapp, email, instagram, categoria)
    values (new.id, f ->> 'nombre', f ->> 'descripcion', f ->> 'departamento', f ->> 'direccion',
      (f ->> 'lat')::float8, (f ->> 'lng')::float8, coalesce((f ->> 'ubicacion_aproximada')::boolean, false),
      (f ->> 'personas')::int, array(select jsonb_array_elements_text(coalesce(f -> 'recibe', '[]'))),
      coalesce((f ->> 'tiene_frio')::boolean, false), f ->> 'horarios', f ->> 'contacto',
      f ->> 'whatsapp', f ->> 'email', f ->> 'instagram', coalesce(f ->> 'categoria', 'fundacion'));
  end if;
  return new;
end $$;

-- 3. Los locales también suben su foto de perfil, siempre dentro de la carpeta con su id.
drop policy "fundaciones suben su foto" on storage.objects;
create policy "cada cuenta sube su foto" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.perfiles p where p.id = (select auth.uid())));

-- 4. Galería de las organizaciones. Los archivos son la única fuente: lo que se borra en Storage deja de verse.
-- Carpeta: el id de la ficha (el mismo de su dirección web). Nombres posibles: 1.jpg a 6.jpg, así nunca hay más de 6.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('galeria', 'galeria', true, 1048576, array['image/jpeg']);

create policy "cada organización suma fotos a su galería" on storage.objects for insert to authenticated
  with check (bucket_id = 'galeria' and name ~ '^[0-9a-f-]{36}/[1-6]\.jpg$'
    and exists (select 1 from public.fundaciones f
      where f.id::text = (storage.foldername(objects.name))[1] and f.usuario_id = (select auth.uid())));
-- Se listan las fotos de las fichas que quien mira puede ver.
create policy "la galería se ve con la ficha" on storage.objects for select to anon, authenticated
  using (bucket_id = 'galeria'
    and exists (select 1 from public.fundaciones f where f.id::text = (storage.foldername(objects.name))[1]));
create policy "cada organización borra fotos de su galería" on storage.objects for delete to authenticated
  using (bucket_id = 'galeria' and exists (select 1 from public.fundaciones f
      where f.id::text = (storage.foldername(objects.name))[1] and f.usuario_id = (select auth.uid())));

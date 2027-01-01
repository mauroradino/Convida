-- Donaciones confirmadas, puntos y podio de locales.
-- Aplicarla antes de publicar el código que la usa. El código anterior sigue funcionando con ella.

-- 1. Cada local puede elegir no aparecer en el podio. En los registros nuevos la casilla viene marcada (lo manda el formulario).
-- Los ya registrados arrancan ocultos, porque se les dijo que su nombre no era público.
alter table public.perfiles add column en_podio boolean not null default false;
grant update (en_podio) on public.perfiles to authenticated;

-- 2. El local carga la donación y la organización que la recibió la confirma o la rechaza.
-- Cada donación confirmada vale 10 puntos. Los puntos no se guardan: se cuentan, así no hay forma de editarlos.
create table public.donaciones (
  id uuid primary key default gen_random_uuid(),
  local_id uuid not null default auth.uid() references public.perfiles on delete cascade,
  fundacion_id uuid not null references public.fundaciones on delete cascade,
  fecha date not null,
  alimentos text[] not null check (cardinality(alimentos) between 1 and 10),
  detalle text check (char_length(detalle) <= 200),
  -- Ruta en el bucket privado "donaciones", en la carpeta del local. La misma foto no sirve para dos donaciones.
  foto text not null unique check (foto ~ '^[0-9a-f-]{36}/[0-9]+\.jpg$' and split_part(foto, '/', 1) = local_id::text),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'confirmada', 'rechazada')),
  creado timestamptz not null default now(),
  -- Cuándo salió cada mail: a la organización al cargarla y al administrador al confirmarse. Los marca sólo el servidor.
  aviso_carga timestamptz,
  aviso_confirmada timestamptz,
  -- Como mucho una por día entre el mismo local y la misma organización. También sirve de índice por local.
  constraint una_por_dia unique (local_id, fundacion_id, fecha)
);
create index donaciones_por_fundacion on public.donaciones (fundacion_id);
create index donaciones_confirmadas_por_fecha on public.donaciones (fecha) where estado = 'confirmada';

alter table public.donaciones enable row level security;
revoke all on public.donaciones from anon, authenticated;
grant select, delete on public.donaciones to authenticated;
-- Al cargarla no se puede elegir el estado ni el local, y después sólo se puede cambiar el estado.
grant insert (fundacion_id, fecha, alimentos, detalle, foto) on public.donaciones to authenticated;
grant update (estado) on public.donaciones to authenticated;
-- El servidor manda los mails con la clave secreta.
grant select, update on public.donaciones to service_role;
grant select on public.perfiles, public.fundaciones to service_role;

create policy "cada parte ve sus donaciones" on public.donaciones for select to authenticated
  using (local_id = (select auth.uid())
    or exists (select 1 from public.fundaciones f where f.id = fundacion_id and f.usuario_id = (select auth.uid()) and f.verificada));

-- Sólo un local con nombre, hacia una organización verificada, visible y con cuenta para poder contestar.
create policy "un local carga su donación" on public.donaciones for insert to authenticated
  with check (local_id = (select auth.uid()) and estado = 'pendiente'
    and fecha between (now() at time zone 'America/Argentina/Mendoza')::date - 7
      and (now() at time zone 'America/Argentina/Mendoza')::date
    and exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.tipo = 'individual'
      and p.emprendimiento is not null and coalesce(p.rubro, '') <> 'Particular')
    and exists (select 1 from public.fundaciones f where f.id = fundacion_id
      and f.verificada and f.activa and f.confirmada and f.usuario_id is not null));

-- Sólo contesta la organización que recibió, si está verificada. Tiene 30 días, y en ese plazo puede corregirse.
create policy "la organización confirma o rechaza" on public.donaciones for update to authenticated
  using (creado > now() - interval '30 days' and exists (select 1 from public.fundaciones f
    where f.id = fundacion_id and f.usuario_id = (select auth.uid()) and f.verificada))
  with check (estado in ('confirmada', 'rechazada'));

create policy "el local borra lo que nadie contestó" on public.donaciones for delete to authenticated
  using (local_id = (select auth.uid()) and estado = 'pendiente');

-- Fotos de las donaciones: bucket privado. Las ven el local que la subió y la organización que figura en la donación.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('donaciones', 'donaciones', false, 1048576, array['image/jpeg']);
create policy "un local sube la foto de su donación" on storage.objects for insert to authenticated
  with check (bucket_id = 'donaciones' and name ~ '^[0-9a-f-]{36}/[0-9]+\.jpg$'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.tipo = 'individual'));
create policy "cada parte ve la foto de la donación" on storage.objects for select to authenticated
  using (bucket_id = 'donaciones' and ((storage.foldername(name))[1] = (select auth.uid())::text
    or exists (select 1 from public.donaciones d where d.foto = objects.name)));
create policy "un local borra fotos sin donación" on storage.objects for delete to authenticated
  using (bucket_id = 'donaciones' and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (select 1 from public.donaciones d where d.foto = objects.name));

-- 3. Mis donaciones, con los nombres de las dos partes. No incluye a la persona ni su celular.
create function public.mis_donaciones() returns table (id uuid, fecha date, alimentos text[], detalle text, estado text,
  foto text, vencida boolean, avisada boolean, local text, fundacion_id uuid, fundacion text)
language sql stable security definer set search_path = '' as $$
  select d.id, d.fecha, d.alimentos, d.detalle, d.estado, d.foto, d.creado <= now() - interval '30 days',
    case d.estado when 'pendiente' then d.aviso_carga when 'confirmada' then d.aviso_confirmada else now() end is not null,
    p.emprendimiento, f.id, f.nombre
  from public.donaciones d
  join public.perfiles p on p.id = d.local_id
  join public.fundaciones f on f.id = d.fundacion_id
  where d.local_id = (select auth.uid()) or (f.usuario_id = (select auth.uid()) and f.verificada)
  order by d.fecha desc, d.creado desc
$$;
revoke execute on function public.mis_donaciones() from public, anon;
grant execute on function public.mis_donaciones() to authenticated;

-- 4. Podio público: los 10 primeros puestos, sólo con locales que eligieron aparecer. Los empates comparten puesto.
create function public.podio(del_mes boolean) returns table (puesto bigint, nombre text, rubro text, departamento text,
  foto text, puntos bigint)
language sql stable security definer set search_path = '' as $$
  select * from (
    select rank() over (order by count(*) desc) as puesto, p.emprendimiento, p.rubro, p.departamento, p.foto, count(*) * 10 as puntos
    from public.donaciones d join public.perfiles p on p.id = d.local_id
    where d.estado = 'confirmada' and p.en_podio and p.tipo = 'individual'
      and p.emprendimiento is not null and coalesce(p.rubro, '') <> 'Particular'
      and (not del_mes or d.fecha >= date_trunc('month', now() at time zone 'America/Argentina/Mendoza')::date)
    group by p.id
  ) t where t.puesto <= 10 order by t.puesto, t.emprendimiento limit 50
$$;
revoke execute on function public.podio(boolean) from public;
grant execute on function public.podio(boolean) to anon, authenticated;

-- 5. El registro guarda también esa elección. Es la función de 0004 con en_podio.
create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  d jsonb := new.raw_user_meta_data;
  f jsonb := d -> 'fundacion';
begin
  insert into public.perfiles (id, tipo, nombre, emprendimiento, rubro, departamento, telefono, ofrece, nota, visible,
    en_mapa, direccion, lat, lng, ubicacion_aproximada, en_podio)
  values (new.id, d ->> 'tipo', d ->> 'nombre', d ->> 'emprendimiento', d ->> 'rubro',
          d ->> 'departamento', d ->> 'telefono',
          array(select jsonb_array_elements_text(coalesce(d -> 'ofrece', '[]'))), d ->> 'nota',
          coalesce((d ->> 'visible')::boolean, false),
          coalesce((d ->> 'en_mapa')::boolean, false), d ->> 'direccion', (d ->> 'lat')::float8, (d ->> 'lng')::float8,
          coalesce((d ->> 'ubicacion_aproximada')::boolean, false), coalesce((d ->> 'en_podio')::boolean, false));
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

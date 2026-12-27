-- Convidá: esquema inicial.

create table public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  tipo text not null check (tipo in ('fundacion', 'individual')),
  nombre text not null check (char_length(nombre) between 2 and 120),
  emprendimiento text check (char_length(emprendimiento) <= 120),
  rubro text check (char_length(rubro) <= 60),
  departamento text check (char_length(departamento) <= 40),
  telefono text check (telefono ~ '^[0-9]{10}$'),
  ofrece text[] not null default '{}',
  nota text check (char_length(nota) <= 400),
  -- Sólo si la persona lo elige, las fundaciones verificadas ven sus datos para escribirle.
  visible boolean not null default false,
  creado timestamptz not null default now()
);

-- usuario_id puede quedar vacío: así se cargan organizaciones que todavía no tienen cuenta.
create table public.fundaciones (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid unique references public.perfiles on delete cascade,
  nombre text not null check (char_length(nombre) between 2 and 120),
  descripcion text not null check (char_length(descripcion) between 10 and 800),
  departamento text not null check (char_length(departamento) <= 40),
  direccion text check (char_length(direccion) <= 200),
  lat double precision not null check (lat between -37.7 and -31.9),
  lng double precision not null check (lng between -70.7 and -66.4),
  ubicacion_aproximada boolean not null default false,
  personas integer check (personas between 1 and 100000),
  recibe text[] not null default '{}',
  tiene_frio boolean not null default false,
  horarios text check (char_length(horarios) <= 200),
  contacto text check (char_length(contacto) <= 120),
  whatsapp text not null check (whatsapp ~ '^[0-9]{10}$'),
  email text check (char_length(email) <= 200),
  instagram text check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  verificada boolean not null default false,
  activa boolean not null default true,
  creado timestamptz not null default now()
);

-- Al registrarse, crea el perfil (y la ficha, si es fundación) con los datos del formulario.
create function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  d jsonb := new.raw_user_meta_data;
  f jsonb := d -> 'fundacion';
begin
  insert into public.perfiles (id, tipo, nombre, emprendimiento, rubro, departamento, telefono, ofrece, nota, visible)
  values (new.id, d ->> 'tipo', d ->> 'nombre', d ->> 'emprendimiento', d ->> 'rubro',
          d ->> 'departamento', d ->> 'telefono',
          array(select jsonb_array_elements_text(coalesce(d -> 'ofrece', '[]'))), d ->> 'nota',
          coalesce((d ->> 'visible')::boolean, false));
  if d ->> 'tipo' = 'fundacion' then
    insert into public.fundaciones (usuario_id, nombre, descripcion, departamento, direccion, lat, lng,
      ubicacion_aproximada, personas, recibe, tiene_frio, horarios, contacto, whatsapp, email, instagram)
    values (new.id, f ->> 'nombre', f ->> 'descripcion', f ->> 'departamento', f ->> 'direccion',
      (f ->> 'lat')::float8, (f ->> 'lng')::float8, coalesce((f ->> 'ubicacion_aproximada')::boolean, false),
      (f ->> 'personas')::int, array(select jsonb_array_elements_text(coalesce(f -> 'recibe', '[]'))),
      coalesce((f ->> 'tiene_frio')::boolean, false), f ->> 'horarios', f ->> 'contacto',
      f ->> 'whatsapp', f ->> 'email', f ->> 'instagram');
  end if;
  return new;
end $$;
revoke execute on function public.crear_perfil() from public, anon, authenticated;
create trigger al_registrarse after insert on auth.users
  for each row execute function public.crear_perfil();

-- Cambiar el nombre de una ficha verificada le quita la verificación.
create function public.cuidar_verificacion() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and new.nombre <> old.nombre then new.verificada := false; end if;
  return new;
end $$;
create trigger cuidar_verificacion before update on public.fundaciones
  for each row execute function public.cuidar_verificacion();

-- Permisos. "verificada" queda fuera: sólo se cambia desde el panel de Supabase.
alter table public.perfiles enable row level security;
alter table public.fundaciones enable row level security;

revoke all on public.perfiles, public.fundaciones from anon, authenticated;
grant select on public.fundaciones to anon, authenticated;
grant select on public.perfiles to authenticated;
grant update (nombre, emprendimiento, rubro, departamento, telefono, ofrece, nota, visible) on public.perfiles to authenticated;
grant update (nombre, descripcion, departamento, direccion, lat, lng, ubicacion_aproximada, personas, recibe,
  tiene_frio, horarios, contacto, whatsapp, email, instagram, activa) on public.fundaciones to authenticated;

create policy "fichas activas a la vista de todos" on public.fundaciones for select
  using (activa or usuario_id = (select auth.uid()));
create policy "cada fundación edita su ficha" on public.fundaciones for update to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

create policy "mi perfil, o emprendimientos visibles si soy fundación verific" on public.perfiles
  for select to authenticated using (
    id = (select auth.uid())
    or (visible and tipo = 'individual' and exists (select 1 from public.fundaciones f
      where f.usuario_id = (select auth.uid()) and f.verificada))
  );
create policy "edito mi perfil" on public.perfiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

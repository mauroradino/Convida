-- Una fundación aparece en el mapa recién cuando confirma su correo.
-- El valor por defecto es true para las que se cargan a mano, sin cuenta.
alter table public.fundaciones add column confirmada boolean not null default true;
update public.fundaciones f set confirmada = (u.email_confirmed_at is not null)
  from auth.users u where u.id = f.usuario_id;

-- Al crearse una ficha con cuenta, copia si el correo ya está confirmado.
create function public.marcar_confirmacion() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.usuario_id is not null then
    new.confirmada := exists (select 1 from auth.users u where u.id = new.usuario_id and u.email_confirmed_at is not null);
  end if;
  return new;
end $$;
revoke execute on function public.marcar_confirmacion() from public, anon, authenticated;
create trigger marcar_confirmacion before insert on public.fundaciones
  for each row execute function public.marcar_confirmacion();

-- Cuando la persona abre el enlace del mail, la ficha pasa a verse.
create function public.al_confirmar_correo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.fundaciones set confirmada = true where usuario_id = new.id;
  return new;
end $$;
revoke execute on function public.al_confirmar_correo() from public, anon, authenticated;
create trigger al_confirmar_correo after update of email_confirmed_at on auth.users
  for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.al_confirmar_correo();

alter policy "fichas activas a la vista de todos" on public.fundaciones
  using ((activa and confirmada) or usuario_id = (select auth.uid()));

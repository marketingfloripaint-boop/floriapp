-- =====================================================================
-- FLORIAPP · ACTUALIZACIÓN: registro con código y nombre de usuario
-- Pega este bloque en Supabase > SQL Editor y presiona "Run".
-- (Ya está incluido en schema.sql; se puede ejecutar más de una vez.)
-- =====================================================================
alter table public.profiles add column if not exists usuario text;
create unique index if not exists profiles_usuario_unico on public.profiles (lower(usuario));
do $$ begin
  alter table public.profiles add constraint usuario_formato check (usuario ~ '^[a-z0-9._]{3,20}$');
exception when duplicate_object then null; end $$;

create or replace function public.usuario_disponible(u text) returns boolean
language sql stable security definer set search_path = public as $$
  select u ~ '^[a-z0-9._]{3,20}$'
    and regexp_replace(lower(u), '[^a-z0-9]', '', 'g') not like '%floripaint%'
    and not exists (select 1 from public.profiles where lower(usuario) = lower(u) and id is distinct from auth.uid());
$$;
grant execute on function public.usuario_disponible(text) to anon, authenticated;

create or replace function public.proteger_perfil() returns trigger
language plpgsql set search_path = public as $$
begin
  -- Desde el SQL Editor (usuario postgres) o siendo admin se puede cambiar todo
  if current_user not in ('authenticated', 'anon') or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.rol := 'cliente';
    new.vendedor_estado := case when new.vendedor is null then null else 'pendiente' end;
  else
    new.rol := old.rol;
    if new.vendedor is distinct from old.vendedor and new.vendedor is not null then
      new.vendedor_estado := 'pendiente';
    else
      new.vendedor_estado := old.vendedor_estado;
    end if;
  end if;
  if regexp_replace(lower(new.nombre || ' ' || coalesce(new.usuario, '')), '[^a-z0-9]', '', 'g') like '%floripaint%' then
    raise exception 'El nombre Floripaint está reservado para el perfil oficial';
  end if;
  return new;
end $$;
drop trigger if exists proteger_perfil on public.profiles;
create trigger proteger_perfil before insert or update on public.profiles
  for each row execute function public.proteger_perfil();

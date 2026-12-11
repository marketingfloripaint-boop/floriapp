-- =====================================================================
-- FLORIAPP · BASE DE DATOS EN SUPABASE
-- Cómo usarlo: en tu proyecto de Supabase abre "SQL Editor", pega todo
-- este archivo y presiona "Run". Se puede ejecutar más de una vez.
-- =====================================================================

-- ---------- Perfiles (clientes, vendedores y administradores) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  telefono text,
  email text,
  rol text not null default 'cliente' check (rol in ('cliente','admin')),
  vendedor_estado text check (vendedor_estado in ('pendiente','verificado','rechazado')),
  vendedor jsonb,
  created_at timestamptz not null default now()
);

-- Nombre de usuario único (se elige después de confirmar el correo o entrar con Gmail/Outlook)
alter table public.profiles add column if not exists usuario text;
create unique index if not exists profiles_usuario_unico on public.profiles (lower(usuario));
do $$ begin
  alter table public.profiles add constraint usuario_formato check (usuario ~ '^[a-z0-9._]{3,20}$');
exception when duplicate_object then null; end $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and rol = 'admin');
$$;

-- Nadie puede ponerse "admin" ni aprobarse como vendedor por su cuenta,
-- y el nombre "Floripaint" queda reservado para el perfil oficial.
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

-- Permite a la app saber si un nombre de usuario está libre sin ver los perfiles de otros
create or replace function public.usuario_disponible(u text) returns boolean
language sql stable security definer set search_path = public as $$
  select u ~ '^[a-z0-9._]{3,20}$'
    and regexp_replace(lower(u), '[^a-z0-9]', '', 'g') not like '%floripaint%'
    and not exists (select 1 from public.profiles where lower(usuario) = lower(u) and id is distinct from auth.uid());
$$;
grant execute on function public.usuario_disponible(text) to anon, authenticated;

alter table public.profiles enable row level security;
drop policy if exists "perfil propio o admin" on public.profiles;
create policy "perfil propio o admin" on public.profiles for select
  using (id = auth.uid() or public.is_admin() or vendedor_estado = 'verificado');
drop policy if exists "crear mi perfil" on public.profiles;
create policy "crear mi perfil" on public.profiles for insert with check (id = auth.uid());
drop policy if exists "editar mi perfil" on public.profiles;
create policy "editar mi perfil" on public.profiles for update
  using (id = auth.uid() or public.is_admin());

-- ---------- Compras (para los niveles) ----------
create table if not exists public.compras (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  factura text not null,
  monto numeric(12,2) not null check (monto > 0),
  ok boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.compras enable row level security;
drop policy if exists "ver compras" on public.compras;
create policy "ver compras" on public.compras for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "registrar compra" on public.compras;
create policy "registrar compra" on public.compras for insert
  with check ((user_id = auth.uid() and ok = false) or public.is_admin());
drop policy if exists "validar compra" on public.compras;
create policy "validar compra" on public.compras for update using (public.is_admin());
drop policy if exists "borrar compra" on public.compras;
create policy "borrar compra" on public.compras for delete using (public.is_admin());

-- ---------- Mensajería ----------
-- oficial = true  → conversación con el perfil oficial Floripaint (la atienden los admins)
-- oficial = false → conversación entre el usuario a y el usuario b (ej. cliente y vendedor)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references public.profiles(id) on delete cascade,
  b uuid references public.profiles(id) on delete cascade,
  oficial boolean not null default false,
  a_nombre text, b_nombre text,
  updated_at timestamptz not null default now(),
  check ((oficial and b is null) or (not oficial and b is not null))
);
create unique index if not exists conv_unica on public.conversations (a, coalesce(b, '00000000-0000-0000-0000-000000000000'::uuid), oficial);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  from_id uuid not null references public.profiles(id) on delete cascade,
  from_oficial boolean not null default false,
  text text not null check (length(text) between 1 and 4000),
  created_at timestamptz not null default now()
);

create or replace function public.es_miembro(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.conversations x where x.id = c and
    (x.a = auth.uid() or x.b = auth.uid() or (x.oficial and public.is_admin())));
$$;

alter table public.conversations enable row level security;
drop policy if exists "ver mis conversaciones" on public.conversations;
create policy "ver mis conversaciones" on public.conversations for select using (public.es_miembro(id));
drop policy if exists "iniciar conversacion" on public.conversations;
create policy "iniciar conversacion" on public.conversations for insert with check (a = auth.uid());
drop policy if exists "actualizar conversacion" on public.conversations;
create policy "actualizar conversacion" on public.conversations for update using (public.es_miembro(id));

alter table public.messages enable row level security;
drop policy if exists "leer mensajes" on public.messages;
create policy "leer mensajes" on public.messages for select using (public.es_miembro(conversation_id));
drop policy if exists "enviar mensaje" on public.messages;
create policy "enviar mensaje" on public.messages for insert
  with check (from_id = auth.uid() and public.es_miembro(conversation_id) and (not from_oficial or public.is_admin()));

-- ---------- Pedidos mayoristas ----------
create table if not exists public.pedidos (
  id bigint generated always as identity primary key,
  user_id uuid default auth.uid(),
  datos jsonb not null,
  total numeric(12,2),
  estado text not null default 'nuevo',
  created_at timestamptz not null default now()
);
alter table public.pedidos enable row level security;
drop policy if exists "enviar pedido" on public.pedidos;
create policy "enviar pedido" on public.pedidos for insert with check (estado = 'nuevo');
drop policy if exists "ver pedidos" on public.pedidos;
create policy "ver pedidos" on public.pedidos for select using (public.is_admin() or user_id = auth.uid());
drop policy if exists "atender pedido" on public.pedidos;
create policy "atender pedido" on public.pedidos for update using (public.is_admin());

-- ---------- Medición (UTM + eventos) ----------
create table if not exists public.eventos (
  id bigint generated always as identity primary key,
  name text not null, source text, medium text, campaign text, content text,
  extra jsonb, created_at timestamptz not null default now()
);
alter table public.eventos enable row level security;
drop policy if exists "registrar evento" on public.eventos;
create policy "registrar evento" on public.eventos for insert with check (true);
drop policy if exists "ver eventos" on public.eventos;
create policy "ver eventos" on public.eventos for select using (public.is_admin());

-- ---------- Asistente: preguntas sin respuesta ----------
create table if not exists public.asistente_pendientes (
  q text primary key, veces int not null default 1, created_at timestamptz not null default now()
);
alter table public.asistente_pendientes enable row level security;
drop policy if exists "admin pendientes" on public.asistente_pendientes;
create policy "admin pendientes" on public.asistente_pendientes for all using (public.is_admin());
create or replace function public.anotar_pregunta(pregunta text) returns void
language sql security definer set search_path = public as $$
  insert into public.asistente_pendientes (q) values (left(pregunta, 300))
  on conflict (q) do update set veces = asistente_pendientes.veces + 1;
$$;
grant execute on function public.anotar_pregunta(text) to anon, authenticated;

-- ---------- Contenido de la app (sedes, productos, colores…) ----------
-- Lo que Floripaint edita en el Panel lo ven todos los clientes al instante.
create table if not exists public.contenido (
  id int primary key default 1 check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.contenido enable row level security;
drop policy if exists "leer contenido" on public.contenido;
create policy "leer contenido" on public.contenido for select using (true);
drop policy if exists "editar contenido" on public.contenido;
create policy "editar contenido" on public.contenido for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Archivos ----------
-- documentos: cédulas y selfies de vendedores (PRIVADO: solo el dueño y los admins)
-- fotos: fotos de las sedes (públicas)
insert into storage.buckets (id, name, public) values ('documentos', 'documentos', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true) on conflict (id) do nothing;

drop policy if exists "subir mis documentos" on storage.objects;
create policy "subir mis documentos" on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "ver documentos" on storage.objects;
create policy "ver documentos" on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
drop policy if exists "admin sube fotos" on storage.objects;
create policy "admin sube fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and public.is_admin());

-- ---------- Permisos de acceso (las reglas de arriba deciden qué filas ve cada quien) ----------
grant usage on schema public to anon, authenticated;
grant select on public.contenido to anon, authenticated;
grant insert on public.pedidos, public.eventos to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.compras, public.conversations,
  public.messages, public.pedidos, public.eventos, public.asistente_pendientes, public.contenido to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- ---------- Mensajes en tiempo real ----------
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;

-- =====================================================================
-- DESPUÉS DE EJECUTAR: crea tu cuenta de Floripaint desde la app
-- (Perfil > Crear cuenta, con un nombre como "Equipo Ventas") y luego
-- conviértela en administradora ejecutando, con TU correo:
--
--   update public.profiles set rol = 'admin'
--   where email = 'tu-correo@ejemplo.com';
-- =====================================================================

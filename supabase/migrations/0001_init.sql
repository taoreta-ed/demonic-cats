-- demonic-cats: esquema inicial.
-- Ejecútalo una vez en Supabase → SQL Editor (o con `supabase db push`).
--
-- Modelo de seguridad:
--   * Cualquiera puede crear cuenta, pero nace con approved = false.
--   * Solo el administrador activa `approved` (desde el panel o con SQL; ver README).
--   * Sin aprobación no se puede leer ni escribir nada de gatos ni fotos: la app usa
--     el "modo invitado" y guarda los gatos solo en el navegador de esa persona.

-- ---------------------------------------------------------------------------
-- Perfiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 40),
  training_consent boolean not null default false,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Los usuarios solo pueden cambiar su nombre y su consentimiento, nunca `approved`.
revoke update on public.profiles from authenticated, anon;
grant update (display_name, training_consent) on public.profiles to authenticated;

-- Los proyectos nuevos de Supabase no exponen las tablas a la API: hay que conceder cada permiso.
-- Qué filas ve cada persona lo deciden las políticas de abajo.
grant select on public.profiles to authenticated;

-- ¿El usuario actual está aprobado? security definer evita recursión con las políticas de profiles.
create function public.is_approved()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select approved from public.profiles where id = (select auth.uid())), false)
$$;

revoke execute on function public.is_approved() from public, anon;
grant execute on function public.is_approved() to authenticated;

create policy "ver mi perfil y, si estoy aprobado, el de los demás aprobados"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (approved and (select public.is_approved())));

create policy "editar mi perfil"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Crear el perfil automáticamente al registrarse.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Gatos
-- ---------------------------------------------------------------------------
create table public.cats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  coat_type text not null check (coat_type in
    ('gris', 'naranja', 'blanco', 'negro', 'atigrado', 'tricolor', 'carey', 'esmoquin', 'siames')),
  -- Lo que sugirió la heurística/modelo. Junto con coat_type forma el dataset para entrenar.
  coat_guess text check (coat_guess in
    ('gris', 'naranja', 'blanco', 'negro', 'atigrado', 'tricolor', 'carey', 'esmoquin', 'siames')),
  confidence real not null check (confidence between 0 and 1),
  bbox jsonb,
  photo_path text not null,
  thumb_path text not null,
  created_at timestamptz not null default now()
);

create index cats_user_created_idx on public.cats (user_id, created_at desc);
create index cats_created_idx on public.cats (created_at desc);

alter table public.cats enable row level security;

grant select, insert, update, delete on public.cats to authenticated;

create policy "los aprobados ven los gatos de todos"
  on public.cats for select to authenticated
  using ((select public.is_approved()));

create policy "los aprobados guardan sus gatos"
  on public.cats for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_approved()));

create policy "editar mis gatos"
  on public.cats for update to authenticated
  using (user_id = (select auth.uid()) and (select public.is_approved()))
  with check (user_id = (select auth.uid()));

create policy "borrar mis gatos"
  on public.cats for delete to authenticated
  using (user_id = (select auth.uid()) and (select public.is_approved()));

-- ---------------------------------------------------------------------------
-- Fotos (Storage)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cat-photos', 'cat-photos', false, 2097152, array['image/webp', 'image/jpeg']);

create policy "los aprobados ven las fotos"
  on storage.objects for select to authenticated
  using (bucket_id = 'cat-photos' and (select public.is_approved()));

create policy "los aprobados suben fotos a su carpeta"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'cat-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_approved())
  );

create policy "borrar mis fotos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'cat-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

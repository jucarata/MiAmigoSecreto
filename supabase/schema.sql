-- MySecretFriend: esquema para Supabase
-- Pegar completo en Supabase > SQL Editor > Run.
-- Requiere activar Authentication > Sign In / Providers > "Allow anonymous sign-ins".

create extension if not exists pgcrypto;

-- ───────────── Tablas ─────────────
create table if not exists public.games (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 80),
  creator_id uuid not null,
  drawn      boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.participants (
  id       uuid primary key default gen_random_uuid(),
  game_id  uuid not null references public.games(id) on delete cascade,
  name     text not null check (char_length(name) between 1 and 60),
  user_id  uuid,                       -- quien reclamó este nombre
  unique (game_id, user_id)            -- una persona = un nombre por juego
);

create table if not exists public.members (
  game_id uuid not null references public.games(id) on delete cascade,
  user_id uuid not null,
  primary key (game_id, user_id)
);

-- Asignaciones: nadie las puede leer directamente (RLS sin políticas).
create table if not exists public.assignments (
  game_id     uuid not null references public.games(id) on delete cascade,
  giver_id    uuid not null references public.participants(id) on delete cascade,
  receiver_id uuid not null references public.participants(id) on delete cascade,
  primary key (game_id, giver_id),
  unique (game_id, receiver_id)
);

alter table public.games        enable row level security;
alter table public.participants enable row level security;
alter table public.members      enable row level security;
alter table public.assignments  enable row level security;

-- ───────────── Lectura (solo miembros) ─────────────
create or replace function public.is_member(p_game uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from members where game_id = p_game and user_id = auth.uid());
$$;

drop policy if exists games_select on public.games;
create policy games_select on public.games for select to authenticated
  using (public.is_member(id));

drop policy if exists participants_select on public.participants;
create policy participants_select on public.participants for select to authenticated
  using (public.is_member(game_id));

drop policy if exists members_select on public.members;
create policy members_select on public.members for select to authenticated
  using (user_id = auth.uid());

-- ───────────── Funciones (toda escritura pasa por aquí) ─────────────

-- Crea un juego con sus participantes; el creador queda como miembro.
create or replace function public.create_game(p_name text, p_names text[])
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_game uuid;
  v_n text;
  v_count int := 0;
begin
  if auth.uid() is null then raise exception 'No autenticado'; end if;
  insert into games (name, creator_id) values (trim(p_name), auth.uid()) returning id into v_game;
  foreach v_n in array p_names loop
    if char_length(trim(v_n)) > 0 then
      insert into participants (game_id, name) values (v_game, trim(v_n));
      v_count := v_count + 1;
    end if;
  end loop;
  if v_count < 2 then raise exception 'Se necesitan al menos 2 participantes'; end if;
  insert into members (game_id, user_id) values (v_game, auth.uid());
  return v_game;
end $$;

-- Unirse a un juego con el link.
create or replace function public.join_game(p_game uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from games where id = p_game) then return false; end if;
  insert into members (game_id, user_id) values (p_game, auth.uid()) on conflict do nothing;
  return true;
end $$;

-- "Yo soy…": reclamar un nombre (solo una vez, y solo si está libre).
create or replace function public.claim_participant(p_participant uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_game uuid;
begin
  select game_id into v_game from participants where id = p_participant;
  if v_game is null or not is_member(v_game) then raise exception 'Juego no encontrado'; end if;
  if exists (select 1 from participants where game_id = v_game and user_id = auth.uid()) then
    raise exception 'Ya elegiste tu nombre en este juego';
  end if;
  update participants set user_id = auth.uid()
   where id = p_participant and user_id is null;
  if not found then raise exception 'Ese nombre ya fue elegido por otra persona'; end if;
end $$;

-- Solo el creador. Si ya había sorteo, cambiar la lista lo borra (hay que volver a sortear).
create or replace function public.add_participant(p_game uuid, p_name text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from games where id = p_game and creator_id = auth.uid()) then
    raise exception 'No permitido';
  end if;
  insert into participants (game_id, name) values (p_game, trim(p_name));
  delete from assignments where game_id = p_game;
  update games set drawn = false where id = p_game;
end $$;

create or replace function public.remove_participant(p_participant uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_game uuid;
begin
  select game_id into v_game from participants where id = p_participant;
  if not exists (select 1 from games where id = v_game and creator_id = auth.uid()) then
    raise exception 'No permitido';
  end if;
  delete from participants where id = p_participant;
  delete from assignments where game_id = v_game;
  update games set drawn = false where id = v_game;
end $$;

-- Sorteo: un solo ciclo aleatorio (A→B→C→…→A). Nadie se toca a sí mismo y
-- nadie se repite como receptor. Solo el creador. Se puede rehacer: borra el sorteo anterior.
create or replace function public.draw_game(p_game uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_ids uuid[];
  v_n int;
  i int;
begin
  if not exists (select 1 from games where id = p_game and creator_id = auth.uid()) then
    raise exception 'No permitido';
  end if;
  select array_agg(id order by random()) into v_ids from participants where game_id = p_game;
  v_n := coalesce(array_length(v_ids, 1), 0);
  if v_n < 2 then raise exception 'Se necesitan al menos 2 participantes'; end if;
  delete from assignments where game_id = p_game;
  for i in 1..v_n loop
    insert into assignments (game_id, giver_id, receiver_id)
    values (p_game, v_ids[i], v_ids[(i % v_n) + 1]);
  end loop;
  update games set drawn = true where id = p_game;
end $$;

-- Mi amigo secreto (solo devuelve el nombre del mío).
create or replace function public.get_my_secret_friend(p_game uuid)
returns text language sql security definer stable set search_path = public as $$
  select r.name
    from participants me
    join assignments a on a.giver_id = me.id and a.game_id = me.game_id
    join participants r on r.id = a.receiver_id
   where me.game_id = p_game and me.user_id = auth.uid();
$$;

-- ───────────── Permisos ─────────────
revoke all on all functions in schema public from public, anon;
grant execute on function
  public.is_member(uuid), public.create_game(text, text[]), public.join_game(uuid),
  public.claim_participant(uuid), public.add_participant(uuid, text),
  public.remove_participant(uuid), public.draw_game(uuid), public.get_my_secret_friend(uuid)
  to authenticated;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.games, public.participants, public.members to authenticated;

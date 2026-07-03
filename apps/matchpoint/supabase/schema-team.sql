-- ═══════════════════════════════════════════════════════════════════════════
--  MatchPoint — Team Management schema (SpielerPlus-style)
--  Run AFTER schema.sql.
--
--  Adds: squad management, token-based availability (no player login),
--        lineups/formation, match statistics, and a team chat.
--
--  Design: players do NOT have auth accounts. They answer availability and
--  read team info through an unguessable per-player token link. Those flows
--  go through SECURITY DEFINER RPCs so RLS stays locked down.
-- ═══════════════════════════════════════════════════════════════════════════

do $$ begin
  create type player_position   as enum ('TW', 'ABW', 'MF', 'ST');
  create type availability_answer as enum ('dabei', 'nicht_dabei', 'vielleicht', 'offen');
  create type formation_type     as enum ('4-4-2', '4-3-3', '3-5-2', '5-3-2', '4-2-3-1', '3-4-3');
  create type event_type         as enum ('goal', 'assist', 'yellow', 'red', 'own_goal');
exception when duplicate_object then null; end $$;

-- add score/report columns to matches (idempotent)
alter table public.matches add column if not exists home_score smallint;
alter table public.matches add column if not exists away_score smallint;

-- ─────────────────────────────────────────────────────────────
--  PLAYERS  (Kader)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.players (
  id             uuid primary key default gen_random_uuid(),
  team_id        uuid not null references public.teams (id) on delete cascade,
  coach_id       uuid not null references public.profiles (id) on delete cascade,
  first_name     text not null,
  last_name      text not null,
  number         smallint,
  position       player_position,
  birth_year     smallint,
  phone          text,
  parent_contact text,
  avatar_url     text,
  active         boolean not null default true,
  created_at     timestamptz not null default now()
);
create index if not exists idx_players_team on public.players (team_id, active);

-- ─────────────────────────────────────────────────────────────
--  PLAYER AVAILABILITY REQUESTS  (Spielerabfrage + Spielinfos)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.player_availability_requests (
  id             uuid primary key default gen_random_uuid(),
  match_id       uuid not null references public.matches (id) on delete cascade,
  team_id        uuid not null references public.teams (id) on delete cascade,
  created_by     uuid not null references public.profiles (id) on delete cascade,
  message        text,
  meeting_point  text,
  meeting_time   time,
  kit_color      text,
  bring_along    text,
  cabin_info     text,
  created_at     timestamptz not null default now()
);
create index if not exists idx_par_match on public.player_availability_requests (match_id);

-- ─────────────────────────────────────────────────────────────
--  PLAYER AVAILABILITY ANSWERS  (per player, token-addressable)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.player_availability_answers (
  id           uuid primary key default gen_random_uuid(),
  request_id   uuid not null references public.player_availability_requests (id) on delete cascade,
  player_id    uuid not null references public.players (id) on delete cascade,
  token        text not null unique default encode(gen_random_bytes(16), 'hex'),
  status       availability_answer not null default 'offen',
  comment      text,
  answered_at  timestamptz,
  created_at   timestamptz not null default now(),
  unique (request_id, player_id)
);
create index if not exists idx_paa_request on public.player_availability_answers (request_id);
create index if not exists idx_paa_token   on public.player_availability_answers (token);

-- ─────────────────────────────────────────────────────────────
--  MATCH LINEUPS  (Aufstellung)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.match_lineups (
  id          uuid primary key default gen_random_uuid(),
  match_id    uuid not null references public.matches (id) on delete cascade,
  team_id     uuid not null references public.teams (id) on delete cascade,
  formation   formation_type not null default '4-4-2',
  starters    uuid[] not null default '{}',   -- player ids
  substitutes uuid[] not null default '{}',
  created_by  uuid references public.profiles (id) on delete set null,
  updated_at  timestamptz not null default now(),
  unique (match_id, team_id)
);

-- ─────────────────────────────────────────────────────────────
--  MATCH EVENTS  (Tore, Vorlagen, Karten)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.match_events (
  id         uuid primary key default gen_random_uuid(),
  match_id   uuid not null references public.matches (id) on delete cascade,
  team_id    uuid not null references public.teams (id) on delete cascade,
  player_id  uuid references public.players (id) on delete set null,
  type       event_type not null,
  minute     smallint,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_events_match  on public.match_events (match_id);
create index if not exists idx_events_player on public.match_events (player_id);

-- ─────────────────────────────────────────────────────────────
--  TEAM MESSAGES  (Teamchat — one thread per match)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.team_messages (
  id         uuid primary key default gen_random_uuid(),
  match_id   uuid not null references public.matches (id) on delete cascade,
  team_id    uuid not null references public.teams (id) on delete cascade,
  sender_id  uuid references public.profiles (id) on delete set null, -- coach
  player_id  uuid references public.players (id) on delete set null,  -- player reply (via token)
  sender_name text not null,
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists idx_team_messages on public.team_messages (match_id, created_at);

-- ═══════════════════════════════════════════════════════════════════════════
--  PLAYER STATISTICS  (aggregate view)
-- ═══════════════════════════════════════════════════════════════════════════
create or replace view public.player_statistics as
select
  p.id as player_id,
  p.team_id,
  p.first_name,
  p.last_name,
  count(*) filter (where e.type = 'goal')   as goals,
  count(*) filter (where e.type = 'assist') as assists,
  count(*) filter (where e.type = 'yellow') as yellow_cards,
  count(*) filter (where e.type = 'red')    as red_cards,
  count(distinct e.match_id)                as matches_with_events,
  count(distinct a.request_id) filter (where a.status = 'dabei') as confirmed_count,
  count(distinct a.request_id)              as invited_count
from public.players p
left join public.match_events e on e.player_id = p.id
left join public.player_availability_answers a on a.player_id = p.id
group by p.id, p.team_id, p.first_name, p.last_name;

-- ═══════════════════════════════════════════════════════════════════════════
--  RPCs — token-based (no-login) player flows
-- ═══════════════════════════════════════════════════════════════════════════

-- Coach fans out an availability request to selected players (creates answer rows)
create or replace function public.create_availability_answers(
  p_request_id uuid, p_player_ids uuid[]
) returns void
language plpgsql security definer set search_path = public as $$
declare v_pid uuid;
begin
  if not exists (
    select 1 from public.player_availability_requests r
    where r.id = p_request_id and r.created_by = auth.uid()
  ) then raise exception 'Nicht berechtigt'; end if;

  foreach v_pid in array p_player_ids loop
    insert into public.player_availability_answers (request_id, player_id)
    values (p_request_id, v_pid)
    on conflict (request_id, player_id) do nothing;
  end loop;
end; $$;

-- Public: fetch everything a player needs for their token page
create or replace function public.get_availability_by_token(p_token text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  select jsonb_build_object(
    'answer', jsonb_build_object('id', a.id, 'status', a.status, 'comment', a.comment),
    'player', jsonb_build_object('first_name', pl.first_name, 'last_name', pl.last_name, 'number', pl.number),
    'request', jsonb_build_object(
      'message', r.message, 'meeting_point', r.meeting_point, 'meeting_time', r.meeting_time,
      'kit_color', r.kit_color, 'bring_along', r.bring_along, 'cabin_info', r.cabin_info
    ),
    'match', jsonb_build_object('match_date', m.match_date, 'kickoff_time', m.kickoff_time, 'address', m.address),
    'team', t.name
  ) into v
  from public.player_availability_answers a
  join public.players pl on pl.id = a.player_id
  join public.player_availability_requests r on r.id = a.request_id
  join public.matches m on m.id = r.match_id
  join public.teams t on t.id = r.team_id
  where a.token = p_token;

  if v is null then raise exception 'Ungültiger Link'; end if;
  return v;
end; $$;

-- Public: player submits their answer via token
create or replace function public.submit_availability(
  p_token text, p_status availability_answer, p_comment text default null
) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.player_availability_answers
     set status = p_status, comment = p_comment, answered_at = now()
   where token = p_token;
  if not found then raise exception 'Ungültiger Link'; end if;
end; $$;

-- Public: player posts a team-chat reply via token
create or replace function public.post_team_message_by_token(p_token text, p_body text)
returns void
language plpgsql security definer set search_path = public as $$
declare v_req record;
begin
  select r.match_id, r.team_id, pl.id as player_id, pl.first_name || ' ' || pl.last_name as name
    into v_req
  from public.player_availability_answers a
  join public.players pl on pl.id = a.player_id
  join public.player_availability_requests r on r.id = a.request_id
  where a.token = p_token;
  if not found then raise exception 'Ungültiger Link'; end if;

  insert into public.team_messages (match_id, team_id, player_id, sender_name, body)
  values (v_req.match_id, v_req.team_id, v_req.player_id, v_req.name, p_body);
end; $$;

-- ═══════════════════════════════════════════════════════════════════════════
--  ROW LEVEL SECURITY  (coach-owned; players use RPCs above)
-- ═══════════════════════════════════════════════════════════════════════════
alter table public.players                        enable row level security;
alter table public.player_availability_requests   enable row level security;
alter table public.player_availability_answers    enable row level security;
alter table public.match_lineups                  enable row level security;
alter table public.match_events                   enable row level security;
alter table public.team_messages                  enable row level security;

-- players: a coach manages their own squad
create policy "players_all" on public.players for all to authenticated
  using (coach_id = auth.uid()) with check (coach_id = auth.uid());

-- availability requests: coach who created / owns the match
create policy "par_read" on public.player_availability_requests for select to authenticated
  using (created_by = auth.uid());
create policy "par_write" on public.player_availability_requests for insert to authenticated
  with check (created_by = auth.uid());

-- availability answers: coach reads answers for their own requests
create policy "paa_read" on public.player_availability_answers for select to authenticated
  using (exists (select 1 from public.player_availability_requests r
                  where r.id = request_id and r.created_by = auth.uid()));

-- lineups: coach for their team
create policy "lineups_all" on public.match_lineups for all to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());

-- events: coach who owns the match side
create policy "events_read" on public.match_events for select to authenticated
  using (exists (select 1 from public.matches m
                  where m.id = match_id and auth.uid() in (m.home_coach_id, m.away_coach_id)));
create policy "events_write" on public.match_events for insert to authenticated
  with check (created_by = auth.uid());
create policy "events_delete" on public.match_events for delete to authenticated
  using (created_by = auth.uid());

-- team messages: coaches of the match read; coach inserts (player insert via RPC)
create policy "team_msg_read" on public.team_messages for select to authenticated
  using (exists (select 1 from public.matches m
                  where m.id = match_id and auth.uid() in (m.home_coach_id, m.away_coach_id)));
create policy "team_msg_insert" on public.team_messages for insert to authenticated
  with check (sender_id = auth.uid());

-- realtime
do $$ begin
  alter publication supabase_realtime add table public.team_messages;
  alter publication supabase_realtime add table public.player_availability_answers;
exception when duplicate_object then null; end $$;

-- ═══════════════════════════════════════════════════════════════════════════
--  MatchPoint — Database Schema
--  PostgreSQL / Supabase
--
--  Run order:
--    1. schema.sql   (this file — extensions, enums, tables, indexes, RLS, RPC)
--    2. seed.sql     (demo clubs, teams, tournaments)
--
--  Design notes:
--    • Row Level Security is enabled on every table.
--    • The confirm-opponent flow is handled atomically by confirm_application()
--      (SECURITY DEFINER) so there can NEVER be a double booking.
--    • Notifications are emitted by SECURITY DEFINER trigger functions.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";      -- gen_random_uuid()

-- ─────────────────────────────────────────────────────────────
--  ENUMS
-- ─────────────────────────────────────────────────────────────
do $$ begin
  create type surface_type          as enum ('rasen', 'kunstrasen', 'halle');
  create type home_away             as enum ('heim', 'auswaerts', 'egal');
  create type request_status        as enum ('offen', 'bestaetigt', 'geschlossen');
  create type application_status    as enum ('pending', 'accepted', 'rejected', 'withdrawn');
  create type match_status          as enum ('bestaetigt', 'abgesagt', 'gespielt');
  create type notification_type     as enum (
    'new_opponent', 'new_application', 'match_confirmed',
    'match_cancelled', 'message_received', 'rating_received', 'tournament'
  );
  create type subscription_tier     as enum ('free', 'premium');
  create type subscription_status   as enum ('active', 'cancelled', 'past_due', 'trialing');
  create type tournament_reg_status as enum ('registered', 'waitlisted', 'cancelled');
exception when duplicate_object then null; end $$;

-- ─────────────────────────────────────────────────────────────
--  CLUBS
-- ─────────────────────────────────────────────────────────────
create table if not exists public.clubs (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  logo_url     text,
  description  text,
  city         text,
  plz          text,
  bundesland   text,
  country      text default 'Deutschland',
  lat          double precision,
  lng          double precision,
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index if not exists idx_clubs_plz        on public.clubs (plz);
create index if not exists idx_clubs_bundesland  on public.clubs (bundesland);

-- ─────────────────────────────────────────────────────────────
--  TEAMS  (a club can field several teams / Jahrgänge)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.teams (
  id              uuid primary key default gen_random_uuid(),
  club_id         uuid not null references public.clubs (id) on delete cascade,
  name            text not null,
  jahrgang        text not null,                 -- e.g. "2012", "Herren", "A-Jugend"
  liga            text,
  leistungsniveau text,                          -- e.g. "Kreisliga", "Bezirksliga"
  home_stadium    text,
  surfaces        surface_type[] default '{}',   -- available pitch types
  created_by      uuid references auth.users (id) on delete set null,
  created_at      timestamptz not null default now()
);
create index if not exists idx_teams_club      on public.teams (club_id);
create index if not exists idx_teams_jahrgang  on public.teams (jahrgang);
create index if not exists idx_teams_liga      on public.teams (liga);

-- ─────────────────────────────────────────────────────────────
--  PROFILES  (one per auth user — a coach / Trainer)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  name         text not null default '',
  avatar_url   text,
  phone        text,
  email        text,
  club_id      uuid references public.clubs (id) on delete set null,
  team_id      uuid references public.teams (id) on delete set null,
  region       text,
  plz          text,
  bundesland   text,
  country      text default 'Deutschland',
  onboarded    boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists idx_profiles_club on public.profiles (club_id);

-- ─────────────────────────────────────────────────────────────
--  MATCH REQUESTS  (Gesuche)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.match_requests (
  id              uuid primary key default gen_random_uuid(),
  created_by      uuid not null references public.profiles (id) on delete cascade,
  team_id         uuid references public.teams (id) on delete set null,
  club_id         uuid references public.clubs (id) on delete set null,
  match_date      date not null,
  kickoff_time    time,
  jahrgang        text not null,
  liga            text,
  leistungsniveau text,
  home_away       home_away not null default 'egal',
  surface         surface_type,
  address         text,
  plz             text,
  bundesland      text,
  radius_km       integer not null default 30 check (radius_km between 1 and 300),
  lat             double precision,
  lng             double precision,
  description     text,
  status          request_status not null default 'offen',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists idx_requests_status    on public.match_requests (status);
create index if not exists idx_requests_date      on public.match_requests (match_date);
create index if not exists idx_requests_jahrgang  on public.match_requests (jahrgang);
create index if not exists idx_requests_owner     on public.match_requests (created_by);

-- ─────────────────────────────────────────────────────────────
--  APPLICATIONS  (Interessenten — "Interesse senden")
-- ─────────────────────────────────────────────────────────────
create table if not exists public.applications (
  id                uuid primary key default gen_random_uuid(),
  request_id        uuid not null references public.match_requests (id) on delete cascade,
  applicant_id      uuid not null references public.profiles (id) on delete cascade,
  applicant_team_id uuid references public.teams (id) on delete set null,
  applicant_club_id uuid references public.clubs (id) on delete set null,
  message           text,
  status            application_status not null default 'pending',
  created_at        timestamptz not null default now(),
  unique (request_id, applicant_id)   -- one interest per coach per request
);
create index if not exists idx_apps_request   on public.applications (request_id);
create index if not exists idx_apps_applicant on public.applications (applicant_id);
create index if not exists idx_apps_status    on public.applications (status);

-- ─────────────────────────────────────────────────────────────
--  MATCHES  (bestätigte Spiele)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.matches (
  id               uuid primary key default gen_random_uuid(),
  request_id       uuid unique references public.match_requests (id) on delete set null,
  home_team_id     uuid references public.teams (id) on delete set null,
  away_team_id     uuid references public.teams (id) on delete set null,
  home_coach_id    uuid not null references public.profiles (id) on delete cascade,
  away_coach_id    uuid not null references public.profiles (id) on delete cascade,
  match_date       date not null,
  kickoff_time     time,
  address          text,
  lat              double precision,
  lng              double precision,
  surface          surface_type,
  status           match_status not null default 'bestaetigt',
  cancelled_by     uuid references public.profiles (id) on delete set null,
  cancelled_reason text,
  created_at       timestamptz not null default now()
);
create index if not exists idx_matches_home  on public.matches (home_coach_id);
create index if not exists idx_matches_away  on public.matches (away_coach_id);
create index if not exists idx_matches_date  on public.matches (match_date);

-- ─────────────────────────────────────────────────────────────
--  MESSAGES  (1:1 chat, one thread per match)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  match_id   uuid not null references public.matches (id) on delete cascade,
  sender_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_messages_match on public.messages (match_id, created_at);

-- ─────────────────────────────────────────────────────────────
--  NOTIFICATIONS  (in-app + push)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  type       notification_type not null,
  title      text not null,
  body       text,
  data       jsonb not null default '{}',
  read       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_user on public.notifications (user_id, read, created_at desc);

-- ─────────────────────────────────────────────────────────────
--  RATINGS  (nach dem Spiel)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.ratings (
  id             uuid primary key default gen_random_uuid(),
  match_id       uuid not null references public.matches (id) on delete cascade,
  rater_id       uuid not null references public.profiles (id) on delete cascade,
  rated_club_id  uuid not null references public.clubs (id) on delete cascade,
  fairness       smallint not null check (fairness       between 1 and 5),
  communication  smallint not null check (communication  between 1 and 5),
  punctuality    smallint not null check (punctuality    between 1 and 5),
  pitch_quality  smallint not null check (pitch_quality  between 1 and 5),
  comment        text,
  created_at     timestamptz not null default now(),
  unique (match_id, rater_id)
);
create index if not exists idx_ratings_club on public.ratings (rated_club_id);

-- ─────────────────────────────────────────────────────────────
--  TOURNAMENTS
-- ─────────────────────────────────────────────────────────────
create table if not exists public.tournaments (
  id              uuid primary key default gen_random_uuid(),
  club_id         uuid not null references public.clubs (id) on delete cascade,
  created_by      uuid not null references public.profiles (id) on delete cascade,
  title           text not null,
  tournament_date date not null,
  location        text,
  address         text,
  entry_fee       numeric(8,2) default 0,
  jahrgaenge      text[] default '{}',
  max_teams       integer not null default 8 check (max_teams between 2 and 128),
  description     text,
  created_at      timestamptz not null default now()
);
create index if not exists idx_tournaments_date on public.tournaments (tournament_date);

-- ─────────────────────────────────────────────────────────────
--  TOURNAMENT REGISTRATIONS  (+ Warteliste)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.tournament_registrations (
  id            uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments (id) on delete cascade,
  team_id       uuid references public.teams (id) on delete set null,
  club_id       uuid references public.clubs (id) on delete set null,
  coach_id      uuid not null references public.profiles (id) on delete cascade,
  status        tournament_reg_status not null default 'registered',
  created_at    timestamptz not null default now(),
  unique (tournament_id, team_id)
);
create index if not exists idx_treg_tournament on public.tournament_registrations (tournament_id);

-- ─────────────────────────────────────────────────────────────
--  SUBSCRIPTIONS  (Free / Premium — Stripe prepared)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.subscriptions (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null unique references public.profiles (id) on delete cascade,
  tier                   subscription_tier   not null default 'free',
  status                 subscription_status not null default 'active',
  stripe_customer_id     text,
  stripe_subscription_id text,
  current_period_end     timestamptz,
  created_at             timestamptz not null default now()
);

-- ═══════════════════════════════════════════════════════════════════════════
--  HELPER FUNCTIONS
-- ═══════════════════════════════════════════════════════════════════════════

-- Haversine distance in km (used by matching queries)
create or replace function public.distance_km(
  lat1 double precision, lng1 double precision,
  lat2 double precision, lng2 double precision
) returns double precision language sql immutable as $$
  select 6371 * 2 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) *
    power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

-- keep updated_at fresh
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at := now(); return new; end; $$;

drop trigger if exists trg_profiles_touch on public.profiles;
create trigger trg_profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_requests_touch on public.match_requests;
create trigger trg_requests_touch before update on public.match_requests
  for each row execute function public.touch_updated_at();

-- ─────────────────────────────────────────────────────────────
--  Auto-create a profile row when a user signs up
-- ─────────────────────────────────────────────────────────────
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    new.email
  )
  on conflict (id) do nothing;

  insert into public.subscriptions (user_id, tier, status)
  values (new.id, 'free', 'active')
  on conflict (user_id) do nothing;

  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─────────────────────────────────────────────────────────────
--  Notify request owner when a new application arrives
-- ─────────────────────────────────────────────────────────────
create or replace function public.on_application_created() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_owner    uuid;
  v_applicant text;
begin
  select mr.created_by into v_owner
    from public.match_requests mr where mr.id = new.request_id;

  select p.name into v_applicant
    from public.profiles p where p.id = new.applicant_id;

  if v_owner is not null then
    insert into public.notifications (user_id, type, title, body, data)
    values (
      v_owner, 'new_application',
      'Neuer Interessent',
      coalesce(v_applicant, 'Ein Trainer') || ' hat Interesse an deinem Gesuch.',
      jsonb_build_object('request_id', new.request_id, 'application_id', new.id)
    );
  end if;
  return new;
end; $$;

drop trigger if exists trg_application_created on public.applications;
create trigger trg_application_created
  after insert on public.applications
  for each row execute function public.on_application_created();

-- ═══════════════════════════════════════════════════════════════════════════
--  ⭐ THE CRITICAL FLOW — confirm_application()
--
--  Called by the request owner with the winning application id.
--  Atomically:
--    1. verifies the caller owns the request and it is still 'offen'
--    2. marks the chosen application 'accepted'
--    3. marks EVERY other application on the request 'rejected'
--    4. sets the request 'bestaetigt'
--    5. creates the match row (home/away resolved from the request)
--    6. emits notifications to winner (confirmed) + losers (opponent found)
--
--  Runs in a single transaction with a row lock → no double bookings, ever.
-- ═══════════════════════════════════════════════════════════════════════════
create or replace function public.confirm_application(p_application_id uuid)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_app      public.applications%rowtype;
  v_req      public.match_requests%rowtype;
  v_match_id uuid;
  v_home_coach uuid;
  v_away_coach uuid;
  v_home_team  uuid;
  v_away_team  uuid;
  v_loser    record;
begin
  -- Lock the application + its request to serialise concurrent confirms
  select * into v_app from public.applications
    where id = p_application_id for update;
  if not found then
    raise exception 'Bewerbung nicht gefunden';
  end if;

  select * into v_req from public.match_requests
    where id = v_app.request_id for update;
  if not found then
    raise exception 'Gesuch nicht gefunden';
  end if;

  -- Authorisation: only the request owner may confirm
  if v_req.created_by <> auth.uid() then
    raise exception 'Nicht berechtigt';
  end if;

  -- Guard: request must still be open
  if v_req.status <> 'offen' then
    raise exception 'Gesuch ist nicht mehr offen';
  end if;

  -- 2. accept the chosen application
  update public.applications set status = 'accepted' where id = v_app.id;

  -- 3. reject all other still-pending applications
  update public.applications
     set status = 'rejected'
   where request_id = v_req.id
     and id <> v_app.id
     and status = 'pending';

  -- 4. close the request
  update public.match_requests set status = 'bestaetigt' where id = v_req.id;

  -- 5. resolve home / away from the request's perspective
  --    home_away is stored from the request owner's point of view.
  if v_req.home_away = 'auswaerts' then
    v_home_coach := v_app.applicant_id; v_home_team := v_app.applicant_team_id;
    v_away_coach := v_req.created_by;    v_away_team := v_req.team_id;
  else
    -- 'heim' or 'egal' → owner plays at home
    v_home_coach := v_req.created_by;    v_home_team := v_req.team_id;
    v_away_coach := v_app.applicant_id;  v_away_team := v_app.applicant_team_id;
  end if;

  insert into public.matches (
    request_id, home_team_id, away_team_id, home_coach_id, away_coach_id,
    match_date, kickoff_time, address, lat, lng, surface, status
  ) values (
    v_req.id, v_home_team, v_away_team, v_home_coach, v_away_coach,
    v_req.match_date, v_req.kickoff_time, v_req.address, v_req.lat, v_req.lng,
    v_req.surface, 'bestaetigt'
  ) returning id into v_match_id;

  -- 6a. notify the winner
  insert into public.notifications (user_id, type, title, body, data)
  values (
    v_app.applicant_id, 'match_confirmed',
    'Spiel bestätigt! ⚽',
    'Dein Testspiel am ' || to_char(v_req.match_date, 'DD.MM.YYYY') || ' wurde bestätigt.',
    jsonb_build_object('match_id', v_match_id, 'request_id', v_req.id)
  );

  -- 6b. notify the losers
  for v_loser in
    select applicant_id from public.applications
     where request_id = v_req.id and id <> v_app.id and status = 'rejected'
  loop
    insert into public.notifications (user_id, type, title, body, data)
    values (
      v_loser.applicant_id, 'match_cancelled',
      'Gegner bereits gefunden',
      'Für dieses Gesuch wurde bereits ein anderer Gegner bestätigt.',
      jsonb_build_object('request_id', v_req.id)
    );
  end loop;

  return v_match_id;
end; $$;

-- ─────────────────────────────────────────────────────────────
--  cancel_match() — either coach cancels; the other is notified
-- ─────────────────────────────────────────────────────────────
create or replace function public.cancel_match(p_match_id uuid, p_reason text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_match public.matches%rowtype;
  v_other uuid;
begin
  select * into v_match from public.matches where id = p_match_id for update;
  if not found then raise exception 'Spiel nicht gefunden'; end if;

  if auth.uid() not in (v_match.home_coach_id, v_match.away_coach_id) then
    raise exception 'Nicht berechtigt';
  end if;
  if v_match.status = 'abgesagt' then
    raise exception 'Spiel ist bereits abgesagt';
  end if;

  update public.matches
     set status = 'abgesagt', cancelled_by = auth.uid(), cancelled_reason = p_reason
   where id = p_match_id;

  update public.match_requests set status = 'geschlossen' where id = v_match.request_id;

  v_other := case when auth.uid() = v_match.home_coach_id
                  then v_match.away_coach_id else v_match.home_coach_id end;

  insert into public.notifications (user_id, type, title, body, data)
  values (
    v_other, 'match_cancelled',
    'Spiel abgesagt',
    'Ein Testspiel wurde abgesagt.' ||
      case when p_reason is not null then ' Grund: ' || p_reason else '' end,
    jsonb_build_object('match_id', p_match_id)
  );
end; $$;

-- ─────────────────────────────────────────────────────────────
--  Notify recipient on a new chat message
-- ─────────────────────────────────────────────────────────────
create or replace function public.on_message_created() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_match public.matches%rowtype;
  v_recipient uuid;
  v_sender text;
begin
  select * into v_match from public.matches where id = new.match_id;
  v_recipient := case when new.sender_id = v_match.home_coach_id
                      then v_match.away_coach_id else v_match.home_coach_id end;
  select name into v_sender from public.profiles where id = new.sender_id;

  insert into public.notifications (user_id, type, title, body, data)
  values (
    v_recipient, 'message_received',
    coalesce(v_sender, 'Neue Nachricht'),
    left(new.body, 120),
    jsonb_build_object('match_id', new.match_id, 'message_id', new.id)
  );
  return new;
end; $$;

drop trigger if exists trg_message_created on public.messages;
create trigger trg_message_created
  after insert on public.messages
  for each row execute function public.on_message_created();

-- ═══════════════════════════════════════════════════════════════════════════
--  ROW LEVEL SECURITY
-- ═══════════════════════════════════════════════════════════════════════════
alter table public.clubs                     enable row level security;
alter table public.teams                     enable row level security;
alter table public.profiles                  enable row level security;
alter table public.match_requests            enable row level security;
alter table public.applications              enable row level security;
alter table public.matches                   enable row level security;
alter table public.messages                  enable row level security;
alter table public.notifications             enable row level security;
alter table public.ratings                   enable row level security;
alter table public.tournaments               enable row level security;
alter table public.tournament_registrations  enable row level security;
alter table public.subscriptions             enable row level security;

-- CLUBS — public read, creator writes
create policy "clubs_read"   on public.clubs for select to authenticated using (true);
create policy "clubs_insert" on public.clubs for insert to authenticated with check (auth.uid() = created_by);
create policy "clubs_update" on public.clubs for update to authenticated using (auth.uid() = created_by);

-- TEAMS — public read, creator writes
create policy "teams_read"   on public.teams for select to authenticated using (true);
create policy "teams_insert" on public.teams for insert to authenticated with check (auth.uid() = created_by);
create policy "teams_update" on public.teams for update to authenticated using (auth.uid() = created_by);

-- PROFILES — public read (cards show coach + club), self writes
create policy "profiles_read"   on public.profiles for select to authenticated using (true);
create policy "profiles_insert" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "profiles_update" on public.profiles for update to authenticated using (auth.uid() = id);

-- MATCH REQUESTS — open requests visible to all; owner sees own always
create policy "requests_read" on public.match_requests for select to authenticated
  using (status = 'offen' or created_by = auth.uid());
create policy "requests_insert" on public.match_requests for insert to authenticated
  with check (auth.uid() = created_by);
create policy "requests_update" on public.match_requests for update to authenticated
  using (auth.uid() = created_by);
create policy "requests_delete" on public.match_requests for delete to authenticated
  using (auth.uid() = created_by);

-- APPLICATIONS — visible to applicant and to the request owner
create policy "apps_read" on public.applications for select to authenticated
  using (
    applicant_id = auth.uid()
    or exists (select 1 from public.match_requests mr
                where mr.id = request_id and mr.created_by = auth.uid())
  );
create policy "apps_insert" on public.applications for insert to authenticated
  with check (
    applicant_id = auth.uid()
    and not exists (select 1 from public.match_requests mr
                     where mr.id = request_id and mr.created_by = auth.uid())
  );
-- applicant may withdraw their own; confirm/reject happens via SECURITY DEFINER RPC
create policy "apps_update" on public.applications for update to authenticated
  using (applicant_id = auth.uid());

-- MATCHES — only the two coaches involved
create policy "matches_read" on public.matches for select to authenticated
  using (home_coach_id = auth.uid() or away_coach_id = auth.uid());

-- MESSAGES — only the two coaches of the match
create policy "messages_read" on public.messages for select to authenticated
  using (exists (select 1 from public.matches m
                  where m.id = match_id
                    and auth.uid() in (m.home_coach_id, m.away_coach_id)));
create policy "messages_insert" on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (select 1 from public.matches m
                 where m.id = match_id
                   and m.status = 'bestaetigt'
                   and auth.uid() in (m.home_coach_id, m.away_coach_id))
  );

-- NOTIFICATIONS — self only (inserts happen via SECURITY DEFINER triggers)
create policy "notifications_read"   on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy "notifications_update" on public.notifications for update to authenticated
  using (user_id = auth.uid());

-- RATINGS — public read (shown on club profile), participant inserts
create policy "ratings_read" on public.ratings for select to authenticated using (true);
create policy "ratings_insert" on public.ratings for insert to authenticated
  with check (
    rater_id = auth.uid()
    and exists (select 1 from public.matches m
                 where m.id = match_id
                   and m.status in ('bestaetigt', 'gespielt')
                   and auth.uid() in (m.home_coach_id, m.away_coach_id))
  );

-- TOURNAMENTS — public read, creator writes
create policy "tournaments_read"   on public.tournaments for select to authenticated using (true);
create policy "tournaments_insert" on public.tournaments for insert to authenticated
  with check (auth.uid() = created_by);
create policy "tournaments_update" on public.tournaments for update to authenticated
  using (auth.uid() = created_by);

-- TOURNAMENT REGISTRATIONS — public read, self writes
create policy "treg_read"   on public.tournament_registrations for select to authenticated using (true);
create policy "treg_insert" on public.tournament_registrations for insert to authenticated
  with check (auth.uid() = coach_id);
create policy "treg_delete" on public.tournament_registrations for delete to authenticated
  using (auth.uid() = coach_id);

-- SUBSCRIPTIONS — self only
create policy "subs_read"   on public.subscriptions for select to authenticated using (user_id = auth.uid());
create policy "subs_update" on public.subscriptions for update to authenticated using (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────
--  Free-tier guard: max 3 open requests unless premium
-- ─────────────────────────────────────────────────────────────
create or replace function public.enforce_open_request_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_tier subscription_tier;
  v_open int;
begin
  select tier into v_tier from public.subscriptions where user_id = new.created_by;
  if v_tier is distinct from 'premium' then
    select count(*) into v_open from public.match_requests
      where created_by = new.created_by and status = 'offen';
    if v_open >= 3 then
      raise exception 'Free-Limit erreicht: maximal 3 offene Gesuche. Upgrade auf Premium für unbegrenzte Gesuche.'
        using errcode = 'check_violation';
    end if;
  end if;
  return new;
end; $$;

drop trigger if exists trg_open_request_limit on public.match_requests;
create trigger trg_open_request_limit
  before insert on public.match_requests
  for each row execute function public.enforce_open_request_limit();

-- ─────────────────────────────────────────────────────────────
--  Realtime — expose tables for supabase realtime subscriptions
-- ─────────────────────────────────────────────────────────────
do $$ begin
  alter publication supabase_realtime add table public.messages;
  alter publication supabase_realtime add table public.notifications;
  alter publication supabase_realtime add table public.applications;
exception when duplicate_object then null; end $$;

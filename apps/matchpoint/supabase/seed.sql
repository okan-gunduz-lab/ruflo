-- ═══════════════════════════════════════════════════════════════════════════
--  MatchPoint — Seed Data (demo clubs & teams)
--  Run AFTER schema.sql.
--
--  Clubs and teams have no auth dependency, so they seed cleanly.
--  Requests / tournaments / matches require a signed-in coach, so those are
--  created from the app after you register your first account.
-- ═══════════════════════════════════════════════════════════════════════════

insert into public.clubs (id, name, logo_url, description, city, plz, bundesland, lat, lng) values
  ('11111111-1111-1111-1111-111111111111', 'SV Grünwald 1907',   null, 'Traditionsverein im Münchner Süden mit starker Jugendabteilung.', 'Grünwald',   '82031', 'Bayern',              48.0430, 11.5680),
  ('22222222-2222-2222-2222-222222222222', 'FC Nordstadt',       null, 'Ambitionierter Bezirksligist mit modernem Kunstrasen.',          'München',    '80939', 'Bayern',              48.1980, 11.5860),
  ('33333333-3333-3333-3333-333333333333', 'TuS Lindenberg',     null, 'Familiärer Dorfverein, Rasenplatz, gute Bewirtung.',             'Lindenberg',  '88161', 'Bayern',              47.6060, 9.8890),
  ('44444444-4444-4444-4444-444444444444', 'Blau-Weiß Rheinau',  null, 'Rheinland-Verein mit drei Herrenmannschaften.',                  'Köln',        '50999', 'Nordrhein-Westfalen', 50.8790, 6.9990),
  ('55555555-5555-5555-5555-555555555555', 'SpVgg Osthafen',     null, 'Frankfurter Stadtverein, Halle & Kunstrasen ganzjährig.',        'Frankfurt',   '60314', 'Hessen',              50.1120, 8.7250)
on conflict (id) do nothing;

insert into public.teams (id, club_id, name, jahrgang, liga, leistungsniveau, home_stadium, surfaces) values
  ('a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'SV Grünwald U15',  '2011', 'Kreisliga',   'mittel', 'Sportpark Grünwald',  '{rasen,kunstrasen}'),
  ('a2222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'FC Nordstadt U15', '2011', 'Bezirksliga', 'hoch',   'Arena Nord',          '{kunstrasen}'),
  ('a3333333-3333-3333-3333-333333333333', '33333333-3333-3333-3333-333333333333', 'TuS Lindenberg Herren', 'Herren', 'Kreisliga A', 'mittel', 'Waldstadion',    '{rasen}'),
  ('a4444444-4444-4444-4444-444444444444', '44444444-4444-4444-4444-444444444444', 'BW Rheinau U17',   '2009', 'Landesliga',  'hoch',   'Rheinaustadion',      '{rasen,kunstrasen,halle}'),
  ('a5555555-5555-5555-5555-555555555555', '55555555-5555-5555-5555-555555555555', 'SpVgg Osthafen U13','2013','Kreisliga',   'niedrig','Hafensportplatz',     '{kunstrasen,halle}')
on conflict (id) do nothing;

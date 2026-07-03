# ⚽ MatchPoint

**Finde Testspiele in Sekunden.**

MatchPoint ersetzt das WhatsApp-Chaos bei der Testspielsuche für Amateur-Fußballvereine.
Ein Trainer erstellt in 20 Sekunden ein Gesuch, sieht passende Gegner als Karten und bestätigt
mit einem Tap — ganz ohne Doppelbuchungen. Nach der Bestätigung übernimmt MatchPoint die komplette
Spielorganisation (Kader, Spielerabfrage, Aufstellung, Statistik, Teamchat) als SpielerPlus-Ersatz.

Mobile-first PWA, optimiert für 390px, fühlt sich an wie eine native App.

---

## ✨ Features

### Testspielbörse (Einstiegspunkt)
- **Auth** — Registrieren, Login, Passwort vergessen (Supabase Auth)
- **Onboarding & Profil** — Trainer, Verein, Mannschaft, Jahrgang, Liga, Leistungsniveau, Standort, Platzarten
- **Dashboard** — offene Gesuche, passende Gegner, bestätigte Spiele, ungelesene Chats, Mitteilungen
- **Gesuch erstellen** — Datum, Uhrzeit, Jahrgang, Liga, Heim/Auswärts/Egal, Platzart, PLZ, Radius, Beschreibung
- **Matching** — automatisch nach Jahrgang, Liga, Region, Datum, Heim/Auswärts, Platzart
- **Der kritische Prozess** — „Interesse senden" (nicht „bestätigen"), Trainer sieht Interessenten-Karten,
  bestätigt **einen** Gegner → Spiel wird fix, **alle anderen automatisch abgesagt** (atomar, keine Doppelbuchung)
- **Bestätigtes Spiel** — Match-Seite mit Kontakt, WhatsApp, Google Maps, Navigation, Kalender (.ics)
- **Chat** — pro Spiel ein 1:1-Chat zwischen den beiden Trainern (Realtime)
- **Benachrichtigungen** — In-App + Realtime (neue Gegner, Interessenten, Bestätigung, Absage, Nachrichten)
- **Bewertungen** — Fairness, Kommunikation, Pünktlichkeit, Platzqualität (1–5 ⭐) → im Vereinsprofil
- **Turniere** — erstellen, Jahrgänge, Startgeld, Max. Teams, Anmeldung + Warteliste
- **Vereinsprofile** — Logo, Beschreibung, Mannschaften, Trainer, Bewertungen
- **Absagen** — Trainer sagt ab, Gegner wird per Push benachrichtigt

### Teammanagement (SpielerPlus-Ersatz)
- **Kader** — Spieler mit Rückennummer, Position, Geburtsjahr, Telefon, Elternkontakt (aktiv/inaktiv)
- **Spielerabfrage** — pro Spiel, ganze Mannschaft oder einzelne Spieler
  - Jeder Spieler/Elternteil erhält einen **sicheren Link — kein Login nötig**
  - Antwort: ✅ Dabei · ❌ Nicht dabei · ❓ Vielleicht + optionaler Kommentar
- **Trainerübersicht** — live: Zusagen / Absagen / Vielleicht / Offen (farbcodiert)
- **Spielinfos** — Treffpunkt, Uhrzeit, Kabine, Trikotfarbe, Mitbringen
- **Aufstellung** — Startelf, Ersatz, Formation (4-4-2, 4-3-3, 3-5-2, 5-3-2, 4-2-3-1, 3-4-3)
- **Teamchat** — Trainer schreibt, Spieler antworten über ihren Link
- **Statistik** — Ergebnis, Tore, Vorlagen, gelbe/rote Karten, Spielbericht
- **Spielerstatistik** — Tore, Vorlagen, Karten, Zusagenquote (View)

### PWA
- Installierbar, Manifest, Icons, Splash, Offline-Fallback, Service Worker
- Web-Push vorbereitet (VAPID)

### Subscriptions (vorbereitet)
- Free: max. 3 offene Gesuche (per DB-Trigger erzwungen) · Premium 4,99 €/Monat (Stripe vorbereitet, keine Zahlung)

---

## 🧱 Tech Stack

| Bereich | Technologie |
|--------|-------------|
| Framework | Next.js 15 (App Router) · React 19 |
| Sprache | TypeScript (strict, keine `any`) |
| Styling | Tailwind CSS |
| Backend | Supabase (Postgres, Auth, Realtime, RLS) |
| Data | React Query (`@tanstack/react-query`) |
| State | Zustand |
| Forms | React Hook Form + Zod |
| Icons | Heroicons |
| Animation | Framer Motion |
| PWA | Manifest + Service Worker |

---

## 🚀 Installation

### 1. Voraussetzungen
- Node.js **20+**
- Ein [Supabase](https://supabase.com)-Projekt (kostenlos)

### 2. Abhängigkeiten
```bash
cd apps/matchpoint
npm install
```

### 3. Umgebungsvariablen
```bash
cp .env.example .env.local
```
Trage aus **Supabase → Project Settings → API** ein:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 4. Datenbank einrichten
Im **Supabase SQL Editor** nacheinander ausführen:

1. `supabase/schema.sql` — Enums, Tabellen, Indexes, RLS, Policies, Trigger, RPCs (Testspielbörse)
2. `supabase/schema-team.sql` — Teammanagement (Kader, Abfragen, Aufstellung, Statistik, Teamchat)
3. `supabase/seed.sql` — Demo-Vereine & -Teams (optional)

> Realtime ist für `messages`, `notifications`, `applications`, `team_messages`,
> `player_availability_answers` bereits per `alter publication` aktiviert.

### 5. Auth konfigurieren
In **Supabase → Authentication → URL Configuration**:
- Site URL: `http://localhost:3000`
- Redirect URLs: `http://localhost:3000/auth/callback`

### 6. Starten
```bash
npm run dev
```
→ http://localhost:3000 (am besten in den mobilen DevTools bei 390px Breite)

---

## 📁 Projektstruktur (feature-basiert)

```
src/
├── app/                        # Next.js App Router
│   ├── (auth)/                 # login · register · forgot-password
│   ├── (app)/                  # authentifizierte App-Shell (Bottom-Nav)
│   │   ├── dashboard/          # Startseite
│   │   ├── search/             # Gegner finden (Feed + Filter)
│   │   ├── create/             # Gesuch erstellen
│   │   ├── requests/[id]/      # ⭐ Interesse senden / Gegner bestätigen
│   │   ├── matches/            # Meine Spiele (Tabs)
│   │   ├── matches/[id]/       # Match-Seite + Teammanagement
│   │   │   ├── availability/   # Spielerabfrage
│   │   │   ├── lineup/         # Aufstellung
│   │   │   ├── stats/          # Statistik
│   │   │   └── team-chat/      # Teamchat
│   │   ├── messages/           # Gegner-Chats
│   │   ├── squad/              # Kader
│   │   ├── tournaments/        # Turniere
│   │   ├── clubs/[id]/         # Vereinsprofil
│   │   ├── notifications/      # Mitteilungen
│   │   └── profile/            # Profil · bearbeiten · Premium
│   ├── spieler/[token]/        # Öffentliche Spielerabfrage (KEIN Login)
│   ├── onboarding/             # Profil-Setup
│   └── auth/callback/          # OAuth / E-Mail-Bestätigung
├── components/
│   ├── ui/                     # Button, Card, Input, Sheet, Toast, Skeleton, …
│   └── layout/                 # BottomNav, Header
├── features/                   # Feature-Module (hooks + components)
│   ├── auth · profile · requests · applications · matches
│   ├── chat · notifications · ratings · tournaments · clubs · team
├── lib/                        # supabase clients, utils, validations, constants
├── stores/                     # Zustand (ui, filter)
├── hooks/                      # use-session
└── types/                      # DB- & Domain-Typen
```

---

## 🔒 Der kritische Prozess (keine Doppelbuchung)

Das Bestätigen läuft über die **atomare** RPC `confirm_application()` (SECURITY DEFINER):

1. prüft, dass der Aufrufer der Ersteller des Gesuchs ist und es noch `offen` ist (Row-Lock)
2. setzt die gewählte Bewerbung auf `accepted`
3. setzt **alle anderen** Bewerbungen auf `rejected`
4. setzt das Gesuch auf `bestaetigt`
5. legt automatisch das `matches`-Match an (Heim/Auswärts aufgelöst)
6. verschickt Benachrichtigungen (Gewinner: bestätigt · Verlierer: „Gegner bereits gefunden")

Alles in **einer Transaktion mit Row-Lock** → nebenläufige Bestätigungen können niemals
zu einer Doppelbuchung führen.

---

## 🗄️ Datenbank

**Testspielbörse** (`schema.sql`): `profiles`, `clubs`, `teams`, `match_requests`, `applications`,
`matches`, `messages`, `notifications`, `ratings`, `tournaments`, `tournament_registrations`, `subscriptions`

**Teammanagement** (`schema-team.sql`): `players`, `player_availability_requests`,
`player_availability_answers`, `match_lineups`, `match_events`, `team_messages` + View `player_statistics`

Alle Tabellen mit Foreign Keys, Indexes, Enums, Triggern und **Row Level Security**.
Token-basierte Spieler-Flows (ohne Login) laufen über SECURITY-DEFINER-RPCs.

---

## 📜 Scripts

```bash
npm run dev         # Entwicklung
npm run build       # Produktions-Build
npm run start       # Produktions-Server
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
node scripts/generate-icons.mjs   # PWA-Icons neu generieren
```

---

## 🧭 Skalierung (100.000+ Nutzer)

- **Feature-basierte Architektur** mit klarer Trennung (hooks / components / lib)
- **RLS-first** — Sicherheit liegt in der DB, nicht nur im Client
- **Indexes** auf allen Hot-Path-Spalten (status, date, jahrgang, owner, match_id)
- **Atomare RPCs** für kritische Transaktionen
- **React Query** Caching + Realtime-Invalidation
- **Erweiterbar** vorbereitet: Trainingsplanung, Elternchat, Fahrgemeinschaften, Mannschaftskasse,
  Dokumente, Vereinsverwaltung — die Testspielbörse bleibt der Einstiegspunkt.

---

Made with ⚽ + ☕

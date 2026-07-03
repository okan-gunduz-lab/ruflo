/**
 * Database types — hand-authored to mirror supabase/schema.sql.
 * In a full pipeline these are generated via `supabase gen types typescript`.
 */

export type SurfaceType = 'rasen' | 'kunstrasen' | 'halle';
export type HomeAway = 'heim' | 'auswaerts' | 'egal';
export type RequestStatus = 'offen' | 'bestaetigt' | 'geschlossen';
export type ApplicationStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';
export type MatchStatus = 'bestaetigt' | 'abgesagt' | 'gespielt';
export type NotificationType =
  | 'new_opponent'
  | 'new_application'
  | 'match_confirmed'
  | 'match_cancelled'
  | 'message_received'
  | 'rating_received'
  | 'tournament';
export type SubscriptionTier = 'free' | 'premium';
export type SubscriptionStatus = 'active' | 'cancelled' | 'past_due' | 'trialing';
export type TournamentRegStatus = 'registered' | 'waitlisted' | 'cancelled';

export interface Club {
  id: string;
  name: string;
  logo_url: string | null;
  description: string | null;
  city: string | null;
  plz: string | null;
  bundesland: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
  created_by: string | null;
  created_at: string;
}

export interface Team {
  id: string;
  club_id: string;
  name: string;
  jahrgang: string;
  liga: string | null;
  leistungsniveau: string | null;
  home_stadium: string | null;
  surfaces: SurfaceType[];
  created_by: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  name: string;
  avatar_url: string | null;
  phone: string | null;
  email: string | null;
  club_id: string | null;
  team_id: string | null;
  region: string | null;
  plz: string | null;
  bundesland: string | null;
  country: string | null;
  onboarded: boolean;
  created_at: string;
  updated_at: string;
}

export interface MatchRequest {
  id: string;
  created_by: string;
  team_id: string | null;
  club_id: string | null;
  match_date: string;
  kickoff_time: string | null;
  jahrgang: string;
  liga: string | null;
  leistungsniveau: string | null;
  home_away: HomeAway;
  surface: SurfaceType | null;
  address: string | null;
  plz: string | null;
  bundesland: string | null;
  radius_km: number;
  lat: number | null;
  lng: number | null;
  description: string | null;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  request_id: string;
  applicant_id: string;
  applicant_team_id: string | null;
  applicant_club_id: string | null;
  message: string | null;
  status: ApplicationStatus;
  created_at: string;
}

export interface Match {
  id: string;
  request_id: string | null;
  home_team_id: string | null;
  away_team_id: string | null;
  home_coach_id: string;
  away_coach_id: string;
  match_date: string;
  kickoff_time: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  surface: SurfaceType | null;
  status: MatchStatus;
  cancelled_by: string | null;
  cancelled_reason: string | null;
  home_score: number | null;
  away_score: number | null;
  created_at: string;
}

export interface Message {
  id: string;
  match_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  data: Record<string, unknown>;
  read: boolean;
  created_at: string;
}

export interface Rating {
  id: string;
  match_id: string;
  rater_id: string;
  rated_club_id: string;
  fairness: number;
  communication: number;
  punctuality: number;
  pitch_quality: number;
  comment: string | null;
  created_at: string;
}

export interface Tournament {
  id: string;
  club_id: string;
  created_by: string;
  title: string;
  tournament_date: string;
  location: string | null;
  address: string | null;
  entry_fee: number | null;
  jahrgaenge: string[];
  max_teams: number;
  description: string | null;
  created_at: string;
}

export interface TournamentRegistration {
  id: string;
  tournament_id: string;
  team_id: string | null;
  club_id: string | null;
  coach_id: string;
  status: TournamentRegStatus;
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  current_period_end: string | null;
  created_at: string;
}

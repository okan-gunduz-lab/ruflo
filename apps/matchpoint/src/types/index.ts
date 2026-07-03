import type {
  Application,
  Club,
  Match,
  MatchRequest,
  Profile,
  Team,
  Tournament,
  TournamentRegistration,
} from './database';

export * from './database';
export * from './team';

/** A match request joined with the owner's club + team (for cards). */
export interface MatchRequestWithRelations extends MatchRequest {
  club: Pick<Club, 'id' | 'name' | 'logo_url'> | null;
  team: Pick<Team, 'id' | 'name' | 'jahrgang' | 'liga'> | null;
  owner: Pick<Profile, 'id' | 'name' | 'avatar_url'> | null;
  application_count?: number;
  distance_km?: number | null;
}

/** An application joined with applicant's profile/club/team (interest cards). */
export interface ApplicationWithRelations extends Application {
  applicant: Pick<Profile, 'id' | 'name' | 'avatar_url' | 'phone'> | null;
  club: Pick<Club, 'id' | 'name' | 'logo_url' | 'city'> | null;
  team: Pick<Team, 'id' | 'name' | 'jahrgang' | 'liga'> | null;
  distance_km?: number | null;
}

/** A confirmed match with both coaches + clubs resolved (match page). */
export interface MatchWithRelations extends Match {
  home_coach: Profile | null;
  away_coach: Profile | null;
  home_team: Team | null;
  away_team: Team | null;
  home_club: Club | null;
  away_club: Club | null;
  last_message?: { body: string; created_at: string } | null;
  unread_count?: number;
}

export interface TournamentWithRelations extends Tournament {
  club: Pick<Club, 'id' | 'name' | 'logo_url'> | null;
  registration_count: number;
  my_registration?: TournamentRegistration | null;
}

export interface ClubProfile extends Club {
  teams: Team[];
  coaches: Pick<Profile, 'id' | 'name' | 'avatar_url'>[];
  rating_avg: number | null;
  rating_count: number;
  ratings_breakdown: {
    fairness: number;
    communication: number;
    punctuality: number;
    pitch_quality: number;
  } | null;
}

export type PlayerPosition = 'TW' | 'ABW' | 'MF' | 'ST';
export type AvailabilityAnswer = 'dabei' | 'nicht_dabei' | 'vielleicht' | 'offen';
export type FormationType = '4-4-2' | '4-3-3' | '3-5-2' | '5-3-2' | '4-2-3-1' | '3-4-3';
export type EventType = 'goal' | 'assist' | 'yellow' | 'red' | 'own_goal';

export interface Player {
  id: string;
  team_id: string;
  coach_id: string;
  first_name: string;
  last_name: string;
  number: number | null;
  position: PlayerPosition | null;
  birth_year: number | null;
  phone: string | null;
  parent_contact: string | null;
  avatar_url: string | null;
  active: boolean;
  created_at: string;
}

export interface AvailabilityRequest {
  id: string;
  match_id: string;
  team_id: string;
  created_by: string;
  message: string | null;
  meeting_point: string | null;
  meeting_time: string | null;
  kit_color: string | null;
  bring_along: string | null;
  cabin_info: string | null;
  created_at: string;
}

export interface AvailabilityAnswerRow {
  id: string;
  request_id: string;
  player_id: string;
  token: string;
  status: AvailabilityAnswer;
  comment: string | null;
  answered_at: string | null;
  created_at: string;
}

export interface AvailabilityAnswerWithPlayer extends AvailabilityAnswerRow {
  player: Pick<Player, 'id' | 'first_name' | 'last_name' | 'number' | 'position'> | null;
}

export interface MatchLineup {
  id: string;
  match_id: string;
  team_id: string;
  formation: FormationType;
  starters: string[];
  substitutes: string[];
  created_by: string | null;
  updated_at: string;
}

export interface MatchEvent {
  id: string;
  match_id: string;
  team_id: string;
  player_id: string | null;
  type: EventType;
  minute: number | null;
  created_by: string | null;
  created_at: string;
}

export interface TeamMessage {
  id: string;
  match_id: string;
  team_id: string;
  sender_id: string | null;
  player_id: string | null;
  sender_name: string;
  body: string;
  created_at: string;
}

export interface PlayerStatistics {
  player_id: string;
  team_id: string;
  first_name: string;
  last_name: string;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
  matches_with_events: number;
  confirmed_count: number;
  invited_count: number;
}

/** Public token page payload (no auth). */
export interface AvailabilityTokenData {
  answer: { id: string; status: AvailabilityAnswer; comment: string | null };
  player: { first_name: string; last_name: string; number: number | null };
  request: {
    message: string | null;
    meeting_point: string | null;
    meeting_time: string | null;
    kit_color: string | null;
    bring_along: string | null;
    cabin_info: string | null;
  };
  match: { match_date: string; kickoff_time: string | null; address: string | null };
  team: string;
}

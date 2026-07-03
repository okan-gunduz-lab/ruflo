import { z } from 'zod';

const surface = z.enum(['rasen', 'kunstrasen', 'halle']);
const homeAway = z.enum(['heim', 'auswaerts', 'egal']);

export const loginSchema = z.object({
  email: z.string().email('Bitte gültige E-Mail eingeben'),
  password: z.string().min(6, 'Mindestens 6 Zeichen'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().min(2, 'Bitte deinen Namen eingeben'),
    email: z.string().email('Bitte gültige E-Mail eingeben'),
    password: z.string().min(6, 'Mindestens 6 Zeichen'),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: 'Passwörter stimmen nicht überein',
    path: ['confirm'],
  });
export type RegisterInput = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().email('Bitte gültige E-Mail eingeben'),
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const profileSchema = z.object({
  name: z.string().min(2, 'Name erforderlich'),
  phone: z.string().min(5, 'Telefonnummer erforderlich').optional().or(z.literal('')),
  club_name: z.string().min(2, 'Verein erforderlich'),
  team_name: z.string().min(1, 'Mannschaft erforderlich'),
  jahrgang: z.string().min(1, 'Jahrgang erforderlich'),
  liga: z.string().optional().or(z.literal('')),
  leistungsniveau: z.string().optional().or(z.literal('')),
  home_stadium: z.string().optional().or(z.literal('')),
  surfaces: z.array(surface).default([]),
  region: z.string().optional().or(z.literal('')),
  plz: z.string().regex(/^\d{4,5}$/, 'Gültige PLZ eingeben').optional().or(z.literal('')),
  bundesland: z.string().optional().or(z.literal('')),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const matchRequestSchema = z.object({
  match_date: z.string().min(1, 'Datum erforderlich'),
  kickoff_time: z.string().optional().or(z.literal('')),
  jahrgang: z.string().min(1, 'Jahrgang erforderlich'),
  liga: z.string().optional().or(z.literal('')),
  leistungsniveau: z.string().optional().or(z.literal('')),
  home_away: homeAway.default('egal'),
  surface: surface.optional(),
  address: z.string().optional().or(z.literal('')),
  plz: z.string().regex(/^\d{4,5}$/, 'Gültige PLZ').optional().or(z.literal('')),
  bundesland: z.string().optional().or(z.literal('')),
  radius_km: z.coerce.number().min(1).max(300).default(30),
  description: z.string().max(500, 'Max. 500 Zeichen').optional().or(z.literal('')),
});
export type MatchRequestInput = z.infer<typeof matchRequestSchema>;

export const applicationSchema = z.object({
  message: z.string().max(400, 'Max. 400 Zeichen').optional().or(z.literal('')),
});
export type ApplicationInput = z.infer<typeof applicationSchema>;

export const messageSchema = z.object({
  body: z.string().min(1).max(2000),
});
export type MessageInput = z.infer<typeof messageSchema>;

export const ratingSchema = z.object({
  fairness: z.number().min(1).max(5),
  communication: z.number().min(1).max(5),
  punctuality: z.number().min(1).max(5),
  pitch_quality: z.number().min(1).max(5),
  comment: z.string().max(400).optional().or(z.literal('')),
});
export type RatingInput = z.infer<typeof ratingSchema>;

export const tournamentSchema = z.object({
  title: z.string().min(3, 'Titel erforderlich'),
  tournament_date: z.string().min(1, 'Datum erforderlich'),
  location: z.string().optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
  entry_fee: z.coerce.number().min(0).default(0),
  jahrgaenge: z.array(z.string()).default([]),
  max_teams: z.coerce.number().min(2).max(128).default(8),
  description: z.string().max(1000).optional().or(z.literal('')),
});
export type TournamentInput = z.infer<typeof tournamentSchema>;

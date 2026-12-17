import type { DashboardLayout } from '@/domain/entities/dashboardLayout';

export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export interface UserProfile {
  profileId: string;
  /** Unique id kept from the schema's Google-account days; profiles use a `local:` prefix. */
  googleId: string;
  displayName: string;
  heightCm: number;
  gender: Gender;
  /** ISO-8601 calendar date, `YYYY-MM-DD`. */
  dateOfBirth: string;
  createdAt: number;
  /** Optional target weight; either goal is enough to project a date. */
  goalWeightKg: number | null;
  goalBodyFatPct: number | null;
  /** When the user wants to reach the goal, `YYYY-MM-DD`; drives the suggested deficit. */
  goalDate: string | null;
  /** Daily deficit the user fixed, as a % of their usual burn; null lets the app suggest it. */
  deficitPct: number | null;
  /** Which cards the summary screen shows, and in what order. */
  dashboardLayout: DashboardLayout;
}

/** What the profile form edits; the summary layout is changed on its own screen. */
export type ProfileDraft = Omit<
  UserProfile,
  'profileId' | 'googleId' | 'createdAt' | 'dashboardLayout'
>;

export const GENDERS: Gender[] = ['MALE', 'FEMALE', 'OTHER'];

export function isLocalOnlyProfile(profile: UserProfile): boolean {
  return profile.googleId.startsWith('local:');
}

export function ageInYears(dateOfBirth: string, at: number = Date.now()): number | null {
  const birth = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return null;

  const now = new Date(at);
  let age = now.getFullYear() - birth.getFullYear();
  const monthDelta = now.getMonth() - birth.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && now.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

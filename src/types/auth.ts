/**
 * PlanaDeck Studio Auth & Account Profile Models
 * Structured cleanly so localStorage MVP auth can be replaced with
 * Supabase Auth + a `profiles` table without changing UI components.
 */

import type { PlanTier } from './models';

export type AccountType = 'individual' | 'company';

export type CompanySize = '1–10' | '11–50' | '51–200' | '200+';

export const COMPANY_SIZE_OPTIONS: readonly CompanySize[] = [
  '1–10',
  '11–50',
  '51–200',
  '200+',
] as const;

export interface UserProfile {
  id: string;
  accountType: AccountType;
  fullName: string;
  /** Personal workspace name (individual) or Company / Workspace name (company) */
  workspaceName: string;
  companySize: CompanySize | null;
  role: string | null;
  email: string;
  /** ISO timestamp when this user's 7-day (168-hour) free trial started */
  trialStartedAt: string;
  /** True once the Early-Adopter Lifetime License is unlocked in Supabase `profiles.is_paid` */
  isPaid: boolean;
  /** Optional plan tier ('solo' | 'team'); defaults to 'solo' */
  planTier?: PlanTier;
  /** Optional workspace seat limit; defaults to 1 */
  seatLimit?: number;
  /** Optional active seats used; defaults to 1 */
  usedSeats?: number;
  createdAt: string;
}

export interface AuthSession {
  user: UserProfile;
  authenticatedAt: string;
  provider: 'local_mvp' | 'supabase';
}

export interface SignUpInput {
  accountType: AccountType;
  fullName: string;
  workspaceName: string;
  companySize: CompanySize | '';
  role: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

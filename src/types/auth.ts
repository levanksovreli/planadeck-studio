/**
 * PlanaDeck Studio Auth & Account Profile Models
 * Structured cleanly so localStorage MVP auth can be replaced with
 * Supabase Auth + a `profiles` table without changing UI components.
 */

import type { PlanTier } from './models';

export const LEGAL_EFFECTIVE_DATE = 'December 5, 2026';
export const TERMS_VERSION = '2026-12-05-v1';
export const PRIVACY_VERSION = '2026-12-05-v1';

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
  /** License/account status from `profiles.license_status` (e.g. 'active' | 'suspended') */
  licenseStatus?: string | null;
  /** Optional plan tier ('solo' | 'team'); defaults to 'solo' */
  planTier?: PlanTier;
  /** Optional workspace seat limit; defaults to 1 */
  seatLimit?: number;
  /** Optional active seats used; defaults to 1 */
  usedSeats?: number;
  /** ISO timestamp when user accepted the Terms of Service */
  termsAcceptedAt?: string | null;
  /** Version identifier of the accepted Terms of Service */
  termsVersion?: string | null;
  /** ISO timestamp when user accepted the Privacy Policy */
  privacyAcceptedAt?: string | null;
  /** Version identifier of the accepted Privacy Policy */
  privacyVersion?: string | null;
  createdAt: string;
}

export interface AuthSession {
  user: UserProfile;
  authenticatedAt: string;
  provider: 'local_mvp' | 'supabase';
}

export interface SignUpInput {
  accountType: AccountType;
  firstName: string;
  lastName: string;
  fullName?: string;
  workspaceName: string;
  companySize: CompanySize | '';
  role: string;
  email: string;
  password: string;
  acceptedLegal: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface AuthValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

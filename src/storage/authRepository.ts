import type { PostgrestError, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import {
  AccountType,
  AuthSession,
  CompanySize,
  LoginInput,
  SignUpInput,
  UserProfile,
} from '../types/auth';
import {
  normalizeEmail,
  suggestWorkspaceName,
  validateLoginInput,
  validateNewPassword,
  validatePasswordResetEmail,
  validateSignUpInput,
} from '../utils/auth';

const PROFILE_COLUMNS =
  'id, full_name, account_type, workspace_name, company_size, role, trial_started_at, is_paid';

interface ProfileRow {
  id: string;
  full_name: string | null;
  account_type: AccountType | null;
  workspace_name: string | null;
  company_size: CompanySize | null;
  role: string | null;
  trial_started_at: string | null;
  is_paid: boolean | null;
}

interface ProfileWriteValues {
  full_name: string;
  account_type: AccountType;
  workspace_name: string;
  company_size: CompanySize | null;
  role: string | null;
  trial_started_at: string;
  is_paid: boolean;
}

export interface AuthActionResult {
  ok: boolean;
  session?: AuthSession;
  fieldErrors?: Record<string, string>;
  formError?: string;
  dbError?: string | null;
}

export interface HydratedSessionResult {
  session: AuthSession;
  dbError: string | null;
}

export interface AuthRepository {
  getSession(): Promise<HydratedSessionResult | null>;
  hydrateSessionFromUser(authUser: User): Promise<HydratedSessionResult>;
  signUp(input: SignUpInput, now?: Date): Promise<AuthActionResult>;
  logIn(input: LoginInput, now?: Date): Promise<AuthActionResult>;
  requestPasswordReset(email: string): Promise<AuthActionResult>;
  updateUserPassword(newPassword: string): Promise<AuthActionResult>;
  updateProfileName(userId: string, fullName: string): Promise<AuthActionResult>;
  signOut(): Promise<void>;
  logOut(): Promise<void>;
  updateProfileBilling(
    userId: string,
    updates: { is_paid?: boolean; trial_started_at?: string }
  ): Promise<string | null>;
}

function formatProfileDbError(action: string, error: PostgrestError): string {
  const parts = [`Supabase profiles ${action} error: ${error.message}`];
  if (error.code) parts.push(`[code ${error.code}]`);
  if (error.details) parts.push(`(${error.details})`);
  if (error.hint) parts.push(`Hint: ${error.hint}`);
  return parts.join(' ');
}

function deriveFallbackValuesFromAuthUser(authUser: User): ProfileWriteValues {
  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const emailPrefix = (authUser.email ?? 'User').split('@')[0] || 'User';

  const fullName =
    typeof meta.full_name === 'string' && meta.full_name.trim()
      ? meta.full_name.trim()
      : emailPrefix;

  const accountType: AccountType =
    meta.account_type === 'company' ? 'company' : 'individual';

  const workspaceName =
    typeof meta.workspace_name === 'string' && meta.workspace_name.trim()
      ? meta.workspace_name.trim()
      : suggestWorkspaceName(fullName) || 'My Workspace';

  const companySize =
    accountType === 'company' &&
    typeof meta.company_size === 'string' &&
    meta.company_size
      ? (meta.company_size as CompanySize)
      : null;

  const role =
    accountType === 'company' &&
    typeof meta.role === 'string' &&
    meta.role.trim()
      ? meta.role.trim()
      : null;

  const trialStartedAt =
    typeof meta.trial_started_at === 'string' && meta.trial_started_at
      ? meta.trial_started_at
      : authUser.created_at || new Date().toISOString();

  const isPaid = typeof meta.is_paid === 'boolean' ? meta.is_paid : false;

  return {
    full_name: fullName,
    account_type: accountType,
    workspace_name: workspaceName,
    company_size: companySize,
    role,
    trial_started_at: trialStartedAt,
    is_paid: isPaid,
  };
}

function mapRowToUserProfile(
  row: ProfileRow,
  authUser: User,
  fallbacks: ProfileWriteValues
): UserProfile {
  const accountType: AccountType =
    row.account_type === 'company' || row.account_type === 'individual'
      ? row.account_type
      : fallbacks.account_type;

  return {
    id: authUser.id,
    accountType,
    fullName: row.full_name?.trim() || fallbacks.full_name,
    workspaceName: row.workspace_name?.trim() || fallbacks.workspace_name,
    companySize:
      accountType === 'company'
        ? (row.company_size ?? fallbacks.company_size)
        : null,
    role: accountType === 'company' ? (row.role ?? fallbacks.role) : null,
    email: authUser.email ?? '',
    trialStartedAt: row.trial_started_at || fallbacks.trial_started_at,
    isPaid: Boolean(row.is_paid ?? fallbacks.is_paid),
    createdAt: authUser.created_at || fallbacks.trial_started_at,
  };
}

async function readOrWriteUserProfile(
  authUser: User,
  explicitValues?: ProfileWriteValues
): Promise<{ profile: UserProfile; dbError: string | null }> {
  const fallbacks = explicitValues ?? deriveFallbackValuesFromAuthUser(authUser);

  const { data: existing, error: selectError } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', authUser.id)
    .maybeSingle<ProfileRow>();

  if (selectError) {
    const msg = formatProfileDbError('SELECT', selectError);
    console.error('[PlanaDeck Auth]', msg, selectError);
    return {
      profile: mapRowToUserProfile(
        { id: authUser.id, ...fallbacks },
        authUser,
        fallbacks
      ),
      dbError: msg,
    };
  }

  if (existing) {
    const needsHydration =
      Boolean(explicitValues) ||
      !existing.full_name ||
      !existing.workspace_name ||
      !existing.trial_started_at ||
      existing.is_paid === null;

    if (needsHydration) {
      const mergedUpdate: ProfileWriteValues = {
        full_name:
          explicitValues?.full_name ?? existing.full_name ?? fallbacks.full_name,
        account_type:
          explicitValues?.account_type ??
          existing.account_type ??
          fallbacks.account_type,
        workspace_name:
          explicitValues?.workspace_name ??
          existing.workspace_name ??
          fallbacks.workspace_name,
        company_size: explicitValues
          ? explicitValues.company_size
          : (existing.company_size ?? fallbacks.company_size),
        role: explicitValues
          ? explicitValues.role
          : (existing.role ?? fallbacks.role),
        trial_started_at:
          existing.trial_started_at ??
          explicitValues?.trial_started_at ??
          fallbacks.trial_started_at,
        is_paid:
          existing.is_paid ?? explicitValues?.is_paid ?? fallbacks.is_paid,
      };

      const { data: updated, error: updateError } = await supabase
        .from('profiles')
        .update(mergedUpdate)
        .eq('id', authUser.id)
        .select(PROFILE_COLUMNS)
        .maybeSingle<ProfileRow>();

      if (updateError) {
        const msg = formatProfileDbError('UPDATE', updateError);
        console.error('[PlanaDeck Auth]', msg, updateError);
        return {
          profile: mapRowToUserProfile(existing, authUser, fallbacks),
          dbError: msg,
        };
      }

      return {
        profile: mapRowToUserProfile(
          updated ?? { id: authUser.id, ...mergedUpdate },
          authUser,
          fallbacks
        ),
        dbError: null,
      };
    }

    return {
      profile: mapRowToUserProfile(existing, authUser, fallbacks),
      dbError: null,
    };
  }

  const insertPayload = {
    id: authUser.id,
    ...fallbacks,
  };

  const { data: upserted, error: upsertError } = await supabase
    .from('profiles')
    .upsert(insertPayload, { onConflict: 'id' })
    .select(PROFILE_COLUMNS)
    .maybeSingle<ProfileRow>();

  if (!upsertError) {
    return {
      profile: mapRowToUserProfile(
        upserted ?? insertPayload,
        authUser,
        fallbacks
      ),
      dbError: null,
    };
  }

  // Fallback to direct INSERT if RLS restricts ON CONFLICT UPDATE
  const { data: inserted, error: insertError } = await supabase
    .from('profiles')
    .insert(insertPayload)
    .select(PROFILE_COLUMNS)
    .maybeSingle<ProfileRow>();

  if (insertError) {
    const msg = formatProfileDbError('INSERT', insertError);
    console.error('[PlanaDeck Auth]', msg, insertError);
    return {
      profile: mapRowToUserProfile(insertPayload, authUser, fallbacks),
      dbError: msg,
    };
  }

  return {
    profile: mapRowToUserProfile(
      inserted ?? insertPayload,
      authUser,
      fallbacks
    ),
    dbError: null,
  };
}

export const authRepository: AuthRepository = {
  async hydrateSessionFromUser(authUser: User): Promise<HydratedSessionResult> {
    const { profile, dbError } = await readOrWriteUserProfile(authUser);
    return {
      session: {
        user: profile,
        authenticatedAt: new Date().toISOString(),
        provider: 'supabase',
      },
      dbError,
    };
  },

  async getSession(): Promise<HydratedSessionResult | null> {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      console.error('[PlanaDeck Auth] supabase.auth.getSession error:', error);
      return null;
    }
    if (!data.session?.user) {
      return null;
    }

    return authRepository.hydrateSessionFromUser(data.session.user);
  },

  async signUp(
    input: SignUpInput,
    now: Date = new Date()
  ): Promise<AuthActionResult> {
    const validation = validateSignUpInput(input);
    if (!validation.valid) {
      return { ok: false, fieldErrors: validation.errors };
    }

    const normalizedEmail = normalizeEmail(input.email);
    const iso = now.toISOString();

    const profileValues: ProfileWriteValues = {
      full_name: input.fullName.trim(),
      account_type: input.accountType,
      workspace_name: input.workspaceName.trim(),
      company_size:
        input.accountType === 'company'
          ? (input.companySize as CompanySize)
          : null,
      role: input.accountType === 'company' ? input.role.trim() : null,
      trial_started_at: iso,
      is_paid: false,
    };

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: input.password,
      options: {
        data: profileValues,
      },
    });

    if (error) {
      console.error('[PlanaDeck Auth] signUp error:', error);
      const lower = error.message.toLowerCase();
      if (
        lower.includes('already registered') ||
        lower.includes('already exists')
      ) {
        return {
          ok: false,
          fieldErrors: {
            email: 'An account with this email already exists. Try logging in.',
          },
        };
      }
      return {
        ok: false,
        formError:
          error.message || 'Unable to sign up right now. Please try again.',
      };
    }

    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return {
        ok: false,
        fieldErrors: {
          email: 'An account with this email already exists. Try logging in.',
        },
      };
    }

    if (!data.user) {
      return {
        ok: false,
        formError: 'Unable to create account. Please try again.',
      };
    }

    if (!data.session) {
      return {
        ok: false,
        formError:
          'Account created! Please check your email inbox to confirm your address, then log in.',
      };
    }

    const { profile, dbError } = await readOrWriteUserProfile(
      data.user,
      profileValues
    );
    const session: AuthSession = {
      user: profile,
      authenticatedAt: iso,
      provider: 'supabase',
    };

    return { ok: true, session, dbError };
  },

  async logIn(
    input: LoginInput,
    now: Date = new Date()
  ): Promise<AuthActionResult> {
    const validation = validateLoginInput(input);
    if (!validation.valid) {
      return { ok: false, fieldErrors: validation.errors };
    }

    const normalizedEmail = normalizeEmail(input.email);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: input.password,
    });

    if (error || !data.user || !data.session) {
      if (error) {
        console.error('[PlanaDeck Auth] signInWithPassword error:', error);
      }
      return {
        ok: false,
        formError:
          error?.message || 'Incorrect email or password. Please try again.',
      };
    }

    const { profile, dbError } = await readOrWriteUserProfile(data.user);
    const session: AuthSession = {
      user: profile,
      authenticatedAt: now.toISOString(),
      provider: 'supabase',
    };

    return { ok: true, session, dbError };
  },

  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('[PlanaDeck Auth] signOut error:', error);
    }
  },

  async requestPasswordReset(email: string): Promise<AuthActionResult> {
    const validation = validatePasswordResetEmail(email);
    if (!validation.valid) {
      return { ok: false, fieldErrors: validation.errors };
    }

    const normalizedEmail = normalizeEmail(email);
    const redirectTo =
      typeof window !== 'undefined' ? window.location.origin : undefined;

    const { error } = await supabase.auth.resetPasswordForEmail(
      normalizedEmail,
      redirectTo ? { redirectTo } : undefined
    );

    if (error) {
      console.error('[PlanaDeck Auth] resetPasswordForEmail error:', error);
      return {
        ok: false,
        formError:
          error.message || 'Unable to send reset link. Please try again.',
      };
    }

    return { ok: true };
  },

  async updateUserPassword(newPassword: string): Promise<AuthActionResult> {
    const validation = validateNewPassword(newPassword);
    if (!validation.valid) {
      return { ok: false, fieldErrors: validation.errors };
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      console.error('[PlanaDeck Auth] updateUser password error:', error);
      return {
        ok: false,
        formError:
          error.message || 'Unable to update password. Please try again.',
      };
    }

    return { ok: true };
  },

  async updateProfileName(
    userId: string,
    fullName: string
  ): Promise<AuthActionResult> {
    const trimmed = fullName.trim();
    if (!trimmed) {
      return {
        ok: false,
        fieldErrors: { fullName: 'Please enter your full name.' },
      };
    }

    const { data, error } = await supabase.auth.updateUser({
      data: { full_name: trimmed },
    });

    if (error) {
      console.error('[PlanaDeck Auth] updateUser full_name error:', error);
      return {
        ok: false,
        formError:
          error.message || 'Unable to update display name. Please try again.',
      };
    }

    let dbError: string | null = null;
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ full_name: trimmed })
      .eq('id', userId);

    if (profileError) {
      dbError = formatProfileDbError('NAME UPDATE', profileError);
      console.error('[PlanaDeck Auth]', dbError, profileError);
    }

    if (data.user) {
      const hydrated = await authRepository.hydrateSessionFromUser(data.user);
      return {
        ok: true,
        session: {
          ...hydrated.session,
          user: {
            ...hydrated.session.user,
            fullName: trimmed,
          },
        },
        dbError: dbError ?? hydrated.dbError,
      };
    }

    return { ok: true, dbError };
  },

  async logOut(): Promise<void> {
    await authRepository.signOut();
  },

  async updateProfileBilling(
    userId: string,
    updates: { is_paid?: boolean; trial_started_at?: string }
  ): Promise<string | null> {
    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId);
    if (error) {
      const msg = formatProfileDbError('BILLING UPDATE', error);
      console.error('[PlanaDeck Auth]', msg, error);
      return msg;
    }
    return null;
  },
};

export const requestPasswordReset = (email: string) =>
  authRepository.requestPasswordReset(email);

export const updateUserPassword = (newPassword: string) =>
  authRepository.updateUserPassword(newPassword);

export const updateProfileName = (userId: string, fullName: string) =>
  authRepository.updateProfileName(userId, fullName);

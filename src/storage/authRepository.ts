import type { PostgrestError, User } from '@supabase/supabase-js';
import { setAuthSessionPersistence, supabase } from '../lib/supabase';
import {
  AccountType,
  AuthSession,
  CompanySize,
  LoginInput,
  PRIVACY_VERSION,
  SignUpInput,
  TERMS_VERSION,
  UserProfile,
} from '../types/auth';
import {
  combineFullName,
  normalizeEmail,
  persistRememberedEmail,
  suggestWorkspaceName,
  validateLoginInput,
  validateNewPassword,
  validatePasswordResetEmail,
  validateSignUpInput,
} from '../utils/auth';

const PROFILE_COLUMNS =
  'id, full_name, account_type, workspace_name, company_size, role, trial_started_at, is_paid, license_status';

const PROFILE_COLUMNS_WITH_CONSENT = `${PROFILE_COLUMNS}, terms_accepted_at, terms_version, privacy_accepted_at, privacy_version`;

export const ACCOUNT_SUSPENDED_MESSAGE =
  'Your account has been suspended. Please contact support.';

export const DEFAULT_REGISTRATION_CLOSED_MESSAGE =
  'New account registrations are currently closed. Please check back later.';

export interface RegistrationSettings {
  registrationEnabled: boolean;
  registrationClosedMessage: string;
}

export async function getRegistrationSettings(): Promise<RegistrationSettings> {
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('registration_enabled, registration_closed_message')
      .eq('id', 'global')
      .maybeSingle<{
        registration_enabled: boolean | null;
        registration_closed_message: string | null;
      }>();

    if (error || !data) {
      if (error) {
        console.warn('[PlanaDeck Auth] Failed to read app_settings:', error.message);
      }
      return {
        registrationEnabled: true,
        registrationClosedMessage: DEFAULT_REGISTRATION_CLOSED_MESSAGE,
      };
    }

    return {
      registrationEnabled: data.registration_enabled ?? true,
      registrationClosedMessage:
        data.registration_closed_message?.trim() ||
        DEFAULT_REGISTRATION_CLOSED_MESSAGE,
    };
  } catch (err) {
    console.warn('[PlanaDeck Auth] Failed to read app_settings:', err);
    return {
      registrationEnabled: true,
      registrationClosedMessage: DEFAULT_REGISTRATION_CLOSED_MESSAGE,
    };
  }
}

interface ProfileRow {
  id: string;
  full_name: string | null;
  account_type: AccountType | null;
  workspace_name: string | null;
  company_size: CompanySize | null;
  role: string | null;
  trial_started_at: string | null;
  is_paid: boolean | null;
  license_status?: string | null;
  terms_accepted_at?: string | null;
  terms_version?: string | null;
  privacy_accepted_at?: string | null;
  privacy_version?: string | null;
}

interface ProfileWriteValues {
  full_name: string;
  account_type: AccountType;
  workspace_name: string;
  company_size: CompanySize | null;
  role: string | null;
  trial_started_at: string;
  is_paid: boolean;
  terms_accepted_at?: string | null;
  terms_version?: string | null;
  privacy_accepted_at?: string | null;
  privacy_version?: string | null;
}

function isMissingConsentColumnError(error: PostgrestError | null): boolean {
  if (!error) return false;
  if (error.code === '42703' || error.code === 'PGRST204') return true;
  const msg = `${error.message} ${error.details ?? ''} ${error.hint ?? ''}`.toLowerCase();
  return (
    msg.includes('terms_accepted_at') ||
    msg.includes('terms_version') ||
    msg.includes('privacy_accepted_at') ||
    msg.includes('privacy_version')
  );
}

function stripConsentColumns(
  values: ProfileWriteValues
): Omit<
  ProfileWriteValues,
  'terms_accepted_at' | 'terms_version' | 'privacy_accepted_at' | 'privacy_version'
> {
  const {
    terms_accepted_at: _ta,
    terms_version: _tv,
    privacy_accepted_at: _pa,
    privacy_version: _pv,
    ...base
  } = values;
  return base;
}

export interface AuthActionResult {
  ok: boolean;
  session?: AuthSession;
  fieldErrors?: Record<string, string>;
  formError?: string;
  dbError?: string | null;
}

export interface HydratedSessionResult {
  session: AuthSession | null;
  dbError: string | null;
  suspended?: boolean;
}

export interface AuthRepository {
  getSession(): Promise<HydratedSessionResult | null>;
  hydrateSessionFromUser(authUser: User): Promise<HydratedSessionResult>;
  signUp(input: SignUpInput, now?: Date): Promise<AuthActionResult>;
  logIn(input: LoginInput, now?: Date): Promise<AuthActionResult>;
  requestPasswordReset(email: string): Promise<AuthActionResult>;
  updateUserPassword(newPassword: string): Promise<AuthActionResult>;
  updateProfileName(userId: string, fullName: string): Promise<AuthActionResult>;
  deleteOwnAccount(): Promise<AuthActionResult>;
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

  const metaFirstName =
    typeof meta.first_name === 'string' ? meta.first_name.trim() : '';
  const metaLastName =
    typeof meta.last_name === 'string' ? meta.last_name.trim() : '';
  const combinedMetaName = combineFullName(metaFirstName, metaLastName);

  const fullName =
    typeof meta.full_name === 'string' && meta.full_name.trim()
      ? meta.full_name.trim()
      : combinedMetaName || emailPrefix;

  const accountType: AccountType =
    meta.account_type === 'company' ? 'company' : 'individual';

  const workspaceName =
    typeof meta.workspace_name === 'string' && meta.workspace_name.trim()
      ? meta.workspace_name.trim()
      : suggestWorkspaceName(fullName) || 'My Studio';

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

  const termsAcceptedAt =
    typeof meta.terms_accepted_at === 'string' && meta.terms_accepted_at
      ? meta.terms_accepted_at
      : null;
  const termsVersion =
    typeof meta.terms_version === 'string' && meta.terms_version
      ? meta.terms_version
      : null;
  const privacyAcceptedAt =
    typeof meta.privacy_accepted_at === 'string' && meta.privacy_accepted_at
      ? meta.privacy_accepted_at
      : null;
  const privacyVersion =
    typeof meta.privacy_version === 'string' && meta.privacy_version
      ? meta.privacy_version
      : null;

  return {
    full_name: fullName,
    account_type: accountType,
    workspace_name: workspaceName,
    company_size: companySize,
    role,
    trial_started_at: trialStartedAt,
    is_paid: isPaid,
    terms_accepted_at: termsAcceptedAt,
    terms_version: termsVersion,
    privacy_accepted_at: privacyAcceptedAt,
    privacy_version: privacyVersion,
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
    licenseStatus: row.license_status ?? null,
    termsAcceptedAt: row.terms_accepted_at ?? fallbacks.terms_accepted_at ?? null,
    termsVersion: row.terms_version ?? fallbacks.terms_version ?? null,
    privacyAcceptedAt:
      row.privacy_accepted_at ?? fallbacks.privacy_accepted_at ?? null,
    privacyVersion: row.privacy_version ?? fallbacks.privacy_version ?? null,
    createdAt: authUser.created_at || fallbacks.trial_started_at,
  };
}

async function readOrWriteUserProfile(
  authUser: User,
  explicitValues?: ProfileWriteValues
): Promise<{ profile: UserProfile; dbError: string | null }> {
  const fallbacks = explicitValues ?? deriveFallbackValuesFromAuthUser(authUser);
  let supportsConsentColumns = true;

  let { data: existing, error: selectError } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS_WITH_CONSENT)
    .eq('id', authUser.id)
    .maybeSingle<ProfileRow>();

  if (selectError && isMissingConsentColumnError(selectError)) {
    supportsConsentColumns = false;
    const retry = await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', authUser.id)
      .maybeSingle<ProfileRow>();
    existing = retry.data;
    selectError = retry.error;
  }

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
    if (existing.license_status === 'suspended') {
      return {
        profile: mapRowToUserProfile(existing, authUser, fallbacks),
        dbError: null,
      };
    }

    const needsHydration =
      Boolean(explicitValues) ||
      !existing.full_name ||
      !existing.workspace_name ||
      !existing.trial_started_at ||
      existing.is_paid === null ||
      (supportsConsentColumns &&
        Boolean(fallbacks.terms_accepted_at) &&
        !existing.terms_accepted_at);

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
        ...(supportsConsentColumns
          ? {
              terms_accepted_at:
                existing.terms_accepted_at ??
                explicitValues?.terms_accepted_at ??
                fallbacks.terms_accepted_at ??
                null,
              terms_version:
                existing.terms_version ??
                explicitValues?.terms_version ??
                fallbacks.terms_version ??
                null,
              privacy_accepted_at:
                existing.privacy_accepted_at ??
                explicitValues?.privacy_accepted_at ??
                fallbacks.privacy_accepted_at ??
                null,
              privacy_version:
                existing.privacy_version ??
                explicitValues?.privacy_version ??
                fallbacks.privacy_version ??
                null,
            }
          : {}),
      };

      const activeColumns = supportsConsentColumns
        ? PROFILE_COLUMNS_WITH_CONSENT
        : PROFILE_COLUMNS;
      let { data: updated, error: updateError } = await supabase
        .from('profiles')
        .update(
          supportsConsentColumns
            ? mergedUpdate
            : stripConsentColumns(mergedUpdate)
        )
        .eq('id', authUser.id)
        .select(activeColumns)
        .maybeSingle<ProfileRow>();

      if (
        updateError &&
        supportsConsentColumns &&
        isMissingConsentColumnError(updateError)
      ) {
        supportsConsentColumns = false;
        const retry = await supabase
          .from('profiles')
          .update(stripConsentColumns(mergedUpdate))
          .eq('id', authUser.id)
          .select(PROFILE_COLUMNS)
          .maybeSingle<ProfileRow>();
        updated = retry.data;
        updateError = retry.error;
      }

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
    ...(supportsConsentColumns ? fallbacks : stripConsentColumns(fallbacks)),
  };
  const selectCols = supportsConsentColumns
    ? PROFILE_COLUMNS_WITH_CONSENT
    : PROFILE_COLUMNS;

  let { data: upserted, error: upsertError } = await supabase
    .from('profiles')
    .upsert(insertPayload, { onConflict: 'id' })
    .select(selectCols)
    .maybeSingle<ProfileRow>();

  if (
    upsertError &&
    supportsConsentColumns &&
    isMissingConsentColumnError(upsertError)
  ) {
    supportsConsentColumns = false;
    const retry = await supabase
      .from('profiles')
      .upsert(
        { id: authUser.id, ...stripConsentColumns(fallbacks) },
        { onConflict: 'id' }
      )
      .select(PROFILE_COLUMNS)
      .maybeSingle<ProfileRow>();
    upserted = retry.data;
    upsertError = retry.error;
  }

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
  const fallbackPayload = {
    id: authUser.id,
    ...(supportsConsentColumns ? fallbacks : stripConsentColumns(fallbacks)),
  };
  const { data: inserted, error: insertError } = await supabase
    .from('profiles')
    .insert(fallbackPayload)
    .select(supportsConsentColumns ? PROFILE_COLUMNS_WITH_CONSENT : PROFILE_COLUMNS)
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
    if (profile.licenseStatus === 'suspended') {
      await authRepository.signOut();
      return {
        session: null,
        dbError,
        suspended: true,
      };
    }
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
    const registrationSettings = await getRegistrationSettings();
    if (!registrationSettings.registrationEnabled) {
      return {
        ok: false,
        formError: registrationSettings.registrationClosedMessage,
      };
    }

    const validation = validateSignUpInput(input);
    if (!validation.valid) {
      return { ok: false, fieldErrors: validation.errors };
    }

    const normalizedEmail = normalizeEmail(input.email);
    const iso = now.toISOString();
    const firstName = input.firstName.trim();
    const lastName = input.lastName.trim();
    const fullName = combineFullName(firstName, lastName);

    const profileValues: ProfileWriteValues = {
      full_name: fullName,
      account_type: input.accountType,
      workspace_name: input.workspaceName.trim(),
      company_size:
        input.accountType === 'company'
          ? (input.companySize as CompanySize)
          : null,
      role: input.accountType === 'company' ? input.role.trim() : null,
      trial_started_at: iso,
      is_paid: false,
      terms_accepted_at: iso,
      terms_version: TERMS_VERSION,
      privacy_accepted_at: iso,
      privacy_version: PRIVACY_VERSION,
    };

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: input.password,
      options: {
        data: {
          ...profileValues,
          first_name: firstName,
          last_name: lastName,
        },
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
    const rememberMe = input.rememberMe !== false;
    setAuthSessionPersistence(rememberMe);
    if (!rememberMe) {
      persistRememberedEmail('', false);
    }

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

    persistRememberedEmail(normalizedEmail, rememberMe);

    const { profile, dbError } = await readOrWriteUserProfile(data.user);
    if (profile.licenseStatus === 'suspended') {
      await authRepository.signOut();
      return {
        ok: false,
        formError: ACCOUNT_SUSPENDED_MESSAGE,
      };
    }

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
    setAuthSessionPersistence(true);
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
      if (hydrated.suspended || !hydrated.session) {
        return {
          ok: false,
          formError: ACCOUNT_SUSPENDED_MESSAGE,
          dbError: dbError ?? hydrated.dbError,
        };
      }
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

  async deleteOwnAccount(): Promise<AuthActionResult> {
    try {
      const { error } = await supabase.rpc('delete_own_account');
      if (error) {
        console.error('[PlanaDeck Auth] delete_own_account error:', error);
        return {
          ok: false,
          formError:
            error.message || 'Unable to delete account. Please try again.',
        };
      }
      return { ok: true };
    } catch (err) {
      console.error('[PlanaDeck Auth] delete_own_account exception:', err);
      return {
        ok: false,
        formError:
          err instanceof Error
            ? err.message
            : 'Unable to delete account. Please try again.',
      };
    }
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

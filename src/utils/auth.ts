import {
  AuthValidationResult,
  COMPANY_SIZE_OPTIONS,
  CompanySize,
  LoginInput,
  SignUpInput,
} from '../types/auth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MIN_PASSWORD_LENGTH = 6;
export const REMEMBERED_EMAIL_STORAGE_KEY = 'planadeck_remembered_email';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultLocalStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readRememberedEmail(
  storage: StorageLike | null = getDefaultLocalStorage()
): string {
  if (!storage) return '';
  try {
    const raw = storage.getItem(REMEMBERED_EMAIL_STORAGE_KEY);
    return typeof raw === 'string' ? raw.trim() : '';
  } catch {
    return '';
  }
}

export function persistRememberedEmail(
  email: string,
  rememberMe: boolean,
  storage: StorageLike | null = getDefaultLocalStorage()
): void {
  if (!storage) return;
  try {
    if (rememberMe) {
      const normalized = normalizeEmail(email);
      if (normalized) {
        storage.setItem(REMEMBERED_EMAIL_STORAGE_KEY, normalized);
      }
    } else {
      storage.removeItem(REMEMBERED_EMAIL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private-browsing access errors
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(normalizeEmail(email));
}

export function combineFullName(firstName: string, lastName: string): string {
  return `${firstName.trim()} ${lastName.trim()}`.trim();
}

/**
 * Generates a friendly workspace name suggestion from a user's full name.
 * Example: "Alex Rivera" -> "Alex's Workspace"
 */
export function suggestWorkspaceName(fullName: string): string {
  const firstWord = fullName.trim().split(/\s+/)[0] ?? '';
  if (!firstWord) return '';
  const suffix = firstWord.toLowerCase().endsWith('s') ? "'" : "'s";
  return `${firstWord}${suffix} Studio`;
}

export function getUserInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Deterministic lightweight verifier for localStorage MVP credential checks
 * (not a substitute for server-side bcrypt/Argon2 — replace with Supabase Auth in production).
 */
export function deriveLocalPasswordVerifier(
  email: string,
  password: string
): string {
  const input = `planadeck_mvp_v1:${normalizeEmail(email)}:${password}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `v1_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export function validateSignUpInput(input: SignUpInput): AuthValidationResult {
  const errors: Record<string, string> = {};

  if (!input.firstName.trim()) {
    errors.firstName = 'Please enter your first name.';
  }

  if (!input.lastName.trim()) {
    errors.lastName = 'Please enter your last name.';
  }

  if (!input.workspaceName.trim()) {
    errors.workspaceName =
      input.accountType === 'company'
        ? 'Please enter your company or studio name.'
        : 'Please enter a studio name.';
  }

  if (input.accountType === 'company') {
    if (
      !input.companySize ||
      !COMPANY_SIZE_OPTIONS.includes(input.companySize as CompanySize)
    ) {
      errors.companySize = 'Please select your company size.';
    }
    if (!input.role.trim()) {
      errors.role = 'Please enter your role or title.';
    }
  }

  if (!input.email.trim()) {
    errors.email =
      input.accountType === 'company'
        ? 'Please enter your work email address.'
        : 'Please enter your email address.';
  } else if (!isValidEmail(input.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!input.password.trim()) {
    errors.password = 'Please create a password.';
  } else if (input.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (!input.acceptedLegal) {
    errors.acceptedLegal =
      'Please agree to the Terms of Service and Privacy Policy to create your account.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateLoginInput(input: LoginInput): AuthValidationResult {
  const errors: Record<string, string> = {};

  if (!input.email.trim()) {
    errors.email = 'Please enter your email address.';
  } else if (!isValidEmail(input.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!input.password) {
    errors.password = 'Please enter your password.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validatePasswordResetEmail(email: string): AuthValidationResult {
  const errors: Record<string, string> = {};

  if (!email.trim()) {
    errors.email = 'Please enter your email address.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateNewPassword(
  newPassword: string,
  confirmPassword?: string
): AuthValidationResult {
  const errors: Record<string, string> = {};

  if (!newPassword) {
    errors.password = 'Please enter a new password.';
  } else if (newPassword.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (confirmPassword !== undefined) {
    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your new password.';
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

import { createClient, SupabaseClient } from '@supabase/supabase-js';

const viteEnv =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env
    : undefined;

const rawUrl =
  viteEnv?.VITE_SUPABASE_URL ??
  (typeof process !== 'undefined' ? process.env?.VITE_SUPABASE_URL : undefined) ??
  '';

const rawAnonKey =
  viteEnv?.VITE_SUPABASE_ANON_KEY ??
  (typeof process !== 'undefined'
    ? process.env?.VITE_SUPABASE_ANON_KEY
    : undefined) ??
  '';

export const supabaseUrl = rawUrl.trim();
export const supabaseAnonKey = rawAnonKey.trim();

export const supabaseConfigError =
  !supabaseUrl || !supabaseAnonKey
    ? 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env.local. Restart the Vite dev server after updating environment variables.'
    : null;

if (supabaseConfigError) {
  console.error(`[PlanaDeck Supabase] ${supabaseConfigError}`);
}

const SESSION_SCOPE_KEY = 'planadeck_session_scope';

export interface AuthStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function createAdaptiveAuthStorage(
  localStore: AuthStorageLike | null,
  sessionStore: AuthStorageLike | null
): AuthStorageLike {
  const isSessionScoped = (): boolean => {
    try {
      return sessionStore?.getItem(SESSION_SCOPE_KEY) === 'session';
    } catch {
      return false;
    }
  };

  return {
    getItem(key: string): string | null {
      try {
        const sessionVal = sessionStore?.getItem(key) ?? null;
        if (sessionVal !== null) return sessionVal;
        if (isSessionScoped()) return null;
        return localStore?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    setItem(key: string, value: string): void {
      try {
        if (isSessionScoped()) {
          sessionStore?.setItem(key, value);
          localStore?.removeItem(key);
        } else {
          localStore?.setItem(key, value);
          sessionStore?.removeItem(key);
        }
      } catch {
        // Ignore storage errors in restricted environments
      }
    },
    removeItem(key: string): void {
      try {
        sessionStore?.removeItem(key);
      } catch {
        // Ignore
      }
      try {
        localStore?.removeItem(key);
      } catch {
        // Ignore
      }
    },
  };
}

export function setAuthSessionPersistence(rememberMe: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (rememberMe) {
      window.sessionStorage?.removeItem(SESSION_SCOPE_KEY);
    } else {
      window.sessionStorage?.setItem(SESSION_SCOPE_KEY, 'session');
      // Clear any previously persisted Supabase auth keys from localStorage
      // so the session remains strictly scoped to the current tab/window.
      if (window.localStorage) {
        const keysToRemove: string[] = [];
        for (let i = 0; i < window.localStorage.length; i += 1) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
            keysToRemove.push(k);
          }
        }
        for (const k of keysToRemove) {
          window.localStorage.removeItem(k);
        }
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

const adaptiveAuthStorage =
  typeof window !== 'undefined'
    ? createAdaptiveAuthStorage(
        (() => {
          try {
            return window.localStorage;
          } catch {
            return null;
          }
        })(),
        (() => {
          try {
            return window.sessionStorage;
          } catch {
            return null;
          }
        })()
      )
    : undefined;

const globalForSupabase = globalThis as unknown as {
  __planadeckSupabase?: SupabaseClient;
};

export const supabase: SupabaseClient =
  globalForSupabase.__planadeckSupabase ??
  createClient(
    supabaseUrl || 'https://placeholder.supabase.co',
    supabaseAnonKey || 'placeholder-anon-key',
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: adaptiveAuthStorage,
      },
    }
  );

if (viteEnv?.DEV) {
  globalForSupabase.__planadeckSupabase = supabase;
}

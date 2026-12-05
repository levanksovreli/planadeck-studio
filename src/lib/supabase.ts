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
        storage: typeof window !== 'undefined' ? window.localStorage : undefined,
      },
    }
  );

if (viteEnv?.DEV) {
  globalForSupabase.__planadeckSupabase = supabase;
}

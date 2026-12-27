import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

export const SUPABASE_PROJECT_REF = 'wgybqviznfqgaclptvgh';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
  `https://${SUPABASE_PROJECT_REF}.supabase.co`;
const supabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  'sb_publishable_wYUT3Bn2JtMj3ZabSkBvUg_qvPwY7ox';

export const SUPABASE_CALLBACK_URL = `${supabaseUrl.replace(/\/$/, '')}/auth/v1/callback`;
export const SUPABASE_AUTH_PROVIDERS_URL = `https://supabase.com/dashboard/project/${SUPABASE_PROJECT_REF}/auth/providers`;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl!, supabasePublishableKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export interface GoogleSignInResult {
  error: string | null;
  needsProviderSetup?: boolean;
}

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  if (!supabase) {
    return {
      error: 'Variáveis do Supabase não encontradas no arquivo .env.',
    };
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('provider is not enabled') || msg.includes('unsupported provider')) {
      return {
        error: 'O provedor Google ainda precisa ser ativado no painel do Supabase.',
        needsProviderSetup: true,
      };
    }
    return { error: error.message };
  }

  return { error: null };
}

export async function signOutUser(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

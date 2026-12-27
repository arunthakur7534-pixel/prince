import {createClient, type SupabaseClient} from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

const isPlaceholder = (value: string) =>
  !value ||
  value.includes('YOUR_PROJECT_ID') ||
  value.includes('YOUR_SUPABASE_ANON_KEY');

export const isSupabaseConfigured =
  !isPlaceholder(supabaseUrl) && !isPlaceholder(supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const SUPABASE_ENV_INFO = {
  configured: isSupabaseConfigured,
  urlPreview: isSupabaseConfigured ? supabaseUrl : 'Not connected (Demo Preview Mode)',
};

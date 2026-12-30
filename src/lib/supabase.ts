import { createClient } from '@supabase/supabase-js';

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
// Normalize bare project ref (e.g. "gzpxyziedlvnzywxlxoq") into a full Supabase URL
const supabaseUrl =
  rawSupabaseUrl && !rawSupabaseUrl.includes('://') && /^[a-z0-9-]+$/i.test(rawSupabaseUrl)
    ? `https://${rawSupabaseUrl}.supabase.co`
    : rawSupabaseUrl;
const supabasePublicKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabasePublicKey &&
    !supabaseUrl.includes('your-project-ref') &&
    !supabasePublicKey.includes('your_key_here')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublicKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;

export { supabaseUrl, supabasePublicKey };

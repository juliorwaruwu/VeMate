import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

console.log('[VeMate] Supabase URL:', supabaseUrl);
console.log('[VeMate] Supabase key exists:', !!supabaseAnonKey);

try {
  if (supabaseUrl) {
    console.log('[VeMate] URL valid:', new URL(supabaseUrl).toString());
  }
} catch {
  console.error('[VeMate] INVALID SUPABASE URL');
}

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase configuration. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in client/.env'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
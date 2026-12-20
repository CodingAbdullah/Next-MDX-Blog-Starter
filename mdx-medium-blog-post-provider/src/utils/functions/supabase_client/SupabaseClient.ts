import { createClient, SupabaseClient } from '@supabase/supabase-js';
import getSupabaseConfig from './SupabaseConfig';

// Anonymous (public, RLS-restricted) Supabase client used for all public reads and the CLI.
// No session is persisted: it never acts on behalf of a signed-in user.
const getSupabaseClient = (): SupabaseClient => {
    const { url, anonKey } = getSupabaseConfig();

    return createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
};

export default getSupabaseClient;

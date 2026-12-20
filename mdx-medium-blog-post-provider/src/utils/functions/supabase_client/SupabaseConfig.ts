// Shared Supabase connection settings for every client in the app (anon, server/auth, CLI).
// SUPABASE_URL / SUPABASE_ANON_KEY take precedence. The fallbacks are the public demo
// project this starter kit ships with (an anon key is public by design and gated by RLS),
// so a fresh clone still renders without any configuration.
const DEMO_SUPABASE_URL = "https://vssfecrjoeeinwredhfj.supabase.co";
const DEMO_SUPABASE_ANON_KEY =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZzc2ZlY3Jqb2VlaW53cmVkaGZqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDU5MTM3ODAsImV4cCI6MjA2MTQ4OTc4MH0.d8k2y9NQL313D8DS53_DI3tLgxYpBnyRAX7jouVaENo";

export interface SupabaseConfig {
    url: string;
    anonKey: string;
}

export default function getSupabaseConfig(): SupabaseConfig {
    return {
        url: process.env.SUPABASE_URL?.trim() || DEMO_SUPABASE_URL,
        anonKey: process.env.SUPABASE_ANON_KEY?.trim() || DEMO_SUPABASE_ANON_KEY,
    };
}

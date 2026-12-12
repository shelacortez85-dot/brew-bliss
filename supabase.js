// ==========================================
// BREW AND BLISS CAFE - SUPABASE CLIENT
// ==========================================

const SUPABASE_URL = "https://dbhaeofujzhbslsipwpc.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_P0EHk0Ui5aQ1XF7ffn27kw_VUphW_Yo";

if (!window.supabase || typeof window.supabase.createClient !== "function") {
  console.error(
    "Supabase CDN script failed to load. Check your <script src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'></script> tag."
  );
}

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

window.db = db;

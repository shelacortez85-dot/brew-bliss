// ==========================================
// BREW AND BLISS CAFE - SUPABASE CLIENT
// ==========================================

(function initBrewAndBlissSupabase() {
  const SUPABASE_URL = "https://dbhaeofujzhbslsipwpc.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_P0EHk0Ui5aQ1XF7ffn27kw_VUphW_Yo";

  const sdk = window.supabase;
  if (!sdk || typeof sdk.createClient !== "function") {
    console.error("Supabase SDK failed to load. Check the @supabase/supabase-js@2 script tag.");
    window.db = null;
    return;
  }

  window.db = sdk.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });
})();

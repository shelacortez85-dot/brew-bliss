const SUPABASE_URL = "https://dbhaeofujzhbslsipwpc.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_P0EHk0Ui5aQ1XF7ffn27kw_VUphW_Yo";

(function initBrewAndBlissSupabase() {
  const sdk = window.supabase;

  if (!sdk || typeof sdk.createClient !== "function") {
    console.error(
      "Supabase JS SDK not loaded. Ensure @supabase/supabase-js@2 is included before supabase.js."
    );
    window.db = null;
    return;
  }

  const client = sdk.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: window.localStorage
    }
  });

  window.db = client;
})();

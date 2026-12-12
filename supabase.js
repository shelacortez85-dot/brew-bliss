const SUPABASE_URL = "https://dbhaeofujzhbslsipwpc.supabase.co";
const SUPABASE_KEY = "sb_publishable_P0EHk0Ui5aQ1XF7ffn27kw_VUphW_Yo";

window.db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
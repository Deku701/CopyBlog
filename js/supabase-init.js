const SUPABASE_URL = 'https://axqgngvujvkzkhpijktq.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_LI4uMfhzJaIypVJlOoqE_g_U9do64M3';

// Shield: Only warn if the user hasn't replaced the placeholder keys
if (SUPABASE_URL === 'YOUR_SUPABASE_URL_HERE' || !SUPABASE_URL) {
    console.warn('Supabase credentials missing. Please add them to js/supabase-init.js');
}

// Global "supabase" from the CDN is used to create the client instance
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Export instance globally for all other scripts (admin.js, main.js, tracker.js) to use
window.supabase = supabaseClient;

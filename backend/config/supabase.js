const { createClient } = require('@supabase/supabase-js');
const { config } = require('./env');

let supabaseClient = null;

function getSupabaseClient() {
  if (!config.hasSupabaseStorage) {
    return null;
  }
  if (!supabaseClient) {
    supabaseClient = createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return supabaseClient;
}

module.exports = { getSupabaseClient };

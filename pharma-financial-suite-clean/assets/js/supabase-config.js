const SupabaseConfig = (function() {
  // Default/fallback — override via window.__PHARMA_SUPABASE_CONFIG = { url: '...', key: '...' } (e.g. from server or build env)
  const DEFAULT_URL = 'https://uyrmuqogqpkrzsgcfrzq.supabase.co';
  const DEFAULT_KEY = 'sb_publishable_IPaVb8SKTNqVExOVrDIQlA_gvsn1Xlg';

  let client = null;

  function getConfig() {
    if (typeof window !== 'undefined' && window.__PHARMA_SUPABASE_CONFIG && window.__PHARMA_SUPABASE_CONFIG.url && window.__PHARMA_SUPABASE_CONFIG.key) {
      return { url: window.__PHARMA_SUPABASE_CONFIG.url, key: window.__PHARMA_SUPABASE_CONFIG.key };
    }
    return { url: DEFAULT_URL, key: DEFAULT_KEY };
  }

  function init() {
    if (client) return client;

    if (typeof window !== 'undefined' && typeof window.supabase === 'undefined') {
      console.error('Supabase library not loaded via CDN');
      return null;
    }

    try {
      const { url: SUPABASE_URL, key: SUPABASE_KEY } = getConfig();
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          storage: window.localStorage
        },
        db: { schema: 'public' },
        realtime: { params: { eventsPerSecond: 10 } }
      });
      console.log('[SupabaseConfig] Client initialized (Singleton)');
    } catch (e) {
      console.error('[SupabaseConfig] Init failed', e);
    }
    return client;
  }

  function getClient() {
    if (!client) return init();
    return client;
  }

  /** Create a Supabase client for testing (e.g. settings "Test connection"). Uses the library; does not replace the singleton. */
  function createClientForTest(url, key) {
    if (typeof window === 'undefined' || !window.supabase || typeof window.supabase.createClient !== 'function') return null;
    try {
      return window.supabase.createClient(url, key);
    } catch (e) {
      return null;
    }
  }

  return {
    init,
    getClient,
    getConfig,
    createClientForTest
  };
})();

window.SupabaseConfig = SupabaseConfig;
// Expose for settings "Test connection" button (app.js expects window.__supabaseCreateClient)
if (typeof window !== 'undefined' && window.SupabaseConfig && window.SupabaseConfig.createClientForTest) {
  window.__supabaseCreateClient = function(url, key) { return window.SupabaseConfig.createClientForTest(url, key); };
}

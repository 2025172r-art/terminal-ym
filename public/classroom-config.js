/*
 * CLASSROOM public browser configuration.
 * The YouTube key is visible to visitors by design: restrict it in Google Cloud
 * to YouTube Data API v3 and the exact Render HTTPS referrer.
 * Never put a service-role key or other secret in this file.
 */
window.CLASSROOM_CONFIG = Object.freeze({
  GOOGLE_CSE_CX: "PASTE_GOOGLE_PROGRAMMABLE_SEARCH_ENGINE_ID",
  YOUTUBE_API_KEY: "PASTE_RESTRICTED_YOUTUBE_DATA_API_KEY",
  SUPABASE_URL: "https://cxnuodmwgjpyjmupimlp.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_5JFBVP3-poCGMnWk9vgnqQ_7q9ewOAz",
  THEATER_CHANNEL: "classroom-global-theater-2026"
});

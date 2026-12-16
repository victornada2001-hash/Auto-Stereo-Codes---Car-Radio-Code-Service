export function isCardTestEnabled() {
  const testDb = process.env.SUPABASE_CARD_TEST_URL?.replace(/\/$/, "");
  const liveDb = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const isolatedEnvironment = process.env.VERCEL_ENV === "preview"
    || (!process.env.VERCEL_ENV && process.env.NODE_ENV === "development");
  return isolatedEnvironment && process.env.PAYPAL_CARD_TEST === "1"
    && process.env.PAYPAL_MODE === "sandbox"
    && Boolean(testDb && testDb.toLowerCase() !== liveDb?.toLowerCase()
      && process.env.SUPABASE_CARD_TEST_SECRET_KEY
      && process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET
      && (process.env.PAYPAL_SESSION_SECRET?.length ?? 0) >= 24);
}

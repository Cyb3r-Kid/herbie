export function canTakePayments(env: Record<string, string | undefined>) {
  return Boolean(
    env.RAZORPAY_KEY_ID &&
    env.RAZORPAY_KEY_SECRET &&
    env.SUPABASE_SERVICE_ROLE_KEY &&
    (env.RAZORPAY_KEY_ID.startsWith("rzp_test_") ||
      env.HERBIE_CATALOG_MODE === "live"),
  );
}

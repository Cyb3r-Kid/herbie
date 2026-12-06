import { Checkout } from "@/components/checkout";
import { currentUser, supabase, configured } from "@/lib/supabase/server";
import { paymentsConfigured } from "@/lib/payments";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};
export default async function CheckoutPage() {
  const user = await currentUser(),
    db = await supabase();
  const { data: addresses } =
    user && db
      ? await db.from("addresses").select("*").eq("user_id", user.id)
      : { data: [] };
  return (
    <Checkout
      signedIn={!!user}
      payments={configured() && paymentsConfigured()}
      testMode={process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_") || false}
      addresses={addresses || []}
      email={user?.email || ""}
    />
  );
}

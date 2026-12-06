import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth";
import { currentUser, configured } from "@/lib/supabase/server";
export const metadata = {
  title: "Reset Your Password",
  robots: { index: false, follow: false },
};
export default async function Reset() {
  if (!(await currentUser())) redirect("/login");
  return <AuthForm initial="reset" configured={configured()} />;
}

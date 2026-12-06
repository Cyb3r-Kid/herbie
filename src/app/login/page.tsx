import { redirect } from "next/navigation";
import { configured, currentUser } from "@/lib/supabase/server";
import { AuthForm } from "@/components/auth";
export const metadata = {
  title: "Your HERBIE Account",
  robots: { index: false, follow: false },
};
export default async function Login() {
  if (await currentUser()) redirect("/account");
  return <AuthForm configured={configured()} />;
}

import { catalog } from "@/lib/data";
import { Shop } from "@/components/shop";
export const metadata = {
  title: "The Shop — Indoor Gardening Kits & Seeds",
  description:
    "Explore beginner-friendly microgreens kits, indoor herb growing kits, seeds and growing essentials in India.",
  alternates: { canonical: "/shop" },
};
export default async function ShopPage() {
  return <Shop {...await catalog()} />;
}

import { CartContent } from "@/components/cart";
export const metadata = {
  title: "Your Bag",
  robots: { index: false, follow: false },
};
export default function CartPage() {
  return (
    <div className="container standard-page">
      <p className="eyebrow">GOOD THINGS ARE TAKING ROOT</p>
      <h1>
        Your little <em>garden bag.</em>
      </h1>
      <CartContent full />
    </div>
  );
}

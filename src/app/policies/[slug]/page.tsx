import { notFound } from "next/navigation";
import Link from "next/link";
const policies: Record<
  string,
  { title: string; intro: string; sections: [string, string][] }
> = {
  shipping: {
    title: "Shipping & delivery",
    intro: "A little care, from our garden to your door.",
    sections: [
      [
        "Store preview",
        "HERBIE is currently in setup. Product prices, delivery charges and catalogue availability are configurable preview values. Ordering will become available when the store and payment services are connected.",
      ],
      [
        "Delivery in India",
        "The configured delivery charge is ₹79, with free delivery for orders of ₹1,499 or more. Checkout calculates the charge from server-validated product totals. Delivery serviceability, dispatch time and estimated delivery dates must be confirmed by the store before live ordering.",
      ],
      [
        "Following your parcel",
        "When real tracking details have been assigned, they appear in your account order details. We do not show estimated tracking events as confirmed events.",
      ],
      [
        "Your delivery details",
        "Please provide a complete building and street address, a valid Indian mobile number and a six-digit PIN code. Contact the store promptly if an address needs to change.",
      ],
    ],
  },
  returns: {
    title: "Returns & care",
    intro: "We want every growing beginning to feel well looked after.",
    sections: [
      [
        "Before live ordering",
        "This is a store preview. The store operator must publish the final return window, eligibility, refund timelines and contact details before accepting live purchases. This page does not promise a return entitlement beyond applicable rights.",
      ],
      [
        "Damaged or incorrect items",
        "Keep the parcel and packaging. Take clear photographs of any damage and the items received, and contact the store with your order reference as soon as possible.",
      ],
      [
        "Growing materials",
        "Seeds and growing media are sensitive to storage and growing conditions. Follow the supplied guidance and contact the store with details of your setup if you need help. A specific germination result cannot be guaranteed from a preview description.",
      ],
      [
        "Cancellations & refunds",
        "Cancellation requests depend on dispatch and payment status. A cancelled paid order is marked as awaiting refund until a real refund has been processed. No simulated refund is treated as complete.",
      ],
    ],
  },
  privacy: {
    title: "Privacy policy",
    intro: "A little clarity about the details you share.",
    sections: [
      [
        "What the store uses",
        "When configured, HERBIE stores your account profile, delivery addresses, order details and saved favourites in Supabase. Razorpay processes payments; card numbers are not stored by this application.",
      ],
      [
        "Your device",
        "Your shopping bag and guest wishlist are stored in your browser’s local storage. A checkout reference is stored in session storage to avoid creating duplicate orders on repeated requests. Authentication uses secure session cookies through Supabase.",
      ],
      [
        "Newsletter",
        "The newsletter saves an email address and a record of subscription consent only after a successful database write. Subscribing is optional. To unsubscribe or request data access or deletion, contact the store. No marketing emails are sent by this codebase without a separately configured sending service.",
      ],
      [
        "Access & retention",
        "Customers can access their own private records. Authorised store administrators can manage orders and customer information. The operator must publish its legal business identity, privacy contact and retention schedule before launch.",
      ],
      [
        "Your choices",
        "You can remove saved addresses and wishlist items in your account and clear guest data through your browser. Ask the store for a copy of your data or account deletion. Order records may need to be retained for operational or legal requirements.",
      ],
    ],
  },
  terms: {
    title: "Terms of use",
    intro: "The helpful things to know before you start growing.",
    sections: [
      [
        "Store preview",
        "This application is in setup. Catalogue images are illustrative and prices are configurable demo values until the operator publishes the live catalogue. No genuine reviews, certifications or sales figures are claimed.",
      ],
      [
        "Orders & payment",
        "A submitted payment attempt is not a confirmed purchase. The server verifies payment signatures, matches the provider order and validates the captured amount before confirming an order. Failed, pending and cancelled attempts may require reconciliation.",
      ],
      [
        "Product information",
        "Read the included-items list carefully. Natural growth varies with seed variety, light, temperature, water and care. Product images may show styling elements that are not included.",
      ],
      [
        "Accounts",
        "Keep your account credentials private. You are responsible for the accuracy of the delivery details you submit. Customer data is accessible only through authorised account sessions.",
      ],
      [
        "Before launch",
        "The operator must supply its legal business name, registered address, support contact, tax information where required and final sales policies before live trading. This setup copy is not a substitute for the operator’s reviewed terms.",
      ],
    ],
  },
};
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return {
    title: policies[slug]?.title || "Policy",
    alternates: { canonical: `/policies/${slug}` },
  };
}
export default async function Policy({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = policies[slug];
  if (!p) notFound();
  return (
    <>
      <header className="editorial-header">
        <p className="eyebrow">THE HELPFUL THINGS</p>
        <h1>{p.title}</h1>
        <p>{p.intro}</p>
      </header>
      <div className="prose">
        {p.sections.map(([title, text]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </section>
        ))}
        <Link className="text-link" href="/contact">
          A little help from HERBIE
        </Link>
      </div>
    </>
  );
}

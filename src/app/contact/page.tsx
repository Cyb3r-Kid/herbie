import Link from "next/link";
import { BookOpen, Mail } from "lucide-react";
import { getContent } from "@/lib/data";
export const metadata = {
  title: "A Little Help — Contact HERBIE",
  description:
    "Find answers to common growing and ordering questions, or get in touch with HERBIE.",
  alternates: { canonical: "/contact" },
};
export default async function Contact() {
  const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;
  const content = await getContent();
  const defaults = [
    [
      "I’ve never grown anything before. Is this for me?",
      "Absolutely. Our kits are designed as a welcoming first step, with simple instructions. Start small, follow your seed guide, and learn as you go.",
    ],
    [
      "How much space do I need?",
      "A small, bright spot is a good start. Look at the included items and specifications on each product page to choose a kit that fits your home.",
    ],
    [
      "When will I see my first harvest?",
      "Microgreens commonly take around 5–14 days, depending on variety and conditions. Culinary herbs usually take longer. Follow the specific timeline on your product and seed packet.",
    ],
    [
      "Do you deliver across India?",
      "The store is being prepared for India-wide ordering. Delivery serviceability and dispatch estimates must be confirmed before launch. See the shipping page for current information.",
    ],
    [
      "What if something arrives damaged?",
      "Keep the packaging and take clear photos of the parcel and contents. Contact the store with your order reference. Our returns policy explains the current process.",
    ],
    [
      "Where is my order?",
      "Sign in and open your order details. Tracking information appears only once it has been added by the store.",
    ],
  ];
  let faqs = defaults;
  try {
    if (content.faq)
      faqs = (
        JSON.parse(content.faq) as { question: string; answer: string }[]
      ).map((f) => [f.question, f.answer]);
  } catch {}
  return (
    <div className="container standard-page">
      <p className="eyebrow">A LITTLE HELP ALONG THE WAY</p>
      <h1>
        Let’s keep <em>growing.</em>
      </h1>
      <div className="contact-grid">
        <div>
          <p className="page-description">
            A question about your kit? Not quite sure where to begin? Good
            growing starts with a little conversation.
          </p>
          <div className="contact-box">
            <Mail size={26} />
            <h3>Say a little hello.</h3>
            {email ? (
              <>
                <p>
                  For order or growing questions, send us your order reference
                  and a little about what you need.
                </p>
                <a className="text-link" href={`mailto:${email}`}>
                  {email}
                </a>
              </>
            ) : (
              <p>
                Our support channel is being set up. Contact details will appear
                here before the store opens for orders.
              </p>
            )}
          </div>
          <div className="contact-box">
            <BookOpen size={26} />
            <h3>A little guidance, anytime.</h3>
            <p>
              Find practical growing advice, from your first sowing to your
              first harvest.
            </p>
            <Link className="text-link" href="/learn">
              Visit the growing journal
            </Link>
          </div>
        </div>
        <section className="accordions" id="faq">
          <h2>
            A few helpful <em>answers.</em>
          </h2>
          {faqs.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </div>
    </div>
  );
}

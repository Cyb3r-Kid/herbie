import Link from "next/link";
import Image from "next/image";
import { media } from "@/lib/catalog";
import { Sprout, Sun, Heart } from "lucide-react";
export const metadata = {
  title: "Our Story — Small Gardens, A Little More Life",
  description:
    "HERBIE makes indoor gardening simple, thoughtful and welcoming. A little space is all you need to start.",
  alternates: { canonical: "/our-story" },
};
export default function Story() {
  return (
    <>
      <header className="editorial-header">
        <p className="eyebrow">A LITTLE CLOSER TO WHAT MATTERS</p>
        <h1>
          Small gardens.
          <br />
          <em>A little more life.</em>
        </h1>
        <p>
          HERBIE began with a simple belief: everyone deserves a little room for
          nature.
        </p>
      </header>
      <div className="story-section">
        <div className="story-visual">
          <Image
            src={media.monstera}
            fill
            sizes="(max-width: 760px) 100vw, 50vw"
            alt="An indoor monstera, reaching towards the light"
          />
        </div>
        <div className="story-copy">
          <p className="eyebrow">OUR ROOTS</p>
          <h2>
            A little space.
            <br />
            <em>Endless possibility.</em>
          </h2>
          <p>
            Life in an apartment can feel a long way from the soil. Between busy
            days, small spaces, and the feeling that gardening is for someone
            else, it’s easy to never begin.
          </p>
          <p>
            We’re here to make that first step feel simple. A tray on the
            kitchen counter. Herbs by the window. A few new leaves to look
            forward to.
          </p>
          <p>
            With thoughtful growing kits, carefully chosen seeds, and clear
            guidance, HERBIE helps you find the gardener that was always a
            little bit there.
          </p>
          <Link className="text-link" href="/shop">
            Find your little beginning
          </Link>
        </div>
      </div>
      <section className="container section">
        <div className="center section-intro">
          <p className="eyebrow">THE THINGS WE GROW BY</p>
          <h2>
            Simple by nature.
            <br />
            <em>Thoughtful by choice.</em>
          </h2>
        </div>
        <div className="steps-grid">
          {[
            {
              Icon: Sprout,
              title: "Make growing simple.",
              text: "Clear instructions and thoughtfully assembled essentials. A welcoming start for every beginner.",
            },
            {
              Icon: Sun,
              title: "Bring nature closer.",
              text: "A moment of sunlight. A new leaf. Small reminders to slow down and notice the everyday.",
            },
            {
              Icon: Heart,
              title: "Grow with care.",
              text: "Reusable containers and practical guidance, with room to learn, make mistakes, and begin again.",
            },
          ].map(({ Icon, title, text }) => (
            <div className="step" key={title}>
              <div className="step-icon">
                <Icon size={34} strokeWidth={1} />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="community-note">
        <h2>
          One little beginning.
          <br />
          <em>Something wonderful.</em>
        </h2>
        <Link className="button" href="/shop">
          Bring a little nature home
        </Link>
      </section>
    </>
  );
}

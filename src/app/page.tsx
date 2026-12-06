import Link from "@/components/link";
import Image from "next/image";
import {
  Sprout,
  Sun,
  BookOpen,
  HeartHandshake,
  Leaf,
  PackageCheck,
  Flower2,
  ScanLine,
} from "lucide-react";
import { catalog, getArticles, getContent } from "@/lib/data";
import { media } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";
import { Newsletter } from "@/components/newsletter";
import { Reveal } from "@/components/reveal";
import { AmbientVideo } from "@/components/ambient-video";
export const metadata = { alternates: { canonical: "/" } };
export default async function Home() {
  const [{ products, categories, demo }, articles, content] = await Promise.all(
    [catalog(), getArticles(), getContent()],
  );
  return (
    <>
      <section className="hero">
        <AmbientVideo
          src={media.hero}
          poster={media.heroPoster}
          className="hero-video"
          label="Sunlit botanical leaves moving gently"
        />
        <div className="hero-shade" />
        <div className="container hero-content">
          <div className="hero-eyebrow">
            <span /> {content.hero_eyebrow || "A LITTLE GREEN. A LOT OF GOOD."}
          </div>
          <h1>
            {content.hero_title ? (
              <span style={{ whiteSpace: "pre-line" }}>
                {content.hero_title}
              </span>
            ) : (
              <>
                Bring nature
                <br />
                <em>closer.</em>
              </>
            )}
          </h1>
          <p>
            {content.hero_description || (
              <>
                A windowsill. A little sunshine. A fresh beginning.
                <br className="desktop-break" /> Discover the simple joy of
                growing something
                <br className="desktop-break" /> of your own.
              </>
            )}
          </p>
          <div className="hero-actions">
            <Link className="button button-cream" href="/shop">
              Find your first growing kit <Sprout size={19} />
            </Link>
            <Link className="hero-secondary" href="/our-story">
              Meet HERBIE
            </Link>
          </div>
          <div className="hero-footnote">
            <span className="tiny-sun">✺</span> MADE FOR SMALL SPACES & BIG
            LITTLE DREAMS
          </div>
        </div>
        <div className="hero-side-note">SLOW DOWN. GROW SOMETHING.</div>
        <div className="hero-caption">
          <Leaf size={16} /> Your everyday, a little greener.
        </div>
      </section>
      <section className="trust-strip">
        <div className="container trust-grid">
          {[
            [Sprout, "New to growing? You belong here."],
            [Leaf, "Thoughtfully selected seeds"],
            [BookOpen, "Simple, step-by-step guides"],
            [HeartHandshake, "A little help along the way"],
          ].map(([Icon, text]) => {
            const I = Icon as typeof Sprout;
            return (
              <div key={String(text)}>
                <I size={24} strokeWidth={1.3} />
                <span>{String(text)}</span>
              </div>
            );
          })}
        </div>
      </section>
      <section className="section category-section" id="categories">
        <div className="container">
          <Reveal className="section-heading">
            <div>
              <p className="eyebrow">THERE’S A LITTLE GARDENER IN ALL OF US</p>
              <h2>
                Find your kind of <em>green.</em>
              </h2>
            </div>
            <p>
              For your kitchen, your little corner,
              <br />
              or someone you love.
            </p>
          </Reveal>
          <div className="category-grid">
            {categories.map((c, i) => (
              <Link
                className={`category-card category-${i}`}
                href={`/shop?category=${c.id}`}
                key={c.id}
              >
                <div className="category-photo">
                  <Image
                    src={c.image}
                    alt={c.name}
                    fill
                    sizes="(max-width: 600px) 43vw, 20vw"
                  />
                  <span className="category-explore">Explore</span>
                </div>
                <h3>{c.name}</h3>
                <p>{c.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="section bestsellers">
        <div className="container">
          <Reveal className="section-heading">
            <div>
              <p className="eyebrow">GOOD THINGS START SMALL</p>
              <h2>
                A few little <em>favourites.</em>
              </h2>
            </div>
            <Link className="text-link" href="/shop">
              Meet the whole garden
            </Link>
          </Reveal>
          <div className="product-grid">
            {products
              .filter((p) => p.featured)
              .slice(0, 4)
              .map((p, i) => (
                <ProductCard product={p} key={p.id} index={i} />
              ))}
          </div>
          {demo && (
            <p className="demo-note">
              A preview of things to grow. Product images are illustrative;
              prices and availability are configurable demo values.
            </p>
          )}
        </div>
      </section>
      <section className="story-section">
        <div className="story-visual">
          <AmbientVideo
            src="/media/monstera.mp4"
            poster={media.monstera}
            label="A monstera plant gently swaying"
          />
          <span className="image-note">A little room for nature.</span>
          <div className="round-stamp">
            ROOTED IN JOY<span>✳</span>GROWN AT HOME
          </div>
        </div>
        <Reveal className="story-copy">
          <p className="eyebrow">LESS SCROLLING. MORE SPROUTING.</p>
          <h2>
            A little space.
            <br />A whole new
            <br />
            <em>way to grow.</em>
          </h2>
          <p>
            We believe you don’t need a sprawling garden or a green thumb to
            grow something wonderful.
          </p>
          <p>
            Just a small corner, a little curiosity, and the right start. That’s
            where HERBIE comes in — thoughtfully put-together kits that make
            growing feel natural, one little leaf at a time.
          </p>
          <Link href="/our-story" className="text-link">
            Get to know our roots
          </Link>
        </Reveal>
      </section>
      <section className="section how-section">
        <div className="container">
          <Reveal className="center section-intro">
            <p className="eyebrow">NO GREEN THUMB REQUIRED</p>
            <h2>
              Your first harvest is
              <br />
              closer than you <em>think.</em>
            </h2>
            <p>A little care. A few simple steps. A whole lot of joy.</p>
          </Reveal>
          <div className="steps-grid">
            {[
              {
                Icon: PackageCheck,
                title: "Find your little beginning.",
                text: "Pick a growing kit that feels right for your space and your everyday.",
              },
              {
                Icon: Sun,
                title: "Make a little room.",
                text: "Set it up with our simple guides. Add water, light, and a moment of your day.",
              },
              {
                Icon: Sprout,
                title: "Watch something good grow.",
                text: "Enjoy every new leaf. Celebrate your first harvest. Then, start again.",
              },
            ].map(({ Icon, title, text }) => (
              <Reveal className="step" key={title}>
                <div className="step-icon">
                  <Icon size={36} strokeWidth={1.1} />
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="featured-section">
        <div className="container featured-grid">
          <Reveal className="featured-copy">
            <p className="eyebrow">SMALL TRAY. BIG LITTLE POSSIBILITY.</p>
            <h2>
              Your windowsill’s
              <br />
              new <em>favourite thing.</em>
            </h2>
            <p>
              Meet our Microgreens Starter Kit. Everything you need to turn a
              little daily care into a fresh little harvest.
            </p>
            <ul className="feature-list">
              <li>
                <Sprout />
                Beginner friendly, from the very first seed
              </li>
              <li>
                <Sun />
                Made for bright corners & small spaces
              </li>
              <li>
                <BookOpen />A simple guide for every growing step
              </li>
            </ul>
            <Link href="/shop/microgreens-starter-kit" className="button">
              Meet the microgreens kit
            </Link>
            <span className="small muted">
              Growing timelines vary with seed, light, and care.
            </span>
          </Reveal>
          <div className="featured-visual">
            <AmbientVideo
              src="/media/microgreens.mp4"
              poster={media.microgreens}
              label="Microgreens growing in an indoor tray"
            />
            <span className="photo-label">
              <span>Fresh starts here.</span>
              <Sprout size={26} />
            </span>
          </div>
        </div>
      </section>
      <section className="experience-band">
        <div className="container experience-grid">
          <Flower2 size={60} strokeWidth={0.8} />
          <div>
            <p className="eyebrow">MORE THAN A KIT. A GROWING COMPANION.</p>
            <h2>
              We’re growing <em>with you.</em>
            </h2>
            <p>
              From “where do I start?” to “look what I grew.” Our growing
              journal, seed-specific instructions, and practical tips help you
              find your way.
            </p>
          </div>
          <Link href="/learn" className="button button-outline">
            A little growing guidance <ScanLine size={18} />
          </Link>
        </div>
      </section>
      <section className="section journal-section">
        <div className="container">
          <Reveal className="section-heading">
            <div>
              <p className="eyebrow">A LITTLE KNOW-HOW GOES A LONG WAY</p>
              <h2>
                The growing <em>journal.</em>
              </h2>
            </div>
            <Link className="text-link" href="/learn">
              More notes from the garden
            </Link>
          </Reveal>
          <div className="journal-grid">
            {articles.slice(0, 3).map((a, i) => (
              <Link
                className="journal-card"
                href={`/learn/${a.slug}`}
                key={a.id}
              >
                <div className="journal-image">
                  <Image
                    src={a.image}
                    fill
                    alt={a.title}
                    sizes="(max-width: 700px) 90vw, 33vw"
                  />
                </div>
                <p className="eyebrow">
                  {
                    [
                      "YOUR FIRST HARVEST",
                      "THE EVERYDAY GARDEN",
                      "FROM GARDEN TO PLATE",
                    ][i]
                  }{" "}
                  · 4 MIN READ
                </p>
                <h3>{a.title}</h3>
                <p>{a.excerpt}</p>
                <span className="text-link">Settle in & read</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="community-note">
        <Sprout size={30} strokeWidth={1} />
        <p>Every little garden has a story.</p>
        <h2>
          Yours could start <em>today.</em>
        </h2>
        <span>
          We’re just putting down roots. As our community grows,
          <br />
          you’ll find real growing stories here.
        </span>
        <Link className="text-link" href="/shop">
          Start your growing story
        </Link>
      </section>
      <section className="newsletter-section">
        <div className="container newsletter-grid">
          <div>
            <p className="eyebrow">A FRESH LITTLE NOTE, NOW AND THEN</p>
            <h2>
              Good things.
              <br />
              <em>Growing in your inbox.</em>
            </h2>
            <p>Seasonal tips, little discoveries, and fresh beginnings.</p>
          </div>
          <Newsletter />
        </div>
      </section>
    </>
  );
}

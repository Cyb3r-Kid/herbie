import Image from "next/image";
import Link from "./link";
import { Leaf } from "lucide-react";
import { media } from "@/lib/catalog";
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link href="/" aria-label="HERBIE home">
            <Image src={media.logo} alt="HERBIE" width={150} height={85} />
          </Link>
          <p>
            Small gardens.
            <br />A little more life.
          </p>
          <span>Rooted in India. Made for your everyday.</span>
        </div>
        <div>
          <h3>Find your green</h3>
          <Link href="/shop">Shop everything</Link>
          <Link href="/shop?category=microgreens">Microgreens kits</Link>
          <Link href="/shop?category=herbs">Indoor herb kits</Link>
          <Link href="/shop?category=seeds">Seeds & refills</Link>
          <Link href="/shop?category=gifts">Gifts that grow</Link>
        </div>
        <div>
          <h3>Grow with us</h3>
          <Link href="/our-story">Our story</Link>
          <Link href="/learn">The growing journal</Link>
          <Link href="/contact">Get in touch</Link>
          <Link href="/account">Your account</Link>
          <Link href="/wishlist">Your wishlist</Link>
        </div>
        <div>
          <h3>The helpful things</h3>
          <Link href="/policies/shipping">Shipping & delivery</Link>
          <Link href="/policies/returns">Returns & care</Link>
          <Link href="/policies/privacy">Privacy policy</Link>
          <Link href="/policies/terms">Terms of use</Link>
          <Link href="/contact#faq">Frequently asked questions</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>
          © {new Date().getFullYear()} HERBIE. A little closer to nature.
        </span>
        <span>
          <Leaf size={15} /> Grow more. Live greener.
        </span>
        <span>
          Made for India <span className="india-dot" />
        </span>
      </div>
    </footer>
  );
}

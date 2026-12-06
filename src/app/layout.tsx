import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { catalog, getAnnouncement } from "@/lib/data";
import { StoreProvider } from "@/components/store-provider";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { currentUser } from "@/lib/supabase/server";
import Loading from "./loading";
import { sans, serif } from "./fonts";
import "./globals.css";
const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "HERBIE — Bring Nature Closer", template: "%s | HERBIE" },
  description:
    "A little space. A whole new growing experience. Explore beginner-friendly indoor gardening kits, microgreens and seeds from HERBIE, India.",
  openGraph: {
    title: "HERBIE — Bring Nature Closer",
    description:
      "Small gardens. A little more life. Discover indoor growing kits made for your everyday.",
    images: [{ url: "/media/botanical.webp", width: 1280, height: 720 }],
    locale: "en_IN",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#183010",
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [{ products, categories }, announcement, user] = await Promise.all([
    catalog(),
    getAnnouncement(),
    currentUser(),
  ]);
  return (
    <html lang="en-IN" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <StoreProvider
          key={user?.id || "guest"}
          products={products}
          userId={user?.id || null}
        >
          <Header announcement={announcement} categories={categories} />
          <main id="main">
            <Suspense fallback={<Loading />}>{children}</Suspense>
          </main>
          <Footer />
        </StoreProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "HERBIE",
              url: site,
              logo: site + "/media/herbie-original.png",
              description:
                "An Indian indoor gardening brand helping beginners bring nature closer.",
            }).replace(/</g, "\u003c"),
          }}
        />
      </body>
    </html>
  );
}

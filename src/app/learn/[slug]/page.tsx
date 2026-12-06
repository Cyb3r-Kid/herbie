import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { getArticles } from "@/lib/data";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const a = (await getArticles()).find((a) => a.slug === slug);
  return {
    title: a?.title || "Journal",
    description: a?.excerpt,
    alternates: { canonical: `/learn/${slug}` },
  };
}
export default async function Article({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const a = (await getArticles()).find((a) => a.slug === slug);
  if (!a) notFound();
  return (
    <article>
      <header className="editorial-header">
        <p className="eyebrow">NOTES FROM THE HERBIE GARDEN</p>
        <h1>{a.title}</h1>
        <p>{a.excerpt}</p>
        <Link className="text-link" href="/learn">
          Back to the growing journal
        </Link>
      </header>
      <div className="container editorial-image">
        <Image src={a.image} fill alt={a.title} priority sizes="95vw" />
      </div>
      <div className="prose">
        {a.body
          .split("\n\n")
          .map((p, i) =>
            i > 0 && p.length < 85 ? <h2 key={i}>{p}</h2> : <p key={i}>{p}</p>,
          )}
        <div className="form-notice">
          Every growing space is different. Follow the guidance supplied with
          your seed variety and adjust to local conditions.
        </div>
        <Link href="/shop" className="button">
          Find your fresh beginning
        </Link>
      </div>
    </article>
  );
}

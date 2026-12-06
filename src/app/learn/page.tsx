import Image from "next/image";
import Link from "next/link";
import { getArticles } from "@/lib/data";
export const metadata = {
  title: "The Growing Journal",
  description:
    "Practical, beginner-friendly guides to microgreens, indoor herbs and growing a small garden at home.",
  alternates: { canonical: "/learn" },
};
export default async function Learn() {
  const articles = await getArticles();
  return (
    <>
      <header className="editorial-header">
        <p className="eyebrow">A LITTLE KNOW-HOW. A LOT OF POSSIBILITY.</p>
        <h1>
          The growing <em>journal.</em>
        </h1>
        <p>
          Notes from the garden. Simple guides, thoughtful tips, and little
          discoveries for wherever you are in your growing journey.
        </p>
      </header>
      <div className="container journal-grid journal-page-grid">
        {articles.map((a) => (
          <Link className="journal-card" href={`/learn/${a.slug}`} key={a.id}>
            <div className="journal-image">
              <Image
                src={a.image}
                fill
                alt={a.title}
                sizes="(max-width: 760px) 95vw, 33vw"
              />
            </div>
            <p className="eyebrow">GROW A LITTLE KNOW-HOW · 4 MIN READ</p>
            <h3>{a.title}</h3>
            <p>{a.excerpt}</p>
            <span className="text-link">Settle in & read</span>
          </Link>
        ))}
      </div>
    </>
  );
}

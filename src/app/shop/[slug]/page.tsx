import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { catalog, getReviews } from "@/lib/data";
import { ProductDetail } from "@/components/product-detail";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { products } = await catalog();
  const p = products.find((p) => p.slug === slug);
  return {
    title: p?.name || "Product not found",
    description: p?.description,
    alternates: { canonical: `/shop/${slug}` },
    openGraph: { images: p ? [p.image] : [] },
  };
}
export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { products, categories, demo } = await catalog();
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();
  const reviews = await getReviews(product.id);
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return (
    <>
      <ProductDetail
        reviews={reviews}
        product={product}
        category={categories.find((c) => c.id === product.category_id)}
        related={products
          .filter((p) => p.id !== product.id)
          .sort(
            (a, b) =>
              Number(b.category_id === product.category_id) -
              Number(a.category_id === product.category_id),
          )
          .slice(0, 4)}
        demo={demo}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: site },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "Shop",
                  item: site + "/shop",
                },
                {
                  "@type": "ListItem",
                  position: 3,
                  name: product.name,
                  item: site + "/shop/" + product.slug,
                },
              ],
            },
            ...(!demo
              ? [
                  {
                    "@context": "https://schema.org",
                    "@type": "Product",
                    name: product.name,
                    description: product.description,
                    image: new URL(product.image, site).toString(),
                    sku: product.id,
                    brand: { "@type": "Brand", name: "HERBIE" },
                    offers: {
                      "@type": "Offer",
                      priceCurrency: "INR",
                      price: product.price / 100,
                      availability: product.stock
                        ? "https://schema.org/InStock"
                        : "https://schema.org/OutOfStock",
                      url: site + "/shop/" + product.slug,
                    },
                  },
                ]
              : []),
          ]).replace(/</g, "\u003c"),
        }}
      />
    </>
  );
}

import { cache } from "react";
import { SITE_URL } from "@/lib/site-url";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import MerchandiseProductClient from "./MerchandiseProductClient";
import { formatKes, loadProductById } from "@/lib/dropship/catalog";
import { shopDepartmentByCategory, shopDepartmentUrl } from "@/lib/dropship/shop-search";

export const revalidate = 300;

function asNumberId(raw: string | undefined): number | null {
  const n = Math.trunc(Number(raw));
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

const fetchProductById = cache(async (id: number) => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return null;

  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  try {
    return await loadProductById(supabase, id);
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id: idRaw } = await params;
  const id = asNumberId(idRaw);
  if (!id) return { title: "Merchandise item | Changer Fusions" };

  const product = await fetchProductById(id);
  if (!product) return { title: "Merchandise item | Changer Fusions" };

  const department = shopDepartmentByCategory(product.category);
  const url = `${SITE_URL}/merchandise/${product.id}`;
  const title = `${product.name} in Kenya | CMF Shop`;
  const description = `${product.name} in Kenya${department ? `. ${department.title}` : ""}. ${formatKes(product.price)}. ${product.inStock ? "In stock" : "Out of stock"}. ${product.description.trim() || "View product details and delivery options for Kenya."}`.slice(0, 160);

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "Changer Fusions",
      type: "website",
      images: product.image ? [{ url: product.image, alt: product.name }] : undefined,
    },
  };
}

export default async function MerchandiseProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idRaw } = await params;
  const id = asNumberId(idRaw);
  if (!id) notFound();

  const product = await fetchProductById(id);
  if (!product) notFound();

  const department = shopDepartmentByCategory(product.category);
  const productJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Shop", item: `${SITE_URL}/merchandise` },
          ...(department
            ? [{ "@type": "ListItem", position: 2, name: department.title, item: shopDepartmentUrl(department) }]
            : []),
          {
            "@type": "ListItem",
            position: department ? 3 : 2,
            name: product.name,
            item: `${SITE_URL}/merchandise/${product.id}`,
          },
        ],
      },
      {
        "@type": "Product",
        name: product.name,
        image: product.image ? [product.image] : undefined,
        description: product.description || undefined,
        category: department?.title || product.category || undefined,
        sku: String(product.id),
        url: `${SITE_URL}/merchandise/${product.id}`,
        offers: {
          "@type": "Offer",
          seller: { "@type": "Organization", name: "Changer Fusions" },
          priceCurrency: "KES",
          price: product.price,
          availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          url: `${SITE_URL}/merchandise/${product.id}`,
        },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c") }} />
      <MerchandiseProductClient product={product} />
    </>
  );
}


import { getShopDepartments } from "@/lib/dropship/departments-server";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

import ShopDepartmentIndex from "@/components/merchandise/ShopDepartmentIndex";
import { canOptimizeRemoteImage } from "@/lib/image-hosts";
import { formatKes, loadActiveMerchandise, type MerchItem } from "@/lib/dropship/catalog";
import { shopDepartmentByCategory, shopDepartmentUrl, type ShopDepartment } from "@/lib/dropship/shop-search";
import { SITE_URL } from "@/lib/site-url";

export const revalidate = 300;

async function loadDepartmentProducts(department: ShopDepartment): Promise<MerchItem[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return [];
  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  try {
    const items = await loadActiveMerchandise(supabase, 1000, department.id);
    return items.filter((item) => shopDepartmentByCategory(item.category)?.slug === department.slug && item.inStock);
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const department = (await getShopDepartments()).find(entry => entry.slug === slug);
  if (!department) return { title: "Shop department | Changer Fusions" };
  const url = shopDepartmentUrl(department);
  const title = `${department.title} | CMF Shop`;
  return {
    title: { absolute: title },
    description: department.description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: department.description,
      url,
      siteName: "Changer Fusions",
      type: "website",
    },
  };
}

export default async function MerchandiseDepartmentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const department = (await getShopDepartments()).find(entry => entry.slug === slug);
  if (!department) notFound();
  const products = await loadDepartmentProducts(department);
  const url = shopDepartmentUrl(department);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: department.title,
    description: department.description,
    url,
    isPartOf: { "@type": "WebSite", name: "Changer Fusions Shop", url: `${SITE_URL}/merchandise` },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Shop", item: `${SITE_URL}/merchandise` },
        { "@type": "ListItem", position: 2, name: department.title, item: url },
      ],
    },
    mainEntity: {
      "@type": "ItemList",
      name: department.title,
      itemListElement: products.slice(0, 24).map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: `${SITE_URL}/merchandise/${item.id}`,
        image: item.image || undefined,
      })),
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="bg-white">
        <div className="container-custom py-8">
          <nav className="mb-4 text-sm text-[#6B6B7A]">
            <Link href="/merchandise" className="font-semibold hover:text-[#1148C0]">
              Shop
            </Link>
            <span className="px-1.5">/</span>
            <span className="text-[#151321]">{department.title.replace(" in Kenya", "")}</span>
          </nav>
          <h1 className="!text-left !text-3xl !font-bold !text-[#151321]">{department.title}</h1>
          <p className="mt-2 max-w-2xl text-left text-base text-[#6B6B7A]">{department.description}</p>
          {products.length === 0 ? (
            <p className="mt-8 text-sm text-[#6B6B7A]">Products in this department will show here as they are added to the shop.</p>
          ) : (
            <ul className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {products.map((item) => (
                <li key={item.id}>
                  <Link href={`/merchandise/${item.id}`} className="block text-left">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        width={320}
                        height={320}
                        unoptimized={!canOptimizeRemoteImage(item.image)}
                        className="aspect-square w-full object-cover"
                      />
                    ) : null}
                    <span className="mt-2 line-clamp-2 block text-sm text-[#151321]">{item.name}</span>
                    <strong className="mt-1 block text-sm text-[#151321]">{formatKes(item.price)}</strong>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <ShopDepartmentIndex currentSlug={department.slug} />
    </>
  );
}

import { getShopDepartments } from "@/lib/dropship/departments-server";
import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import MerchandiseClient from "./MerchandiseClient";
import ShopDropshipGuide from "@/components/merchandise/ShopDropshipGuide";
import { loadActiveMerchandise, type MerchItem } from "@/lib/dropship/catalog";
import { shopDepartmentUrl } from "@/lib/dropship/shop-search";
import { getApprovedBlogSidebarAds } from "@/lib/blog-server";
import { SITE_URL } from "@/lib/site-url";

export const revalidate = 300;

const SHOP_DESCRIPTION =
  "Shop fashion, phones, electronics, computers, beauty, shoes, bags, and watches in Kenya. Prices in Kenya shillings. Pay with M-Pesa or card on Changer Fusions.";

export const metadata: Metadata = {
  title: { absolute: "Shop | Changer Fusions" },
  description: SHOP_DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/merchandise` },
  openGraph: {
    title: "Changer Fusions Shop",
    description: SHOP_DESCRIPTION,
    url: `${SITE_URL}/merchandise`,
    siteName: "Changer Fusions",
    type: "website",
  },
};

async function fetchMerchandiseForSeo(): Promise<MerchItem[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return [];

  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  try {
    return await loadActiveMerchandise(supabase);
  } catch {
    return [];
  }
}

export default async function MerchandisePage() {
  const [items, promoAds, departments] = await Promise.all([fetchMerchandiseForSeo(), getApprovedBlogSidebarAds(), getShopDepartments()]);
  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "Changer Fusions Shop",
        url: `${SITE_URL}/merchandise`,
        description: SHOP_DESCRIPTION,
      },
      {
        "@type": "ItemList",
        name: "Shop departments",
        itemListElement: departments.map((department, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: department.title,
          description: department.description,
          url: shopDepartmentUrl(department),
        })),
      },
      {
        "@type": "ItemList",
        name: "Changer Fusions Shop",
        itemListElement: items.slice(0, 50).map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          image: item.image,
          url: `${SITE_URL}/merchandise/${item.id}`,
        })),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd).replace(/</g, "\\u003c") }} />
      <MerchandiseClient departments={departments} initialMerchandise={items} promoAds={promoAds} />
      <ShopDropshipGuide />
    </>
  );
}

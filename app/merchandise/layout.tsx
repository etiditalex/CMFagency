import { getShopDepartments } from "@/lib/dropship/departments-server";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { shopDepartmentPath } from "@/lib/dropship/shop-search";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://cmfagency.co.ke").replace(/\/$/, "");
const FALLBACK_OG_IMAGE =
  "https://res.cloudinary.com/dyfnobo9r/image/upload/v1767037229/CoastFashionsandmodellingawards8_ifgxzv.jpg";

type MerchRow = { image_url: string; name: string } | null;

async function getTopMerchImage(): Promise<MerchRow> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) return null;

  const supabase = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
  const { data, error } = await supabase
    .from("merchandise_items")
    .select("image_url,name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data?.image_url) return null;
  return { image_url: String(data.image_url), name: String(data.name ?? "Merchandise") };
}

export async function generateMetadata(): Promise<Metadata> {
  const url = `${SITE_URL}/merchandise`;
  const title = "Shop | Changer Fusions";
  const description =
    "Shop fashion, phones, electronics, computers, beauty, shoes, bags, and watches in Kenya. Prices in Kenya shillings. Pay with M-Pesa or card on Changer Fusions.";

  const top = await getTopMerchImage();
  const imageUrl = top?.image_url || FALLBACK_OG_IMAGE;
  const imageAlt = top?.name ? `${top.name} | Changer Fusions Merchandise` : "Changer Fusions Merchandise";

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: "Changer Fusions",
      title,
      description,
      images: [{ url: imageUrl, width: 1200, height: 630, alt: imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

const SHOP_FOOTER_COLUMNS: { title: string; items: { label: string; href?: string }[] }[] = [
  {
    title: "Customer service",
    items: [
      { label: "Order and delivery enquiries", href: "/contact" },
      { label: "Returns enquiries", href: "/contact" },
    ],
  },
  {
    title: "Shopping with us",
    items: [
      { label: "Browse merchandise", href: "/merchandise" },
      { label: "Your cart", href: "/cart" },
    ],
  },
  {
    title: "Pay with",
    items: [{ label: "M-Pesa" }, { label: "Card" }],
  },
  {
    title: "Stay connected",
    items: [
      { label: "Instagram", href: "https://www.instagram.com/changerfusions/" },
      { label: "Facebook", href: "https://www.facebook.com/share/187Kse9GrQ/" },
    ],
  },
];

export default async function MerchandiseLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <footer className="shop-footer border-t border-[#E4E7EF] bg-white text-[#151321]">
        <div className="container-custom py-10">
          <h2>Shopping with CMF in Kenya</h2>
          <p>Browse products from CMF and its suppliers. Each product page explains who fulfils the order. Prices are in Kenya shillings.</p>
          <nav aria-label="Shop departments" className="shop-footer-departments">
            {(await getShopDepartments()).map((department) => (
              <Link key={department.slug} href={shopDepartmentPath(department)}>
                {department.title.replace(" in Kenya", "")}
              </Link>
            ))}
          </nav>
          <div className="shop-footer-columns">
            {SHOP_FOOTER_COLUMNS.map((column) => (
              <div key={column.title}>
                <h3>{column.title}</h3>
                <ul>
                  {column.items.map((item) => (
                    <li key={item.label}>
                      {item.href ? (
                        item.href.startsWith("http") ? (
                          <a href={item.href}>{item.label}</a>
                        ) : (
                          <Link href={item.href}>{item.label}</Link>
                        )
                      ) : (
                        <span>{item.label}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="shop-footer-base">
          <nav aria-label="Shop information" className="container-custom">
            <Link href="/">Changer Fusions</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}


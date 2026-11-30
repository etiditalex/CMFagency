import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";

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
    "Shop Changer Fusions in Kenya. Browse products and supplier finds, with prices in Kenya shillings and checkout on this site.";

  const top = await getTopMerchImage();
  const imageUrl = top?.image_url || FALLBACK_OG_IMAGE;
  const imageAlt = top?.name ? `${top.name} | Changer Fusions Merchandise` : "Changer Fusions Merchandise";

  return {
    title,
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

export default function MerchandiseLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <footer className="border-t border-neutral-200 bg-white text-neutral-800">
        <div className="container-custom py-10">
          <h2 className="text-left text-xl font-semibold">Shopping with CMF in Kenya</h2>
          <p className="mt-2 max-w-3xl text-left text-sm leading-6">Browse products from CMF and its suppliers. Each product page explains who fulfils the order. Prices are in Kenya shillings.</p>
          <div className="mt-7 grid grid-cols-2 gap-6 border-t pt-6 text-sm md:grid-cols-4">
            <div><h3 className="text-left font-semibold">Customer service</h3><Link className="mt-2 block underline" href="/contact">Order and delivery enquiries</Link><Link className="mt-2 block underline" href="/contact">Returns enquiries</Link></div>
            <div><h3 className="text-left font-semibold">Shopping with us</h3><Link className="mt-2 block underline" href="/merchandise">Browse merchandise</Link><Link className="mt-2 block underline" href="/cart">Your cart</Link></div>
            <div><h3 className="text-left font-semibold">Pay with</h3><p className="mt-2 text-left">M-Pesa or card</p></div>
            <div><h3 className="text-left font-semibold">Stay connected</h3><a className="mt-2 block underline" href="https://www.instagram.com/changerfusions/">Instagram</a><a className="mt-2 block underline" href="https://www.facebook.com/share/187Kse9GrQ/">Facebook</a></div>
          </div>
        </div>
        <div className="bg-neutral-100"><nav aria-label="Shop information" className="container-custom flex flex-wrap gap-5 py-4 text-sm"><Link href="/">Changer Fusions</Link><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link></nav></div>
      </footer>
    </>
  );
}


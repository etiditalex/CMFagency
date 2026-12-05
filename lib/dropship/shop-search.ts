import { SITE_URL } from "@/lib/site-url";

export type ShopDepartment = {
  id: string;
  slug: string;
  /** Phrase people type into Google when looking for this department in Kenya. */
  query: string;
  title: string;
  description: string;
};

/** Search titles and descriptions for the shop departments Google can list under the store. */
export const SHOP_DEPARTMENTS: readonly ShopDepartment[] = [
  {
    id: "Electronics",
    slug: "electronics",
    query: "electronics in Kenya",
    title: "Electronics in Kenya",
    description:
      "Shop electronics in Kenya. Gadgets and home tech, priced in Kenya shillings, with M-Pesa or card checkout on Changer Fusions.",
  },
  {
    id: "Fashion",
    slug: "fashion",
    query: "fashion in Kenya",
    title: "Fashion in Kenya",
    description:
      "Shop fashion in Kenya. Clothing and style finds, priced in Kenya shillings, with checkout on Changer Fusions.",
  },
  {
    id: "Phone",
    slug: "phone",
    query: "buy phones in Kenya",
    title: "Phones in Kenya",
    description:
      "Buy phones in Kenya online. Smartphones priced in Kenya shillings, with M-Pesa or card checkout on Changer Fusions.",
  },
  {
    id: "Computers",
    slug: "computers",
    query: "laptops and computers in Kenya",
    title: "Computers in Kenya",
    description:
      "Shop laptops and computers in Kenya. Prices in Kenya shillings, with checkout on Changer Fusions.",
  },
  {
    id: "Beauty",
    slug: "beauty",
    query: "beauty products in Kenya",
    title: "Beauty in Kenya",
    description:
      "Shop beauty and skincare in Kenya. Prices in Kenya shillings, with M-Pesa or card checkout on Changer Fusions.",
  },
  {
    id: "Accessories",
    slug: "accessories",
    query: "fashion accessories in Kenya",
    title: "Accessories in Kenya",
    description:
      "Shop accessories in Kenya. Fashion extras priced in Kenya shillings, with checkout on Changer Fusions.",
  },
  {
    id: "Sports",
    slug: "sports",
    query: "sports and fitness in Kenya",
    title: "Sports in Kenya",
    description:
      "Shop sports and fitness gear in Kenya. Prices in Kenya shillings, with checkout on Changer Fusions.",
  },
  {
    id: "Shoes",
    slug: "shoes",
    query: "shoes in Kenya",
    title: "Shoes in Kenya",
    description: "Shop shoes in Kenya. Pairs priced in Kenya shillings, with checkout on Changer Fusions.",
  },
  {
    id: "Bags",
    slug: "bags",
    query: "bags in Kenya",
    title: "Bags in Kenya",
    description: "Shop bags in Kenya. Travel and everyday bags priced in Kenya shillings, with checkout on Changer Fusions.",
  },
  {
    id: "Watches",
    slug: "watches",
    query: "watches in Kenya",
    title: "Watches in Kenya",
    description: "Shop watches in Kenya. Wristwatches priced in Kenya shillings, with checkout on Changer Fusions.",
  },
  {
    id: "Home",
    slug: "home",
    query: "home and office in Kenya",
    title: "Home in Kenya",
    description:
      "Shop home finds in Kenya. Practical pieces priced in Kenya shillings, with checkout on Changer Fusions.",
  },
  {
    id: "Kids",
    slug: "kids",
    query: "kids clothes in Kenya",
    title: "Kids in Kenya",
    description: "Shop kids’ clothes in Kenya. Prices in Kenya shillings, with checkout on Changer Fusions.",
  },
  {
    id: "Jewelry",
    slug: "jewelry",
    query: "jewelry in Kenya",
    title: "Jewelry in Kenya",
    description: "Shop jewelry in Kenya. Pieces priced in Kenya shillings, with checkout on Changer Fusions.",
  },
];

export function shopDepartmentBySlug(slug: string): ShopDepartment | null {
  const key = slug.trim().toLowerCase();
  return SHOP_DEPARTMENTS.find((department) => department.slug === key) ?? null;
}

export function shopDepartmentByCategory(category: string): ShopDepartment | null {
  const key = category.trim().toLowerCase();
  const known = SHOP_DEPARTMENTS.find(department => department.id.toLowerCase() === key || department.slug === key);
  if (known) return known;
  const id = category.trim();
  const slug = key.normalize("NFKC").replace(new RegExp("[^\\p{L}\\p{N}]+", "gu"), "-").replace(/^-+|-+$/g, "");
  if (!slug) return null;
  return { id, slug, title: `${id} in Kenya`, query: id, description: `Shop ${id} in Kenya at CMF Shop. View products and prices in Kenyan shillings.` };
}

export function shopDepartmentPath(department: ShopDepartment): string {
  return `/merchandise/department/${department.slug}`;
}

export function shopDepartmentUrl(department: ShopDepartment): string {
  return `${SITE_URL}${shopDepartmentPath(department)}`;
}

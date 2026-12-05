import { getShopDepartments } from "@/lib/dropship/departments-server";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { shopDepartmentPath } from "@/lib/dropship/shop-search";

/** Crawlable department links. Each row is a page Google can show under the shop result. */
export default async function ShopDepartmentIndex({ currentSlug }: { currentSlug?: string }) {
  return (
    <nav aria-label="Shop departments" className="border-b border-[#E4E7EF] bg-white">
      <div className="container-custom py-6">
        <h2 className="!mb-1 !text-left !text-lg !font-bold !text-[#151321]">Shop by department</h2>
        <p className="mb-4 max-w-2xl text-left text-sm text-[#6B6B7A]">
          Fashion, electronics, phones, computers, beauty, and more. Each department has its own page so shoppers can find it in Google.
        </p>
        <ul className="divide-y divide-[#E4E7EF] border-y border-[#E4E7EF]">
          {(await getShopDepartments()).map((department) => {
            const current = department.slug === currentSlug;
            return (
              <li key={department.slug}>
                <Link
                  href={shopDepartmentPath(department)}
                  aria-current={current ? "page" : undefined}
                  className="flex items-center gap-4 py-3 text-left hover:bg-[#F6F7FB]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold text-[#151321]">{department.title.replace(" in Kenya", "")}</span>
                    <span className="mt-0.5 block truncate text-sm text-[#6B6B7A]">{department.description}</span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#6B6B7A]" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

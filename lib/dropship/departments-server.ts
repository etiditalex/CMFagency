import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { SHOP_DEPARTMENTS, shopDepartmentByCategory } from "./shop-search";

export const getShopDepartments = cache(async () => {
  const departments = new Map(SHOP_DEPARTMENTS.map(d => [d.slug, d]));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    const db = createClient(url, key);
    let lastId = 0;
    while (true) {
      const { data } = await db.from("merchandise_items").select("id,category")
        .eq("is_active", true).gt("id", lastId).order("id").limit(500);
      if (!data?.length) break;
      for (const row of data) {
        const department = shopDepartmentByCategory(row.category || "");
        if (department && !departments.has(department.slug)) departments.set(department.slug, department);
      }
      lastId = data[data.length - 1].id;
      if (data.length < 500) break;
    }
  }
  return Array.from(departments.values());
});

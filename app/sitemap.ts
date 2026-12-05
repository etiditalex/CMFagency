import { getShopDepartments } from "@/lib/dropship/departments-server";
import { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { blogLastModifiedDate, getPublishedBlogsForSitemap } from "@/lib/blog-server";
import { getPublishedFormsForSitemap } from "@/lib/forms-server";
import { CFMA_TICKET_LOCATIONS } from "@/lib/cfma-ticket-locations";
import { getPublishedJobListings } from "@/lib/job-board-listings";
import { SITE_URL } from "@/lib/site-url";
import { shopDepartmentPath } from "@/lib/dropship/shop-search";

/** Do not run multi-query Supabase work during `next build` (Vercel 60s prerender limit). */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;
  const now = new Date();

  const routes = [
    { path: "", priority: 1.0, changeFrequency: "daily" as const },
    { path: "/merchandise", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/about", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/about/team", priority: 0.92, changeFrequency: "monthly" as const },
    { path: "/services", priority: 0.95, changeFrequency: "weekly" as const },
    { path: "/services/digital-marketing", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/services/social-media-marketing", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/services/website-development", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/services/branding", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/services/market-research", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/services/events-marketing", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/services/content-creation", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/services/seo", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/events", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/events/upcoming", priority: 0.95, changeFrequency: "weekly" as const },
    { path: "/events/upcoming/coast-fashion-modelling-awards-2026", priority: 0.95, changeFrequency: "weekly" as const },
    { path: "/events/past", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/events/volunteers", priority: 0.88, changeFrequency: "weekly" as const },
    { path: "/2025-fashion-night", priority: 0.86, changeFrequency: "monthly" as const },
    { path: "/2026-fashion-show", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/2028-calendar", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/testimonials", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/download", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/portfolios", priority: 0.85, changeFrequency: "weekly" as const },
    { path: "/contact", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/jobs", priority: 0.95, changeFrequency: "daily" as const },
    { path: "/jobs/apply", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/talent", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/poll", priority: 0.86, changeFrequency: "weekly" as const },
    { path: "/poll/create", priority: 0.84, changeFrequency: "weekly" as const },
    { path: "/poll/live", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/career", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/kcm", priority: 0.94, changeFrequency: "weekly" as const },
    { path: "/kcm/cfm-tickets", priority: 1.0, changeFrequency: "daily" as const },
    { path: "/fusion-xpress", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/fusion-xpress/fx-qr-code-generator", priority: 0.98, changeFrequency: "daily" as const },
    { path: "/careers", priority: 0.82, changeFrequency: "weekly" as const },
    { path: "/blogs", priority: 0.85, changeFrequency: "weekly" as const },
    { path: "/forms", priority: 0.85, changeFrequency: "weekly" as const },
    { path: "/privacy", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/terms", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/cookies", priority: 0.3, changeFrequency: "yearly" as const },
  ];

  const staticEntries = routes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const departmentEntries: MetadataRoute.Sitemap = (await getShopDepartments()).map((department) => ({
    url: `${baseUrl}${shopDepartmentPath(department)}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: 0.88,
  }));

  const ticketLocationEntries: MetadataRoute.Sitemap = CFMA_TICKET_LOCATIONS.map((loc) => ({
    url: `${baseUrl}/events/tickets/${loc.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.92,
  }));

  const jobEntries: MetadataRoute.Sitemap = [];

  try {
    const { listings } = await getPublishedJobListings();
    for (const l of listings) {
      jobEntries.push({
        url: `${baseUrl}/jobs/${l.id}`,
        lastModified: l.published_at ? new Date(l.published_at) : now,
        changeFrequency: "weekly" as const,
        priority: 0.78,
      });
    }
  } catch {
    // Supabase or table missing during build — skip dynamic job URLs
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseAnonKey) {
      const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { data } = await supabase.from("aggregated_jobs").select("id, updated_at").limit(250);
      for (const row of data ?? []) {
        const r = row as { id: string; updated_at?: string | null };
        if (!r.id) continue;
        jobEntries.push({
          url: `${baseUrl}/jobs/external/${r.id}`,
          lastModified: r.updated_at ? new Date(r.updated_at) : now,
          changeFrequency: "daily" as const,
          priority: 0.7,
        });
      }
    }
  } catch {
    // aggregated_jobs may not exist yet
  }

  const formEntries: MetadataRoute.Sitemap = [];
  try {
    const formRows = await getPublishedFormsForSitemap();
    for (const row of formRows) {
      if (!row.slug) continue;
      formEntries.push({
        url: `${baseUrl}/forms/${row.slug}`,
        lastModified: row.updated_at ? new Date(row.updated_at) : row.published_at ? new Date(row.published_at) : now,
        changeFrequency: "weekly" as const,
        priority: 0.84,
      });
    }
  } catch {
    // fusion_forms may not exist yet
  }

  const blogEntries: MetadataRoute.Sitemap = [];
  try {
    const blogRows = await getPublishedBlogsForSitemap();
    for (const row of blogRows) {
      if (!row.slug || !row.published_at) continue;
      const lastMod = blogLastModifiedDate(row.published_at, row.updated_at) ?? now;
      blogEntries.push({
        url: `${baseUrl}/blogs/${row.slug}`,
        lastModified: lastMod,
        changeFrequency: "weekly" as const,
        priority: 0.84,
      });
    }
  } catch {
    // Supabase unavailable during build
  }

  const liveEventEntries: MetadataRoute.Sitemap = [];
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseAnonKey) {
      const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const flashSlug = "coast-fashion-and-modelling-awards-2026-flash-sale";
      const { data: flashRow } = await supabase
        .from("fusion_events")
        .select("slug, updated_at")
        .eq("slug", flashSlug)
        .maybeSingle();
      if (flashRow) {
        liveEventEntries.push({
          url: `${baseUrl}/events/upcoming/${flashSlug}`,
          lastModified: (flashRow as { updated_at?: string | null }).updated_at
            ? new Date(String((flashRow as { updated_at?: string | null }).updated_at))
            : now,
          changeFrequency: "daily" as const,
          priority: 1.0,
        });
      }
    }
  } catch {
    // fusion_events / is_live may be unavailable
  }

  const products: MetadataRoute.Sitemap = [];
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    const db = createClient(url, key, { auth: { persistSession: false } });
    let lastId = 0;
    while (true) {
      const { data } = await db.from("merchandise_items").select("id")
        .eq("is_active", true).gt("id", lastId).order("id").limit(500);
      if (!data?.length) break;
      for (const item of data) products.push({ url: `${baseUrl}/merchandise/${item.id}` });
      lastId = data[data.length - 1].id;
      if (data.length < 500) break;
    }
  }

  return [...staticEntries, ...departmentEntries, ...products, ...ticketLocationEntries, ...jobEntries, ...blogEntries, ...formEntries, ...liveEventEntries];
}


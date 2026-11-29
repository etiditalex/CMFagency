import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { eventListDayKey, isEventPast, isEventUpcoming } from "@/lib/event-status";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export type UpcomingEventRow = {
  id: string;
  slug: string;
  title: string;
  event_date: string;
  end_date: string | null;
  location: string | null;
  time: string | null;
  description: string | null;
  full_description: string | null;
  image_url: string | null;
  default_image_url: string | null;
  is_live?: boolean | null;
};

/** Cached server-side fetch for an upcoming event by slug (for metadata / JSON-LD). */
export const getUpcomingEventBySlug = cache(
  async (slug: string): Promise<UpcomingEventRow | null> => {
    if (!slug || !supabase) return null;
    const { data, error } = await supabase
      .from("fusion_events")
      .select("id, slug, title, event_date, end_date, location, time, description, full_description, image_url, default_image_url, is_live")
      .eq("slug", slug)
      .maybeSingle();
    if (error || !data) return null;
    const event = data as UpcomingEventRow;
    return isEventUpcoming(event) ? event : null;
  }
);

export type PastEventRow = {
  id: string;
  slug: string;
  title: string;
  event_date: string;
  end_date: string | null;
  location: string | null;
  time: string | null;
  description: string | null;
  full_description: string | null;
  image_url: string | null;
  default_image_url: string | null;
  gallery: string[] | null;
};

/** Image fields only, by slug (no date filter) — for share metadata when upcoming/past query misses. */
export const getFusionEventShareFieldsBySlug = cache(
  async (slug: string): Promise<{
    image_url: string | null;
    default_image_url: string | null;
    gallery: unknown;
  } | null> => {
    if (!slug || !supabase) return null;
    const { data, error } = await supabase
      .from("fusion_events")
      .select("image_url, default_image_url, gallery")
      .eq("slug", slug)
      .maybeSingle();
    if (error) return null;
    return data as {
      image_url: string | null;
      default_image_url: string | null;
      gallery: unknown;
    } | null;
  }
);

/** Cached server-side fetch for a past event by slug (for metadata / share previews). */
export const getPastEventBySlug = cache(
  async (slug: string): Promise<PastEventRow | null> => {
    if (!slug || !supabase) return null;
    const { data, error } = await supabase
      .from("fusion_events")
      .select(
        "id, slug, title, event_date, end_date, location, time, description, full_description, image_url, default_image_url, gallery"
      )
      .eq("slug", slug)
      .maybeSingle();
    if (error || !data) return null;
    const event = data as PastEventRow;
    return isEventUpcoming(event) ? null : event;
  }
);

export async function getRecentPastEvents() {
  if (!supabase) return [];
  const { data } = await supabase.from("fusion_events")
    .select("slug,title,event_date,end_date,time,location,description")
    .lte("event_date", eventListDayKey())
    .order("event_date", { ascending: false });
  return (data ?? []).filter(event => event.slug && isEventPast(event)).slice(0, 3);
}

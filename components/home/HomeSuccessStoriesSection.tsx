"use client";

import { useEffect, useState } from "react";
import styles from "@/app/home.module.css";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import {
  FALLBACK_HOME_STORIES,
  isMissingTestimonialsTable,
  TESTIMONIAL_PUBLIC_SELECT,
} from "@/lib/testimonials";

type HomeStory = {
  id: number;
  name: string;
  role: string;
  quote: string;
  image_url: string;
};

export default function HomeSuccessStoriesSection() {
  const [stories, setStories] = useState<HomeStory[]>(FALLBACK_HOME_STORIES);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const { data, error } = await supabase
          .from("testimonials")
          .select(TESTIMONIAL_PUBLIC_SELECT)
          .eq("is_active", true)
          .eq("show_on_home", true)
          .order("sort_order", { ascending: true })
          .order("id", { ascending: false });
        if (error) throw error;
        if (cancelled) return;
        const rows = (data ?? []) as HomeStory[];
        setStories(rows);
      } catch (error) {
        if (!cancelled && !isMissingTestimonialsTable(error as { message?: string; code?: string })) {
          setStories(FALLBACK_HOME_STORIES);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!stories.length) return null;

  return (
    <section className={styles.feed} aria-labelledby="home-success-heading">
      <h2 id="home-success-heading">Client stories</h2>
      <div>
        {stories.map(story => (
          <article key={story.id}>
            {story.image_url && (
              <Image src={story.image_url} alt="" width={80} height={80}
                className="mb-4 h-20 w-20 rounded-full object-cover" unoptimized />
            )}
            <h3>{story.name}</h3>
            <p>{story.role}</p>
            <blockquote className="mt-3 leading-relaxed">{story.quote}</blockquote>
          </article>
        ))}
      </div>
    </section>
  );
}

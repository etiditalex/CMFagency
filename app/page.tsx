import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import HomeLeadershipSection from "@/components/home/HomeLeadershipSection";
import HomeSuccessStoriesSection from "@/components/home/HomeSuccessStoriesSection";
import { HomeDeferredGallery, HomeDeferredPartnersCTA } from "@/components/home/HomeBelowFoldDynamic";
import HomeFilm from "@/components/home/HomeFilm";
import HomeJsonLd from "@/components/home/HomeJsonLd";
import { UpcomingEventsList } from "@/components/home/HeroSupportSection";
import { getBlogIndexData } from "@/lib/blog-server";
import styles from "./home.module.css";

/** Keep homepage fast with ISR instead of per-request rendering. */
export const revalidate = 300;

const OG_IMAGE =
  "https://res.cloudinary.com/dyfnobo9r/image/upload/v1765955875/WhatsApp_Image_2025-12-17_at_9.33.02_AM_cjrrxx.jpg";

export const metadata: Metadata = {
  title: {
    absolute:
      "Changer Fusions | Marketing Agency in Ambalal, Mombasa — Digital Marketing & Events",
  },
  description:
    "Changer Fusions is a marketing agency in Ambalal, Mombasa. Digital marketing, website development, branding, events, Fusion Xpress ticketing, and career development across Kenya. Market to thrive, Market to exist.",
  keywords: [
    "Changer Fusions",
    "marketing agency Ambalal",
    "marketing agency Mombasa",
    "marketing agency Kenya",
    "digital marketing Kenya",
    "website development Kenya",
    "branding services Kenya",
    "event management Kenya",
    "SEO services Kenya",
    "social media marketing Kenya",
    "Fusion Xpress",
    "visitor management Kenya",
    "career development Kenya",
    "CMF Agency",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Changer Fusions | Marketing Agency in Ambalal, Mombasa",
    description:
      "Digital marketing, web development, branding, events, and career pathways from Changer Fusions in Mombasa, Kenya.",
    url: "https://cmfagency.co.ke",
    siteName: "Changer Fusions",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Changer Fusions marketing agency — Ambalal, Mombasa, Kenya",
      },
    ],
    locale: "en_KE",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Changer Fusions | Marketing Agency in Ambalal, Mombasa",
    description:
      "Digital marketing, web development, branding, events, and career pathways from Changer Fusions in Mombasa, Kenya.",
    images: [OG_IMAGE],
  },
  alternates: {
    canonical: "https://cmfagency.co.ke",
  },
  category: "marketing",
};

const photos = {
  runway: "https://res.cloudinary.com/dyfnobo9r/image/upload/v1768448265/HighFashionAudition202514_kwly2p.jpg",
  planning: "https://res.cloudinary.com/dyfnobo9r/image/upload/v1790921512/Event_Planing_viauy1.jpg",
  tickets: "https://res.cloudinary.com/dyfnobo9r/image/upload/v1790921512/fusion_xpress_wtsyto.jpg",
  marketing: "https://res.cloudinary.com/dyfnobo9r/image/upload/v1790921512/Digital_marketing_p7xudv.jpg",
  careers: "https://res.cloudinary.com/dyfnobo9r/image/upload/v1790921512/career_pathways_nxchmp.jpg",
};

function PhotoLinks({ items, label }: { items: { title: string; href: string; image: string }[]; label: string }) {
  return <nav aria-label={label} className={styles.destinations}>
    {items.map(item => <Link href={item.href} key={item.href}>
      <Image src={item.image} alt="" fill sizes="(max-width: 700px) 100vw, 33vw" />
      <span>{item.title}</span>
    </Link>)}
  </nav>;
}

export default async function Home() {
  const { posts } = await getBlogIndexData();
  return (
    <div className={styles.page}>
      <HomeJsonLd />
      <HomeFilm />
      <h1 className={styles.greeting}>Karibu Changer Fusions. Events and marketing across Kenya.</h1>
      <PhotoLinks label="Explore Changer Fusions" items={[
        { title: "Attend an event", href: "/events", image: photos.runway },
        { title: "Plan an event", href: "/contact", image: photos.planning },
        { title: "Fusion Xpress", href: "/fusion-xpress", image: photos.tickets },
      ]} />
      <section className={styles.welcome}>
        <h2>Market to thrive. Market to exist.</h2>
        <p>Mombasa is our home. Across Kenya, we bring people together for fashion shows, awards nights and brand launches. Our work begins with the event brief and continues through the stories we share afterwards.</p>
      </section>
      <PhotoLinks label="Discover our work" items={[
        { title: "Digital marketing", href: "/services/digital-marketing", image: photos.marketing },
        { title: "Career pathways", href: "/careers", image: photos.careers },
        { title: "Our gallery", href: "/portfolios", image: OG_IMAGE },
      ]} />
      <section className={styles.features} aria-labelledby="services-heading">
        <h2 id="services-heading">Our services</h2>
        {[
          { title: "Event planning and production", text: "Tell us what you're celebrating and who's coming. We work with you on the programme, coordinate the people behind the scenes and look after guests on the day.", action: "Event planning", href: "/services/events-marketing", photo: photos.planning },
          { title: "Digital marketing and content creation", text: "Before the doors open, we help people discover your event. Afterwards, photographs, highlights and social posts keep the story going for guests and those following from home.", action: "Digital marketing", href: "/services/digital-marketing", photo: photos.marketing },
          { title: "Ticketing and audience voting", text: "With Fusion Xpress, organisers can sell tickets, check guests in and run audience voting. It brings the guest list at the door and the votes for an awards night into one place.", action: "Explore Fusion Xpress", href: "/fusion-xpress", photo: photos.tickets },
        ].map(feature => <article key={feature.href}>
          <div className={styles.featurePhoto}><Image src={feature.photo} alt="" fill sizes="(max-width: 700px) 100vw, 50vw" /></div>
          <div className={styles.featureCopy}><h2>{feature.title}</h2><p>{feature.text}</p><Link href={feature.href}>{feature.action}</Link></div>
        </article>)}
      </section>
      <section className={styles.brandBand} aria-labelledby="band-heading">
        <h2 id="band-heading"><Link href="/fusion-xpress">Fusion Xpress</Link></h2>
        <p>Ticketing and audience voting by Changer Fusions</p>
      </section>
      <section className={styles.feed} aria-labelledby="creative-services-heading">
        <h2 id="creative-services-heading">Brand, web and research services</h2>
        <div>
          <article>
            <div className={styles.storyPhoto}><Image src={photos.marketing} alt="" fill sizes="(max-width: 700px) 100vw, 33vw" /></div>
            <div className={styles.cardCopy}><h3>Branding and creative design</h3><p>Give your brand a consistent identity across campaign artwork, social posts and event materials.</p><Link href="/services/branding">Explore branding</Link></div>
          </article>
          <article>
            <div className={styles.storyPhoto}><Image src={"https://res.cloudinary.com/dyfnobo9r/image/upload/v1778223309/website_development_yk0lia.jpg"} alt="" fill sizes="(max-width: 700px) 100vw, 33vw" /></div>
            <div className={styles.cardCopy}><h3>Website design and development</h3><p>Give customers a place to explore your services, enquire or register for an event.</p><Link href="/services/website-development">Explore web design</Link></div>
          </article>
          <article>
            <div className={styles.storyPhoto}><Image src="https://res.cloudinary.com/dyfnobo9r/image/upload/f_jpg/v1795973901/global-communication_1_h8rqte_szzfgc.jpg" alt="" fill sizes="(max-width: 700px) 100vw, 33vw" /></div>
            <div className={styles.cardCopy}><h3>Market research</h3><p>Understand who your campaign needs to reach and which messages matter to that audience.</p><Link href="/services/market-research">Explore market research</Link></div>
          </article>
        </div>
      </section>
      <HomeLeadershipSection />
      <HomeSuccessStoriesSection />
      <section className={styles.feed} aria-labelledby="home-blog-heading">
        <h2 id="home-blog-heading"><Link href="/blogs">News and blogs</Link></h2>
        <div>
          {posts.slice(0, 3).map(post => (
            <article key={post.slug}>
              {post.image_url && (
                <div className={styles.storyPhoto}>
                  <Image src={post.image_url} alt="" fill unoptimized sizes="(max-width: 700px) 100vw, 33vw" />
                </div>
              )}
              {post.published_at && <time dateTime={post.published_at}>{new Date(post.published_at).toLocaleDateString("en-KE", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" })}</time>}
              <h3 className="text-left"><Link href={`/blogs/${post.slug}`}>{post.title}</Link></h3>
              {post.excerpt && <p>{post.excerpt}</p>}
            </article>
          ))}
        </div>
        <Link href="/blogs" className="mt-5 inline-block underline">Browse all blog posts</Link>
      </section>
      <section className={styles.feed}><h2><Link href="/events/calendar">What&rsquo;s on at Changer Fusions</Link></h2><p className={styles.sectionIntro}>Find the date and venue for your next outing. Open an event for ticket or registration details.</p><UpcomingEventsList /></section>
      <HomeDeferredGallery />
      <HomeDeferredPartnersCTA />
    </div>
  );
}

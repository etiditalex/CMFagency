import Image from "next/image";
import Link from "next/link";
import styles from "@/app/home.module.css";

const CARDS = [
  {
    title: "Event Planning",
    description: "We plan and manage events from first brief to last guest.",
    href: "/services/events-marketing",
    image:
      "https://res.cloudinary.com/dyfnobo9r/image/upload/v1790921512/Event_Planing_viauy1.jpg",
    imageAlt: "Event team setting a banquet table",
  },
  {
    title: "Digital Marketing",
    description: "Campaigns and tools that keep brands visible and relevant.",
    href: "/services/digital-marketing",
    image:
      "https://res.cloudinary.com/dyfnobo9r/image/upload/v1790921512/Digital_marketing_p7xudv.jpg",
    imageAlt: "Marketer reviewing campaign results on a laptop and phone",
  },
  {
    title: "Fusion Xpress",
    description: "Ticketing, attendees, and voting for shows, launches, and awards.",
    href: "/fusion-xpress",
    image:
      "https://res.cloudinary.com/dyfnobo9r/image/upload/v1790921512/fusion_xpress_wtsyto.jpg",
    imageAlt: "Guest scanning a ticket QR code at an event entrance",
  },
  {
    title: "Career Pathways",
    description: "Talent, jobs, and development that help people grow with the market.",
    href: "/careers",
    image:
      "https://res.cloudinary.com/dyfnobo9r/image/upload/v1790921512/career_pathways_nxchmp.jpg",
    imageAlt: "Facilitator leading a career pathways session",
  },
] as const;

export default function WhyChangerFusionsSection() {
  return (
    <section className={styles.collection} aria-labelledby="home-why-heading">
      <h2 id="home-why-heading">Why Changer Fusions?</h2>
      <div className={styles.plates}>
        {CARDS.map(card => (
          <Link key={card.href} href={card.href}>
            <figure>
              <div className={styles.plate}>
                <Image fill src={card.image} alt={card.imageAlt} sizes="(max-width: 639px) 90vw, (max-width: 900px) 45vw, 24vw" />
              </div>
              <figcaption><h3>{card.title}</h3><p>{card.description}</p></figcaption>
            </figure>
          </Link>
        ))}
      </div>
    </section>
  );
}

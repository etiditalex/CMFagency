import styles from "@/app/home.module.css";
import Image from "next/image";

const LEADERS = [
  {
    name: "Javan Rolynce",
    role: "Founder & Chief Executive Officer",
    org: "Changer Fusions",
    image:
      "https://res.cloudinary.com/dyfnobo9r/image/upload/c_thumb,g_face,z_0.62,w_900,h_1125,f_auto,q_auto/v1767009380/Javan_Roylence_a6fnzo.jpg",
    imageAlt: "Javan Rolynce, Founder and Chief Executive Officer of Changer Fusions",
  },
  {
    name: "Alex Etidit",
    role: "Technical Director",
    org: "Changer Fusions",
    image:
      "https://res.cloudinary.com/dyfnobo9r/image/upload/c_thumb,g_face,z_0.62,w_900,h_1125,f_auto,q_auto/v1768370403/Alex_Etidit-CTO_nkeiwj.jpg",
    imageAlt: "Alex Etidit, Technical Director of Changer Fusions",
  },
  {
    name: "Victoria Mapenzi",
    role: "Finance and Operations Director",
    org: "Changer Fusions",
    image:
      "https://res.cloudinary.com/dyfnobo9r/image/upload/c_thumb,g_face,z_0.62,w_900,h_1125,f_auto,q_auto/v1789386858/Victoria_h2bryf.jpg",
    imageAlt: "Victoria Mapenzi, Finance and Operations Director of Changer Fusions",
  },
] as const;

export default function HomeLeadershipSection() {
  return (
    <section className={styles.feed} aria-labelledby="home-leadership-heading">
      <h2 id="home-leadership-heading">Leadership at Changer Fusions</h2>
      <p className={styles.sectionIntro}>Meet the directors behind our events, digital platforms and day-to-day operations in Mombasa.</p>
      <div>
        {LEADERS.map(person => (
          <article key={person.name}>
            <div className={styles.portrait}>
              <Image src={person.image} alt={person.imageAlt} fill sizes="(max-width: 700px) 90vw, 30vw" />
            </div>
            <h3 className="text-left">{person.name}</h3>
            <p className="text-left">{person.role}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

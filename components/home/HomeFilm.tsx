import styles from "@/app/home.module.css";

export default function HomeFilm() {
  return (
    <div className={styles.hero}>
      <iframe
        title="Changer Fusions event film"
        src="https://www.youtube.com/embed/47M-zGsphtE?autoplay=1&mute=1&playsinline=1&loop=1&playlist=47M-zGsphtE&rel=0"
        allow="autoplay; encrypted-media; fullscreen"
        allowFullScreen
      />
    </div>
  );
}


import styles from "./ContextImage.module.css";

interface ContextImageProps {
  imageUrl: string | null;
  title: string;
}

export default function ContextImage({
  imageUrl,
  title,
}: ContextImageProps) {
  const image = imageUrl || "/images/eventina-logo.svg";

  return (
    <section className={styles.container}>
      <img
        src={image}
        alt={`Photo de ${title}`}
        className={styles.image}
      />
    </section>
  );
}

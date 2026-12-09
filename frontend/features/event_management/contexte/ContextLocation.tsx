
import styles from "./ContextLocation.module.css";

type ContextLocationProps = {
  title?: string;
  location: string | null;
};

export default function ContextLocation({
  title = "Location",
  location,
}: ContextLocationProps) {
  const value = location?.trim();

  if (!value) return null;

  const query = encodeURIComponent(value);

  const mapsUrl =
    "https://www.google.com/maps/search/?api=1&query=" + query;

  // Keyless Google Maps embed: shows the searched place directly in the page.
  const embedUrl = "https://www.google.com/maps?q=" + query + "&output=embed";

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>{title}</h2>

      <div className={styles.map}>
        <iframe
          className={styles.mapFrame}
          src={embedUrl}
          title={`Map showing ${value}`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>

      <p className={styles.location}>{value}</p>

      <a
        className={styles.link}
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        Open in Google Maps <span aria-hidden="true">↗</span>
      </a>
    </section>
  );
}

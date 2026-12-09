type EmptyStateProps = {
  title?: string;
  description?: string;
  onReset?: () => void;
  resetLabel?: string;
};

import styles from "./EmptyState.module.css";

export default function EmptyState({
  title = "Aucun événement trouvé",
  description = "Essayez un autre mot-clé ou réinitialisez vos filtres pour découvrir de nouvelles rencontres.",
  onReset,
  resetLabel = "Réinitialiser les filtres",
}: EmptyStateProps) {
  return (
    <div className={styles.container}>
      <div className={styles.iconContainer}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="30"
          height="30"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4" />
          <path d="M8 3v4" />
          <path d="M3 10h18" />
          <path d="M16 16h6" />
          <path d="M19 13v6" />
        </svg>
      </div>

      <h2 className={styles.title}>{title}</h2>

      <p className={styles.description}>{description}</p>

      {onReset && (
        <button
          type="button"
          className={styles.resetButton}
          onClick={onReset}
        >
          {resetLabel}
        </button>
      )}
    </div>
  );
}
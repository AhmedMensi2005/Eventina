"use client";

import { IMAGE_ACCEPT, IMAGE_LIMITS } from "./imageFile";
import { usePhotoControls } from "./usePhotoControls";
import styles from "./PhotoControls.module.css";

type Props = {
  hasPhoto: boolean;
  // "photo" for a person, "logo" for a company.
  noun?: "photo" | "logo";
  onUpload: (file: File) => Promise<void>;
  onRemove: () => Promise<void>;
};

// Buttons to choose, replace or remove a picture, with the reason when a file is refused.
export default function PhotoControls({ hasPhoto, noun = "photo", onUpload, onRemove }: Props) {
  const { input, busy, error, choose, picked, remove } = usePhotoControls({ onUpload, onRemove });

  return (
    <div className={styles.controls}>
      <div className={styles.buttons}>
        <button type="button" className={styles.button} onClick={choose} disabled={busy}>
          {busy ? "Saving..." : hasPhoto ? `Change ${noun}` : `Add ${noun}`}
        </button>
        {hasPhoto && (
          <button type="button" className={styles.button} onClick={remove} disabled={busy}>Remove {noun}</button>
        )}
        <input ref={input} type="file" accept={IMAGE_ACCEPT} className={styles.input} onChange={picked} tabIndex={-1} aria-label={`Choose a ${noun}`} />
      </div>
      {error ? <p className={styles.error} role="alert">{error}</p> : <p className={styles.hint}>{IMAGE_LIMITS}</p>}
    </div>
  );
}

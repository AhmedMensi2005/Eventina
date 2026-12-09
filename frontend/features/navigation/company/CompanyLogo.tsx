"use client";

import { useState } from "react";
import { companyInitial, logoToShow, tileTone } from "./companyCardData";
import styles from "./CompanyLogo.module.css";

type Props = { id: number; name: string; logoUrl?: string | null };

const TONES = [styles.tone0, styles.tone1, styles.tone2, styles.tone3];

// Logo of the company, or a tile with its first letter when there is none or it cannot be loaded.
export default function CompanyLogo({ id, name, logoUrl }: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const src = logoToShow(logoUrl, failedUrl);

  if (src) {
    return (
      <span className={`${styles.tile} ${styles.image}`}>
        {/* The address is chosen by the company admin, so next/image cannot be configured for it. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" onError={() => setFailedUrl(src)} />
      </span>
    );
  }
  return (
    <span className={`${styles.tile} ${styles.initial} ${TONES[tileTone(id, name)]}`} aria-hidden="true">
      {companyInitial(name)}
    </span>
  );
}

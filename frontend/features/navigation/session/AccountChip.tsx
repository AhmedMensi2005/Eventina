import Link from "next/link";
import type { UserResponse } from "@/services/auth.service ";
import { chipInitials, chipName, profileHref } from "./accountChipData";
import styles from "./AccountChip.module.css";

// Name of the signed-in person in the navbar. It opens their profile page.
export default function AccountChip({ account }: { account: UserResponse }) {
  return (
    <Link href={profileHref(account.role)} className={styles.chip} aria-label={`${chipName(account)}, open my profile`}>
      <span className={styles.avatar} aria-hidden="true">{chipInitials(account)}</span>
      <span className={styles.name}>{chipName(account)}</span>
    </Link>
  );
}

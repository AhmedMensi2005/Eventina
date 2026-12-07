
import styles from "./TeamFooter.module.css";

interface TeamFooterProps {
  totalMembers: number;
  managersCount: number;
  organizersCount: number;
}

export default function TeamFooter({
  totalMembers,
  managersCount,
  organizersCount,
}: TeamFooterProps) {
  return (
    <footer className={styles.footer}>
      <span>
        {totalMembers} members · {managersCount} managers and{" "}
        {organizersCount} organizers
      </span>

      <span>
        Invitations allow members to choose their roles and access
        permissions.
      </span>
    </footer>
  );
}

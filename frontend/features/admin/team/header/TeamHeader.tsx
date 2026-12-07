
import styles from "./TeamHeader.module.css";

interface TeamHeaderProps {
  onInvite: () => void;
}

export default function TeamHeader({ onInvite }: TeamHeaderProps) {
  return (
    <section className={styles.header}>
      <div className={styles.heading}>
        <span className={styles.eyebrow}>YOUR COLLECTIVE</span>
        <h1>Team</h1>
        <p>The right people, in the right place, at the right time.</p>
      </div>

      <div className={styles.actions}>

        <button
          type="button"
          className={styles.inviteButton}
          onClick={onInvite}
        >
          Invite a member
        </button>
      </div>
    </section>
  );
}

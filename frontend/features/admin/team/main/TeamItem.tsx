import { Pencil, Trash2 } from "lucide-react";
import type { User } from "@/services/user.service";
import styles from "./TeamItem.module.css";

export type TeamMember = User;

interface TeamItemProps {
  member: TeamMember;
  onEdit: (member: TeamMember) => void;
  onDelete: (member: TeamMember) => void;
}

export default function TeamItem({
  member,
  onEdit,
  onDelete,
}: TeamItemProps) {
  const isManager = member.role === "MANAGER";
  const isPending = !member.emailVerified;

  return (
    <tr
      className={`${styles.row} ${
        isPending ? styles.pendingRow : isManager ? styles.managerRow : ""
      }`}
    >
      <td className={styles.memberCell}>
        <div className={styles.memberInfo}>
          <strong>
            {member.firstName} {member.lastName}
          </strong>

          <span className={styles.email}>{member.email}</span>

          <span className={styles.role}>
            {isManager ? "Manager" : "Organizer"}
          </span>
        </div>
      </td>

      <td className={styles.statusCell}>
        {isPending ? (
          <span className={styles.pendingBadge}>
            Invitation pending
          </span>
        ) : (
          <span
            className={`${styles.status} ${
              member.active ? styles.active : styles.inactive
            }`}
          >
            {member.active ? "Active" : "Inactive"}
          </span>
        )}
      </td>

      <td className={styles.eventsCell}>
        {member.eventsCount}{" "}
        {member.eventsCount === 1 ? "event" : "events"}
      </td>

      <td className={styles.actionsCell}>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => onEdit(member)}
          aria-label={`Edit ${member.firstName} ${member.lastName}`}
          title="Edit"
        >
          <Pencil size={17} strokeWidth={1.7} />
        </button>

        <button
          type="button"
          className={`${styles.iconButton} ${styles.deleteButton}`}
          onClick={() => onDelete(member)}
          aria-label={`Delete ${member.firstName} ${member.lastName}`}
          title="Delete"
        >
          <Trash2 size={18} strokeWidth={1.7} />
        </button>
      </td>
    </tr>
  );
}
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { User } from "@/services/user.service";
import styles from "./TeamItem.module.css";

export type TeamMember = User;

interface TeamItemProps {
  member: TeamMember;
  onEdit: (member: TeamMember) => void;
  onAddEvent: (member: TeamMember) => void;
  onDelete: (member: TeamMember) => void;
}

export default function TeamItem({
  member,
  onEdit,
  onAddEvent,
  onDelete,
}: TeamItemProps) {
  const isManager = member.role === "MANAGER";
  const isPending = !member.emailVerified;
  const canAssignEvents =
    member.role === "MANAGER" || member.role === "ORGANIZER";
  const roleLabel =
    member.role === "ADMIN"
      ? "Admin"
      : isManager
        ? "Manager"
        : "Organizer";
  const displayName = isPending
    ? "Pending invitation"
    : `${member.firstName} ${member.lastName}`.trim();

  return (
    <tr
      className={`${styles.row} ${
        isPending ? styles.pendingRow : isManager ? styles.managerRow : ""
      }`}
    >
      <td className={styles.memberCell}>
        <div className={styles.memberInfo}>
          <strong>{displayName}</strong>

          <span className={styles.email}>{member.email}</span>

          <span className={styles.role}>
            {roleLabel}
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
        {canAssignEvents && (
          <button
            type="button"
            className={`${styles.iconButton} ${styles.addButton}`}
            onClick={() => onAddEvent(member)}
            aria-label={`Add an event to ${displayName}`}
            title="Add event"
          >
            <Plus size={18} strokeWidth={1.7} />
          </button>
        )}

        <button
          type="button"
          className={styles.iconButton}
          onClick={() => onEdit(member)}
          aria-label={`Edit ${displayName}`}
          title="Edit"
        >
          <Pencil size={17} strokeWidth={1.7} />
        </button>

        <button
          type="button"
          className={`${styles.iconButton} ${styles.deleteButton}`}
          onClick={() => onDelete(member)}
          aria-label={`Delete ${displayName}`}
          title="Delete"
        >
          <Trash2 size={18} strokeWidth={1.7} />
        </button>
      </td>
    </tr>
  );
}
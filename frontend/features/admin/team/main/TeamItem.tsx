
import type { User } from "../../../../services/user.service";
import styles from "./TeamItem.module.css";

export type TeamMember = User;

interface TeamItemProps {
  member: TeamMember;
  onEdit: (member: TeamMember) => void;
  onToggleActive: (member: TeamMember) => void;
}

export default function TeamItem({
  member,
  onEdit,
  onToggleActive,
}: TeamItemProps) {
  return (
    <tr className={styles.row}>
      <td className={styles.memberCell}>
        <strong>
          {member.firstName} {member.lastName}
        </strong>
        <span>{member.email}</span>
      </td>

      <td className={styles.roleCell}>
        {member.role === "MANAGER" ? "Manager" : "Organizer"}
      </td>

      <td>
        <span
          className={`${styles.status} ${
            member.active ? styles.active : styles.inactive
          }`}
        >
          {member.active ? "Active" : "Inactive"}
        </span>
      </td>

      <td>
        <span>
          {member.emailVerified ? "Verified" : "Not verified"}
        </span>
      </td>

      <td className={styles.eventsCell}>
        {member.eventsCount}{" "}
        {member.eventsCount === 1 ? "event" : "events"}
      </td>

      <td className={styles.actionsCell}>
        <button
          type="button"
          className={styles.editButton}
          onClick={() => onEdit(member)}
        >
          Edit
        </button>

        <button
          type="button"
          className={
            member.active ? styles.deleteButton : styles.editButton
          }
          onClick={() => onToggleActive(member)}
        >
          {member.active ? "Deactivate" : "Activate"}
        </button>
      </td>
    </tr>
  );
}

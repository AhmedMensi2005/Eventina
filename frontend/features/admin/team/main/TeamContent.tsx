
import TeamItem, { type TeamMember } from "./TeamItem";
import styles from "./TeamContent.module.css";

interface TeamContentProps {
  members: TeamMember[];
  onEdit: (member: TeamMember) => void;
  onToggleActive: (member: TeamMember) => void;
}

export default function TeamContent({
  members,
  onEdit,
  onToggleActive,
}: TeamContentProps) {
  return (
    <section className={styles.membersSection}>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Member</th>
              <th>Role</th>
              <th>Account status</th>
              <th>Email verification</th>
              <th>Events</th>
              <th className={styles.actionsHeading}>Actions</th>
            </tr>
          </thead>

          <tbody>
            {members.map((member) => (
              <TeamItem
                key={member.id}
                member={member}
                onEdit={onEdit}
                onToggleActive={onToggleActive}
              />
            ))}
          </tbody>
        </table>
      </div>

      {members.length === 0 && (
        <div className={styles.emptyState}>
          <h3>No team members found</h3>
          <p>Try changing your search or filters.</p>
        </div>
      )}
    </section>
  );
}

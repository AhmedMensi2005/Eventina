import TeamItem, { type TeamMember } from "./TeamItem";
import styles from "./TeamContent.module.css";

interface TeamContentProps {
  members: TeamMember[];
  onEdit: (member: TeamMember) => void;
  onAddEvent: (member: TeamMember) => void;
  onDelete: (member: TeamMember) => void;
}

export default function TeamContent({
  members,
  onEdit,
  onAddEvent,
  onDelete,
}: TeamContentProps) {
  return (
    <section className={styles.membersSection}>
      {members.length === 0 ? (
        <div className={styles.emptyState}>
          <h3>No team members found</h3>
          <p>Try changing your search or filters.</p>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Team member</th>
                <th>Status</th>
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
                  onAddEvent={onAddEvent}
                  onDelete={onDelete}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
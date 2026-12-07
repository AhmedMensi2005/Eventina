import { registrationStatusLabels } from "@/features/event_management/participants/participantsData";
import type { DashboardParticipant, EventPhase } from "./dashboard.types";
import { formatTime } from "./formatDateTime";
import { getPresence } from "./participantFilters";
import styles from "./Dashboard.module.css";

type Props = { participant: DashboardParticipant; phase: EventPhase };

export default function ParticipantRow({ participant, phase }: Props) {
  const { firstName, lastName, email, status, checkedInAt } = participant;
  const presence = getPresence(participant, phase);

  return (
    <tr>
      <td><strong>{firstName} {lastName}</strong></td>
      <td>{email}</td>
      <td>{registrationStatusLabels[status]}</td>
      <td><span className={styles.badge} data-current={presence === "Present"}>{presence}</span></td>
      <td>{presence === "Present" && checkedInAt ? formatTime(checkedInAt) : "—"}</td>
    </tr>
  );
}

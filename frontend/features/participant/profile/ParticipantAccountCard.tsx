import DetailList from "../../admin/profile/DetailList";
import type { UserProfileData } from "../../admin/profile/userProfile.types";
import { toAccountRows } from "./participantProfileData";
import shared from "../../admin/company/CompanyProfile.module.css";

type Props = { profile: UserProfileData; registrationCount: number | null };

export default function ParticipantAccountCard({ profile, registrationCount }: Props) {
  return (
    <section className={`${shared.card} ${shared.glance}`}>
      <h2>Account</h2>
      <DetailList rows={toAccountRows(profile, registrationCount)} />
    </section>
  );
}

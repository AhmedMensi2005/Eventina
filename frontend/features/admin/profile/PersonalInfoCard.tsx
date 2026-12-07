import DetailList from "./DetailList";
import type { UserProfileData } from "./userProfile.types";
import { toPersonalRows } from "./userProfileData";
import shared from "../company/CompanyProfile.module.css";

export default function PersonalInfoCard({ profile }: { profile: UserProfileData }) {
  return (
    <section className={`${shared.card} ${shared.info}`}>
      <h2>Personal information</h2>
      <DetailList rows={toPersonalRows(profile)} />
    </section>
  );
}

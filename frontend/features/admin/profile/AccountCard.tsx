import DetailList from "./DetailList";
import type { UserProfileData } from "./userProfile.types";
import { toAccountRows } from "./userProfileData";
import shared from "../company/CompanyProfile.module.css";

export default function AccountCard({ profile }: { profile: UserProfileData }) {
  return (
    <section className={`${shared.card} ${shared.glance}`}>
      <h2>Account</h2>
      <DetailList rows={toAccountRows(profile)} />
    </section>
  );
}

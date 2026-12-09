import { initials } from "../../admin/company/companyProfileData";
import type { UserProfileData } from "../../admin/profile/userProfile.types";
import { fullName } from "../../admin/profile/userProfileData";
import { memberSince } from "./participantProfileData";
import shared from "../../admin/company/CompanyProfile.module.css";
import styles from "./ParticipantProfile.module.css";

type Props = { profile: UserProfileData; onEdit: () => void };

export default function ParticipantProfileHeader({ profile, onEdit }: Props) {
  return (
    <header className={`${shared.card} ${shared.hero} ${styles.hero}`}>
      <span className={`${shared.letter} ${styles.avatar}`} aria-hidden="true">{initials(profile)}</span>
      <div className={shared.identity}>
        <h1 className={shared.title}>{fullName(profile)}</h1>
        <span className={shared.muted}>{profile.email}</span>
        <div className={shared.pills}>
          <span className={`${shared.pill} ${styles.rolePill}`}>Participant</span>
          <span className={shared.pill}>Member since {memberSince(profile)}</span>
        </div>
      </div>
      <button type="button" className={`${shared.button} ${styles.edit}`} onClick={onEdit}>Edit profile</button>
    </header>
  );
}

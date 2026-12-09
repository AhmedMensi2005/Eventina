import Avatar from "../../images/Avatar";
import PhotoControls from "../../images/PhotoControls";
import { initials } from "../../admin/company/companyProfileData";
import type { UserProfileData } from "../../admin/profile/userProfile.types";
import { fullName } from "../../admin/profile/userProfileData";
import { memberSince } from "./participantProfileData";
import shared from "../../admin/company/CompanyProfile.module.css";
import styles from "./ParticipantProfile.module.css";

type Props = {
  profile: UserProfileData;
  onEdit: () => void;
  onChangePhoto: (file: File) => Promise<void>;
  onRemovePhoto: () => Promise<void>;
};

export default function ParticipantProfileHeader({ profile, onEdit, onChangePhoto, onRemovePhoto }: Props) {
  return (
    <header className={`${shared.card} ${shared.hero} ${styles.hero}`}>
      <Avatar src={profile.avatarUrl} fallback={initials(profile)} className={`${shared.letter} ${styles.avatar}`} />
      <div className={shared.identity}>
        <h1 className={shared.title}>{fullName(profile)}</h1>
        <span className={shared.muted}>{profile.email}</span>
        <div className={shared.pills}>
          <span className={`${shared.pill} ${styles.rolePill}`}>Participant</span>
          <span className={shared.pill}>Member since {memberSince(profile)}</span>
        </div>
        <PhotoControls hasPhoto={Boolean(profile.avatarUrl)} onUpload={onChangePhoto} onRemove={onRemovePhoto} />
      </div>
      <button type="button" className={`${shared.button} ${styles.edit}`} onClick={onEdit}>Edit profile</button>
    </header>
  );
}

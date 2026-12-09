import Avatar from "../../images/Avatar";
import PhotoControls from "../../images/PhotoControls";
import { initials } from "../company/companyProfileData";
import type { UserProfileData } from "./userProfile.types";
import { companyLabel, fullName, roleLabel, statusLabel, verificationLabel } from "./userProfileData";
import shared from "../company/CompanyProfile.module.css";
import styles from "./UserProfile.module.css";

type Props = {
  profile: UserProfileData;
  onEdit: () => void;
  onChangePhoto: (file: File) => Promise<void>;
  onRemovePhoto: () => Promise<void>;
};

export default function ProfileHeader({ profile, onEdit, onChangePhoto, onRemovePhoto }: Props) {
  return (
    <header className={`${shared.card} ${shared.hero}`}>
      <Avatar src={profile.avatarUrl} fallback={initials(profile)} className={`${shared.letter} ${styles.avatar}`} />
      <div className={shared.identity}>
        <h1 className={shared.title}>{fullName(profile)}</h1>
        <span className={shared.muted}>{profile.email}</span>
        <div className={shared.pills}>
          <span className={`${shared.pill} ${styles.rolePill}`}>{roleLabel(profile)}</span>
          <span className={shared.pill}>{companyLabel(profile)}</span>
          <span className={shared.pill}>
            {profile.active && <span className={styles.activeDot} aria-hidden="true" />}
            {statusLabel(profile)}
          </span>
          <span className={shared.pill}>{verificationLabel(profile)}</span>
        </div>
        <PhotoControls hasPhoto={Boolean(profile.avatarUrl)} onUpload={onChangePhoto} onRemove={onRemovePhoto} />
      </div>
      <button type="button" className={shared.button} onClick={onEdit}>Edit profile</button>
    </header>
  );
}

"use client";

import { useState } from "react";
import AccountCard from "./AccountCard";
import ActivityCard from "./ActivityCard";
import EditProfileForm from "./EditProfileForm";
import PersonalInfoCard from "./PersonalInfoCard";
import ProfileHeader from "./ProfileHeader";
import { useUserProfile } from "./useUserProfile";
import shared from "../company/CompanyProfile.module.css";
import styles from "./UserProfile.module.css";

export default function UserProfile() {
  const { data, error, retry, save, changePhoto, removePhoto } = useUserProfile();
  const [editing, setEditing] = useState(false);
  const page = `${shared.page} ${styles.page}`;

  if (!data) {
    return (
      <div className={page}>
        {error ? (
          <div className={shared.card} role="alert">
            <p>{error}</p>
            <button type="button" className={shared.button} onClick={retry}>Try again</button>
          </div>
        ) : (
          <p role="status">Loading profile...</p>
        )}
      </div>
    );
  }

  return (
    <div className={page}>
      <ProfileHeader profile={data} onEdit={() => setEditing(true)} onChangePhoto={changePhoto} onRemovePhoto={removePhoto} />
      {editing && (
        <EditProfileForm
          initial={{ firstName: data.firstName, lastName: data.lastName, email: data.email }}
          onSave={save}
          onClose={() => setEditing(false)}
        />
      )}
      <div className={shared.row}>
        <PersonalInfoCard profile={data} />
        <AccountCard profile={data} />
      </div>
      <ActivityCard profile={data} />
    </div>
  );
}

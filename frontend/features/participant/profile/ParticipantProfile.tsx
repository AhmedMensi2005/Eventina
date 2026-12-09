"use client";

import { useState } from "react";
import EditProfileForm from "../../admin/profile/EditProfileForm";
import PersonalInfoCard from "../../admin/profile/PersonalInfoCard";
import { useUserProfile } from "../../admin/profile/useUserProfile";
import { useMyRegistrations } from "../registrations/useMyRegistrations";
import MyRegistrations from "./MyRegistrations";
import ParticipantAccountCard from "./ParticipantAccountCard";
import ParticipantProfileHeader from "./ParticipantProfileHeader";
import { useParticipantGuard } from "./useParticipantGuard";
import shared from "../../admin/company/CompanyProfile.module.css";
import styles from "./ParticipantProfile.module.css";

export default function ParticipantProfile() {
  const allowed = useParticipantGuard();
  const { data, error, retry, save, changePhoto, removePhoto } = useUserProfile();
  const { registrations, failed, retry: retryRegistrations } = useMyRegistrations(allowed);
  const [editing, setEditing] = useState(false);
  const page = `${shared.page} ${styles.page}`;

  if (!allowed || !data) {
    return (
      <main className={page}>
        {allowed && error ? (
          <div className={shared.card} role="alert">
            <p>{error}</p>
            <button type="button" className={shared.button} onClick={retry}>Try again</button>
          </div>
        ) : (
          <p role="status">Loading profile...</p>
        )}
      </main>
    );
  }

  return (
    <main className={page}>
      <ParticipantProfileHeader profile={data} onEdit={() => setEditing(true)} onChangePhoto={changePhoto} onRemovePhoto={removePhoto} />
      {editing && (
        <EditProfileForm
          initial={{ firstName: data.firstName, lastName: data.lastName, email: data.email }}
          onSave={save}
          onClose={() => setEditing(false)}
        />
      )}
      <div className={shared.row}>
        <PersonalInfoCard profile={data} />
        <ParticipantAccountCard profile={data} registrationCount={registrations?.length ?? null} />
      </div>
      <MyRegistrations registrations={registrations} failed={failed} onRetry={retryRegistrations} />
    </main>
  );
}

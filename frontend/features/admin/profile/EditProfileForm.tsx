"use client";

import CompanyField from "../company/CompanyField";
import type { ProfileDetails } from "./userProfile.types";
import { useUserProfileForm } from "./useUserProfileForm";
import shared from "../company/CompanyProfile.module.css";
import styles from "./UserProfile.module.css";

type Props = {
  initial: ProfileDetails;
  onSave: (details: ProfileDetails) => Promise<void>;
  onClose: () => void;
};

const ERROR_ID = "profile-form-error";

export default function EditProfileForm({ initial, onSave, onClose }: Props) {
  const { values, error, saving, change, submit } = useUserProfileForm({ initial, onSave, onDone: onClose });
  const invalid = (field: keyof ProfileDetails) => error?.fields.includes(field);

  return (
    <form className={shared.card} onSubmit={submit} noValidate aria-labelledby="edit-profile-title">
      <div className={shared.heading}>
        <h2 id="edit-profile-title">Edit my information</h2>
        <span className={shared.muted}>You can change your name and your email address.</span>
      </div>
      <div className={shared.fields}>
        <CompanyField id="profile-first-name" label="First name" className={styles.nameField} value={values.firstName} invalid={invalid("firstName")} describedBy={ERROR_ID} onChange={(value) => change("firstName", value)} autoFocus />
        <CompanyField id="profile-last-name" label="Last name" className={styles.nameField} value={values.lastName} invalid={invalid("lastName")} describedBy={ERROR_ID} onChange={(value) => change("lastName", value)} />
        <CompanyField id="profile-email" label="Email" type="email" className={styles.emailField} value={values.email} invalid={invalid("email")} describedBy={ERROR_ID} onChange={(value) => change("email", value)} />
      </div>
      {error && <p id={ERROR_ID} className={styles.error} role="alert">{error.message}</p>}
      <div className={shared.actions}>
        <button type="submit" className={`${shared.button} ${shared.primary}`} disabled={saving}>
          {saving ? "Saving..." : "Save changes"}
        </button>
        <button type="button" className={`${shared.button} ${shared.secondary}`} onClick={onClose} disabled={saving}>Cancel</button>
      </div>
    </form>
  );
}

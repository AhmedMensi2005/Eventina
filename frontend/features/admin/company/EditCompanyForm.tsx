"use client";

import PhotoControls from "../../images/PhotoControls";
import CompanyField from "./CompanyField";
import CompanySelectField from "./CompanySelectField";
import { COMPANY_CATEGORIES } from "./companyCategories";
import type { CompanyDetails } from "./companyProfile.types";
import { useCompanyForm } from "./useCompanyForm";
import styles from "./CompanyProfile.module.css";

type Props = {
  initial: CompanyDetails;
  hasLogo: boolean;
  onUploadLogo: (file: File) => Promise<void>;
  onRemoveLogo: () => Promise<void>;
  onSave: (details: CompanyDetails) => Promise<void>;
  onClose: () => void;
};

export default function EditCompanyForm({ initial, hasLogo, onUploadLogo, onRemoveLogo, onSave, onClose }: Props) {
  const { values, errors, failure, saving, change, submit } = useCompanyForm({ initial, onSave, onDone: onClose });

  return (
    <form className={styles.card} onSubmit={submit} noValidate aria-labelledby="edit-company-title">
      <div className={styles.heading}>
        <h2 id="edit-company-title">Edit company</h2>
        <span className={styles.muted}>Only admins can change these details.</span>
      </div>
      <div className={styles.fields}>
        <CompanyField id="company-name" label="Company name" value={values.name} error={errors.name} onChange={(value) => change("name", value)} autoFocus />
        <CompanyField id="company-email" label="Contact email" type="email" value={values.email} error={errors.email} onChange={(value) => change("email", value)} />
        <div className={styles.field}>
          <span className={styles.muted}>Logo</span>
          <PhotoControls hasPhoto={hasLogo} noun="logo" onUpload={onUploadLogo} onRemove={onRemoveLogo} />
        </div>
        <CompanySelectField id="company-category" label="Category" value={values.category ?? ""} options={COMPANY_CATEGORIES} emptyLabel="Not set" error={errors.category} onChange={(value) => change("category", value)} />
      </div>
      {failure && <p className={styles.error} role="alert">{failure}</p>}
      <div className={styles.actions}>
        <button type="submit" className={`${styles.button} ${styles.primary}`} disabled={saving}>
          {saving ? "Saving..." : "Save changes"}
        </button>
        <button type="button" className={`${styles.button} ${styles.secondary}`} onClick={onClose} disabled={saving}>Cancel</button>
      </div>
    </form>
  );
}

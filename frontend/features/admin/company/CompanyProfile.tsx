"use client";

import { useState } from "react";
import { useCompanyProfile } from "./useCompanyProfile";
import CompanyHeader from "./CompanyHeader";
import EditCompanyForm from "./EditCompanyForm";
import CompanyInfoCard from "./CompanyInfoCard";
import AtAGlanceCard from "./AtAGlanceCard";
import TeamRolesCard from "./TeamRolesCard";
import CompanyEventsCard from "./CompanyEventsCard";
import styles from "./CompanyProfile.module.css";

export default function CompanyProfile() {
  const { data, error, retry, save, changeLogo, removeLogo } = useCompanyProfile();
  const [editing, setEditing] = useState(false);

  if (!data) {
    return (
      <div className={styles.page}>
        {error ? (
          <div className={styles.card} role="alert">
            <p>{error}</p>
            <button type="button" className={styles.button} onClick={retry}>Try again</button>
          </div>
        ) : (
          <p role="status">Loading company...</p>
        )}
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <CompanyHeader profile={data} onEdit={() => setEditing(true)} />
      {data.canEdit && editing && (
        <EditCompanyForm
          initial={{ name: data.name, email: data.email ?? "", category: data.category ?? "" }}
          hasLogo={Boolean(data.logoUrl)}
          onUploadLogo={changeLogo}
          onRemoveLogo={removeLogo}
          onSave={save}
          onClose={() => setEditing(false)}
        />
      )}
      <div className={styles.row}>
        <CompanyInfoCard profile={data} />
        <AtAGlanceCard profile={data} />
      </div>
      <div className={styles.row}>
        <TeamRolesCard team={data.team} inactiveMembers={data.inactiveMembers} />
        <CompanyEventsCard eventsByState={data.eventsByState} recentEvents={data.recentEvents} />
      </div>
    </div>
  );
}

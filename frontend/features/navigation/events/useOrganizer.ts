"use client";

import { useEffect, useState } from "react";
import { getPublicCompany, type PublicCompany } from "@/services/company-directory.service";

// The company that organizes the event, from the public directory.
export function useOrganizer(companyId: number | null | undefined) {
  const [loaded, setLoaded] = useState<{ id: number; company: PublicCompany | null } | null>(null);

  useEffect(() => {
    if (!companyId) return;
    let active = true;

    getPublicCompany(companyId)
      .then((company) => active && setLoaded({ id: companyId, company }))
      .catch(() => active && setLoaded({ id: companyId, company: null }));

    return () => {
      active = false;
    };
  }, [companyId]);

  // An answer for another company is ignored, so a change of event never shows the old organizer.
  return { company: loaded && loaded.id === companyId ? loaded.company : null };
}

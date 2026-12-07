"use client";

import { useEffect, useState } from "react";
import { getCompanyProfile, updateCompanyProfile } from "@/services/company.service";
import type { CompanyDetails, CompanyProfileData } from "./companyProfile.types";
import { loadErrorMessage } from "./companyProfileError";

export function useCompanyProfile() {
  const [data, setData] = useState<CompanyProfileData | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    getCompanyProfile()
      .then((profile) => active && setData(profile))
      .catch((failure) => active && setError(loadErrorMessage(failure)));

    return () => {
      active = false;
    };
  }, [attempt]);

  function retry() {
    setError("");
    setAttempt((value) => value + 1);
  }

  // The answer holds the saved values, so the page updates without reloading.
  async function save(details: CompanyDetails) {
    setData(await updateCompanyProfile(details));
  }

  return { data, error, retry, save };
}

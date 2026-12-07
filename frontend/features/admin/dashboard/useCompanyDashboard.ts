"use client";

import { useEffect, useState } from "react";
import { getCompanyDashboard } from "@/services/dashboard.service";
import type { CompanyDashboardData } from "./companyDashboard.types";
import { companyDashboardErrorMessage } from "./companyDashboardError";

const REFRESH_MS = 15000;

export function useCompanyDashboard() {
  const [state, setState] = useState<{ data: CompanyDashboardData | null; error: string }>({ data: null, error: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    async function load() {
      try {
        const data = await getCompanyDashboard();
        if (active) setState({ data, error: "" });
      } catch (error) {
        // Keep the last figures on screen when only a refresh fails.
        if (active) setState((previous) => ({ ...previous, error: companyDashboardErrorMessage(error) }));
      }
      // Schedule the next refresh only after this one has finished.
      if (active) timer = setTimeout(load, REFRESH_MS);
    }

    load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [attempt]);

  return { ...state, retry: () => setAttempt((value) => value + 1) };
}

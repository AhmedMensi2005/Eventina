"use client";

import { useEffect, useState } from "react";
import { getMyRegistrations } from "@/services/myRegistrations.service";
import type { MyRegistration } from "@/types/registration";

// Loads the registrations of the signed-in participant. Set enabled to false to skip the request.
export function useMyRegistrations(enabled = true, reloadKey: string | number = 0) {
  const [registrations, setRegistrations] = useState<MyRegistration[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    getMyRegistrations()
      .then((list) => {
        if (!active) return;
        setRegistrations(list);
        setFailed(false);
      })
      .catch(() => active && setFailed(true));

    return () => {
      active = false;
    };
  }, [enabled, attempt, reloadKey]);

  return { registrations, failed, retry: () => setAttempt((value) => value + 1) };
}

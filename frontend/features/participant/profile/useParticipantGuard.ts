"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/services/auth.service ";

// Sends visitors to the login page and staff to their own profile. The backend still decides who may read what.
export function useParticipantGuard() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    if (!localStorage.getItem("access_token")) {
      router.replace("/login");
      return;
    }

    getCurrentUser()
      .then((user) => {
        if (!active) return;
        if (user.role === "PARTICIPANT") setReady(true);
        else router.replace("/admin/profile");
      })
      .catch(() => active && router.replace("/login"));

    return () => {
      active = false;
    };
  }, [router]);

  return ready;
}

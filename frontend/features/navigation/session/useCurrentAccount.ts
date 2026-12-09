"use client";

import { useEffect, useState } from "react";
import { onCurrentUserChanged } from "@/features/auth/currentUserEvents";
import { getCurrentUser, type UserResponse } from "@/services/auth.service ";

// The signed-in account, kept up to date when the person edits their profile.
export function useCurrentAccount(signedIn: boolean) {
  const [account, setAccount] = useState<UserResponse | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    let active = true;

    getCurrentUser()
      .then((user) => active && setAccount(user))
      .catch(() => active && setAccount(null));
    const stopListening = onCurrentUserChanged((changes) => {
      setAccount((current) => (current ? { ...current, ...changes } : current));
    });

    return () => {
      active = false;
      stopListening();
    };
  }, [signedIn]);

  return signedIn ? account : null;
}

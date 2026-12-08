"use client";

import { useEffect, useState } from "react";

import JoinForm from "@/features/event_management/joinforum/JoinForm";
import { getCurrentUser, type UserResponse } from "@/services/auth.service ";

/**
 * The admin area shows the join form to every staff member, but only admins
 * and the event's manager may edit it. Staff accounts never register, so the
 * participant submit button stays hidden.
 */
export default function JoinFormAdmin({ eventId }: { eventId: number }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoaded(true));
  }, []);

  if (!loaded) {
    return <main>Loading join form...</main>;
  }

  const canEdit = user?.role === "ADMIN" || user?.role === "MANAGER";

  return <JoinForm eventId={eventId} canEdit={canEdit} canSubmit={false} />;
}

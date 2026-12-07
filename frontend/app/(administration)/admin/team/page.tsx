"use client";

import { useEffect, useState } from "react";

import TeamPage from "@/features/admin/team/TeamPage";
import { getCurrentUser } from "../../../../services/auth.service ";
import type { UserResponse } from "../../../../services/auth.service ";

export default function AdminTeamPage() {
  const [currentUser, setCurrentUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const user = await getCurrentUser();
        setCurrentUser(user);
      } catch (err) {
        console.error("Failed to load current user:", err);
        setError("Unable to load your account. Please log in again.");
      } finally {
        setLoading(false);
      }
    };

    fetchCurrentUser();
  }, []);

  if (loading) {
    return <p>Loading your account...</p>;
  }

  if (error || !currentUser) {
    return <p>{error || "User information is unavailable."}</p>;
  }

  return <TeamPage currentUserRole={currentUser.role} />;
}
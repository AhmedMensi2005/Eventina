"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { getCurrentUser, type UserRole } from "@/services/auth.service ";

interface ProtectedRouteProps {
  children: React.ReactNode;
  /** Roles allowed in this area. Defaults to the three staff roles. */
  allowedRoles?: UserRole[];
}

const STAFF_ROLES: UserRole[] = ["ADMIN", "MANAGER", "ORGANIZER"];

export default function ProtectedRoute({
  children,
  allowedRoles = STAFF_ROLES,
}: ProtectedRouteProps) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    // A token alone is not enough: load the account so a participant never
    // reaches the staff area, and an expired token returns to the login page.
    const token = localStorage.getItem("access_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    getCurrentUser()
      .then((user) => {
        if (!active) return;

        if (user.role === "PARTICIPANT") {
          router.replace("/events");
          return;
        }

        if (!allowedRoles.includes(user.role)) {
          router.replace("/admin");
          return;
        }

        setChecking(false);
      })
      .catch(() => {
        localStorage.removeItem("access_token");
        router.replace("/login");
      });

    return () => {
      active = false;
    };
  }, [router, allowedRoles]);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading...
      </div>
    );
  }

  return <>{children}</>;
}

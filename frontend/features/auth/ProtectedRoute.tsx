"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

function subscribeToSession(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

const hasStoredSession = () => Boolean(localStorage.getItem("access_token"));
const hasServerSession = () => false;

export default function ProtectedRoute({
  children,
}: ProtectedRouteProps) {
  const router = useRouter();
  // Local storage is an external store. Keep the server render unauthenticated.
  const authorized = useSyncExternalStore(subscribeToSession, hasStoredSession, hasServerSession);

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      router.replace("/login");
    }
  }, [router, authorized]);

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading...
      </div>
    );
  }

  return <>{children}</>;
}

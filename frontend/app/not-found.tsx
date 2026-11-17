
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser, logout } from "@/services/auth.service ";

export default function NotFound() {
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function redirectUser() {
      const token = localStorage.getItem("access_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const user = await getCurrentUser();

        if (!active) return;

        if (!user.active) {
          logout();
          return;
        }

        switch (user.role) {
          case "ADMIN":
            router.replace("/admin");
            break;

          case "MANAGER":
            router.replace("/admin");
            break;

          case "ORGANIZER":
            router.replace("/admin");
            break;

          case "PARTICIPANT":
            router.replace("/admin");
            break;

          default:
            router.replace("/login");
        }
      } catch {
        if (active) {
          localStorage.removeItem("access_token");
          router.replace("/login");
        }
      }
    }

    redirectUser();

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main>
      <p>Redirecting you...</p>
    </main>
  );
}

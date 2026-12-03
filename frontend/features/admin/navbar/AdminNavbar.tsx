
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getCurrentUser, type UserResponse } from "../../../services/auth.service ";
import styles from "./AdminNavbar.module.css";

const navigationItems = [
  { label: "Dashboard", href: "/admin" },
  { label: "Events", href: "/admin/events" },
  { label: "Team", href: "/admin/team" },
  { label: "Statistics", href: "/admin/statistics" },
];

export default function AdminNavbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<UserResponse | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
      } catch (error) {
        console.error("Failed to fetch current user:", error);
        localStorage.removeItem("access_token");
        router.replace("/login");
      }
    };

    fetchUser();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    router.replace("/login");
  };

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase()
    : "";

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <Link href="/admin" className={styles.logo}>
          Eventina
        </Link>

        <nav className={styles.navigation}>
          {navigationItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/admin" &&
                pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${
                  isActive ? styles.active : ""
                }`}
                aria-current={isActive ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className={styles.userSection}>
          {user ? (
            <>
              <div className={styles.avatar}>{initials}</div>

              <div className={styles.userInfo}>
                <span className={styles.userName}>
                  {user.firstName} {user.lastName}
                </span>
                <span className={styles.userRole}>{user.role}</span>
              </div>

              <button
                className={styles.logoutButton}
                onClick={handleLogout}
                type="button"
              >
                Logout
              </button>
            </>
          ) : (
            <span className={styles.loading}>Loading...</span>
          )}
        </div>
      </div>
    </header>
  );
}

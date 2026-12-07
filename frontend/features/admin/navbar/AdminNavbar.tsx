
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getCurrentUser, type UserResponse } from "../../../services/auth.service ";
import { onCurrentUserChanged } from "../../auth/currentUserEvents";
import { initials } from "../company/companyProfileData";
import styles from "./AdminNavbar.module.css";

const navigationItems = [
  { label: "Dashboard", href: "/admin" },
  { label: "Events", href: "/admin/events" },
  { label: "Team", href: "/admin/team" },
  { label: "Company", href: "/admin/company" },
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

  // The profile page announces a saved change, so the name updates without reloading.
  useEffect(
    () => onCurrentUserChanged((changes) => setUser((current) => current && { ...current, ...changes })),
    [],
  );

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    router.replace("/login");
  };

  const onProfile = pathname === "/admin/profile";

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
              <Link
                href="/admin/profile"
                className={`${styles.profileLink} ${
                  onProfile ? styles.profileActive : ""
                }`}
                aria-label={`My profile: ${user.firstName} ${user.lastName}`}
                aria-current={onProfile ? "page" : undefined}
              >
                <span className={styles.avatar} aria-hidden="true">{initials(user)}</span>

                <span className={styles.userInfo}>
                  <span className={styles.userName}>
                    {user.firstName} {user.lastName}
                  </span>
                  <span className={styles.userRole}>{user.role}</span>
                </span>
              </Link>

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

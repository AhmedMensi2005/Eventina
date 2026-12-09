"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import AccountChip from "@/features/navigation/session/AccountChip";
import { useCurrentAccount } from "@/features/navigation/session/useCurrentAccount";
import { logout } from "@/services/auth.service ";
import styles from "./layout.module.css";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("pageshow", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("pageshow", listener);
  };
}

const hasSession = () => Boolean(localStorage.getItem("access_token"));

export default function SessionAction() {
  const signedIn = useSyncExternalStore(subscribe, hasSession, () => false);
  const account = useCurrentAccount(signedIn);
  function signOut() {
    logout(() => window.dispatchEvent(new Event("storage")));
  }

  if (!signedIn) return <Link href="/login" className={styles.action}>Log in</Link>;

  return (
    <div className={styles.session}>
      {account && <AccountChip account={account} />}
      <button type="button" className={styles.logout} onClick={signOut}>Logout</button>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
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
  function signOut() {
    logout(() => window.dispatchEvent(new Event("storage")));
  }

  return signedIn ? (
    <button type="button" className={styles.action} onClick={signOut}>Log out</button>
  ) : <Link href="/login" className={styles.action}>Log in</Link>;
}

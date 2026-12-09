"use client";

import { useSyncExternalStore } from "react";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("pageshow", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("pageshow", listener);
  };
}

// True when a session token is stored in this browser. The server always renders "signed out".
export function useSignedIn() {
  return useSyncExternalStore(subscribe, () => Boolean(localStorage.getItem("access_token")), () => false);
}

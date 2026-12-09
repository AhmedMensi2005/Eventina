"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useCurrentAccount } from "@/features/navigation/session/useCurrentAccount";
import { useSignedIn } from "@/features/navigation/session/useSignedIn";
import { useMyRegistrations } from "@/features/participant/registrations/useMyRegistrations";
import { registrationStateFor, type EventRegistrationState } from "@/features/participant/registrations/registrationStatus";
import { useEventDetails } from "./EventDetailsProvider";

const RegistrationContext = createContext<EventRegistrationState>({ kind: "guest" });
const RefreshContext = createContext<() => void>(() => {});

// Where the person stands with this event: visitor, staff, or one of the registration states.
export function EventRegistrationProvider({ children }: { children: ReactNode }) {
  const { eventId } = useEventDetails();
  const pathname = usePathname();
  const signedIn = useSignedIn();
  const account = useCurrentAccount(signedIn);
  const participant = account?.role === "PARTICIPANT";
  const [focusCount, setFocusCount] = useState(0);
  const { registrations } = useMyRegistrations(participant, `${pathname}:${focusCount}`);

  // A request sent in another tab, or approved meanwhile, shows up when the person comes back.
  useEffect(() => {
    const refresh = () => setFocusCount((value) => value + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  let state: EventRegistrationState;
  if (!signedIn) state = { kind: "guest" };
  else if (!account) state = { kind: "loading" };
  else if (!participant) state = { kind: "staff" };
  else if (!registrations) state = { kind: "loading" };
  else state = registrationStateFor(registrations, eventId);

  const refresh = () => setFocusCount((value) => value + 1);

  return (
    <RegistrationContext.Provider value={state}>
      <RefreshContext.Provider value={refresh}>{children}</RefreshContext.Provider>
    </RegistrationContext.Provider>
  );
}

export function useEventRegistration() {
  return useContext(RegistrationContext);
}

// Reloads the person's registration, for example right after a request was sent.
export function useRefreshEventRegistration() {
  return useContext(RefreshContext);
}

"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import JoinForm from "@/features/event_management/joinforum/JoinForm";
import { getCurrentUser, type UserResponse } from "@/services/auth.service ";

function subscribeToSession(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

const hasStoredSession = () => Boolean(localStorage.getItem("access_token"));
const hasServerSession = () => false;

/**
 * Public registration form. Only signed-in participants may submit answers:
 * staff accounts browse events but never register.
 */
export default function PublicJoinForm({ eventId }: { eventId: number }) {
  const signedIn = useSyncExternalStore(
    subscribeToSession,
    hasStoredSession,
    hasServerSession
  );

  const [user, setUser] = useState<UserResponse | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [authFailed, setAuthFailed] = useState(false);

  useEffect(() => {
    if (!signedIn) {
      return;
    }

    let active = true;

    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        if (active) setAuthFailed(true);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [signedIn]);

  if (!signedIn || authFailed) {
    return (
      <div>
        <p>
          Connectez-vous en tant que participant pour vous inscrire à cet
          événement.
        </p>
        <Link href="/login">Se connecter</Link>
      </div>
    );
  }

  if (!loaded) {
    return <p>Chargement du formulaire...</p>;
  }

  if (user?.role !== "PARTICIPANT") {
    return (
      <div>
        <p>
          Les comptes de l&apos;équipe organisatrice ne peuvent pas
          s&apos;inscrire aux événements. Vous pouvez consulter le formulaire
          ci-dessous.
        </p>
        <JoinForm eventId={eventId} canSubmit={false} />
      </div>
    );
  }

  return <JoinForm eventId={eventId} />;
}

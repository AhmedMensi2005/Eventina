"use client";

import { useEffect, useState } from "react";
import { announceCurrentUserChanged } from "@/features/auth/currentUserEvents";
import { removeAvatar, uploadAvatar } from "@/services/image.service";
import { getUserProfile, updateUserProfile } from "@/services/profile.service";
import { loadErrorMessage } from "../company/companyProfileError";
import type { ProfileDetails, UserProfileData } from "./userProfile.types";

export function useUserProfile() {
  const [data, setData] = useState<UserProfileData | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    getUserProfile()
      .then((profile) => active && setData(profile))
      .catch((failure) => active && setError(loadErrorMessage(failure, "Unable to load your profile.")));

    return () => {
      active = false;
    };
  }, [attempt]);

  function retry() {
    setError("");
    setAttempt((value) => value + 1);
  }

  // The answer holds the saved values, so the page and the navbar update without reloading.
  async function save(details: ProfileDetails) {
    const profile = await updateUserProfile(details);
    setData(profile);
    announceCurrentUserChanged({
      firstName: profile.firstName,
      lastName: profile.lastName,
      email: profile.email,
      emailVerified: profile.emailVerified,
    });
  }

  // The profile and the navbar show the new picture at once.
  async function setPhoto(avatarUrl: string | null) {
    setData((current) => (current ? { ...current, avatarUrl } : current));
    announceCurrentUserChanged({ avatarUrl });
  }

  async function changePhoto(file: File) {
    await setPhoto(await uploadAvatar(file));
  }

  async function removePhoto() {
    await setPhoto(await removeAvatar());
  }

  return { data, error, retry, save, changePhoto, removePhoto };
}

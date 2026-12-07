"use client";

import { useState, type FormEvent } from "react";
import { saveErrorMessage } from "../company/companyProfileError";
import type { ProfileDetails } from "./userProfile.types";
import { trimProfile, validateProfile, type ProfileFormError } from "./userProfileForm";

type Options = {
  initial: ProfileDetails;
  onSave: (details: ProfileDetails) => Promise<void>;
  onDone: () => void;
};

export function useUserProfileForm({ initial, onSave, onDone }: Options) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState<ProfileFormError | null>(null);
  const [saving, setSaving] = useState(false);

  function change(field: keyof ProfileDetails, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setError(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateProfile(values);
    setError(found);
    if (found) return;

    setSaving(true);
    try {
      await onSave(trimProfile(values));
      onDone();
    } catch (failure) {
      // The form stays open with what was typed.
      setError({ message: saveErrorMessage(failure, "Unable to save your profile."), fields: [] });
      setSaving(false);
    }
  }

  return { values, error, saving, change, submit };
}

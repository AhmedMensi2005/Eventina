"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { checkImageFile } from "./imageFile";
import { uploadErrorMessage } from "./uploadError";

type Options = {
  onUpload: (file: File) => Promise<void>;
  onRemove: () => Promise<void>;
};

// State of the "Change photo" and "Remove photo" buttons.
export function usePhotoControls({ onUpload, onRemove }: Options) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      setError(uploadErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  function choose() {
    input.current?.click();
  }

  async function picked(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // The same file can be chosen again later.
    event.target.value = "";
    if (!file) return;

    const problem = await checkImageFile(file);
    if (problem) {
      setError(problem);
      return;
    }
    await run(() => onUpload(file));
  }

  return { input, busy, error, choose, picked, remove: () => run(onRemove) };
}

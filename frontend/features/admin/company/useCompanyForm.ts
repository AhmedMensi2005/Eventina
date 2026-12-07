"use client";

import { useState, type FormEvent } from "react";
import { trimDetails, validateCompany, type CompanyFormErrors } from "./companyForm";
import type { CompanyDetails } from "./companyProfile.types";
import { saveErrorMessage } from "./companyProfileError";

type Options = {
  initial: CompanyDetails;
  onSave: (details: CompanyDetails) => Promise<void>;
  onDone: () => void;
};

export function useCompanyForm({ initial, onSave, onDone }: Options) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<CompanyFormErrors>({});
  const [failure, setFailure] = useState("");
  const [saving, setSaving] = useState(false);

  function change(field: keyof CompanyDetails, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateCompany(values);
    setErrors(found);
    setFailure("");
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await onSave(trimDetails(values));
      onDone();
    } catch (error) {
      // The form stays open with what was typed.
      setFailure(saveErrorMessage(error));
      setSaving(false);
    }
  }

  return { values, errors, failure, saving, change, submit };
}

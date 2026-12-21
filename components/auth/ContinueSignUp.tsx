"use client";

import { useState } from "react";
import { useSignUp } from "@clerk/nextjs";
import { AuthShell, Field, FormError, primaryButton, textLink, toAuthErrors, type AuthErrors } from "./ui";
import { useFinishAuth } from "./finish";

type FormEvent = { preventDefault(): void };

/** A Google sign-up whose account lacks a name Clerk requires comes here to fill it in. */
export default function ContinueSignUp({ onDone, onRestart }: { onDone: () => void; onRestart: () => void }) {
  const { signUp, fetchStatus } = useSignUp();
  const finish = useFinishAuth(onDone);
  // Untouched fields show whatever name Google already gave Clerk.
  const [typedFirst, setFirstName] = useState<string | null>(null);
  const [typedLast, setLastName] = useState<string | null>(null);
  const firstName = typedFirst ?? signUp.firstName ?? "";
  const lastName = typedLast ?? signUp.lastName ?? "";
  const [errors, setErrors] = useState<AuthErrors>({ fields: {} });
  const [finishing, setFinishing] = useState(false);
  const busy = fetchStatus === "fetching" || finishing;

  if (signUp.status !== "missing_requirements") {
    return (
      <AuthShell kicker="Create account" title="Nothing to finish here" lede="This sign-up has expired or is already done.">
        <button type="button" onClick={onRestart} className={`cursor-pointer border-0 bg-transparent p-0 ${textLink}`}>
          Start again
        </button>
      </AuthShell>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErrors({ fields: {} });
    const { error } = await signUp.update({ firstName: firstName.trim(), lastName: lastName.trim() });
    if (error) return setErrors(toAuthErrors(error));
    if (signUp.status !== "complete") {
      return setErrors({ fields: {}, form: "Something else is still missing. Please start again." });
    }
    setFinishing(true);
    const done = await signUp.finalize({ navigate: finish });
    if (done.error) {
      setFinishing(false);
      setErrors(toAuthErrors(done.error));
    }
  }

  return (
    <AuthShell kicker="Create account" title="One last thing" lede="Tell us the name to show on your profile.">
      <form onSubmit={submit} className="grid gap-5" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="firstName" label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" maxLength={100} required error={errors.fields.firstName} />
          <Field id="lastName" label="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" maxLength={100} required error={errors.fields.lastName} />
        </div>
        <FormError text={errors.form} />
        <button type="submit" disabled={busy || !firstName.trim() || !lastName.trim()} className={primaryButton}>
          {busy ? "Saving…" : "Finish"}
        </button>
      </form>
    </AuthShell>
  );
}

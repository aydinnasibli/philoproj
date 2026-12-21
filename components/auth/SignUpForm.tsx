"use client";

import Link from "next/link";
import { useState } from "react";
import { useSignUp } from "@clerk/nextjs";
import {
  AuthShell,
  Divider,
  Field,
  FormError,
  FormNote,
  GoogleButton,
  hasErrorCode,
  linkButton,
  primaryButton,
  textLink,
  toAuthErrors,
  type AuthErrors,
} from "./ui";
import { RETURN_KEY, currentPath, useFinishAuth } from "./finish";

type FormEvent = { preventDefault(): void };

const NO_ERRORS: AuthErrors = { fields: {} };
const MIN_PASSWORD = 15;

export default function SignUpForm({ onDone, onSwitch }: { onDone: () => void; onSwitch: () => void }) {
  const { signUp, fetchStatus } = useSignUp();
  const finish = useFinishAuth(onDone);

  const [verifying, setVerifying] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<AuthErrors>(NO_ERRORS);
  const [note, setNote] = useState<string>();
  const [exists, setExists] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const busy = fetchStatus === "fetching" || finishing;

  async function complete() {
    setFinishing(true);
    const { error } = await signUp.finalize({ navigate: finish });
    if (error) {
      setFinishing(false);
      setErrors(toAuthErrors(error));
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErrors(NO_ERRORS);
    setExists(false);
    const { error } = await signUp.password({
      emailAddress: email.trim(),
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
    });
    if (error) {
      setExists(hasErrorCode(error, "form_identifier_exists"));
      return setErrors(toAuthErrors(error));
    }
    if (signUp.status === "complete") return complete();
    const sent = await signUp.verifications.sendEmailCode();
    if (sent.error) return setErrors(toAuthErrors(sent.error));
    setCode("");
    setNote(`We sent a 6-digit code to ${email.trim()}.`);
    setVerifying(true);
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    setErrors(NO_ERRORS);
    const { error } = await signUp.verifications.verifyEmailCode({ code: code.trim() });
    if (error) return setErrors(toAuthErrors(error));
    if (signUp.status === "complete") return complete();
    setErrors({ fields: {}, form: "Your account isn’t finished yet. Please go back and check your details." });
  }

  async function resend() {
    setErrors(NO_ERRORS);
    const { error } = await signUp.verifications.sendEmailCode();
    if (error) return setErrors(toAuthErrors(error));
    setNote("A new code is on its way.");
  }

  async function google() {
    setErrors(NO_ERRORS);
    sessionStorage.setItem(RETURN_KEY, currentPath());
    const { error } = await signUp.sso({ strategy: "oauth_google", redirectUrl: currentPath(), redirectCallbackUrl: "/sso-callback" });
    if (error) setErrors(toAuthErrors(error));
  }

  if (verifying) {
    return (
      <AuthShell kicker="Create account" title="Check your email" lede="Enter the code to confirm the address is yours.">
        <form onSubmit={verify} className="grid gap-5" noValidate>
          <FormNote text={note} />
          <Field
            id="code"
            label="Code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            error={errors.fields.code}
          />
          <FormError text={errors.form} />
          <button type="submit" disabled={busy || !code.trim()} className={primaryButton}>
            {busy ? "Checking…" : "Create account"}
          </button>
          <div className="flex flex-wrap items-center gap-x-6">
            <button type="button" onClick={resend} disabled={busy} className={linkButton}>Send a new code</button>
            <button type="button" onClick={() => { setVerifying(false); setErrors(NO_ERRORS); setNote(undefined); }} disabled={busy} className={linkButton}>
              Change my details
            </button>
          </div>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      kicker="Create account"
      title="Join Nousophia"
      lede="Keep notes as you read, track the thinkers and paths you have finished, and talk with a philosopher."
      footer={
        <>
          Already have an account?{" "}
          <button type="button" onClick={onSwitch} className={`cursor-pointer border-0 bg-transparent p-0 ${textLink}`}>
            Sign in
          </button>
        </>
      }
    >
      <GoogleButton onClick={google} disabled={busy}>Sign up with Google</GoogleButton>
      <Divider />
      <form onSubmit={submit} className="grid gap-5" noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="firstName" label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" maxLength={100} required error={errors.fields.firstName} />
          <Field id="lastName" label="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" maxLength={100} required error={errors.fields.lastName} />
        </div>
        <Field
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          error={errors.fields.email}
        />
        <Field
          id="password"
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          minLength={MIN_PASSWORD}
          required
          hint={`At least ${MIN_PASSWORD} characters. A short phrase is easier to remember than a jumble.`}
          error={errors.fields.password}
        />
        <FormError text={errors.form} />
        {exists && (
          <p className="m-0 font-sans text-sm">
            <button type="button" onClick={onSwitch} className={`cursor-pointer border-0 bg-transparent p-0 ${textLink}`}>
              Sign in instead
            </button>
          </p>
        )}
        {/* Clerk mounts its bot check here when it is turned on for sign-ups. */}
        <div id="clerk-captcha" />
        <button
          type="submit"
          disabled={busy || !firstName.trim() || !lastName.trim() || !email.trim() || password.length < MIN_PASSWORD}
          className={primaryButton}
        >
          {busy ? "Creating…" : "Continue"}
        </button>
        <p className="m-0 font-sans text-[13px] leading-relaxed text-zinc-500 dark:text-stone-400">
          By creating an account you agree to the <Link href="/terms" className={textLink}>terms</Link> and the{" "}
          <Link href="/privacy" className={textLink}>privacy policy</Link>.
        </p>
      </form>
    </AuthShell>
  );
}

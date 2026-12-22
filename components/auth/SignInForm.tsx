"use client";

import { readOwner } from "@/components/reader/reading-place";
import { useState } from "react";
import { useSignIn } from "@clerk/nextjs";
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
type Step = "start" | "code" | "second" | "reset-code" | "reset-password";

const NO_ERRORS: AuthErrors = { fields: {} };

export default function SignInForm({ onDone, onSwitch }: { onDone: () => void; onSwitch: () => void }) {
  const { signIn, fetchStatus } = useSignIn();
  const finish = useFinishAuth(onDone);

  const [step, setStep] = useState<Step>("start");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [secondStrategy, setSecondStrategy] = useState<"email_code" | "totp" | "backup_code">("email_code");
  const [errors, setErrors] = useState<AuthErrors>(NO_ERRORS);
  const [note, setNote] = useState<string>();
  const [finishing, setFinishing] = useState(false);
  const busy = fetchStatus === "fetching" || finishing;

  function go(next: Step, message?: string) {
    setErrors(NO_ERRORS);
    setNote(message);
    setCode("");
    setStep(next);
  }

  async function complete() {
    setFinishing(true);
    const { error } = await signIn.finalize({ navigate: finish });
    if (error) {
      setFinishing(false);
      setErrors(toAuthErrors(error));
    }
  }

  /** Where a sign-in goes after its first factor: done, a second check, or (should it happen) an error. */
  async function afterFirstFactor() {
    if (signIn.status === "complete") return complete();
    if (signIn.status === "needs_second_factor" || signIn.status === "needs_client_trust") {
      const factors = signIn.supportedSecondFactors.map((f) => f.strategy);
      if (factors.includes("totp")) {
        setSecondStrategy("totp");
        return go("second");
      }
      if (factors.includes("email_code")) {
        const { error } = await signIn.mfa.sendEmailCode();
        if (error) return setErrors(toAuthErrors(error));
        setSecondStrategy("email_code");
        return go(
          "second",
          signIn.status === "needs_client_trust"
            ? "This looks like a new device, so we sent a code to your email to make sure it’s you."
            : "We sent a code to your email.",
        );
      }
    }
    setErrors({ fields: {}, form: "This account needs a sign-in step this page doesn’t support yet. Please contact us." });
  }

  async function submitPassword(e: FormEvent) {
    e.preventDefault();
    setErrors(NO_ERRORS);
    setNote(undefined);
    const { error } = await signIn.password({ emailAddress: email.trim(), password });
    if (error) {
      // Clerk refuses passwords found in data breaches; an emailed code still lets the person in.
      if (hasErrorCode(error, "form_password_compromised") || hasErrorCode(error, "form_password_pwned")) {
        const sent = await signIn.emailCode.sendCode({ emailAddress: email.trim() });
        if (sent.error) return setErrors(toAuthErrors(sent.error));
        return go(
          "code",
          "Your password has turned up in a data breach elsewhere, so we sent a code to your email instead. Please change your password on your profile afterwards.",
        );
      }
      return setErrors(toAuthErrors(error));
    }
    await afterFirstFactor();
  }

  async function sendEmailCode() {
    setErrors(NO_ERRORS);
    if (!email.trim()) return setErrors({ fields: { email: "Enter your email address first." } });
    const { error } = await signIn.emailCode.sendCode({ emailAddress: email.trim() });
    if (error) return setErrors(toAuthErrors(error));
    go("code", `We sent a 6-digit code to ${email.trim()}.`);
  }

  async function verifyEmailCode(e: FormEvent) {
    e.preventDefault();
    setErrors(NO_ERRORS);
    const { error } = await signIn.emailCode.verifyCode({ code: code.trim() });
    if (error) return setErrors(toAuthErrors(error));
    await afterFirstFactor();
  }

  async function verifySecond(e: FormEvent) {
    e.preventDefault();
    setErrors(NO_ERRORS);
    const c = code.trim();
    const { error } =
      secondStrategy === "totp"
        ? await signIn.mfa.verifyTOTP({ code: c })
        : secondStrategy === "backup_code"
          ? await signIn.mfa.verifyBackupCode({ code: c })
          : await signIn.mfa.verifyEmailCode({ code: c });
    if (error) return setErrors(toAuthErrors(error));
    if (signIn.status === "complete") return complete();
    setErrors({ fields: {}, form: "That didn’t finish signing you in. Please start again." });
  }

  async function startReset() {
    setErrors(NO_ERRORS);
    if (!email.trim()) return setErrors({ fields: { email: "Enter your email address first." } });
    const created = await signIn.create({ identifier: email.trim() });
    if (created.error) return setErrors(toAuthErrors(created.error));
    const { error } = await signIn.resetPasswordEmailCode.sendCode();
    if (error) return setErrors(toAuthErrors(error));
    go("reset-code", `We sent a 6-digit code to ${email.trim()}.`);
  }

  async function verifyResetCode(e: FormEvent) {
    e.preventDefault();
    setErrors(NO_ERRORS);
    const { error } = await signIn.resetPasswordEmailCode.verifyCode({ code: code.trim() });
    if (error) return setErrors(toAuthErrors(error));
    if (signIn.status === "needs_new_password") return go("reset-password");
    await afterFirstFactor();
  }

  async function submitNewPassword(e: FormEvent) {
    e.preventDefault();
    setErrors(NO_ERRORS);
    const { error } = await signIn.resetPasswordEmailCode.submitPassword({ password, signOutOfOtherSessions: true });
    if (error) return setErrors(toAuthErrors(error));
    await afterFirstFactor();
  }

  async function resend(kind: "code" | "second" | "reset-code") {
    setErrors(NO_ERRORS);
    const { error } =
      kind === "code"
        ? await signIn.emailCode.sendCode()
        : kind === "second"
          ? await signIn.mfa.sendEmailCode()
          : await signIn.resetPasswordEmailCode.sendCode();
    if (error) return setErrors(toAuthErrors(error));
    setNote("A new code is on its way.");
  }

  async function google() {
    setErrors(NO_ERRORS);
    sessionStorage.setItem(RETURN_KEY, currentPath());
    const { error } = await signIn.sso({ strategy: "oauth_google", redirectUrl: currentPath(), redirectCallbackUrl: "/sso-callback" });
    if (error) setErrors(toAuthErrors(error));
  }

  async function startOver() {
    await signIn.reset();
    setPassword("");
    go("start");
  }

  const back = (
    <button type="button" onClick={startOver} disabled={busy} className={linkButton}>
      Use a different email
    </button>
  );

  if (step === "code" || step === "second" || step === "reset-code") {
    const onSubmit = step === "code" ? verifyEmailCode : step === "second" ? verifySecond : verifyResetCode;
    const isApp = step === "second" && secondStrategy !== "email_code";
    return (
      <AuthShell
        kicker={step === "reset-code" ? "Reset password" : "Sign in"}
        title={isApp ? "One more step" : "Check your email"}
        lede={
          isApp
            ? secondStrategy === "totp"
              ? "Enter the 6-digit code from your authenticator app."
              : "Enter one of your backup codes."
            : undefined
        }
      >
        <form onSubmit={onSubmit} className="grid gap-5" noValidate>
          <FormNote text={note} />
          <Field
            id="code"
            label={secondStrategy === "backup_code" && step === "second" ? "Backup code" : "Code"}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode={secondStrategy === "backup_code" && step === "second" ? "text" : "numeric"}
            autoComplete="one-time-code"
            autoFocus
            required
            error={errors.fields.code}
          />
          <FormError text={errors.form} />
          <button type="submit" disabled={busy || !code.trim()} className={primaryButton}>
            {busy ? "Checking…" : "Continue"}
          </button>
          <div className="flex flex-wrap items-center gap-x-6">
            {!isApp && (
              <button type="button" onClick={() => resend(step)} disabled={busy} className={linkButton}>
                Send a new code
              </button>
            )}
            {step === "second" && secondStrategy === "totp" && (
              <button type="button" onClick={() => { setSecondStrategy("backup_code"); go("second"); }} className={linkButton}>
                Use a backup code
              </button>
            )}
            {back}
          </div>
        </form>
      </AuthShell>
    );
  }

  if (step === "reset-password") {
    return (
      <AuthShell kicker="Reset password" title="Choose a new password" lede="At least 15 characters. A short phrase is easier to remember than a jumble.">
        <form onSubmit={submitNewPassword} className="grid gap-5" noValidate>
          <Field
            id="password"
            label="New password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={15}
            autoFocus
            required
            error={errors.fields.password}
          />
          <FormError text={errors.form} />
          <button type="submit" disabled={busy || password.length < 15} className={primaryButton}>
            {busy ? "Saving…" : "Save and sign in"}
          </button>
          <p className="m-0 font-sans text-[13px] text-zinc-500 dark:text-stone-400">Other devices signed in to your account will be signed out.</p>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      kicker={readOwner() ? "Sign in" : "Your account"}
      title={readOwner() ? "Welcome back" : "Sign in"}
      lede="Pick up your notes, your reading and your dialogues where you left them."
      footer={
        <>
          New to Nousophia?{" "}
          <button type="button" onClick={onSwitch} className={`cursor-pointer border-0 bg-transparent p-0 ${textLink}`}>
            Create an account
          </button>
        </>
      }
    >
      <GoogleButton onClick={google} disabled={busy}>Continue with Google</GoogleButton>
      <Divider />
      <form onSubmit={submitPassword} className="grid gap-5" noValidate>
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
          autoComplete="current-password"
          required
          error={errors.fields.password}
          aside={
            <button type="button" onClick={startReset} disabled={busy} className={`${linkButton} -my-3 text-[13px]`}>
              Forgot password?
            </button>
          }
        />
        <FormError text={errors.form} />
        <button type="submit" disabled={busy || !email.trim() || !password} className={primaryButton}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <button type="button" onClick={sendEmailCode} disabled={busy} className={`${linkButton} justify-self-start`}>
          Email me a sign-in code instead
        </button>
      </form>
    </AuthShell>
  );
}

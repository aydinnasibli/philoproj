"use client";

import { useState } from "react";
import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";
import { RETURN_KEY } from "./finish";
import { safeRedirect } from "./ui";

// Google sends people back here; Clerk finishes the sign-in (or turns it into a sign-up) and returns them to
// the page they left, with the pop-up open again if it still needs their name.
export default function SsoCallback() {
  const [back] = useState(() => (typeof window === "undefined" ? "/" : safeRedirect(sessionStorage.getItem(RETURN_KEY))));
  return (
    <div className="page-container flex min-h-page items-center justify-center">
      <p role="status" className="m-0 font-serif text-lg italic text-zinc-600 dark:text-stone-400">Signing you in…</p>
      <div id="clerk-captcha" />
      <AuthenticateWithRedirectCallback
        signInUrl={`${back}#sign-in`}
        signUpUrl={`${back}#sign-up`}
        continueSignUpUrl={`${back}#finish-sign-up`}
        signInFallbackRedirectUrl={back}
        signUpFallbackRedirectUrl={back}
      />
    </div>
  );
}

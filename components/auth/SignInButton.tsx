"use client";

import type { ButtonHTMLAttributes } from "react";
import { useAuthModal } from "./AuthModal";

/** Opens the sign-in pop-up. */
export default function SignInButton({ onClick, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const openAuth = useAuthModal();
  return (
    <button
      type="button"
      {...props}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) openAuth("sign-in");
      }}
    />
  );
}

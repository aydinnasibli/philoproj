import type { ReactNode } from "react";
import { isClerkAPIResponseError } from "@clerk/nextjs/errors";
import { LogoTile } from "@/components/brand/Marks";
import { eyebrow, formGhostButton, solidButton } from "@/components/home/parts";

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300";
export const inputClass = `w-full min-h-11 px-3 rounded-[2px] border border-zinc-950/18 dark:border-stone-100/20 bg-stone-50/70 dark:bg-stone-900/70 font-sans text-[15px] text-zinc-950 dark:text-stone-100 placeholder:text-zinc-400 aria-invalid:border-red-700/60 dark:aria-invalid:border-red-400/60 ${focusRing}`;
export const labelClass = "block font-sans text-[13px] font-medium text-zinc-700 dark:text-stone-300";
export const noteClass = "font-sans text-sm leading-relaxed text-zinc-600 dark:text-stone-400";
export const textLink = `font-sans text-sm text-zinc-700 dark:text-stone-300 underline underline-offset-4 decoration-zinc-950/25 dark:decoration-stone-100/25 hover:text-zinc-950 dark:hover:text-stone-100 ${focusRing}`;
export const linkButton = `min-h-11 cursor-pointer bg-transparent border-0 p-0 ${textLink} disabled:cursor-default disabled:opacity-50`;
export const primaryButton = `${solidButton} w-full cursor-pointer border-0 disabled:cursor-default disabled:opacity-50`;
export const secondaryButton = `${formGhostButton} w-full cursor-pointer disabled:cursor-default disabled:opacity-50`;

/** Only same-site paths, so a stored or crafted return address can't send someone to another site. */
export function safeRedirect(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  if (value.startsWith("/sso-callback")) return "/";
  return value;
}

export type FieldErrors = Partial<Record<"email" | "password" | "code" | "firstName" | "lastName", string>>;
export type AuthErrors = { fields: FieldErrors; form?: string };

const PARAM_TO_FIELD: Record<string, keyof FieldErrors> = {
  identifier: "email",
  email_address: "email",
  password: "password",
  code: "code",
  first_name: "firstName",
  last_name: "lastName",
};

/** Clerk's API errors name the field they belong to; those go under the field, the rest above the button. */
export function toAuthErrors(error: unknown): AuthErrors {
  const out: AuthErrors = { fields: {} };
  if (isClerkAPIResponseError(error)) {
    for (const e of error.errors) {
      const text = e.longMessage || e.message;
      const field = e.meta?.paramName ? PARAM_TO_FIELD[e.meta.paramName] : undefined;
      if (field && !out.fields[field]) out.fields[field] = text;
      else if (!out.form) out.form = text;
    }
    if (out.form || Object.keys(out.fields).length) return out;
  }
  const msg = (error as { longMessage?: string; message?: string } | null | undefined);
  out.form = msg?.longMessage || msg?.message || "Something went wrong. Please try again.";
  return out;
}

export function hasErrorCode(error: unknown, code: string): boolean {
  return isClerkAPIResponseError(error) && error.errors.some((e) => e.code === code);
}

/** The body of the sign-in pop-up; the dialog around it lives in AuthModal. */
export function AuthShell({
  kicker,
  title,
  lede,
  children,
  footer,
}: {
  kicker: string;
  title: string;
  lede?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <LogoTile size={30} />
        <p className={`m-0 ${eyebrow}`}>{kicker}</p>
      </div>
      <h2 id="auth-title" className="mt-5 mb-0 font-serif text-[clamp(1.9rem,4vw,2.4rem)] font-medium italic leading-[1.05] tracking-[-0.02em] text-zinc-950 dark:text-stone-100">
        {title}
      </h2>
      {lede && <p className="mt-3 mb-0 font-serif text-[17px] leading-[1.5] text-zinc-700 dark:text-stone-300">{lede}</p>}
      <div className="mt-6">{children}</div>
      {footer && (
        <div className="mt-7 border-t border-zinc-950/10 pt-5 dark:border-stone-100/12">
          <p className={`m-0 ${noteClass}`}>{footer}</p>
        </div>
      )}
    </div>
  );
}

export function Field({
  id,
  label,
  error,
  hint,
  aside,
  ...props
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  aside?: ReactNode;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={id} className={labelClass}>{label}</label>
        {aside}
      </div>
      <input id={id} name={id} className={inputClass} aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...props} />
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 mb-0 font-sans text-[13px] text-zinc-500 dark:text-stone-400">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 mb-0 font-sans text-[13px] text-red-700 dark:text-red-400">{error}</p>}
    </div>
  );
}

export function FormError({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p role="alert" className="m-0 font-sans text-sm leading-relaxed text-red-700 dark:text-red-400">{text}</p>
  );
}

export function FormNote({ text }: { text?: string }) {
  if (!text) return null;
  return <p role="status" className="m-0 font-sans text-sm text-emerald-800 dark:text-emerald-400">{text}</p>;
}

export function Divider() {
  return (
    <div className="my-6 flex items-center gap-4" aria-hidden="true">
      <span className="h-px flex-1 bg-zinc-950/10 dark:bg-stone-100/12" />
      <span className="font-cinzel text-[10.5px] tracking-[0.22em] uppercase text-zinc-500 dark:text-stone-400">or</span>
      <span className="h-px flex-1 bg-zinc-950/10 dark:bg-stone-100/12" />
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function GoogleButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={secondaryButton}>
      <GoogleMark />
      {children}
    </button>
  );
}

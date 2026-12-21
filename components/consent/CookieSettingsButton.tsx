"use client";

// Kept in step with REOPEN_EVENT in CookieConsent.tsx; importing it would pull PostHog into every page that shows this button.
const REOPEN_EVENT = "nousophia:cookie-settings";

export default function CookieSettingsButton({ className, onClick }: { className?: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={() => {
        onClick?.();
        window.dispatchEvent(new Event(REOPEN_EVENT));
      }}
      className={`cursor-pointer border-0 bg-transparent p-0 ${className ?? ""}`}
    >
      Cookie settings
    </button>
  );
}

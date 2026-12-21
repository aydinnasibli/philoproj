import type { ReactNode } from "react";

// ph-no-capture keeps this page's private text (notes, dialogues, account details) out of PostHog's session replays.
export default function PrivateLayout({ children }: { children: ReactNode }) {
  return <div className="ph-no-capture contents">{children}</div>;
}

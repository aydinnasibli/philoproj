import type { Metadata } from "next";
import SsoCallback from "@/components/auth/SsoCallback";

export const metadata: Metadata = {
  title: "Signing in",
  robots: { index: false, follow: false },
};

export default function SsoCallbackPage() {
  return <SsoCallback />;
}

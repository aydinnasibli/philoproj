"use client";

import { ErrorBoundary } from "react-error-boundary";
import dynamic from "next/dynamic";
import { useIsMobile } from "@/lib/hooks/useIsMobile";
import NetworkMobileView from "@/components/network/NetworkMobileView";
import type { LineageNode, SchoolWithPhilosophers } from "@/lib/types";

// The desktop canvas relies on browser APIs (ssr:false) and only downloads on desktop.
const NetworkCanvas     = dynamic(() => import("@/components/network/NetworkCanvas"),     { ssr: false });
const OnboardingOverlay = dynamic(() => import("@/components/onboarding/OnboardingOverlay"), { ssr: false });

const errorFallback = (
  <div className="flex items-center justify-center h-page font-serif italic text-slate-500 dark:text-stone-400">
    The network couldn&rsquo;t be loaded.
  </div>
);

export default function HomeClient({
  nodes,
  schools,
  viewedIds = [],
}: {
  nodes: LineageNode[];
  schools: SchoolWithPhilosophers[];
  viewedIds?: string[];
}) {
  // null until mounted (also during hydration), so the server and first browser render match.
  const isMobile = useIsMobile();

  return (
    <ErrorBoundary fallback={errorFallback}>
      {/* Phone list: rendered on the server (plain list) so phones see it before the JS loads; hidden from md up. */}
      <div className="md:hidden">
        <NetworkMobileView nodes={nodes} schools={schools} />
      </div>
      {isMobile === false && <NetworkCanvas nodes={nodes} schools={schools} viewedIds={viewedIds} />}
      <OnboardingOverlay />
    </ErrorBoundary>
  );
}

"use client";

import { ErrorBoundary } from "react-error-boundary";
import dynamic from "next/dynamic";
import { useIsMobile } from "@/lib/hooks/useIsMobile";
import LineageMobileView from "./LineageMobileView";
import type { ComponentProps } from "react";
import type LineageCanvas from "./LineageCanvas";

// The desktop canvas relies on browser APIs (ssr:false) and only downloads on desktop.
const LineageCanvasInner = dynamic(() => import("./LineageCanvas"), { ssr: false });

type Props = ComponentProps<typeof LineageCanvas>;

const errorFallback = (
  <div className="flex items-center justify-center h-page font-serif italic text-slate-500 dark:text-stone-400">
    The lineage couldn&rsquo;t be loaded.
  </div>
);

export default function LineageCanvasErrorBoundary(props: Props) {
  // null until mounted (also during hydration), so the server and first browser render match.
  const isMobile = useIsMobile();

  return (
    <ErrorBoundary fallback={errorFallback}>
      {/* Phone list: rendered on the server so phones see it before the JS loads; hidden from md up. */}
      <div className="md:hidden">
        <LineageMobileView schools={props.schools} nodes={props.nodes} />
      </div>
      {isMobile === false && <LineageCanvasInner {...props} />}
    </ErrorBoundary>
  );
}

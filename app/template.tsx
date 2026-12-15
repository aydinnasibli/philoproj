import { ViewTransition } from "react";

/* The page fade between routes. A template is remounted on every navigation, so the old page "exits" and the
 * new one "enters" only then. default="none" keeps everything else still: Suspense reveals (the sidebar's
 * streamed chunk), lazy components (the home map) and router refreshes used to run this fade inside the
 * layout, drawing the map above the home title screen for a moment. Styles: .page-out / .page-in in globals.css. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  );
}

"use client";

import { useEffect } from "react";

/** Marks <html data-nav-ready> once hydrated, so page fades run on navigation but not on the first load (see globals.css). */
export default function NavReady() {
  useEffect(() => {
    document.documentElement.setAttribute("data-nav-ready", "");
  }, []);
  return null;
}

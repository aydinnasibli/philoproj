"use client";

import { useEffect } from "react";
import { ThemeProvider, useTheme } from "next-themes";

const THEME_COLOR = { light: "#FCFBF9", dark: "#1A1714" } as const;

/** Keeps the browser bar colour (theme-color) in step with the in-app theme toggle. */
function ThemeColorSync() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    const color = resolvedTheme === "dark" ? THEME_COLOR.dark : THEME_COLOR.light;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", color));
  }, [resolvedTheme]);
  return null;
}

export function Providers({
  children,
  initialTheme,
}: {
  children: React.ReactNode;
  initialTheme?: string;
}) {
  return (
    <ThemeProvider attribute="class" defaultTheme={initialTheme ?? "light"}>
      <ThemeColorSync />
      {children}
    </ThemeProvider>
  );
}

"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * A link for long lists. It preloads its page when the reader points at, touches or tabs to it,
 * because preloading every link in view costs hundreds of requests per page and crawlers trigger them too.
 */
export default function IntentLink({ onPointerEnter, onTouchStart, onFocus, ...rest }: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [intent, setIntent] = useState(false);
  return (
    <Link
      {...rest}
      prefetch={intent ? null : false}
      onPointerEnter={(e) => {
        setIntent(true);
        onPointerEnter?.(e);
      }}
      onTouchStart={(e) => {
        setIntent(true);
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        setIntent(true);
        onFocus?.(e);
      }}
    />
  );
}

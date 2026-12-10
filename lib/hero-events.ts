/** Fired when the first-visit hero opens or closes, so the onboarding popup can wait for it. */
export const HERO_CHANGE_EVENT = "tlm:hero-change";

/** Fired when the hero is left: with a thinker slug ("or start with" chips), or null for plain "Enter". */
export const HERO_START_EVENT = "tlm:hero-start";

// The map may still be loading when the hero closes, so the request is also kept until the map takes it.
let pending: { slug: string | null } | null = null;

export function requestStart(slug: string | null) {
  pending = { slug };
  window.dispatchEvent(new Event(HERO_START_EVENT));
}

/** Returns the waiting start request once (undefined when there is none). */
export function takeStart(): string | null | undefined {
  if (!pending) return undefined;
  const { slug } = pending;
  pending = null;
  return slug;
}

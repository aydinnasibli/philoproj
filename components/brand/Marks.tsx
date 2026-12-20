// Nousophia's marks, drawn on a 100 × 100 grid. Plain SVG, so they also render in next/og images.
//
// PushMark: Sisyphus pushing his stone uphill, the logo. "full" is for 40 px and up;
// "small" is the same drawing with heavier strokes, for favicons and anything under ~32 px.
// OpenQuestionMark: a circle left open, one point stepping out of it, used on the 404 page.

type MarkProps = {
  size?: number | string;
  color?: string;
  className?: string;
  /** Gives the mark a name for screen readers; without it the mark is decorative. */
  title?: string;
};

function a11y(title: string | undefined) {
  return title ? { role: "img" as const, "aria-label": title } : { "aria-hidden": true as const };
}

export function PushMark({ size = 40, color = "currentColor", className, title, variant = "full" }: MarkProps & { variant?: "full" | "small" }) {
  const small = variant === "small";
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} {...a11y(title)}>
      {small ? (
        <>
          <path d="M6 74 L94 38" stroke={color} strokeWidth={9.5} strokeLinecap="round" />
          <circle cx={59.42} cy={27.35} r={17} fill={color} />
          <path d="M15 67 L30.5 50 M30.5 50 L37.5 53 L36.5 59.5 M30.5 50 L40 38.5 L47.4 38.75" fill="none" stroke={color} strokeWidth={8.5} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={35.5} cy={29.5} r={8.6} fill={color} />
        </>
      ) : (
        <>
          <path d="M6 74 L94 38" stroke={color} strokeWidth={7} strokeLinecap="round" />
          <circle cx={59.34} cy={29.81} r={16} fill={color} />
          <path d="M15 67 L30.5 50 M30.5 50 L37.5 53 L36.5 59.5 M30.5 50 L40 38.5 L46.7 38.75 M40 38.5 L53.6 44.5" fill="none" stroke={color} strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={35.5} cy={29.5} r={7.2} fill={color} />
        </>
      )}
    </svg>
  );
}

// An arc of 260° (from −28° to 232°) with r 33, leaving a gap at the upper right where the point has stepped out.
const OPEN_ARC = "M79.14 34.51 A33 33 0 1 1 29.68 24.00";

export function OpenQuestionMark({ size = 120, color = "currentColor", className, title }: MarkProps) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} {...a11y(title)}>
      <path d={OPEN_ARC} fill="none" stroke={color} strokeWidth={11} strokeLinecap="round" />
      <circle cx={70.47} cy={14.34} r={8} fill={color} />
    </svg>
  );
}

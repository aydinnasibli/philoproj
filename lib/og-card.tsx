import { ImageResponse } from "next/og";
import { LogoTile } from "@/components/brand/Marks";

export const OG_SIZE = { width: 1200, height: 630 };

/** The site's share card with a page's own eyebrow, title and line: same look as the root card. */
export function ogCard({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  const titleSize = title.length > 40 ? 56 : title.length > 22 ? 68 : 80;
  const line = subtitle && subtitle.length > 140 ? `${subtitle.slice(0, 137).replace(/\s+\S*$/, "")}…` : subtitle;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#11151a",
          position: "relative",
          padding: "0 110px",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(rgba(196,112,41,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(196,112,41,0.06) 1px, transparent 1px)",
            backgroundSize: "80px 80px",
          }}
        />
        <div style={{ position: "absolute", top: 60, left: 80, right: 80, height: "1px", background: "linear-gradient(90deg, transparent, #c47029, transparent)" }} />

        <div style={{ display: "flex", fontSize: 14, fontWeight: 700, letterSpacing: "0.28em", textTransform: "uppercase", color: "#c47029", marginBottom: 26 }}>
          {eyebrow}
        </div>
        <div style={{ display: "flex", fontSize: titleSize, fontStyle: "italic", color: "#f5f0e8", lineHeight: 1.05, textAlign: "center", maxWidth: 980 }}>
          {title}
        </div>
        {line && (
          <div style={{ display: "flex", fontSize: 24, color: "#8a7a6a", marginTop: 28, textAlign: "center", maxWidth: 860, lineHeight: 1.5 }}>
            {line}
          </div>
        )}

        <div style={{ position: "absolute", bottom: 86, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 16, fontStyle: "italic", color: "#8a7a6a", letterSpacing: "0.1em" }}>
            <LogoTile size={30} tile="#8a7a6a" figure="#11151a" />
            Nousophia
          </div>
        </div>
        <div style={{ position: "absolute", bottom: 60, left: 80, right: 80, height: "1px", background: "linear-gradient(90deg, transparent, #c47029, transparent)" }} />
      </div>
    ),
    { ...OG_SIZE },
  );
}

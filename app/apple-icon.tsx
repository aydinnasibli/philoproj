import { ImageResponse } from "next/og";
import { LogoTile } from "@/components/brand/Marks";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS rounds the corners itself, so the tile's colour runs to the edges and the scene sits inside it.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#09090b" }}>
        <LogoTile size={180} tile="#09090b" figure="#FCFBF9" />
      </div>
    ),
    { ...size },
  );
}

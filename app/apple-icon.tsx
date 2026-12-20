import { ImageResponse } from "next/og";
import { PushMark } from "@/components/brand/Marks";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS rounds the corners itself, so the tile is drawn full-bleed.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#09090b" }}>
        <PushMark size={136} color="#FCFBF9" />
      </div>
    ),
    { ...size },
  );
}

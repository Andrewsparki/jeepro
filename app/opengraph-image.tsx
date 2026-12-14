import { ImageResponse } from "next/og";

export const alt = "JEE Pro study workspace for JEE Main and Advanced";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", flexDirection: "column", justifyContent: "center", padding: 88, background: "#0b0d12", color: "#f5f7fb" }}>
      <div style={{ color: "#78a9ff", fontSize: 42 }}>JEE Pro</div>
      <div style={{ fontSize: 84, fontWeight: 700, marginTop: 24 }}>Your study workspace</div>
      <div style={{ color: "#a4adbb", fontSize: 38, marginTop: 20 }}>For JEE Main &amp; Advanced</div>
    </div>,
    size,
  );
}

import { ImageResponse } from "next/og"
import React from "react"

export const ogSize = { width: 1200, height: 630 }
export const ogContentType = "image/png"

// Logo mark redrawn in JSX for use in ImageResponse (Satori/flexbox only, no SVG)
function OgLogoMark() {
  return (
    <div
      style={{
        display: "flex",
        width: 42,
        height: 42,
        background: "#2F6BFF",
        borderRadius: 11,
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "0 10px",
        gap: 5,
      }}
    >
      <div style={{ display: "flex", height: 3, background: "white", borderRadius: 2, width: "38%" }} />
      <div style={{ display: "flex", height: 3, background: "white", borderRadius: 2, width: "60%" }} />
      <div style={{ display: "flex", height: 3, background: "white", borderRadius: 2, width: "100%" }} />
    </div>
  )
}

// Shared outer chrome: dark bg, logo wordmark bottom-left, url bottom-right
function OgChrome({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        background: "#121213",
        padding: "56px 72px",
        fontFamily: "sans-serif",
        color: "#EDEDED",
      }}
    >
      {/* Top wordmark */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: "auto" }}>
        <OgLogoMark />
        <span style={{ fontSize: 28, fontWeight: 600, color: "#EDEDED", letterSpacing: "-0.02em" }}>
          datacn
        </span>
      </div>

      {/* Content area */}
      <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 40, marginBottom: 40 }}>
        {children}
      </div>

      {/* Bottom row */}
      <div style={{ display: "flex", alignItems: "center", marginTop: "auto" }}>
        <span style={{ fontSize: 20, color: "#52525B" }}>ui.getascraper.com</span>
      </div>
    </div>
  )
}

export interface OgOptions {
  title: string
  description?: string
  badge?: string
}

export function makeOgImage({ title, description, badge }: OgOptions): ImageResponse {
  return new ImageResponse(
    (
      <OgChrome>
        {badge && (
          <div style={{ display: "flex" }}>
            <div
              style={{
                display: "flex",
                background: "rgba(47,107,255,0.15)",
                borderRadius: 8,
                padding: "6px 14px",
                fontSize: 18,
                color: "#6B99FF",
                letterSpacing: "0.01em",
              }}
            >
              {badge}
            </div>
          </div>
        )}
        <div
          style={{
            display: "flex",
            fontSize: title.length > 40 ? 56 : 68,
            fontWeight: 700,
            color: "#EDEDED",
            letterSpacing: "-0.03em",
            lineHeight: 1.05,
            maxWidth: 900,
          }}
        >
          {title}
        </div>
        {description && (
          <div
            style={{
              display: "flex",
              fontSize: 26,
              color: "#71717A",
              lineHeight: 1.5,
              maxWidth: 820,
            }}
          >
            {description}
          </div>
        )}
      </OgChrome>
    ),
    { ...ogSize },
  )
}

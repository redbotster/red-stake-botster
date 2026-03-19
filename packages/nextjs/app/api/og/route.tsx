import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET() {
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
          background: "linear-gradient(145deg, #1a0a0a 0%, #120707 40%, #2a1010 100%)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Red glow circle behind lobster */}
        <div
          style={{
            position: "absolute",
            width: "500px",
            height: "500px",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(196,18,48,0.3) 0%, transparent 70%)",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            display: "flex",
          }}
        />

        {/* Lobster PFP */}
        <img
          src="https://pbs.twimg.com/profile_images/2017761685709164544/_PDQFBv-_400x400.jpg"
          width={180}
          height={180}
          style={{
            borderRadius: "50%",
            border: "4px solid rgba(196,18,48,0.6)",
            marginBottom: "24px",
            boxShadow: "0 0 40px rgba(196,18,48,0.4)",
          }}
        />

        {/* Title */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <div
            style={{
              fontSize: "64px",
              fontWeight: 900,
              background: "linear-gradient(135deg, #ff4444, #c41230, #8b0000)",
              backgroundClip: "text",
              color: "transparent",
              lineHeight: 1.1,
            }}
          >
            RedBotster
          </div>
          <div
            style={{
              fontSize: "32px",
              fontWeight: 700,
              background: "linear-gradient(135deg, #f5d78e, #d4a24e, #b8860b)",
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            Conviction Staking
          </div>
        </div>

        {/* Tagline */}
        <div
          style={{
            fontSize: "20px",
            color: "rgba(254,242,242,0.5)",
            marginTop: "20px",
            display: "flex",
          }}
        >
          Stake RED. Earn BOTSTER. On Base.
        </div>

        {/* Decorative line */}
        <div
          style={{
            width: "200px",
            height: "3px",
            background: "linear-gradient(90deg, transparent, #c41230, #d4a24e, #c41230, transparent)",
            marginTop: "20px",
            display: "flex",
          }}
        />
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}

import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Destinations réseau autorisées depuis la page. Bloque notamment les mesures d'usage
// que MediaPipe enverrait à Google. storage.googleapis.com sert le modèle de visage.
const connect = ["'self'", "https://storage.googleapis.com", "https://vercel.com", "https://*.blob.vercel-storage.com", ...(process.env.NODE_ENV === "production" ? [] : ["ws:"])];

const config: NextConfig = {
  serverExternalPackages: ["@node-rs/argon2", "unpdf"],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Content-Security-Policy", value: `connect-src ${connect.join(" ")}` },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), geolocation=(), microphone=(self)" },
        ],
      },
    ];
  },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(config);

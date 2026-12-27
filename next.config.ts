import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  reactCompiler: true,
  experimental: {
    agentUpgrade: "security",
  },
  // Lets you open the dev server from another device on your network without HMR being blocked.
  // allowedDevOrigins: ["192.168.0.190", "*.local"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // http mode: the browser only talks to this origin; /api/* is forwarded to the backend, so its cookies are first-party and no CORS is needed.
  async rewrites() {
    return process.env.NEXT_PUBLIC_API_MODE === "http"
      ? [{ source: "/api/:path*", destination: `${process.env.API_ORIGIN ?? "http://localhost:4000"}/api/:path*` }]
      : [];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
};

export default withNextIntl(nextConfig);

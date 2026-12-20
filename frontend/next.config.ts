import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  images: {
    // Dev: avoid Next optimizer 504s when many remote images load at once.
    // Prod: allow optimization/caching (Vercel edge cache) for faster repeat loads.
    unoptimized: process.env.NODE_ENV === "development",
    minimumCacheTTL: 60 * 60 * 24 * 31,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
};

export default nextConfig;

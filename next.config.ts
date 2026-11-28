import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_E2E_BUILD === "true" ? ".next-e2e" : ".next",
};

export default nextConfig;

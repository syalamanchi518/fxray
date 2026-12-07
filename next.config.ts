import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // We use `npm run typecheck` and `npm test` instead of ESLint for now,
  // so the build should not fail just because ESLint is not installed.
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;

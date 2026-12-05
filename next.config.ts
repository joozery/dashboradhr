import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Project lives on an external USB drive: Turbopack's dev cache writes
    // retrigger the watcher and cause a reload loop.
    turbopackFileSystemCacheForDev: false,
  },
};

export default nextConfig;

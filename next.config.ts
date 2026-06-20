import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/funnel",
  env: {
    NEXT_PUBLIC_BASE_PATH: "/funnel",
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  // Allow fetching from the RustChain node IP
  async rewrites() {
    return [
      {
        source: '/api/node/:path*',
        destination: 'https://50.28.86.131/:path*',
      },
    ];
  },
};

export default nextConfig;

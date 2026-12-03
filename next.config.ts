import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    // Allow product images hosted on common CDNs / storage buckets.
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
    qualities: [75, 85],
  },
  experimental: {
    serverActions: { bodySizeLimit: '8mb' },
  },
}

export default nextConfig

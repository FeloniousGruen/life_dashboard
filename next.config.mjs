/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['better-sqlite3', 'pdf-parse'],
  },
  webpack: (config, { isServer }) => {
    // pdf-parse tries to load test files at build time, which breaks the build
    // This tells webpack to ignore that require call
    if (isServer) {
      config.externals = [...(config.externals || []), 'pdf-parse'];
    }
    return config;
  },
};

export default nextConfig;

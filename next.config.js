/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["@libsql/client", "opentype.js"]
  }
};

module.exports = nextConfig;

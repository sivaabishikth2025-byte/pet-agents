/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow proxying to local ADK server in desktop mode
  async rewrites() {
    return [
      {
        source: "/adk/:path*",
        destination: "http://localhost:8000/:path*",
      },
    ];
  },
};
module.exports = nextConfig;

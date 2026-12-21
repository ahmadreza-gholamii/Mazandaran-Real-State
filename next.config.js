/** @type {import('next').NextConfig} */
const privateNetworkDevOrigins = [
  "127.*.*.*",
  "10.*.*.*",
  ...Array.from({ length: 16 }, (_, index) => `172.${index + 16}.*.*`),
  "192.168.*.*",
];

const nextConfig = {
  allowedDevOrigins: privateNetworkDevOrigins,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
};

module.exports = nextConfig

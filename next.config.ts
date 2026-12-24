import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: "/dashboard/seller/orders",
        destination: "/dashboard/seller/sales",
        permanent: false,
      },
      {
        source: "/dashboard/seller/listings/new",
        destination: "/dashboard/seller/listings/create",
        permanent: false,
      },
      {
        source: "/dashboard/user/apply-seller",
        destination: "/dashboard/user/become-seller",
        permanent: false,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

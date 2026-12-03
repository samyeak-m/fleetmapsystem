import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components / PPR left off: this app's dashboards and marketplace are client-driven
  // (role switch, filters, live map), so standard prerendering + client hydration fits better.
  cacheComponents: false,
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

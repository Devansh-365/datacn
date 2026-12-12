import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Ensure registry source files are included in standalone output so the
  // /mcp route can read them with fs.readFileSync at request time.
  outputFileTracingIncludes: {
    "/mcp": ["./registry/datacn/**/*", "./components/demos/**/*"],
  },
};

export default nextConfig;

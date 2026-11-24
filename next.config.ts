import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite loads a WebAssembly build of Postgres at run time, so Next.js must not bundle it
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;

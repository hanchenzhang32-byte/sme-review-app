import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite loads a WebAssembly build of Postgres at run time and pg has optional native parts,
  // so Next.js loads both from node_modules instead of bundling them
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
};

export default nextConfig;

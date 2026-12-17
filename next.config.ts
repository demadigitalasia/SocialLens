import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite"],
  // Impor CSV mengunggah berkas sampai 5 MB lewat aksi server.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The PDF routes read these fonts from disk, so they must ship with the server.
  outputFileTracingIncludes: {
    "/invoices/*/pdf": ["./lib/pdf/fonts/*.ttf"],
    "/quotations/*/pdf": ["./lib/pdf/fonts/*.ttf"],
  },
};

export default nextConfig;

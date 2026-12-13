import type { NextConfig } from "next";

const chromiumBinIncludes = ["./node_modules/@sparticuz/chromium/bin/**"];

/** Shrink PDF serverless bundles — keep public/templates and templates/klean-tech for runtime assets. */
const pdfTraceExcludes = [
  "./generated-client/query_engine*.tmp*",
  "./generated-client/query_engine-windows.dll.node",
  "./README.md",
  "./FEATURES.md",
  "./ANSWER.txt",
  "./data/**",
  "./templates/*.doc",
  "./templates/*.pdf",
  "./lib/templates/*.pdf",
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  serverExternalPackages: ["puppeteer-core", "@sparticuz/chromium"],
  outputFileTracingIncludes: {
    "/api/invoices/*/pdf": chromiumBinIncludes,
    "/api/quotations/*/pdf": chromiumBinIncludes,
  },
  outputFileTracingExcludes: {
    "/api/invoices/*/pdf": pdfTraceExcludes,
    "/api/quotations/*/pdf": pdfTraceExcludes,
  },
  devIndicators: false,
  webpack: (config, { isServer }) => {
    if (isServer) {
      if (Array.isArray(config.externals)) {
        config.externals.push("@sparticuz/chromium");
      } else if (typeof config.externals === "object") {
        config.externals["@sparticuz/chromium"] = "@sparticuz/chromium";
      } else {
        config.externals = ["@sparticuz/chromium"];
      }
    }
    return config;
  },
};

export default nextConfig;

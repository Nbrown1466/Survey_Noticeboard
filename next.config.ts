import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/encuesta", destination: "/survey.html" },
      { source: "/survey", destination: "/survey.html" },
      { source: "/adjudicators", destination: "/adjudicators.html" },
    ];
  },
  async headers() {
    const noIndex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/adjudicators.html", headers: [{ key: "Cache-Control", value: "private, no-store" }, ...noIndex] },
      { source: "/revision", headers: noIndex },
    ];
  },
};

export default nextConfig;

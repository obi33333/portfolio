import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // The resume downloads instead of opening in the browser's PDF viewer.
        source: "/Obadiah_Resume.pdf",
        headers: [{ key: "Content-Disposition", value: 'attachment; filename="Obadiah_Resume.pdf"' }],
      },
      {
        // Plasmic Studio loads your host page in an iframe while you build.
        source: "/plasmic-host",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors https://studio.plasmic.app",
          },
          {
            key: "X-Frame-Options",
            value: "ALLOWALL",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

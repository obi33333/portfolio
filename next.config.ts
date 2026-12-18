import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // The resume downloads instead of opening in the browser's PDF viewer.
        source: "/Obadiah_Resume.pdf",
        headers: [{ key: "Content-Disposition", value: 'attachment; filename="Obadiah_Resume.pdf"' }],
      },
    ];
  },
};

export default nextConfig;

import type { NextConfig } from "next";
import fs from "fs";
import path from "path";

let buildId = "";
try {
  const versionPath = path.join(process.cwd(), "public", "version.json");
  if (fs.existsSync(versionPath)) {
    const versionData = JSON.parse(fs.readFileSync(versionPath, "utf8"));
    buildId = versionData.buildId || "";
  }
} catch (e) {
  console.warn("Could not read public/version.json in next.config.ts:", e);
}

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_APP_BUILD_ID: buildId,
  },
};

export default nextConfig;

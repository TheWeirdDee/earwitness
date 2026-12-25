import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: ["onnxruntime-node", "ffmpeg-static"],
  // The examples rarely change, so a browser keeps what it has already heard.
  headers: async () => [{ source: "/demo/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }] }],
  outputFileTracingIncludes: {
    "/api/**": [
      "./lib/vad/silero_vad.onnx",
      "./node_modules/ffmpeg-static/ffmpeg",
      "./node_modules/onnxruntime-node/bin/napi-v*/linux/x64/*",
    ],
  },
  outputFileTracingExcludes: {
    "/**": [
      "./node_modules/.pnpm/onnxruntime-node*/**/bin/napi-v*/darwin/**",
      "./node_modules/.pnpm/onnxruntime-node*/**/bin/napi-v*/win32/**",
      "./node_modules/.pnpm/onnxruntime-node*/**/bin/napi-v*/linux/arm64/**",
    ],
  },
};

export default config;

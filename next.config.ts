import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: ["onnxruntime-node", "ffmpeg-static"],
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

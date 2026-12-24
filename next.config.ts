import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Постерын зураг гаргагч фонт, баавгайн зургийг дискнээс уншдаг — serverless багцад оруулна
  outputFileTracingIncludes: {
    "/api/office/poster": ["./src/assets/fonts/*.ttf", "./public/brand/bear-wave.png", "./public/brand/wordmark.png"],
  },
};

export default nextConfig;

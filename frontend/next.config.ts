import type { NextConfig } from "next";
import path from "path";

// Cabeceras de seguridad para todas las páginas. frame-ancestors 'none' impide que otra web
// meta AxPark dentro de un marco para engañar al usuario (clickjacking).
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Oculta el botón flotante "N" de Next.js en desarrollo (los errores se siguen mostrando).
  devIndicators: false,
  poweredByHeader: false,
  turbopack: {
    root: path.resolve(__dirname),
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

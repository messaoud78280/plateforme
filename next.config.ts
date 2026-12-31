import type { NextConfig } from "next";
import { VITRINE_PERMANENT_REDIRECTS } from "./src/lib/vitrine/redirects";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Important: évite que Next.js "inférence" un mauvais workspace root
  // (multiple lockfiles) et charge des envs inattendues.
  outputFileTracingRoot: __dirname,
  // pdf-parse v2 + canvas natif : ne pas bundler (worker / binaires cassés sinon).
  serverExternalPackages: ["pdf-parse", "@napi-rs/canvas"],
  // Railway Metal : webpack Next 16 peut OOM à 4 Go — réduire la pression mémoire.
  experimental: {
    webpackMemoryOptimizations: true,
    cpus: 1,
  },
  productionBrowserSourceMaps: false,
  images: {
    qualities: [100, 75, 70],
  },
  async headers() {
    return [
      {
        // En-têtes de sécurité de base (absents en amont, non ajoutés par Cloudflare/Railway).
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  async redirects() {
    const legacy = Object.entries(VITRINE_PERMANENT_REDIRECTS).map(([source, destination]) => ({
      source,
      destination,
      permanent: true,
    }));
    return [
      ...legacy,
      { source: "/assistant-administratif-immobilier", destination: "/maitrise-oeuvre", permanent: true },
      { source: "/externalisation-administrative-btp-europe", destination: "/maitrise-oeuvre", permanent: true },
      { source: "/externalisation-administrative-btp", destination: "/maitrise-oeuvre", permanent: true },
      { source: "/analyse-dce-btp", destination: "/bureau-etudes-batiment", permanent: true },
      { source: "/memoire-technique-btp", destination: "/bureau-etudes-batiment", permanent: true },
      { source: "/doe-btp", destination: "/reception-travaux", permanent: true },
      { source: "/ppsps-btp", destination: "/coordination-travaux-opc", permanent: true },
      { source: "/compte-rendu-chantier", destination: "/suivi-chantier", permanent: true },
      { source: "/situations-travaux-btp", destination: "/pilotage-chantier", permanent: true },
      { source: "/tutoriels", destination: "/notre-methode", permanent: true },
      { source: "/guides", destination: "/notre-methode", permanent: true },
      { source: "/marches-publics-accords-cadres", destination: "/consultation-entreprises", permanent: true },
      { source: "/expertises-tce", destination: "/maitrise-oeuvre", permanent: true },
      { source: "/accompagnement-technique-chantier", destination: "/suivi-chantier", permanent: true },
      { source: "/plateforme-ia", destination: "/notre-methode", permanent: true },
    ];
  },
};

export default nextConfig;

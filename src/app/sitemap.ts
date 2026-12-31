import type { MetadataRoute } from "next";
import { VITRINE_PUBLIC_PATHS } from "@/lib/vitrine/site";
import { SITE_URL } from "@/lib/site";

type ChangeFreq = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

const SITEMAP_STATIC_LASTMOD = new Date("2026-12-31T00:00:00.000Z");

function entry(
  path: string,
  priority: number,
  changeFrequency: ChangeFreq = "monthly",
): MetadataRoute.Sitemap[number] {
  return {
    url: `${SITE_URL}${path}`,
    lastModified: SITEMAP_STATIC_LASTMOD,
    changeFrequency,
    priority,
  };
}

export default function sitemap(): MetadataRoute.Sitemap {
  return VITRINE_PUBLIC_PATHS.map((path) => {
    if (path === "/") return entry(path, 1, "weekly");
    if (path.startsWith("/mentions") || path.startsWith("/politique") || path.startsWith("/conditions")) {
      return entry(path, 0.35, "yearly");
    }
    if (path === "/maitre-oeuvre-yvelines" || path === "/maitrise-oeuvre" || path === "/demande-de-devis") {
      return entry(path, 0.95, "weekly");
    }
    return entry(path, 0.8, "weekly");
  });
}

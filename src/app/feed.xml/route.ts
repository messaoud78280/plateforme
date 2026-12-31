import { NextResponse } from "next/server";
import { absoluteUrl } from "@/lib/site";

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const FEED_PAGES = [
  {
    path: "/",
    title: "Maître d’œuvre dans les Yvelines (78) | BeWork",
    description:
      "Bureau d’études et maîtrise d’œuvre : estimation, consultation, pilotage et suivi de travaux.",
  },
  {
    path: "/maitrise-oeuvre",
    title: "Maîtrise d’œuvre",
    description: "Préparer, organiser et suivre vos travaux, de l’étude à la réception.",
  },
  {
    path: "/estimation-travaux",
    title: "Estimation des travaux",
    description: "Estimation par corps d’état, métrés et points de vigilance.",
  },
  {
    path: "/estimation-travaux-avant-achat",
    title: "Estimation avant achat",
    description: "Visite et estimation des travaux avant acquisition.",
  },
  {
    path: "/maitre-oeuvre-yvelines",
    title: "Maître d’œuvre Yvelines",
    description: "Interventions prioritaires dans les Yvelines et en Île-de-France.",
  },
  {
    path: "/demande-de-devis",
    title: "Présenter mon projet",
    description: "Formulaire de qualification pour une étude ou une mission de maîtrise d’œuvre.",
  },
] as const;

export function GET() {
  const items = FEED_PAGES.map(
    (page) => `    <item>
      <title>${escapeXml(page.title)}</title>
      <link>${escapeXml(absoluteUrl(page.path))}</link>
      <guid>${escapeXml(absoluteUrl(page.path))}</guid>
      <description>${escapeXml(page.description)}</description>
    </item>`,
  ).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>BeWork — bureau d’études &amp; maîtrise d’œuvre</title>
    <link>${escapeXml(absoluteUrl("/"))}</link>
    <description>Pages publiques BeWork</description>
${items}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}

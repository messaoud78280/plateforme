import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { VitrineShell } from "@/components/vitrine/VitrineShell";
import { getOfferBySlug } from "@/lib/vitrine/offers";
import { devisHref } from "@/lib/vitrine/site";
import { buildMarketingPageMetadata } from "@/lib/seo-formation-pages";
import { absoluteUrl, SITE_URL } from "@/lib/site";

export function offerMetadata(slug: string): Metadata {
  const offer = getOfferBySlug(slug);
  if (!offer) {
    return { title: "Page introuvable" };
  }
  return buildMarketingPageMetadata({
    path: offer.path,
    title: offer.title,
    description: offer.description,
  });
}

export function VitrineOfferPage({ slug }: { slug: string }) {
  const offer = getOfferBySlug(slug);
  if (!offer) return null;
  const pageUrl = absoluteUrl(offer.path);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: offer.h1,
        description: offer.description,
        url: pageUrl,
        provider: { "@id": `${SITE_URL}/#organization` },
        areaServed: ["Yvelines", "Île-de-France"],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: offer.title, item: pageUrl },
        ],
      },
    ],
  };

  return (
    <VitrineShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className="vt-wrap">
        <ol className="vt-breadcrumb">
          <li>
            <Link href="/">Accueil</Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>{offer.title}</li>
        </ol>
        <div className="vt-offer-hero">
          <div>
            <p className="vt-kicker">{offer.eyebrow}</p>
            <h1 className="vt-h1" style={{ fontSize: "clamp(2.1rem, 4.5vw, 3.6rem)" }}>
              {offer.h1}
            </h1>
            <p className="vt-lead">{offer.intro}</p>
            <div className="vt-actions">
              <Link className="vt-btn" href={devisHref(offer.ctaNeed)}>
                {offer.ctaLabel}
              </Link>
            </div>
          </div>
          <div className="vt-photo">
            <Image
              src={offer.photo.src}
              alt={offer.photo.alt}
              width={offer.photo.width}
              height={offer.photo.height}
              priority
              sizes="(max-width: 900px) 100vw, 50vw"
            />
          </div>
        </div>

        <section className="vt-section">
          <h2 className="vt-h2">À quels besoins cette mission répond</h2>
          <ul className="vt-plain-list">
            {offer.needs.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="vt-section" style={{ paddingTop: 0 }}>
          <h2 className="vt-h2">Déroulement</h2>
          <ol className="vt-plain-list">
            {offer.intervention.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </section>

        <section className="vt-section vt-section-gray" style={{ marginInline: "calc(50% - 50vw)", paddingInline: "max(1rem, calc(50vw - 560px))" }}>
          <h2 className="vt-h2">Livrables</h2>
          <ul className="vt-plain-list">
            {offer.deliverables.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <h3 className="vt-h3" style={{ marginTop: "2rem" }}>
            Bénéfices
          </h3>
          <ul className="vt-plain-list">
            {offer.benefits.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="vt-section">
          <h2 className="vt-h2">Limites à connaître</h2>
          <ul className="vt-plain-list">
            {offer.limits.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {offer.faq.length ? (
          <section className="vt-section vt-faq" style={{ paddingTop: 0 }}>
            <h2 className="vt-h2">Questions</h2>
            {offer.faq.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </section>
        ) : null}

        <section className="vt-section" style={{ paddingTop: 0 }}>
          <h2 className="vt-h2">Poursuivre</h2>
          <ul className="vt-plain-list">
            {offer.related.map((item) => (
              <li key={item.href}>
                <Link className="vt-link" href={item.href}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </article>
    </VitrineShell>
  );
}

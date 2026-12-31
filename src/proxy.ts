import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import {
  detectCountryCode,
  isCountryBlocked,
  parseBlockedCountries,
  shouldSkipGeoBlock,
} from "@/lib/geo-block";
import {
  canAccessDashboardApi,
  canAccessDashboardHref,
  requiredHrefForApiPath,
} from "@/lib/equipe-acces/dashboard-policy";
import {
  isBeworkFormationCommercialPath,
  isBeworkV3ConfidentialPath,
  isBeworkV3LegacyBtpPath,
  isVitrineGonePath,
  resolveLegacyMarketingRedirect,
} from "@/lib/bework-v3-public-gate";

/** Hôte canonique (ex. www.bework.fr) — dérivé de NEXT_PUBLIC_SITE_URL en prod. */
function getCanonicalHost(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.bework.fr";
  try {
    return new URL(raw).hostname.toLowerCase();
  } catch {
    return "www.bework.fr";
  }
}

/** Domaines apex à rediriger vers l’hôte canonique (sans www). */
const APEX_REDIRECT_HOSTS = new Set(["bework.fr"]);

/** Healthcheck Railway : Host = healthcheck.railway.app — ne jamais rediriger. */
const HEALTHCHECK_PATHS = new Set(["/api/health", "/api/health-db"]);
const PASSTHROUGH_HOSTS = new Set([
  "healthcheck.railway.app",
  "localhost",
  "127.0.0.1",
]);

const BLOCKED_COUNTRIES = parseBlockedCountries(process.env.BLOCKED_COUNTRIES);

function geoBlockResponse(request: NextRequest): NextResponse | null {
  if (!BLOCKED_COUNTRIES.length) return null;

  const pathname = request.nextUrl.pathname;
  if (shouldSkipGeoBlock(pathname)) return null;

  const country = detectCountryCode(request);

  if (process.env.NODE_ENV === "development") {
    console.info("[geo-block]", {
      pathname,
      country: country ?? "(inconnu)",
      blocked: BLOCKED_COUNTRIES,
    });
  }

  if (!isCountryBlocked(country, BLOCKED_COUNTRIES)) return null;

  return new NextResponse("Access denied.", {
    status: 403,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

function tokenPersona(token: { personType?: unknown; permissionProfile?: unknown }) {
  return {
    personType: (token.personType as string | null | undefined) ?? null,
    permissionProfile: (token.permissionProfile as string | null | undefined) ?? null,
  };
}

/** SEC-1 — pages dashboard + APIs mappées. Next 16 : un seul fichier proxy. */
async function applyPersonaGate(
  request: NextRequest,
  requestHeaders: Headers,
): Promise<NextResponse | null> {
  const { pathname } = request.nextUrl;
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  // Administration BeWork — auth + platformRole (défense en profondeur ; layout revalide en DB)
  const isAdminPublic =
    pathname === "/admin/connexion" ||
    pathname.startsWith("/admin/connexion/") ||
    pathname === "/admin/mot-de-passe-oublie" ||
    pathname.startsWith("/admin/mot-de-passe-oublie/") ||
    pathname === "/admin/reinitialiser-mot-de-passe" ||
    pathname.startsWith("/admin/reinitialiser-mot-de-passe/");
  const isAdminUi =
    (pathname === "/admin" || pathname.startsWith("/admin/")) && !isAdminPublic;
  const isAdminApiPublic =
    pathname === "/api/platform-admin/forgot-password" ||
    pathname === "/api/platform-admin/reset-password";
  const isAdminApi =
    pathname.startsWith("/api/platform-admin") && !isAdminApiPublic;
  if (isAdminUi || isAdminApi) {
    const token = await getToken({ req: request, secret });
    const authenticated = Boolean(token?.id || token?.sub);
    const platformRole = (token?.platformRole as string | null | undefined) ?? null;
    if (!authenticated) {
      if (isAdminApi) {
        return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
      }
      const url = request.nextUrl.clone();
      url.pathname = "/admin/connexion";
      url.search = `?callbackUrl=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
    if (platformRole !== "PLATFORM_ADMIN") {
      if (isAdminApi) {
        return NextResponse.json({ error: "Accès interdit" }, { status: 403 });
      }
      const url = request.nextUrl.clone();
      url.pathname = "/admin/connexion";
      url.search = "?error=forbidden";
      return NextResponse.redirect(url);
    }
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  const mappedApi = requiredHrefForApiPath(pathname);
  const isDashboard = pathname.startsWith("/dashboard");
  if (!isDashboard && !mappedApi) return null;

  const token = await getToken({ req: request, secret });
  const authenticated = Boolean(token?.id || token?.sub);
  const { personType, permissionProfile } = token
    ? tokenPersona(token)
    : { personType: null, permissionProfile: null };
  const platformRole = (token?.platformRole as string | null | undefined) ?? null;

  if (isDashboard) {
    if (!authenticated) {
      const url = request.nextUrl.clone();
      url.pathname = "/connexion";
      url.search = `?callbackUrl=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
    // Platform Admin hors support → console admin (pas le dashboard client)
    if (platformRole === "PLATFORM_ADMIN") {
      // Le layout dashboard vérifie la SupportSession ; on laisse passer ici
      // pour permettre le mode support. Sans cookie support, layout redirige.
    }
    if (!canAccessDashboardHref(pathname, personType, permissionProfile)) {
      // Platform admin en support : personType peut être null → autoriser /dashboard*
      if (platformRole === "PLATFORM_ADMIN") {
        return NextResponse.next({ request: { headers: requestHeaders } });
      }
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  if (!authenticated) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  if (!canAccessDashboardApi(pathname, personType, permissionProfile)) {
    if (platformRole === "PLATFORM_ADMIN") {
      return NextResponse.next({ request: { headers: requestHeaders } });
    }
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export async function proxy(request: NextRequest) {
  if (HEALTHCHECK_PATHS.has(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const indexNowKey = process.env.INDEXNOW_API_KEY?.trim();
  if (indexNowKey) {
    const keyMatch = request.nextUrl.pathname.match(/^\/([a-zA-Z0-9-]{8,128})\.txt$/);
    if (keyMatch?.[1] === indexNowKey) {
      return new NextResponse(indexNowKey, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, max-age=86400",
        },
      });
    }
  }

  const blocked = geoBlockResponse(request);
  if (blocked) return blocked;

  const pathname = request.nextUrl.pathname;
  const canonicalHost = getCanonicalHost();
  const host = request.headers.get("host")?.split(":")[0]?.toLowerCase();

  // BeWork V3 — contenus confidentiels (prompts / outils / PDF) : plus accessibles.
  if (isBeworkV3ConfidentialPath(pathname) || isVitrineGonePath(pathname)) {
    return new NextResponse("Gone", {
      status: 410,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  // Migration SEO — anciennes landings BTP / formation IA → site BTP (301 permanent).
  if (
    isBeworkV3LegacyBtpPath(pathname) ||
    isBeworkFormationCommercialPath(pathname)
  ) {
    const url = request.nextUrl.clone();
    if (!host || !PASSTHROUGH_HOSTS.has(host)) {
      url.protocol = "https:";
      url.host = canonicalHost;
    }
    url.pathname = resolveLegacyMarketingRedirect(pathname);
    url.search = "";
    const res = NextResponse.redirect(url, 301);
    res.headers.set("X-Robots-Tag", "noindex, follow");
    return res;
  }

  if (host && host !== canonicalHost && !PASSTHROUGH_HOSTS.has(host)) {
    if (APEX_REDIRECT_HOSTS.has(host)) {
      const url = request.nextUrl.clone();
      url.protocol = "https:";
      url.host = canonicalHost;
      return NextResponse.redirect(url, 308);
    }
  }

  const requestHeaders = new Headers(request.headers);
  if (request.nextUrl.pathname.startsWith("/dashboard")) {
    requestHeaders.set("x-dashboard-pathname", request.nextUrl.pathname);
  }

  const gated = await applyPersonaGate(request, requestHeaders);
  if (gated) return gated;

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:ico|png|jpg|jpeg|gif|webp|svg|woff2?|txt|xml)$).*)",
  ],
};

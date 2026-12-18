import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { PAGE_UPDATED } from "@/lib/lastmod";
import { fetchServedPhotosBySlug } from "@/hooks/useGallery";
import { optimizeGalleryThumbUrl } from "@/lib/optimizeImage";

// Hôte réellement servi : l'apex hcetp.com répond 308 vers www.hcetp.com.
// Le sitemap, les canonical et robots.txt doivent tous pointer vers cet hôte,
// sinon on donne au crawler des URLs qui redirigent (signal de canonicalisation
// contradictoire, coûteux sur un domaine encore non découvert).
const BASE_URL = "https://www.hcetp.com";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

// `lastmod` n'est pas écrit ici : il est lu dans `src/lib/lastmod.ts`, qui est
// aussi ce qu'affiche la page (« Dernière mise à jour : … »). Les deux ne
// peuvent donc pas diverger — et c'est la condition pour que Google accorde
// du crédit au `lastmod` : il compare la valeur annoncée à ce que voit
// l'utilisateur, et ignore le `lastmod` de tout le sitemap s'il le juge peu
// fiable. Une URL absente de la table sortirait simplement sans `lastmod`
// (l'élément est facultatif par URL) ; depuis le 12/10/2026 toutes en ont un.
const lastmodOf = (path: string): string | undefined =>
  (PAGE_UPDATED as Record<string, { iso: string }>)[path]?.iso;

/* Extension image (18/12/2026). Les 4 dossiers `/realisations/*` portent
   ~100 photos de chantier réelles, stockées dans Supabase et servies via
   `/images/chantiers/<fichier>` (voir `src/lib/optimizeImage.ts`). Elles sont
   déjà dans le HTML servi (loader SSR du 29/11) ; le sitemap image les
   déclare en plus, rattachées à leur page, ce que Google recommande pour les
   images issues d'une base. On n'y met QUE les URLs servies par notre domaine
   (jamais un repli wsrv.nl, bloqué par son robots.txt), et exactement celles
   des `<img>` de la page. Seuls `<image:image>`/`<image:loc>` sont encore
   lus par Google (les autres balises sont abandonnées depuis 2022). Si la
   base ne répond pas (délai 2,5 s par dossier, jamais d'erreur levée), le
   sitemap sort simplement sans bloc image : jamais moins qu'avant. */
const DOSSIER_SLUGS = [
  "cour-allee-privee",
  "parking-voirie-pro",
  "preparation-terrassement",
  "chantier-en-cours",
] as const;

const xmlEscape = (v: string): string =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function dossierImages(): Promise<Record<string, string[]>> {
  const lists = await Promise.all(
    DOSSIER_SLUGS.map(async (slug) => {
      const photos = await fetchServedPhotosBySlug(slug);
      const urls = photos
        .map((p) => optimizeGalleryThumbUrl(p.url))
        .filter((u) => u.startsWith("/images/chantiers/") || u.startsWith("/photos/web/"))
        .map((u) => `${BASE_URL}${u}`);
      return [`/realisations/${slug}`, [...new Set(urls)].slice(0, 1000)] as const;
    }),
  );
  return Object.fromEntries(lists);
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/services/preparation-terrain", changefreq: "monthly", priority: "0.8" },
          { path: "/services/enrobe-a-chaud", changefreq: "monthly", priority: "0.8" },
          { path: "/services/maconnerie-generale", changefreq: "monthly", priority: "0.8" },
          { path: "/services/drainage-pentes", changefreq: "monthly", priority: "0.8" },
          { path: "/services/bordures-murets", changefreq: "monthly", priority: "0.8" },
          { path: "/services/finitions-soignees", changefreq: "monthly", priority: "0.8" },
          { path: "/zone-intervention", changefreq: "monthly", priority: "0.8" },
          { path: "/realisations", changefreq: "weekly", priority: "0.8" },
          { path: "/realisations/cour-allee-privee", changefreq: "weekly", priority: "0.7" },
          { path: "/realisations/parking-voirie-pro", changefreq: "weekly", priority: "0.7" },
          { path: "/realisations/preparation-terrassement", changefreq: "weekly", priority: "0.7" },
          { path: "/realisations/chantier-en-cours", changefreq: "weekly", priority: "0.7" },
          { path: "/arnaque-goudronnage", changefreq: "monthly", priority: "0.7" },
          { path: "/contact", changefreq: "yearly", priority: "0.6" },
          { path: "/mentions-legales", changefreq: "yearly", priority: "0.3" },
        ];

        const images = await dossierImages();

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            lastmodOf(e.path) ? `    <lastmod>${lastmodOf(e.path)}</lastmod>` : null,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            ...(images[e.path] ?? []).map(
              (u) => `    <image:image>\n      <image:loc>${xmlEscape(u)}</image:loc>\n    </image:image>`,
            ),
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});

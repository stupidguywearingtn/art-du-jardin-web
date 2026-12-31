/**
 * Dates de dernière mise à jour éditoriale, par URL.
 *
 * SOURCE UNIQUE. Ces dates sont publiées à deux endroits, qui doivent toujours
 * dire la même chose :
 *   1. visiblement sur la page, sous le bloc « savoir » (« Dernière mise à
 *      jour : … ») ;
 *   2. dans le `<lastmod>` du sitemap.
 *
 * Google ignore le `lastmod` d'un sitemap entier dès qu'il le juge peu fiable —
 * c'est-à-dire dès qu'il ne correspond pas à ce que voit l'utilisateur. Les
 * deux valeurs sont donc lues ici, et jamais recopiées : c'est ce qui empêche
 * la dérive (`llms.txt` a montré ce que devient une donnée dupliquée à la main).
 *
 * RÈGLE : ne modifier une date QUE lorsque le contenu de la page change
 * réellement. Jamais de date générée à la volée, jamais de date « rafraîchie »
 * pour faire récent : un `lastmod` gonflé est pire que pas de `lastmod`.
 *
 * `label` est écrit en toutes lettres plutôt que dérivé de `iso` : c'est du
 * texte visible, il n'a pas à dépendre d'un formateur d'exécution.
 *
 * Depuis le 12/10/2026, toutes les URLs du sitemap ont une entrée :
 * `/realisations/chantier-en-cours`, la dernière qui n'en avait pas, a reçu
 * son bloc daté ce jour-là. Une future URL sans date publiée peut sortir du
 * sitemap sans `lastmod` (l'élément est facultatif par URL).
 */
export type PageUpdate = { iso: string; label: string };

/* `/` : depuis la suppression du bloc juridique daté de l'accueil (demande client du
   22/10/2026), l'accueil n'affiche plus de date visible ; la valeur reste la date
   réelle du dernier changement de contenu, pour le seul `<lastmod>` du sitemap. */
export const PAGE_UPDATED = {
  "/": { iso: "2026-10-22", label: "22 octobre 2026" },
  "/services/preparation-terrain": { iso: "2026-12-23", label: "23 décembre 2026" },
  "/services/enrobe-a-chaud": { iso: "2026-12-19", label: "19 décembre 2026" },
  "/services/maconnerie-generale": { iso: "2026-12-27", label: "27 décembre 2026" },
  "/services/drainage-pentes": { iso: "2026-12-15", label: "15 décembre 2026" },
  "/services/bordures-murets": { iso: "2026-12-13", label: "13 décembre 2026" },
  "/services/finitions-soignees": { iso: "2026-12-17", label: "17 décembre 2026" },
  "/realisations": { iso: "2026-12-21", label: "21 décembre 2026" },
  "/zone-intervention": { iso: "2026-12-09", label: "9 décembre 2026" },
  "/realisations/cour-allee-privee": { iso: "2026-12-31", label: "31 décembre 2026" },
  "/realisations/parking-voirie-pro": { iso: "2026-12-29", label: "29 décembre 2026" },
  "/realisations/preparation-terrassement": { iso: "2026-12-14", label: "14 décembre 2026" },
  "/mentions-legales": { iso: "2026-10-22", label: "22 octobre 2026" },
  "/arnaque-goudronnage": { iso: "2026-12-11", label: "11 décembre 2026" },
  "/realisations/chantier-en-cours": { iso: "2026-12-07", label: "7 décembre 2026" },
  "/contact": { iso: "2026-12-25", label: "25 décembre 2026" },
} satisfies Record<string, PageUpdate>;

export type UpdatedPath = keyof typeof PAGE_UPDATED;

/** Date de mise à jour d'une page service, par son slug. */
export const serviceUpdated = (slug: string): PageUpdate | undefined =>
  (PAGE_UPDATED as Record<string, PageUpdate>)[`/services/${slug}`];

/** Date de mise à jour d'un dossier de réalisation, par son slug. */
export const realisationUpdated = (slug: string): PageUpdate | undefined =>
  (PAGE_UPDATED as Record<string, PageUpdate>)[`/realisations/${slug}`];

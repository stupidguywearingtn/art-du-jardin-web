/**
 * Les images "geste/service/matiere" sont des originaux non compressés
 * (2,5 à 3 Mo chacun, PNG) servis depuis /assets/ (public/assets/). On les
 * fait passer par wsrv.nl (proxy resize public, gratuit, sans clé API) qui
 * va chercher l'original et sert une version WebP compressée — réduction
 * constatée d'environ 90 %.
 *
 * Les images de /photos/... et les URLs absolues externes ne sont pas
 * touchées. ⚠️ /photos/ n'était PAS entièrement léger : cinq PNG de 2,5 à
 * 3,3 Mo y étaient servis bruts (constaté le 18/10/2026). Ils ont désormais
 * une copie .webp (≤ 1600 px, q≈78) à côté de l'original, et le code pointe
 * vers le .webp. Toute nouvelle photo ajoutée dans /photos doit être
 * compressée avant commit.
 */
// wsrv.nl doit pouvoir joindre l'original depuis l'extérieur pour le
// redimensionner — un window.location.origin en local (localhost) n'est
// jamais atteignable par leurs serveurs. On cible donc toujours le domaine
// public de prod, y compris en dev/preview.
const PUBLIC_ORIGIN = "https://www.hcetp.com";

export function optimizeImageUrl(src: string, width = 1200): string {
  if (!src || !src.startsWith("/assets/")) return src;
  const absolute = `${PUBLIC_ORIGIN}${src}`;
  const params = new URLSearchParams({
    url: absolute,
    w: String(width),
    q: "75",
    output: "webp",
  });
  return `https://wsrv.nl/?${params.toString()}`;
}

/**
 * Vignettes des galeries `/realisations/$slug` (grille 4:5, ≤ ~540 px réels
 * sur mobile 3x). Les photos de dossier sont des originaux de téléphone —
 * mesuré le 03/12/2026 en prod : 49 photos = 61 Mo sur cour-allee-privee,
 * jusqu'à 2 Mo par vignette — servis bruts car `optimizeImageUrl` ne traite
 * que /assets/. Ici on fait passer par wsrv.nl (même proxy que le reste du
 * site) les photos /photos/ du domaine et celles du stockage public Supabase.
 * Toute autre URL est rendue telle quelle. L'original reste l'URL de la
 * visionneuse et du JSON-LD (`WebPage.image`).
 */
export function optimizeGalleryThumbUrl(src: string, width = 700): string {
  if (!src) return src;
  let absolute: string | null = null;
  if (src.startsWith("/photos/")) absolute = `${PUBLIC_ORIGIN}${src}`;
  else if (/^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\//.test(src))
    absolute = src;
  if (!absolute) return optimizeImageUrl(src, width);
  const params = new URLSearchParams({
    url: absolute,
    w: String(width),
    q: "75",
    output: "webp",
  });
  return `https://wsrv.nl/?${params.toString()}`;
}

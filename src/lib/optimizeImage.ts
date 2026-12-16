/**
 * Images allégées (WebP redimensionné), servies depuis NOTRE domaine.
 *
 * Jusqu'au 16/12/2026, tout passait par `https://wsrv.nl/?url=…`. Deux blocages
 * mesurés ce jour-là rendaient ces photos invisibles pour Google Images :
 *  - robots.txt de wsrv.nl : `Disallow: /*?*` (toutes les URLs avec paramètres) ;
 *  - les originaux Supabase sont servis avec `x-robots-tag: none`, et wsrv les
 *    désigne comme URL canonique.
 * Les `<img>` doivent donc pointer vers www.hcetp.com, sans paramètre :
 *  - photos du dépôt : copies WebP versionnées dans `public/photos/web/`
 *    (`<nom>-<largeur>.webp`, q≈76) ;
 *  - photos des dossiers (stockage Supabase) : route `/images/chantiers/$file`.
 * wsrv.nl ne reste qu'en repli, pour une image sans copie locale.
 *
 * Nouvelle image dans /assets/ utilisée sur le site : ajouter ses copies WebP et
 * son nom ci-dessous (sinon elle s'affiche, mais via wsrv, donc non indexable).
 */
const PUBLIC_ORIGIN = "https://www.hcetp.com";

/** Copies présentes dans public/photos/web/ : chemin d'origine → largeurs. */
const LOCAL_WEBP: Record<string, readonly number[]> = {
  "/assets/bordures-1.png": [800, 1200],
  "/assets/bordures-3.png": [800, 1200],
  "/assets/bordures-naoufal-2.jpg": [800, 1200],
  "/assets/drainage-1.jpeg": [800, 1200],
  "/assets/drainage-3.jpeg": [800, 1200],
  "/assets/drainage-4.jpeg": [800, 1200],
  "/assets/enrobe-1.png": [800, 1200],
  "/assets/enrobe-2.png": [800, 1200],
  "/assets/enrobe-3.png": [800, 1200],
  "/assets/finitions-naoufal-1.jpg": [800, 1200],
  "/assets/finitions-naoufal-2.jpg": [800, 1200],
  "/assets/finitions-naoufal-3.jpg": [800, 1200],
  "/assets/hce-accueil-canva.jpg": [1600],
  "/assets/maconnerie-1.png": [800, 1200],
  "/assets/maconnerie-3.png": [800, 1200],
  "/assets/preparation-terrain-1.png": [800, 1200],
  "/assets/preparation-terrain-2.png": [800, 1200],
  "/assets/preparation-terrain-3.png": [800, 1200],
  "/photos/12-cour-courbe-muret-pierre.jpg": [700],
  "/photos/20-cour-maison-beige-frontal.jpg": [700],
  "/photos/26-pro-batiment-commercial.jpg": [700],
};

function localWebp(src: string, width: number): string | null {
  const widths = LOCAL_WEBP[src];
  if (!widths) return null;
  const w = widths.find((x) => x >= width) ?? widths[widths.length - 1];
  const name = src.slice(src.lastIndexOf("/") + 1).replace(/\.\w+$/, "");
  return `/photos/web/${name}-${w}.webp`;
}

/** Repli : proxy de redimensionnement public (non explorable par Google). */
export function wsrvUrl(absolute: string, width: number): string {
  const params = new URLSearchParams({
    url: absolute,
    w: String(width),
    q: "75",
    output: "webp",
  });
  return `https://wsrv.nl/?${params.toString()}`;
}

export function optimizeImageUrl(src: string, width = 1200): string {
  if (!src || !src.startsWith("/assets/")) return src;
  return localWebp(src, width) ?? wsrvUrl(`${PUBLIC_ORIGIN}${src}`, width);
}

/** Dossier public des photos de chantier dans le stockage Supabase. */
export const CHANTIER_STORAGE =
  "https://sqfysehpjlzbxdicyrmk.supabase.co/storage/v1/object/public/site-images/gallery/";
/** Noms générés par l'admin : `<horodatage>-<aléatoire>.jpg`. */
export const CHANTIER_FILE = /^[A-Za-z0-9_-]+\.(?:jpe?g|png|webp)$/;
export const CHANTIER_WIDTH = 700;

/**
 * Vignettes des galeries `/realisations/$slug` (grille 4:5, ≤ ~540 px réels sur
 * mobile 3x). Les photos de dossier sont des originaux de téléphone — mesuré le
 * 03/12/2026 : 49 photos = 61 Mo. La visionneuse garde l'original.
 */
export function optimizeGalleryThumbUrl(src: string): string {
  if (!src) return src;
  const local = localWebp(src, CHANTIER_WIDTH);
  if (local) return local;
  if (src.startsWith(CHANTIER_STORAGE)) {
    const file = src.slice(CHANTIER_STORAGE.length);
    if (CHANTIER_FILE.test(file)) return `/images/chantiers/${file}`;
  }
  if (src.startsWith("/photos/")) return wsrvUrl(`${PUBLIC_ORIGIN}${src}`, CHANTIER_WIDTH);
  if (/^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\//.test(src))
    return wsrvUrl(src, CHANTIER_WIDTH);
  return optimizeImageUrl(src, CHANTIER_WIDTH);
}

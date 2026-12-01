import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export type GalleryCategory = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  cover_url: string | null;
  display_order: number;
  active: boolean;
};

export type GalleryPhoto = {
  id: string;
  url: string;
  caption: string | null;
  alt_text: string | null;
  category_id: string | null;
  display_order: number;
};

type CategoryWithCount = GalleryCategory & { photo_count: number };

/* ============================================================
   FALLBACK STATIQUE (utilisé tant que la migration Supabase
   gallery_categories/gallery_photos n'est pas appliquée).
   Garantit que la galerie publique et /realisations/{slug}
   restent fonctionnelles dans tous les cas.
============================================================ */

/* Les catégories restent visibles (cartes cliquables), mais **sans photo** :
   la galerie repart de zéro, le client remplit les emplacements depuis
   l'admin. `cover_url: null` => la carte d'accueil affiche l'état
   « Bientôt disponible » tant qu'aucune photo n'a été ajoutée. */
const FALLBACK_CATS: GalleryCategory[] = [
  {
    id: "fb-cour",
    slug: "cour-allee-privee",
    title: "Cour & allée privée",
    description: "Cours résidentielles et allées privées en enrobé à chaud, finitions soignées.",
    cover_url: null,
    display_order: 1,
    active: true,
  },
  {
    id: "fb-pro",
    slug: "parking-voirie-pro",
    title: "Parking, grand espace et voirie pro",
    description: "Parkings d'entreprise, voiries de copropriété, plateformes industrielles.",
    cover_url: null,
    display_order: 2,
    active: true,
  },
  {
    id: "fb-prep",
    slug: "preparation-terrassement",
    title: "Préparation & terrassement",
    description: "Décaissement, nivellement, drainage et préparation de plateformes.",
    cover_url: null,
    display_order: 3,
    active: true,
  },
  {
    id: "fb-chantier",
    slug: "chantier-en-cours",
    title: "Chantier en cours",
    description: "HCE à l'œuvre — pose, compactage, équipe en action.",
    cover_url: null,
    display_order: 5,
    active: true,
  },
];

/**
 * Titre et description statiques d'une catégorie, résolus **de façon
 * synchrone** depuis le slug.
 *
 * Utile au rendu serveur : `useGalleryByCategorySlug` démarre à
 * `loading: true` et ne charge ses données que dans un `useEffect`, qui ne
 * s'exécute jamais côté serveur. Sans cette résolution synchrone, le HTML
 * servi pour `/realisations/{slug}` ne contient aucun titre ni texte.
 * Source unique : le même `FALLBACK_CATS` que le repli asynchrone, donc
 * aucun risque de voir diverger le texte servi et le texte affiché.
 */
export function fallbackCategoryBySlug(slug: string): GalleryCategory | null {
  return FALLBACK_CATS.find((c) => c.slug === slug) ?? null;
}

/** Photo minimale servie dans le HTML initial de `/realisations/{slug}`. */
export type ServedPhoto = Pick<GalleryPhoto, "id" | "url" | "alt_text">;

/**
 * Photos publiques d'un dossier, lues AU RENDU SERVEUR (loader de
 * `/realisations/$slug`, 29/11/2026). Jusque-là les photos n'arrivaient que
 * dans un `useEffect` : le HTML servi ne contenait **aucune `<img>`** sur les
 * quatre dossiers (0 contre 10 à 49 après exécution du JS, mesuré le
 * 29/11/2026), donc rien pour les robots qui n'exécutent pas de JavaScript
 * (la plupart des crawlers d'IA) ni pour la première vague d'indexation.
 *
 * Lecture seule, même client public et mêmes tables que
 * `useGalleryByCategorySlug`. Ne lève jamais : à la moindre erreur, ou au-delà
 * de `timeoutMs`, renvoie `[]` et la page retombe exactement sur son rendu
 * précédent (« Chargement des photos… »).
 */
export async function fetchServedPhotosBySlug(
  slug: string,
  timeoutMs = 2500,
): Promise<ServedPhoto[]> {
  const work = (async () => {
    /* Une seule requête jointe (01/12/2026) : les photos du dossier, filtrées
       par le slug et l'état `active` de leur catégorie via la clé étrangère
       `gallery_photos_category_id_fkey` (jointure interne PostgREST). Avant,
       deux requêtes en série (catégorie puis photos) : TTFB des dossiers
       ~0,7-1,0 s contre ~0,2-0,45 s pour les `/services/*` (mesuré le 01/12,
       fonction Vercel en iad1). Si la jointure échoue pour une raison
       quelconque (relation renommée, cache de schéma), on retombe sur
       l'ancien chemin en deux requêtes — jamais sur moins que le rendu
       d'avant. */
    const joined = await supabase
      .from("gallery_photos")
      .select("id,url,alt_text,gallery_categories!inner(slug,active)")
      .eq("gallery_categories.slug", slug)
      .eq("gallery_categories.active", true)
      .order("display_order");
    if (!joined.error && Array.isArray(joined.data)) {
      return joined.data
        .map(({ id, url, alt_text }) => ({ id, url, alt_text }))
        .filter((p) => typeof p.url === "string" && p.url.length > 0);
    }
    const catRes = await supabase
      .from("gallery_categories")
      .select("id")
      .eq("slug", slug)
      .eq("active", true)
      .maybeSingle();
    if (!catRes.data) return [];
    const phRes = await supabase
      .from("gallery_photos")
      .select("id,url,alt_text")
      .eq("category_id", catRes.data.id)
      .order("display_order");
    return (phRes.data ?? []).filter((p) => typeof p.url === "string" && p.url.length > 0);
  })();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<ServedPhoto[]>((resolve) => {
        timer = setTimeout(() => resolve([]), timeoutMs);
      }),
    ]);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/* Galerie vidée : plus aucune photo par défaut. Les emplacements se
   remplissent via l'admin (5 slots minimum par catégorie, extensibles). */
const FALLBACK_PHOTOS: Record<string, Omit<GalleryPhoto, "category_id">[]> = {};

function fallbackCategoriesWithCount(): CategoryWithCount[] {
  return FALLBACK_CATS.map((c) => ({ ...c, photo_count: FALLBACK_PHOTOS[c.slug]?.length ?? 0 }));
}

let _cachedCategories: CategoryWithCount[] | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const l of listeners) l();
}

async function loadAll() {
  try {
    const [catsRes, photosRes] = await Promise.all([
      supabase.from("gallery_categories").select("*").eq("active", true).order("display_order"),
      supabase.from("gallery_photos").select("*").order("display_order"),
    ]);
    const cats = catsRes.data ?? [];
    const photos = photosRes.data ?? [];
    if (cats.length === 0) {
      _cachedCategories = fallbackCategoriesWithCount();
    } else {
      const byCat: Record<string, GalleryPhoto[]> = {};
      for (const p of photos) {
        const k = p.category_id ?? "_uncat";
        if (!byCat[k]) byCat[k] = [];
        byCat[k].push(p);
      }
      // Vignette de la carte d'accueil = 1re photo du dossier (par
      // display_order, déjà trié par la requête). `cover_url` explicite en
      // base garde la priorité s'il est renseigné.
      _cachedCategories = cats.map((c) => ({
        ...c,
        cover_url: c.cover_url || byCat[c.id]?.[0]?.url || null,
        photo_count: byCat[c.id]?.length ?? 0,
      }));
    }
  } catch {
    _cachedCategories = fallbackCategoriesWithCount();
  }
  notify();
}

/**
 * Public: list categories with photo counts.
 *
 * Tant que la base n'a pas répondu, on renvoie `FALLBACK_CATS` **au lieu d'un
 * tableau vide**. C'est ce qui rend les cartes de la galerie présentes dans le
 * HTML servi : `loadAll()` ne tourne que dans un `useEffect`, qui ne s'exécute
 * jamais au rendu serveur — sans ce repli, l'accueil ne contenait aucun lien
 * vers `/realisations/*` et ces pages étaient orphelines pour les crawlers.
 * Même source que le repli asynchrone (`fallbackCategoriesWithCount`), donc le
 * visiteur voit exactement les mêmes liens que les robots.
 */
export function useGalleryCategories() {
  const [cats, setCats] = useState<CategoryWithCount[] | null>(_cachedCategories);
  useEffect(() => {
    const listener = () => setCats(_cachedCategories);
    listeners.add(listener);
    if (_cachedCategories === null) loadAll();
    else setCats(_cachedCategories);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return {
    categories: cats ?? fallbackCategoriesWithCount(),
    loading: cats === null,
    reload: loadAll,
  };
}

/** Public: list photos for one category slug. Uses static fallback when DB empty/unreachable. */
export function useGalleryByCategorySlug(slug: string) {
  const [data, setData] = useState<{ category: CategoryWithCount | null; photos: GalleryPhoto[] }>({
    category: null,
    photos: [],
  });
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const catRes = await supabase
        .from("gallery_categories")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (catRes.data) {
        const phRes = await supabase
          .from("gallery_photos")
          .select("*")
          .eq("category_id", catRes.data.id)
          .order("display_order");
        setData({
          category: { ...catRes.data, photo_count: phRes.data?.length ?? 0 },
          photos: phRes.data ?? [],
        });
        setLoading(false);
        return;
      }
    } catch {
      // fall through to fallback
    }
    // Fallback statique pour les 5 slugs connus
    const fb = FALLBACK_CATS.find((c) => c.slug === slug);
    if (fb) {
      const photos = (FALLBACK_PHOTOS[slug] ?? []).map((p) => ({ ...p, category_id: fb.id }));
      setData({ category: { ...fb, photo_count: photos.length }, photos });
    } else {
      setData({ category: null, photos: [] });
    }
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { ...data, loading, reload: fetchData };
}

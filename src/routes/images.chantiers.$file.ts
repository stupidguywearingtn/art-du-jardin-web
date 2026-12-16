import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { CHANTIER_FILE, CHANTIER_STORAGE, CHANTIER_WIDTH, wsrvUrl } from "@/lib/optimizeImage";

/**
 * Vignettes des photos de chantier, servies depuis www.hcetp.com pour être
 * explorables par Google Images (voir `src/lib/optimizeImage.ts`). Seuls les
 * en-têtes utiles sont émis : surtout pas le `Link: rel="canonical"` de wsrv,
 * qui désigne l'original Supabase (`x-robots-tag: none`).
 * Cache CDN 30 jours : la fonction ne tourne qu'au premier affichage. En cas
 * d'échec du redimensionnement, redirection non mise en cache vers l'ancienne URL.
 */
export const Route = createFileRoute("/images/chantiers/$file")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!CHANTIER_FILE.test(params.file)) return new Response("Not found", { status: 404 });
        const source = wsrvUrl(`${CHANTIER_STORAGE}${params.file}`, CHANTIER_WIDTH);
        try {
          const upstream = await fetch(source, { signal: AbortSignal.timeout(8000) });
          if (upstream.status === 404) return new Response("Not found", { status: 404 });
          const type = upstream.headers.get("content-type") ?? "";
          if (upstream.ok && type.startsWith("image/")) {
            return new Response(await upstream.arrayBuffer(), {
              headers: {
                "Content-Type": type,
                "Cache-Control": "public, max-age=2592000, s-maxage=2592000",
                "X-Content-Type-Options": "nosniff",
              },
            });
          }
        } catch {
          // réseau ou délai dépassé : repli ci-dessous
        }
        return new Response(null, {
          status: 302,
          headers: { Location: source, "Cache-Control": "no-store" },
        });
      },
    },
  },
});

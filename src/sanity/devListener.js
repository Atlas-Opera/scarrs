import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "./env";

// Local development only (started from src/instrumentation.js).
// Sanity's webhook can't reach your computer, so this listens for published
// changes (studio edits, imports, deletes) and clears the site's cache right
// away by calling /api/dev-revalidate. The live site doesn't run this.
export function startSanityDevListener() {
  if (!projectId || globalThis.__sanityDevListener) return;

  const client = createClient({
    projectId,
    dataset,
    apiVersion,
    useCdn: false,
    token: process.env.SANITY_API_WRITE_TOKEN,
  });
  const port = process.env.PORT || 3000;
  let timer;

  globalThis.__sanityDevListener = client
    .listen('*[!(_id in path("drafts.**"))]', {}, { includeResult: false, visibility: "query" })
    .subscribe({
      next: () => {
        // Several documents can change at once (e.g. an import): refresh once.
        clearTimeout(timer);
        timer = setTimeout(async () => {
          try {
            await fetch(`http://localhost:${port}/api/dev-revalidate`, { method: "POST" });
            console.log("↻ Sanity content changed: cache cleared");
          } catch (err) {
            console.warn("Sanity dev listener could not clear the cache:", err.message);
          }
        }, 400);
      },
      error: (err) => {
        console.warn("Sanity dev listener stopped:", err.message);
        globalThis.__sanityDevListener = null;
      },
    });

  console.log("✓ Watching Sanity for changes (dev only)");
}

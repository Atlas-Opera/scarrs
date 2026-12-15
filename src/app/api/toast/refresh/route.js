import { revalidateTag } from "next/cache";
import { toastEnabled } from "@/lib/toast";
import { saveToastCatalog, syncFromToast } from "@/lib/toastSync";
import { TOAST_CATALOG_ID } from "@/sanity/toastCatalog";
import { writeClient } from "@/sanity/writeClient";

const MIN_GAP_MS = 20 * 1000;

// "Refresh from Toast" in the studio. It only re-reads Toast and sends nothing
// back, so it needs no login; repeat calls within 20 seconds are skipped.
export async function POST() {
  if (!toastEnabled()) return Response.json({ error: "Toast is not set up" }, { status: 503 });
  try {
    const last = await writeClient.fetch(`*[_id == $id][0].updatedAt`, { id: TOAST_CATALOG_ID });
    if (last && Date.now() - new Date(last).getTime() < MIN_GAP_MS) return Response.json({ ok: true });
    await saveToastCatalog();
    const { changed } = await syncFromToast();
    if (changed.length) revalidateTag("products", "max");
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Refreshing from Toast failed", err);
    return Response.json({ error: "Couldn't reach Toast" }, { status: 502 });
  }
}

import { revalidateTag } from "next/cache";
import { toastEnabled } from "@/lib/toast";
import { saveToastCatalog, syncFromToast } from "@/lib/toastSync";

// Toast → site: copies Toast's counts into the shop, and sends Toast any web
// sales it hasn't recorded yet. Runs daily (vercel.json → crons; Vercel sends
// the CRON_SECRET); checkout also does a fresh check. Run it by hand with:
//   curl -H "Authorization: Bearer $CRON_SECRET" https://scarrspizza.com/api/toast/sync
export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!toastEnabled()) return Response.json({ skipped: "Toast is not set up" });

  try {
    const result = await syncFromToast({ retryOwed: true });
    await saveToastCatalog();
    if (result.changed.length) revalidateTag("products", "max");
    return Response.json(result);
  } catch (err) {
    console.error("Toast sync failed", err);
    return Response.json({ error: "Sync failed" }, { status: 500 });
  }
}

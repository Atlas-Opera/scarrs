// Runs once when the Next.js server starts.
// In local development it starts a listener that refreshes the site whenever
// Sanity content is published. In production it does nothing (the Sanity
// webhook handles refreshes there), so it adds no cost on Vercel.
export async function register() {
  if (process.env.NODE_ENV !== "development" || process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startSanityDevListener } = await import("./sanity/devListener");
  startSanityDevListener();
}

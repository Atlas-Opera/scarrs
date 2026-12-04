import "server-only";
import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "./env";

// Server-only client with write access. Also used for uncached reads
// (stock checks at checkout) so they never hit the CDN.
export const writeClient = createClient({
  projectId: projectId || "missing",
  dataset,
  apiVersion,
  useCdn: false,
  token: process.env.SANITY_API_WRITE_TOKEN,
});

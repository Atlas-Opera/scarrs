import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "./env";

// Public, read-only client for published content.
// Live site: Sanity's CDN (fast, free). Local dev: the live API, so a page
// refreshed right after publishing never gets a few-seconds-old CDN copy.
export const client = createClient({
  projectId: projectId || "missing",
  dataset,
  apiVersion,
  useCdn: process.env.NODE_ENV !== "development",
});

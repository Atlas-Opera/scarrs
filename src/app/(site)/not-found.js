import { NotFoundContent } from "@/components/NotFoundContent";
import { getSettings } from "@/sanity/fetch";

export const metadata = { title: "Page not found" };

// For pages and products that aren't in Sanity (e.g. /no-such-page).
// The site layout around it already provides the header.
export default async function NotFound() {
  return <NotFoundContent settings={await getSettings()} />;
}

import { createElement } from "react";
import {
  siApplemusic,
  siBluesky,
  siDiscord,
  siFacebook,
  siGooglemaps,
  siInstagram,
  siPinterest,
  siSnapchat,
  siSoundcloud,
  siSpotify,
  siThreads,
  siTiktok,
  siTripadvisor,
  siWhatsapp,
  siX,
  siYelp,
  siYoutube,
} from "simple-icons";

// Brand icons from Simple Icons (CC0). Rendered on the server, so only the
// icons actually used end up in the page.
const BRANDS = {
  instagram: siInstagram,
  tiktok: siTiktok,
  facebook: siFacebook,
  x: siX,
  threads: siThreads,
  bluesky: siBluesky,
  youtube: siYoutube,
  spotify: siSpotify,
  applemusic: siApplemusic,
  soundcloud: siSoundcloud,
  pinterest: siPinterest,
  snapchat: siSnapchat,
  whatsapp: siWhatsapp,
  discord: siDiscord,
  yelp: siYelp,
  tripadvisor: siTripadvisor,
  googlemaps: siGooglemaps,
};

// Simple outline icons for email and any other link.
const GENERIC = {
  email: "M3 5h18v14H3z M3 6l9 7 9-7",
  website: "M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1 M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1",
};

// Written with createElement (no JSX) because the Sanity studio's schema
// loader also imports this file for the icon previews in Site settings.
export function SocialIcon({ platform, size = 20 }) {
  const brand = BRANDS[platform];
  const svg = (props, d) =>
    createElement(
      "svg",
      { viewBox: "0 0 24 24", width: size, height: size, "aria-hidden": "true", ...props },
      createElement("path", { d }),
    );
  if (brand) return svg({ fill: "currentColor" }, brand.path);
  return svg(
    { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" },
    GENERIC[platform] || GENERIC.website,
  );
}

// Platforms offered in Site settings → Social links. `value` is stored in
// Sanity; the icon for each comes from SocialIcon.js.
export const SOCIAL_PLATFORMS = [
  { value: "instagram", title: "Instagram" },
  { value: "tiktok", title: "TikTok" },
  { value: "facebook", title: "Facebook" },
  { value: "x", title: "X (Twitter)" },
  { value: "threads", title: "Threads" },
  { value: "bluesky", title: "Bluesky" },
  { value: "youtube", title: "YouTube" },
  { value: "spotify", title: "Spotify" },
  { value: "applemusic", title: "Apple Music" },
  { value: "soundcloud", title: "SoundCloud" },
  { value: "pinterest", title: "Pinterest" },
  { value: "snapchat", title: "Snapchat" },
  { value: "whatsapp", title: "WhatsApp" },
  { value: "discord", title: "Discord" },
  { value: "yelp", title: "Yelp" },
  { value: "tripadvisor", title: "Tripadvisor" },
  { value: "googlemaps", title: "Google Maps" },
  { value: "email", title: "Email" },
  { value: "website", title: "Other link" },
];

export const platformTitle = (value) => SOCIAL_PLATFORMS.find((p) => p.value === value)?.title || "Link";

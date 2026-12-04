import { urlFor } from "@/sanity/image";

// Page metadata with fallbacks to Site settings for description and share image.
export function buildMetadata({ title, description, image } = {}, settings) {
  const desc = description || settings?.seoDescription || undefined;
  const img = image || settings?.seoImage;
  const ogImage = img?.asset ? urlFor(img).width(1200).height(630).fit("crop").url() : undefined;
  return {
    ...(title ? { title } : {}),
    description: desc,
    openGraph: {
      ...(title ? { title } : {}),
      description: desc,
      ...(ogImage ? { images: [{ url: ogImage, width: 1200, height: 630 }] } : {}),
    },
  };
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    // All images are resized by Sanity's CDN, not Vercel (see the loader file).
    loader: "custom",
    loaderFile: "./src/lib/sanityImageLoader.js",
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [160, 320, 480],
  },
};

export default nextConfig;

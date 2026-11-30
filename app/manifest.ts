import type { MetadataRoute } from "next";

// Web app manifest: lets Chrome and Edge install Simple Call as an app in its own window.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Simple Call",
    short_name: "Simple Call",
    description: "Know what to say on every client call",
    start_url: "/",
    display: "standalone",
    background_color: "#262626",
    theme_color: "#0e7490",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

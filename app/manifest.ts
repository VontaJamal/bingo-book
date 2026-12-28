import type { MetadataRoute } from "next";
import { SITE_NAME } from "../lib/site";

/** The name and the pictures for someone's home screen. It still opens in the browser from there, because the site counts on its back button. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    start_url: "/",
    display: "browser",
    background_color: "#0b0b0d",
    theme_color: "#f3f1ea",
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      // Android cuts this one into its own shape, so it has room around the slab.
      { src: "/icons/512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

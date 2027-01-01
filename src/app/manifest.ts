import type { MetadataRoute } from "next";

/** Permet d'installer le site comme une application sur le téléphone. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mo9ablati",
    short_name: "Mo9ablati",
    description: "Entraînement aux entretiens d'embauche avec un recruteur IA.",
    start_url: "/",
    display: "standalone",
    background_color: "#0c1030",
    theme_color: "#0c1030",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

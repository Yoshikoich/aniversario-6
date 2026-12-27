import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import netlify from "@astrojs/netlify";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  output: "server",
  adapter: process.argv.includes("dev") ? undefined : netlify(),
  integrations: [react()],
  vite: { plugins: [tailwind()] },
});

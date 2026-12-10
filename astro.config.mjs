import { defineConfig } from 'astro/config';

// Hosting: GitHub Pages z własną domeną high-pres.pl (base = '/').
// BASE_PATH / SITE_URL pozwalają zbudować wersję pod adresem
// https://michalgazda.github.io/high-pres.pl/ (BASE_PATH=/high-pres.pl/) np. do testów.
const basePath = process.env.BASE_PATH ?? '/';
const siteUrl = process.env.SITE_URL ?? 'https://high-pres.pl';

export default defineConfig({
  site: siteUrl,
  base: basePath,
  output: 'static',
  outDir: './dist',
  compressHTML: false,
  // Skrypty z src/scripts trzymamy jako osobne pliki z hashem (cache-busting przy CF proxy)
  vite: { build: { assetsInlineLimit: 0 } },
});

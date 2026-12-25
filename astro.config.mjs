import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import partytown from '@astrojs/partytown';
import cloudflare from '@astrojs/cloudflare';
import fs from 'node:fs';

const unlisted = JSON.parse(fs.readFileSync(new URL('./src/data/unlisted.json', import.meta.url), 'utf8'));

// https://astro.build/config
export default defineConfig({
  site: 'https://pixelatmos.com', // Replace with actual domain
  integrations: [
    react(),
    tailwind({
      applyBaseStyles: false, // We'll import our own base styles
    }),
    // /live/ holds bare players for wallpaper apps; their full pages are listed instead.
    sitemap({ filter: (page) => !page.includes('/live/') && !unlisted.some((slug) => page.includes(`/live-wallpapers/${slug}/`)) }),
    partytown({
      config: {
        forward: ["dataLayer.push"],
      },
    }),
  ],
  output: 'server',
  adapter: cloudflare(),
  build: {
    assets: 'assets',
  }
});

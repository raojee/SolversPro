import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import cloudflare from '@astrojs/cloudflare';
import AstroPWA from '@vite-pwa/astro';
import imageSitemapPlugin from './scripts/generate-image-sitemap.mjs';
import { LASTMOD_MAP, NOINDEX_PATHS } from './src/data/lastmod.mjs';

// ---------------------------------------------------------------------------
// Priority + changefreq mapping by URL pattern
// ---------------------------------------------------------------------------
function getPriorityAndChangefreq(url) {
  const path = url.replace('https://solverspro.com', '');

  // Homepage
  if (path === '/' || path === '') {
    return { priority: 1.0, changefreq: 'weekly' };
  }
  // All-tools + category hubs
  if (path === '/all-tools/' || /^\/(developer|pdf|math|text|finance|trades|network|health|security|weather|blog)\/$/.test(path)) {
    return { priority: 0.8, changefreq: 'monthly' };
  }
  // Blog posts
  if (path.startsWith('/blog/') && path !== '/blog/') {
    return { priority: 0.6, changefreq: 'weekly' };
  }
  // Static / legal / info pages
  if (['/about/', '/docs/', '/faq/', '/privacy/', '/terms/', '/contact/'].includes(path)) {
    return { priority: 0.3, changefreq: 'yearly' };
  }
  // Individual tool pages (everything else, including /free-ai-solver/ and /radar/)
  return { priority: 0.6, changefreq: 'monthly' };
}

export default defineConfig({
  site: 'https://solverspro.com',
  output: 'static',
  integrations: [
    sitemap({
      // Exclude private dashboard and all noindex pages from XML sitemap
      filter: (page) => {
        const rel = page.replace('https://solverspro.com', '');
        const norm = rel.endsWith('/') ? rel : `${rel}/`;
        return !NOINDEX_PATHS.has(norm);
      },

      serialize(item) {
        // Use the per-URL date if available; otherwise omit lastmod rather
        // than faking it with the current build timestamp.
        const mapped = LASTMOD_MAP[item.url] ?? LASTMOD_MAP[item.url.replace(/\/$/, '') + '/'];
        if (mapped) {
          item.lastmod = mapped;
        } else {
          // Do NOT set item.lastmod — a missing tag is better than a fake one.
          delete item.lastmod;
        }

        const { priority, changefreq } = getPriorityAndChangefreq(item.url);
        item.priority = priority;
        item.changefreq = changefreq;

        return item;
      }
    }),
    imageSitemapPlugin(),
    react(),
    AstroPWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2,ttf}']
      },
      manifest: {
        name: 'SolversPro',
        short_name: 'SolversPro',
        description: 'Free problem solvers for finance, health, math, and trades.',
        theme_color: '#1a1a2e',
        background_color: '#0a0a0f',
        display: 'standalone',
        icons: [
          {
            src: 'favicon.svg',
            sizes: '192x192 512x512',
            type: 'image/svg+xml'
          }
        ]
      }
    })
  ],

  vite: {
    plugins: [tailwindcss()],
  },

  adapter: cloudflare(),
});

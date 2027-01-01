// SEO config for /blog/. Same site facts as oriz-in/lib/seo.ts, so titles and Open Graph match the root site.
import { HUBS, ORIGIN } from './hubs.ts';

export const SITE_INFO = {
  name: 'Oriz',
  url: ORIGIN,
  tagline: 'Free tools, guides and open data for India. The tools run in your browser.',
  repo: 'https://github.com/chirag127/oriz-read-guides',
  owner: 'Chirag Singhal',
} as const;

export const BLOG_DESCRIPTION = `India-first guides in ${HUBS.length} hubs: investing, tax, banking, careers, business, tech, AI, government, learning, health, family, home, food, travel, style and leisure.`;

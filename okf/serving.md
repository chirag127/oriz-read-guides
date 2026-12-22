---
type: Architecture
title: "How /blog/ is served"
description: "How /blog/, /blog/rss.xml, the post snapshot and the old-URL redirect list are built and served without a new Worker or route."
tags: [blog, hosting, rss, redirects, cloudflare]
generated: { by: "omp/gemini-4-carbon", at: "2026-12-22T20:00:00Z" }
---

# How /blog/ is served

## No new Worker or route

- The zone has Worker routes only for `oriz.in/blog/<hub>` and `oriz.in/blog/<hub>/*` (one assets-only Worker
  per hub). `/blog/` and `/blog/rss.xml` fall through to the `oriz.in` Custom Domain, which is the `oriz-in` Worker.
- So this repo builds `site/` (Astro 7 static build, no base) and `oriz-in` copies `site/out/`
  into its own `out/` during its build (`oriz-in/scripts/blog.ts`), giving `out/blog/`, `out/notes/` and
  `out/guides/_astro/`. Assets land under `/guides/_astro/`, so they never clash with the root site assets.
- `/notes/` is the one random-topic blog (personal essays, news takes, short notes; `/notes/rss.xml`). Notes never join
  a learning path and are not labeled as AI-written (owner answer W55).
- The guides 404 files are not copied: the root site's 404 page answers every missing path.
- Locally, oriz-in (chirag127/oriz-root) reads its `guides/` submodule. In CI, oriz-in checks out public
  `chirag127/oriz-guides` without submodules and builds from the committed snapshot.

## Post snapshot

- `data/blog-feed.json` lists every post (hub, slug, title, description, category, type, dates) that is in
  its hub's live sitemap (`https://oriz.in/blog/<hub>/sitemap.xml`). Drafts and posts not yet deployed stay out.
- `pnpm feed` rebuilds it from the hub checkouts; commit the result. `pnpm feed --check` fails when it is stale.
- The `/blog/` page counts real posts from it (843 on 2026-12-11; the old page said 525) and features each
  hub's newest pillar. oriz-in's home page reads the same file for its counts.
- `/blog/rss.xml` is RSS 2.0 with the newest 100 posts. Posts with the same date take turns by hub.

## Redirect list for old URLs

- Bulk Redirect list `oriz_blog_migration` (account level, already exists). `pnpm redirects` rebuilds it:
  - items with status `migrated` or `merged` and an old URL;
  - each old path with and without the trailing slash, 301, query string kept;
  - `blog.oriz.in/...` maps from `oriz.in/...` with the same path (the blog host rule changes only the host);
    bare paths are oriz.in paths;
  - `chirag127.github.io` URLs are outside the zone and left out;
  - a path claimed by two or more hubs keeps the live list's pick when it is still one of the claimed
    targets; any other conflict blocks `--apply`.
- Default is a dry run with a diff and a 200 check on every target. `--apply` replaces the items in one bulk
  operation. It never creates or deletes a list.
- 2026-12-11 dry run: 648 paths, 1,296 items, 0 added, 0 changed, 0 removed, 70 conflicts kept, 175 targets all 200.

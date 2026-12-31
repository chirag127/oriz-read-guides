---
okf_version: "0.3"
title: Oriz guides umbrella knowledge
description: Layout, scripts, child bundles, and shared guide code for the oriz-read-guides umbrella.
license: "MIT"
---

# Oriz guides umbrella knowledge

* [serving.md](serving.md) - How /guides/, /guides/rss.xml, /blog/, /blog/rss.xml, the guide snapshots and the old-URL redirect list are built and served.
* [blog-rules.md](blog-rules.md) - Rules every post in the 16 hubs follows - frontmatter, links, YMYL sourcing, hub boundaries and old-content migration.
* [taxonomy.md](taxonomy.md) - The 16 blog hubs, their categories and subcategories as each hub's lib/taxonomy.ts defines them.
* [pillar-plan.md](pillar-plan.md) - Pillar and supporting post targets per category, with the counts each hub has today.

## Layout

- `.gitmodules` records ten area repositories under `subs/oriz-read-guides-*`. Some areas contain several blog site packages under `site/<hub>/`; a checkout count is not a deployed hub count.
  Each area owns its `okf/`, build, content, and deploy configuration.
- `site/`: `/guides/` discovery, `/guides/study/`, `/guides/progress/`, and `/guides/rss.xml`; `/blog/` dated notes and `/blog/rss.xml` (Astro 7 static build, no base; assets in `/guides/_astro/`). Canonical notes live in `site/src/content/notes/*.md` (frontmatter: title, description, kind essay|take|note, published, optional updated, tags, draft).
- `site/scripts/`: guide and feed snapshot builders, redirect list builder, cross-hub checks, migration report, new-hub template.
- `site/data/guides.json` and `site/data/blog-feed.json`: committed guide snapshots. `site/vendor/`: `@chirag127/*` kit tarballs. These local outputs are not proof of publication; offline snapshot CI checks canonical Markdown and fails when required source roots are missing.
- This repo is `subs/oriz-read-guides` in [oriz-read](../../../okf/index.md), within [oriz-site](../../../../../okf/index.md).
- Commands run in `site/`: `pnpm install`, `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm feed`, `pnpm guides`, `pnpm check:hubs`, `pnpm redirects`, and `pnpm preview`.

## Child bundles

- [Investing and tax](../subs/oriz-read-guides-invest/okf/index.md)
- [Banking](../subs/oriz-read-guides-banking/okf/index.md)
- [Careers and business](../subs/oriz-read-guides-careers/okf/index.md)
- [Technology and AI](../subs/oriz-read-guides-tech/okf/index.md)
- [Government](../subs/oriz-read-guides-gov/okf/index.md)
- [Health and family](../subs/oriz-read-guides-health/okf/index.md)
- [Home, food, and style](../subs/oriz-read-guides-home/okf/index.md)
- [Travel and leisure](../subs/oriz-read-guides-travel/okf/index.md)
- [Learning](../subs/oriz-read-guides-learn/okf/index.md)
- [Livestock](../subs/oriz-read-guides-livestock/okf/index.md)

## Rules

- Bump a hub pointer here only after the hub commit is pushed.
- Commit identity: `76880977+chirag127@users.noreply.github.com`.
- Follow the current [family decisions](../../../../../okf/decisions.md) on portable servers and free-tier budgets. Earlier no-server rules are historical.

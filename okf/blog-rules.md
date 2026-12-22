---
type: Policy
title: "Blog rules"
description: "Rules every post in the 16 hubs follows - frontmatter, links, YMYL sourcing, hub boundaries and old-content migration."
tags: [blog, rules, ymyl, frontmatter]
generated: { by: "omp/gemini-4-carbon", at: "2026-12-22T20:00:00Z" }
sources:
  - id: r20
    resource: "Historical repository source oriz-research/2026-12-10/ws-93-decisions-round20.md"
    title: Grill round 20 answers (sections C and D)
  - id: r21
    resource: "Historical repository source oriz-research/2026-12-10/ws-93-decisions-round21.md"
    title: Grill round 21 answers (Features and Blog sections)
---

# Blog rules

## Files and frontmatter

- One post is `hubs/oriz-blog-<hub>/content/<category>/<subcategory>/<slug>.mdx`. The folder must match the
  frontmatter `category`, `subcategory` and `slug`.
- Required frontmatter: `title`, `description`, `slug`, `hub`, `category`, `subcategory`, `tags`, `type`
  (`pillar` or `supporting`), `tldr`, `author`, `published`, `updated`, `lastChecked` (all `YYYY-MM-DD`),
  `ymyl`, `sensitive` and `sources` (a list of URLs). Each hub's `lib/schema.ts` enforces it at build time;
  `pnpm check:hubs` checks the same contract across all hubs.
- A slug is unique inside a hub. The same slug in two hubs is a warning: pick one owner per topic.

## Links

- A link to a post in the same hub may be flat (`/blog/<slug>/` or `/<slug>/`); the hub rewrites it to its base path.
- A link to another hub must be full: `/blog/<hub>/<slug>/`. A flat link to another hub's post is a 404 on
  oriz.in (`/blog/<slug>/` has no page), so `pnpm check:hubs` reports it as an error.
- Tools: `<ToolLink app="<app>" tool="<tool>" />`. `check:hubs` compares the pair with the app routes in
  `apps/oriz-<app>/app/` in oriz-apps (`../apps/apps/` from this repo inside oriz-root) (and the money tool list). Missing tools are warnings until the app ships them.

## YMYL and sourcing[^r20]

- YMYL hubs: invest, tax, banking, gov, health. Every post there cites primary sources, shows a last-checked
  date, names the author and carries a "general information, not advice" note.
- Facts cite an official source. Unknown values stay unknown; never guess a number.
- Ads are off on posts with `sensitive: true`[^r21]. The blog has no runtime AI: TL;DR, related posts and
  glossary are built at build time.

## Hub boundaries[^r20]

- Tax owns all tax rules; other hubs link to it. Business owns seller GST. Invest has crypto education only;
  VDA tax lives in Tax. Property tax is split between Tax (tax maths) and Home (the transaction).
- Banking owns bank FD and RD; Invest owns PPF, SCSS, NSC and post office schemes.
- AI owns coding agents and MCP; Tech owns general developer skills.
- Health owns sports performance (no fan content). Learn covers evergreen exams only. Study abroad lives in
  Gov with country tags. Food is technique-first.

## Old content[^r21]

- Rewrite and merge old posts into the new subcategories. Delete a source only after it is migrated.
- Each hub records every old item in `migration.json` (`old_path`, `old_url_guess`, `new_slug`, `status`).
  When the target post is in another hub, the item names it with `hub` or `owner_hub`.
- `pnpm redirects` turns those items into the Bulk Redirect list (see `serving.md`).

[^r20]: Grill round 20 answers, sections C and D.
[^r21]: Grill round 21 answers, Features and Blog sections.

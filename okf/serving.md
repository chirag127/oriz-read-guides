---
type: Architecture
title: "Reading sources, output and serving boundaries"
description: "How the shared reading site builds guides and dated blogs, and which serving and redirect decisions await the deployment owner."
tags: [blog, hosting, rss, redirects, cloudflare]
status: draft
sources:
  - id: readme
    resource: "Repository README.md, Serving and route changes"
    title: Local staging ownership and publication boundary
  - id: astro
    resource: "Repository site/astro.config.mjs"
    title: Shared static output configuration
  - id: snapshots
    resource: "Repository site/scripts/build-feed.ts, site/scripts/build-guides.ts, site/scripts/lib/feed-builder.ts and site/scripts/lib/hub-files.ts"
    title: Canonical Markdown snapshot selection
  - id: routes
    resource: "Repository site/src/pages/guides/, site/src/pages/blog/ and site/src/lib/notes.ts"
    title: Current guide and dated-blog source routes
  - id: snapshot-ci
    resource: "Repository .github/workflows/ci.yml"
    title: Offline snapshot comparison job
  - id: redirects
    resource: "Repository site/scripts/build-redirects.ts and site/scripts/lib/redirects.ts"
    title: Existing Bulk Redirect list preparation
  - id: cutover-20261231
    resource: "Reading overhaul assignment and deployment-owner coordination relayed by Main on 2026-12-31"
    title: Reading route contract, exact redirects and Tax hold
  - id: proposed-redirects
    resource: "Local coordination artifact local://reading-umbrella-redirects.json, supplied on 2026-12-31"
    title: Proposed exact reading umbrella redirect mappings
  - id: historical-serving
    resource: "This concept before the 2026-12-31 update, generated 2026-12-22"
    title: Preserved historical serving account and 2026-12-11 observations
generated: { by: "omp/sap-aic/gpt-6-astra", at: "2026-12-31T08:04:33Z" }
---

# Reading sources, output and serving boundaries

This note describes local source and output contracts, not a live deployment audit. The reading overhaul assigns guide discovery, study, progress and guide RSS to `/guides/`; dated notes and their RSS to `/blog/`; the reading umbrella to `/read/`; and the Invest P2P series to `/guides/invest/p2p/`. Integration and publication remain pending with the deployment owner.[^cutover-20261231]

## Current sources and static output

- `site/` builds static output into `site/out/`, with no Astro base, directory-format pages and assets under `/guides/_astro/`. The old root-copy/no-Worker comments in `astro.config.mjs` are historical prose, not evidence of current routing.[^astro]
- Current page sources provide `/guides/`, `/guides/areas/<area>/`, `/guides/study/<hub>/<slug>/`, `/guides/progress/` and `/guides/rss.xml`. Dated notes use `/blog/`, `/blog/<slug>/` and `/blog/rss.xml`; their source directory remains `site/src/content/notes/`. A source-directory name does not establish a `/notes/` serving route.[^routes][^readme]
- `pnpm feed` writes `site/data/blog-feed.json`, whose retained filename now supplies guide discovery and guide RSS. `pnpm guides` writes study data to `site/data/guides.json` independently of that stored feed. Both select canonical Markdown from the area checkouts, exclude drafts and explicit `contentKind: blog`, and treat an absent `contentKind` as the legacy-guide convention, not an inference from title or date.[^snapshots]
- Default snapshot generation filters canonical article URLs against each hub's live sitemap. `--offline` reads only local content and does not establish publication; `--check` compares without writing. Required roots are read before selection/output, and missing site/content roots fail rather than silently produce partial snapshots.[^snapshots]
- CI's snapshot job initializes submodules and runs `pnpm feed --offline --check` and `pnpm guides --offline --check`. These are canonical-Markdown consistency checks, not proof of publication or deployed destinations. This note records the configured checks, not a successful run.[^snapshot-ci][^snapshots]

## Deployment-owner boundary

The root umbrella's `scripts/sites.mjs` is the local staging registry; the shared site and individual hub packages have separate build entries. Root agent97244 exclusively owns staging, configuration and deployment for this coordinated cutover. Source edits, generated snapshots and local output do not update root routing, claim a Worker/custom domain, establish which 404 serves missing paths, or authorize deployment. Coordinate the ownership manifest, routes and redirects before integration; publishing requires separate authorization.[^readme][^cutover-20261231]

## Exact legacy redirects pending cutover

The proposed umbrella redirect manifest specifies 301 responses, exact sources only and retained query strings. The mappings below describe enumerated existing paths, not pattern rules or deployed redirects:[^proposed-redirects][^cutover-20261231]

| Legacy source | Proposed destination |
| --- | --- |
| `/notes/` | `/blog/` |
| `/notes/rss.xml` | `/blog/rss.xml` |
| `/notes/why-i-keep-a-notes-page/` | `/blog/why-i-keep-a-notes-page/` |
| `/notes/read-the-source-before-the-headline/` | `/blog/read-the-source-before-the-headline/` |
| `/notes/one-checklist-beats-ten-tabs/` | `/blog/one-checklist-beats-ten-tabs/` |
| Each existing `/blog/areas/<area>/` | Its matching `/guides/areas/<area>/` |
| Each existing `/blog/study/<hub>/<slug>/` | Its matching `/guides/study/<hub>/<slug>/` |
| `/blog/progress/` | `/guides/progress/` |

Slashless counterparts must also be exact entries where listed by the coordinated manifest. Do not install a blanket `/blog/*` or `/notes/*` rule: `/blog/` now has its own dated-content contract, and other hub routes are not implicitly migrated. Guide canonicals, including Invest P2P, must agree with the owning source and root route table before cutover.[^cutover-20261231]

### Cross-owner Tax hold

`/blog/p2p-lending-india/part-5-tax-implications` and its trailing-slash variant have conflicting claims: Invest proposes `https://oriz.in/guides/invest/p2p/p2p-lending-india-rbi-rules/`, while Tax claims `https://oriz.in/blog/tax/p2p-lending-interest-tax/`. Root owner97244 instructed retention of the existing Tax destination and a hold on the conflicting Invest replacement pending root reconciliation. This note does not choose a new target or attest a deployed change; iteration order must not resolve the conflict.[^cutover-20261231]

### Bulk Redirect preparation

`pnpm redirects` prepares the existing `oriz_blog_migration` list from migrated/merged items with old URLs. It emits slash and slashless exact 301 sources with queries retained, normalizes in-zone old hosts and excludes off-zone URLs. Cross-owner items can name their target hub. A conflicting path retains the live list's pick only if that pick is still a claim; otherwise the conflict blocks `--apply`. Default operation reads the live list, compares it and checks targets without uploading. Authorized `--apply` replaces items only after conflict and target checks; it does not create, rename or delete a list. This preparation mechanism does not remove the explicit Tax integration hold above.[^redirects][^cutover-20261231]

## Historical evidence — recorded 2026-12-22

The following account is preserved from the former note, including its 2026-12-11 observations. It describes the historical `oriz-in` layout, not the current deployment, current note routes or current snapshot semantics.[^historical-serving]

### Historical no-new-Worker account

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

### Historical post snapshot

- `data/blog-feed.json` lists every post (hub, slug, title, description, category, type, dates) that is in
  its hub's live sitemap (`https://oriz.in/blog/<hub>/sitemap.xml`). Drafts and posts not yet deployed stay out.
- `pnpm feed` rebuilds it from the hub checkouts; commit the result. `pnpm feed --check` fails when it is stale.
- The `/blog/` page counts real posts from it (843 on 2026-12-11; the old page said 525) and features each
  hub's newest pillar. oriz-in's home page reads the same file for its counts.
- `/blog/rss.xml` is RSS 2.0 with the newest 100 posts. Posts with the same date take turns by hub.

### Historical redirect list for old URLs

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

## Provenance and review

This update is unverified and remains draft because serving integration and the cross-owner hold are outstanding. No checks, build, deployment, network audit or human attestation was performed for this documentation update.

[^readme]: Repository `README.md`, layout and serving/route-change sections.
[^astro]: `site/astro.config.mjs`, static output, output directory, trailing-slash and asset settings.
[^snapshots]: `site/scripts/build-feed.ts`, `site/scripts/build-guides.ts`, `site/scripts/lib/feed-builder.ts` and `site/scripts/lib/hub-files.ts`.
[^routes]: `site/src/pages/guides/`, `site/src/pages/blog/` and `site/src/lib/notes.ts`; the latter declares `/blog/` and `/blog/rss.xml`.
[^snapshot-ci]: `.github/workflows/ci.yml`, the offline `snapshots` job.
[^redirects]: `site/scripts/build-redirects.ts` and `site/scripts/lib/redirects.ts`.
[^cutover-20261231]: Reading overhaul assignment and Main's 2026-12-31 relay of root owner97244's route, integration and Tax-hold instructions; coordination evidence, not a deployment receipt.
[^proposed-redirects]: `local://reading-umbrella-redirects.json`, session-local proposal supplied during 2026-12-31 coordination; not a published manifest or deployment receipt.
[^historical-serving]: Previous body of this concept, generated 2026-12-22, retained above as dated history; historical counts and live-route assertions were not rechecked.

---
type: Policy
title: "Blog rules"
description: "Rules every post in the 16 hubs follows - frontmatter, links, YMYL sourcing, hub boundaries and old-content migration."
tags: [blog, rules, ymyl, frontmatter]
generated: { by: "omp/sap-aic/gpt-6.1-terra", at: "2026-12-31T07:24:01Z" }
sources:
  - id: r20
    resource: "Historical repository source oriz-research/2026-12-10/ws-93-decisions-round20.md"
    title: Grill round 20 answers (sections C and D)
  - id: r21
    resource: "Historical repository source oriz-research/2026-12-10/ws-93-decisions-round21.md"
    title: Grill round 21 answers (Features and Blog sections)
  - id: reading-contract
    resource: "Owner-requested reading integration guidance on December 31 2026"
    title: Guides and blogs, authored series, and research evidence requirements
  - id: local-authoring
    resource: "Local site/scripts/md/oriz-md.mjs and site/scripts/lib/hub-checks.ts"
    title: Markdown conversion and cross-hub frontmatter checks
---

# Blog rules

## Files and frontmatter

- Author canonical GitHub-readable Markdown at `content/<category>/<subcategory>/<slug>.md` in the owning hub's site package under `subs/oriz-read-guides-<area>/site/`. Some areas have several packages under `site/<hub>/`. The folder must match frontmatter `category`, `subcategory` and `slug`. The hub's `oriz-md.mjs` generates ignored MDX for rendering; edit the Markdown, not its generated twin.[^local-authoring]
- The cross-hub checker requires `title`, `description`, `slug`, `hub`, `category`, `subcategory`, `tags`, `type` (`pillar` or `supporting`), `tldr`, `author`, `published`, `updated`, `lastChecked`, `ymyl`, `sensitive` and `sources` (a list of URLs). The three date fields use `YYYY-MM-DD`. Run `pnpm check:hubs` from `site/`; its presence and format checks do not prove the underlying facts or dates were verified.[^local-authoring]
- A slug is unique inside a hub. The same slug in two hubs is a warning: pick one owner per topic.

## Guides, blogs and series

Guides are durable explanations that can be corrected and updated as evidence changes; blogs are dated posts tied to events, news or a point in time. Classification is editorial, not an inference from a title or slug. A series is optional and explicitly authored; its ordered references can include guides and blogs. Every article must make sense independently, without requiring readers to start or complete a series.[^reading-contract]

## Links

Use the owning site's supported Markdown links and route mapping. Cross-hub links need the actual destination, not a flat slug assumed to belong to another hub. Route ownership, canonicals and redirects for the reading cutover remain subject to coordinated integration; this note does not assert deployed destinations.[^reading-contract] `pnpm check:hubs` checks links, but its result is not deployment evidence.

Tool references in authored Markdown use the `oriz-md` tool annotation; the converter generates `ToolLink` components. The cross-hub checker reports unresolved tool targets as warnings.[^local-authoring]

## YMYL and sourcing[^r20]

- YMYL hubs: invest, tax, banking, gov, health. Each post needs primary sources, a real last-checked date, a named author and a "general information, not advice" note.
- Use Sonar for focused fact-finding, Sonar Pro for detailed comparisons and Sonar Deep Research for broad research. Check consequential claims against the underlying primary sources, not just a generated answer. Record research explicitly: query and tier, sources examined, actual check dates, findings, and unresolved gaps. A timeout or inaccessible source is a gap, not confirmation; do not invent a checked date, author, value or source to satisfy frontmatter. If verification is missing, leave the content unverified and resolve the gap before publication.[^reading-contract]
- Ads are off on posts with `sensitive: true`[^r21]. The blog has no runtime AI: TL;DR, related posts and glossary are built at build time.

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
- `pnpm redirects` prepares the Bulk Redirect list; applying it requires separate authorization. Historical serving details in [serving](serving.md) are not current deployment evidence.

[^r20]: Grill round 20 answers, sections C and D.
[^r21]: Grill round 21 answers, Features and Blog sections.
[^reading-contract]: Owner-requested reading integration guidance, December 31, 2026; the route cutover is not established as deployed.
[^local-authoring]: Local `site/scripts/md/oriz-md.mjs` and `site/scripts/lib/hub-checks.ts`.

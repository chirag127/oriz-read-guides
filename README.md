# oriz-read-guides

The Oriz reading umbrella contains area repositories and a shared Astro site for guide, blog and notes discovery. Guides are durable explanations that can be revised as evidence changes; blogs are dated posts tied to a particular event or time. An explicitly authored series may order guides and blogs, but each article should stand on its own.

This repository is a submodule of `chirag127/oriz-read`, within `chirag127/oriz-site`.

## Layout

| Path | What it is |
| --- | --- |
| `subs/oriz-read-guides-*/` | Ten area repositories; some contain multiple hub packages under `site/<hub>/`. Each area owns its content and build. |
| `site/` | Shared Astro site, scripts, tests, dependencies and vendored packages. |
| `site/content/notes/` | Authored Markdown for notes. |
| `site/data/blog-feed.json` | Committed post snapshot used by the shared site. |
| `site/data/guides.json` | Committed study-data snapshot. |
| `site/scripts/md/` | Markdown conversion and migration tooling. |
| `okf/` | Repository knowledge, including [blog rules](okf/blog-rules.md), taxonomy and the historical pillar plan. |

Canonical hub articles are Markdown in the owning package's `content/<category>/<subcategory>/<slug>.md`. The hub's `oriz-md.mjs` generates ignored MDX for rendering; edit the Markdown, not its generated twin. See [blog rules](okf/blog-rules.md) for frontmatter, sources and research records.

## Clone and install

```sh
git clone --recurse-submodules https://github.com/chirag127/oriz-read-guides.git
cd oriz-read-guides/site
pnpm install --frozen-lockfile
```

Initialize an individual area from the repository root with `git submodule update --init subs/oriz-read-guides-<area>`. Feed, guide, cross-hub and migration scripts need the relevant area checkouts.

## Scripts

Run these commands in `site/`:

| Command | What it does |
| --- | --- |
| `pnpm typecheck`, `pnpm lint`, `pnpm test` | Astro/TypeScript checks, Biome, Vitest. |
| `pnpm build` | Builds the shared static site into `out/`. |
| `pnpm feed` | Rebuilds the blog snapshot from hub content, filtering against live sitemaps. `--offline` skips the live check; `--check` compares without writing. |
| `pnpm guides` | Builds study data from posts in the current blog snapshot; `--check` compares without writing. This is the current implementation, not the planned reading cutover. |
| `pnpm check:hubs` | Checks frontmatter, placement, taxonomy, slugs and links; `--strict` also fails on warnings. |
| `pnpm migration:report` | Reports migration status and missing targets; `--json` emits rows. |
| `pnpm redirects` | Prepares the existing Cloudflare Bulk Redirect list; the default dry run reads the live list and checks targets. `--apply` replaces list items and requires separate authorization. |
| `pnpm new-hub <slug>` | Previews a single-site area template; `--apply` writes a local folder, not a repository or deployment. |

## Serving and route changes

The root umbrella's `scripts/sites.mjs` is the local staging registry; the shared site builds static output and individual hub packages have separate entries. The older [serving note](okf/serving.md) describes a historical `oriz-in` layout and is not evidence of current deployment. For the planned reading cutover, current registry and staging changes are reserved to owner97244. Coordinate the ownership manifest, route and redirect changes before integration; local builds or documentation do not establish canonical destinations, deployed redirects or live publication.

Publishing and deployment require separate authorization. Follow the family [decisions](../../../../okf/decisions.md) for hosting and free-tier policy; do not infer live quota or route state from this checkout.

## License

MIT

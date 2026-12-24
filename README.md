# oriz-guides

Umbrella repository for the 16 Oriz blog hubs (`oriz.in/blog/`) and everything they share:
the `/blog/` index page, `/blog/rss.xml`, the redirect list builder for old URLs, cross-hub checks,
the migration report, the taxonomy and blog rules, and the new-hub template.

It is the `guides/` submodule of the top umbrella `chirag127/oriz-root`.

## Layout

| Path | What it is |
| --- | --- |
| `hubs/oriz-blog-<slug>/` | One blog hub (Git submodule). The folder name is the repository name. |
| `site/` | The `/blog/` index page, `/blog/rss.xml`, and the `/notes/` blog with `/notes/rss.xml` (Astro 7 static build, no base). Notes are Markdown files in `site/content/notes/`. |
| `data/blog-feed.json` | Committed snapshot of every live post, used by `site/` and by oriz-in's home page. |
| `scripts/` | Feed, redirects, cross-hub checks, migration report, new-hub template (see below). |
| `tests/` | Vitest unit tests. They mock `fetch` and never call Cloudflare. |
| `okf/` | Knowledge notes: serving, blog rules, taxonomy, pillar plan (OKF v0.3). |
| `vendor/` | `@chirag127/*` kit tarballs (layout, seo, consent), same versions as oriz-in. |

Hubs: `oriz-blog-ai`, `oriz-blog-banking`, `oriz-blog-business`, `oriz-blog-careers`,
`oriz-blog-family`, `oriz-blog-food`, `oriz-blog-gov`, `oriz-blog-health`,
`oriz-blog-home`, `oriz-blog-invest`, `oriz-blog-learn`, `oriz-blog-leisure`,
`oriz-blog-style`, `oriz-blog-tax`, `oriz-blog-tech`, `oriz-blog-travel`.
Each hub has its own `AGENTS.md`, `okf/`, build and deploy.

## Clone and install

```sh
git clone --recurse-submodules https://github.com/chirag127/oriz-guides.git
cd oriz-guides
pnpm install --frozen-lockfile
```

To fetch one hub only: `git submodule update --init hubs/oriz-blog-tech`.
The site build and the tests do not need the hubs; the feed, checks and reports do.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm typecheck`, `pnpm lint`, `pnpm test` | Strict TypeScript, Biome, Vitest. |
| `pnpm build` | Builds `site/out/` (`blog/`, `notes/`, `guides/_astro/`). |
| `pnpm feed` | Rewrites `data/blog-feed.json` from the hub checkouts, keeping only posts in each hub's live sitemap. `--offline` skips the sitemap check, `--check` fails when the snapshot is stale. |
| `pnpm redirects` | Rebuilds the Cloudflare Bulk Redirect list `oriz_blog_migration` from `hubs/*/migration.json`. Dry run with a diff and a 200 check on every target by default; `--apply` uploads. Works on the existing list only. Needs `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (or `ORIZ_ENV_FILE` pointing at a `KEY=value` file). |
| `pnpm check:hubs` | Cross-hub checks: frontmatter, folder placement, taxonomy, duplicate slugs, links between hubs (errors), cross-hub slugs and ToolLink targets (warnings). ToolLinks are checked against `../apps/apps/oriz-*/app/` (the `apps/` submodule next to `guides/` in oriz-root) (or `ORIZ_APPS_DIR`). `--strict` fails on warnings. |
| `pnpm migration:report` | Counts per hub by status and old URL kind, and lists migrated or merged items whose target post is missing. `--json` for raw rows. |
| `pnpm new-hub <slug>` | Dry run of a new hub folder copied from `oriz-blog-tech` (`--from <hub>`) without posts or migration state. `--apply` writes it. |

## How /blog/ is served

There is no Worker or route for this site. The zone routes only `oriz.in/blog/<hub>` and
`oriz.in/blog/<hub>/*` to the hub Workers, so `/blog/` and `/blog/rss.xml` fall through to the
`oriz-in` Worker. oriz-in's build (`scripts/blog.ts`) runs `pnpm build` here and copies `site/out/`
into its `out/blog/`. Locally it uses its `guides/` submodule; in CI it checks out this public repo without
submodules and builds from the committed snapshot. Details: `okf/serving.md`.

After hubs publish posts: run `pnpm feed`, commit `data/blog-feed.json`, push, then rebuild and deploy oriz-in.

## Add a hub

1. `pnpm new-hub <slug>` to review, then `pnpm new-hub <slug> --apply`.
2. Edit the new hub's `lib/taxonomy.ts`, `lib/site.ts`, `AGENTS.md` and `okf/index.md` for its topic.
3. Create `chirag127/oriz-blog-<slug>`, push the folder from inside it, then replace the folder with
   `git submodule add https://github.com/chirag127/oriz-blog-<slug>.git hubs/oriz-blog-<slug>`.
4. Add the hub to `site/lib/hubs.ts` here and to `HUBS` in oriz-in `lib/site.ts`.
5. The hub needs its own assets-only Worker and the routes `oriz.in/blog/<slug>` and `/blog/<slug>/*`.
   That adds a Worker, so it needs the owner's approval under the free tier rule below.

## Update a hub pointer

Commit and push inside the hub first. Then here:

```sh
git add hubs/oriz-blog-<slug>
git commit -m "chore(hubs): bump oriz-blog-<slug>"
```

## Free tier rule

Nothing here may use up a free-tier limit: no new Cloudflare Workers, routes or cron jobs, and no
service that can bill. CI runs only on push and pull request.

## License

MIT

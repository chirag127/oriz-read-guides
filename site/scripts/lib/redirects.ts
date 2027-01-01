// Builds the Cloudflare Bulk Redirect list for old blog URLs from the hubs' migration.json files.
//
// Method (round 22, kept in round 23):
// - Every item with status `migrated` or `merged` and an old URL is included.
// - Each old path is listed with and without the trailing slash, as a 301 that keeps the query string.
// - `blog.oriz.in/...` old URLs map from `oriz.in/...` with the same path, because the blog host rule already
//   sends blog.oriz.in to oriz.in with the path kept. Bare paths (`/x/y/`) are oriz.in paths.
// - Hosts outside the oriz.in zone (chirag127.github.io) cannot be redirected from this list, so they are left out.
// - A path claimed by two or more hubs keeps the target the live list already has when that target is still one
//   of the claimed targets. Any other conflict is unresolved and blocks --apply.
// - An item may name the hub that owns its new_slug (`hub` or `owner_hub`); the target uses that hub.
import { absoluteUrl, postHref, SLUG_PATTERN } from '../../src/lib/hubs.ts';
import { type MigrationItem, targetHub } from './hub-files.ts';

export const LIST_NAME = 'oriz_blog_migration';
export const ZONE_HOSTS: ReadonlySet<string> = new Set(['oriz.in', 'www.oriz.in', 'blog.oriz.in']);
const DONE = new Set(['migrated', 'merged']);

export type OldUrl =
  | { readonly kind: 'path'; readonly path: string }
  | { readonly kind: 'none' | 'off-zone' | 'invalid' | 'root'; readonly host?: string };

/** The old path without a trailing slash (`/a/b`), or why the URL cannot be redirected. */
export function parseOldUrl(guess: string | null | undefined): OldUrl {
  const raw = (guess ?? '').trim();
  if (!raw) return { kind: 'none' };
  let pathname: string;
  if (raw.startsWith('/')) {
    pathname = raw;
  } else {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      return { kind: 'invalid' };
    }
    if (!ZONE_HOSTS.has(url.hostname)) return { kind: 'off-zone', host: url.hostname };
    pathname = url.pathname;
  }
  const path = (pathname.split(/[?#]/, 1)[0] ?? '').replace(/\/+$/, '');
  if (!path) return { kind: 'root' };
  if (/\s/.test(path) || path.startsWith('//')) return { kind: 'invalid' };
  return { kind: 'path', path };
}

export interface Claim {
  readonly hub: string;
  readonly target: string;
}

export interface ClaimSet {
  /** Old path (no trailing slash) to every hub target that claims it, deduplicated. */
  readonly claims: Map<string, Claim[]>;
  readonly counts: {
    included: number;
    noUrl: number;
    offZone: number;
    invalid: number;
    notDone: number;
  };
  readonly offZoneHosts: Map<string, number>;
}

export function collectClaims(
  hubs: readonly { hub: string; items: readonly MigrationItem[] }[],
  canonicalPaths: ReadonlyMap<string, string> = new Map(),
): ClaimSet {
  const claims = new Map<string, Claim[]>();
  const counts = { included: 0, noUrl: 0, offZone: 0, invalid: 0, notDone: 0 };
  const offZoneHosts = new Map<string, number>();
  for (const { hub, items } of hubs) {
    for (const item of items) {
      if (!DONE.has(item.status ?? '')) {
        counts.notDone += 1;
        continue;
      }
      const old = parseOldUrl(item.old_url_guess);
      if (old.kind === 'none') {
        counts.noUrl += 1;
        continue;
      }
      if (old.kind === 'off-zone') {
        counts.offZone += 1;
        offZoneHosts.set(old.host ?? '', (offZoneHosts.get(old.host ?? '') ?? 0) + 1);
        continue;
      }
      const slug = item.new_slug ?? '';
      if (old.kind !== 'path' || !SLUG_PATTERN.test(slug)) {
        counts.invalid += 1;
        continue;
      }
      counts.included += 1;
      const owner = targetHub(item, hub);
      const target = absoluteUrl(postHref(owner, slug, canonicalPaths.get(`${owner}/${slug}`)));
      const list = claims.get(old.path) ?? [];
      if (!list.some((c) => c.target === target)) list.push({ hub, target });
      claims.set(old.path, list);
    }
  }
  return { claims, counts, offZoneHosts };
}

export interface RedirectItem {
  readonly redirect: {
    readonly source_url: string;
    readonly target_url: string;
    readonly status_code: number;
    readonly preserve_query_string: boolean;
  };
}

export interface Resolution {
  /** Old path to its chosen target. */
  readonly targets: Map<string, string>;
  /** Paths claimed by several hubs whose pick came from the live list. */
  readonly keptPicks: string[];
  readonly unresolved: { path: string; targets: string[] }[];
}

/** `oriz.in/a/b` (the list stores sources without a scheme). */
export function sourceUrl(path: string, slash: boolean): string {
  return `oriz.in${path}${slash ? '/' : ''}`;
}

/** Picks one target per old path. `current` maps a source URL (either form) to the live list's target. */
export function resolveClaims(
  claims: ReadonlyMap<string, Claim[]>,
  current: ReadonlyMap<string, string>,
): Resolution {
  const targets = new Map<string, string>();
  const keptPicks: string[] = [];
  const unresolved: { path: string; targets: string[] }[] = [];
  for (const [path, list] of [...claims].sort(([a], [b]) => a.localeCompare(b))) {
    const options = list.map((c) => c.target);
    if (options.length === 1) {
      targets.set(path, options[0] as string);
      continue;
    }
    const live = current.get(sourceUrl(path, false)) ?? current.get(sourceUrl(path, true));
    if (live && options.includes(live)) {
      targets.set(path, live);
      keptPicks.push(path);
    } else {
      unresolved.push({ path, targets: options.sort() });
    }
  }
  return { targets, keptPicks, unresolved };
}

export function toItems(targets: ReadonlyMap<string, string>): RedirectItem[] {
  return [...targets]
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([path, target]) =>
      [false, true].map((slash) => ({
        redirect: {
          source_url: sourceUrl(path, slash),
          target_url: target,
          status_code: 301,
          preserve_query_string: true,
        },
      })),
    );
}

export interface ListDiff {
  readonly added: string[];
  readonly removed: string[];
  readonly changed: { source: string; from: string; to: string }[];
  readonly unchanged: number;
}

/** Compares wanted items against the live list by source URL (target, code and query flag must all match). */
export function diffItems(wanted: readonly RedirectItem[], live: readonly RedirectItem[]): ListDiff {
  const key = (i: RedirectItem) =>
    `${i.redirect.target_url} ${i.redirect.status_code} ${i.redirect.preserve_query_string}`;
  const liveMap = new Map(live.map((i) => [i.redirect.source_url, i]));
  const wantedMap = new Map(wanted.map((i) => [i.redirect.source_url, i]));
  const added: string[] = [];
  const changed: { source: string; from: string; to: string }[] = [];
  let unchanged = 0;
  for (const [source, item] of wantedMap) {
    const old = liveMap.get(source);
    if (!old) added.push(source);
    else if (key(old) !== key(item)) changed.push({ source, from: key(old), to: key(item) });
    else unchanged += 1;
  }
  const removed = [...liveMap.keys()].filter((source) => !wantedMap.has(source));
  return { added: added.sort(), removed: removed.sort(), changed, unchanged };
}

/** Source URL to target URL for a live list. */
export function targetMap(items: readonly RedirectItem[]): Map<string, string> {
  return new Map(items.map((i) => [i.redirect.source_url, i.redirect.target_url]));
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** Returns the targets that do not answer 200 (redirects are not followed). */
export async function checkTargets(
  targets: readonly string[],
  fetchImpl: FetchLike = fetch,
  concurrency = 8,
): Promise<{ url: string; status: number | string }[]> {
  const queue = [...new Set(targets)].sort();
  const failed: { url: string; status: number | string }[] = [];
  const worker = async (): Promise<void> => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      try {
        const response = await fetchImpl(url, { redirect: 'manual', signal: AbortSignal.timeout(30_000) });
        if (response.status !== 200) failed.push({ url, status: response.status });
      } catch (error) {
        failed.push({ url, status: error instanceof Error ? error.message : String(error) });
      }
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  return failed.sort((a, b) => a.url.localeCompare(b.url));
}

// Reads canonical Markdown, migration lists and taxonomies from the split guide checkouts.
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';

export const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---/;

export type Frontmatter = Record<string, unknown>;

/** The YAML frontmatter of a Markdown file, or null when it has none. Dates stay `YYYY-MM-DD` strings. */
export function readFrontmatter(source: string): Frontmatter | null {
  const match = FRONTMATTER.exec(source);
  if (!match) return null;
  const data: unknown = parse(match[1] ?? '');
  return data && typeof data === 'object' && !Array.isArray(data) ? (data as Frontmatter) : null;
}

/** The text after the frontmatter. */
export function readBody(source: string): string {
  const match = FRONTMATTER.exec(source);
  return match ? source.slice(match[0].length) : source;
}

/** A frontmatter value as text. YAML timestamps are turned back into `YYYY-MM-DD`. */
export function text(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

const AREA_BY_HUB: Readonly<Record<string, string>> = {
  tax: 'invest', business: 'careers', ai: 'tech', family: 'health',
  food: 'home', style: 'home', leisure: 'travel',
};
const SPLIT_AREAS: Readonly<Record<string, true>> = {
  invest: true, careers: true, tech: true, health: true, home: true, travel: true,
};

/** Repository root; several hubs share one area checkout. */
export function hubDir(root: string, hub: string): string {
  return join(root, '..', 'subs', `oriz-read-guides-${AREA_BY_HUB[hub] ?? hub}`);
}

/** Site package root, distinct from its containing area repository. */
export function hubSiteDir(root: string, hub: string): string {
  const area = AREA_BY_HUB[hub] ?? hub;
  return SPLIT_AREAS[area] ? join(hubDir(root, hub), 'site', hub) : join(hubDir(root, hub), 'site');
}

function requireSite(root: string, hub: string): string {
  const repo = hubDir(root, hub);
  const site = join(repo, 'site');
  const packageDir = hubSiteDir(root, hub);
  for (const dir of [repo, site, ...(packageDir === site ? [] : [packageDir])]) {
    if (!existsSync(dir) || !lstatSync(dir).isDirectory()) {
      throw new Error(`Missing hub checkout or site directory ${dir}. Run from the guides repository: git submodule update --init subs/${repo.split(sep).pop()}`);
    }
  }
  return packageDir;
}

export function listFiles(dir: string, extension: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) return listFiles(full, extension);
      return entry.isFile() && entry.name.endsWith(extension) ? [full] : [];
    })
    .sort();
}

export interface PostFile {
  readonly hub: string;
  /** Path inside the hub's content/ folder, with forward slashes. */
  readonly rel: string;
  readonly data: Frontmatter | null;
  readonly body: string;
}

function requireContent(root: string, hub: string): string {
  const content = join(requireSite(root, hub), 'content');
  if (!existsSync(content) || !lstatSync(content).isDirectory()) {
    throw new Error(`Missing required content directory ${content}`);
  }
  return content;
}

/** Every canonical Markdown post. Missing content is an error, not an empty hub. */
export function readHubPosts(root: string, hub: string): PostFile[] {
  const content = requireContent(root, hub);
  const seen = new Map<string, string>();
  return listFiles(content, '.md').filter((file) => file.split(sep).pop() !== 'README.md').map((file) => {
    const source = readFileSync(file, 'utf8');
    const rel = relative(content, file).split(sep).join('/');
    const data = readFrontmatter(source);
    const slug = text(data?.slug);
    if (slug) {
      const previous = seen.get(slug);
      if (previous) throw new Error(`Duplicate guide ID ${hub}/${slug}: ${previous} and ${rel}`);
      seen.set(slug, rel);
    }
    return { hub, rel, data, body: readBody(source) };
  });
}

export interface MigrationItem {
  readonly old_path?: string;
  readonly old_url_guess?: string | null;
  readonly new_slug?: string;
  readonly status?: string;
  /** Hub that owns new_slug when it is not the hub whose migration.json lists the item (invest uses `hub`, health `owner_hub`). */
  readonly hub?: string;
  readonly owner_hub?: string;
}

/** The hub whose post new_slug names: the item's own `hub` or `owner_hub`, else the listing hub. */
export function targetHub(item: MigrationItem, listingHub: string): string {
  return item.owner_hub || item.hub || listingHub;
}

/** migration.json is either `{ items: [...] }` or a bare array (careers). */
export function migrationItems(raw: unknown): MigrationItem[] {
  if (Array.isArray(raw)) return raw as MigrationItem[];
  if (raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items)) {
    return (raw as { items: MigrationItem[] }).items;
  }
  throw new Error('migration.json must be an array or an object with an items array');
}

export function readMigration(root: string, hub: string): MigrationItem[] {
  requireContent(root, hub);
  const file = join(hubSiteDir(root, hub), 'migration.json');
  if (!existsSync(file)) {
    // Livestock is a new area with no legacy migration list.
    if (hub === 'livestock') return [];
    throw new Error(`Missing required migration list ${file}`);
  }
  if (!lstatSync(file).isFile()) throw new Error(`Not a regular migration file: ${file}`);
  return migrationItems(JSON.parse(readFileSync(file, 'utf8')) as unknown);
}

/** Category slug to its subcategory slugs. */
export type Taxonomy = ReadonlyMap<string, ReadonlySet<string>>;

interface RawCategory {
  readonly slug?: string;
  readonly id?: string;
  readonly subcategories?: readonly (string | { readonly slug?: string; readonly id?: string })[];
}

/** Finds the exported category array in a taxonomy module (hubs name it differently and use slug or id). */
export function taxonomyFromModule(mod: Record<string, unknown>): Taxonomy | null {
  for (const value of Object.values(mod)) {
    if (!Array.isArray(value) || value.length === 0) continue;
    const first = value[0] as RawCategory | undefined;
    if (!first || !Array.isArray(first.subcategories)) continue;
    const map = new Map<string, Set<string>>();
    for (const category of value as RawCategory[]) {
      const slug = category.slug ?? category.id;
      if (!slug) continue;
      const subs = (category.subcategories ?? []).map((s) =>
        typeof s === 'string' ? s : (s.slug ?? s.id ?? ''),
      );
      map.set(slug, new Set(subs.filter(Boolean)));
    }
    return map;
  }
  return null;
}

/** Imports a site's taxonomy, which can live under src/lib or lib. */
export async function loadTaxonomy(root: string, hub: string): Promise<Taxonomy | null> {
  requireContent(root, hub);
  const site = hubSiteDir(root, hub);
  const file = [join(site, 'src', 'lib', 'taxonomy.ts'), join(site, 'lib', 'taxonomy.ts')].find(existsSync);
  if (!file) return null;
  if (!lstatSync(file).isFile()) throw new Error(`Not a regular taxonomy file: ${file}`);
  // The module belongs to the hub checkout selected at runtime.
  const mod = (await import(pathToFileURL(file).href)) as Record<string, unknown>;
  return taxonomyFromModule(mod);
}

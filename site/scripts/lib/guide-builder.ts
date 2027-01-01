// Builds the study data of one guide (summary, checklist, level, area) from its MDX post.
import { areaOfHub, LEVELS, levelOf, type Level } from '../../src/lib/areas.ts';
import type { GuideRecord } from '../../src/lib/guides.ts';
import { canonicalPostPath, postHref } from '../../src/lib/hubs.ts';
import type { PostFile } from './hub-files.ts';
import { text } from './hub-files.ts';

/** Markdown to plain text: links keep their label, emphasis, code marks and HTML tags go. */
export function stripMarkdown(value: string): string {
  return value
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[*_`]{1,3}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The text under a `## <heading>` line up to the next `## ` heading, or null. `pattern` matches the heading. */
export function section(body: string, pattern: RegExp): string | null {
  const lines = body.split(/\r?\n/);
  const start = lines.findIndex((line) => /^## /.test(line) && pattern.test(line.slice(3).trim()));
  if (start < 0) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^## /.test(line));
  return (end < 0 ? rest : rest.slice(0, end)).join('\n');
}

/** Top-level bullet or numbered items of a block, as plain text. */
export function listItems(block: string | null): string[] {
  if (!block) return [];
  const items: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    const m = /^(?:[-*]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.+)$/.exec(line);
    if (m) items.push(stripMarkdown(m[1] ?? ''));
    else if (/^\s{2,}\S/.test(line) && items.length > 0 && !/^\s*(?:[-*]|\d+[.)])\s/.test(line)) {
      items[items.length - 1] = `${items[items.length - 1]} ${stripMarkdown(line)}`;
    }
  }
  return items.filter((item) => item.length > 0);
}

export function sentences(value: string): string[] {
  return stripMarkdown(value)
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const MIN_FACT = 25;
const MAX_FACT = 240;

function usableFact(value: string): boolean {
  return value.length >= MIN_FACT && value.length <= MAX_FACT;
}

/** Plain paragraphs of a post (no headings, tables, lists, code fences or MDX tags), for the last-resort key points. */
export function proseOf(body: string): string {
  let fenced = false;
  const keep: string[] = [];
  for (const line of body.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const t = line.trim();
    if (!t || /^(#|\||<|\/>|[-*]\s|\d+[.)]\s|>|import\s|export\s)/.test(t)) continue;
    keep.push(t);
  }
  return keep.join(' ');
}

/** Key points: the "In short" bullets first, then sentences of the tldr, then of the description. */
export function keyPoints(body: string, tldr: string, description: string): string[] {
  const out: string[] = [];
  const add = (value: string) => {
    if (usableFact(value) && !out.includes(value)) out.push(value);
  };
  for (const item of listItems(section(body, /^(in short|key points|key takeaways|tl;dr|summary)$/i)))
    add(item);
  if (out.length < 5) for (const s of sentences(tldr)) add(s);
  if (out.length < 5) for (const s of sentences(description)) add(s);
  if (out.length < 5) for (const s of sentences(proseOf(body))) add(s);
  return out.slice(0, 6);
}

/** Checklist sections can contain lists or tables, including below nested headings. */
function checklistItems(body: string): string[] {
  const lines = body.split(/\r?\n/);
  const items: string[] = [];
  let level = 0;
  let fence: { marker: string; length: number } | null = null;
  let tableColumnCount = 0;
  let continuingListItem = false;

  const cells = (line: string): string[] => {
    const trimmed = line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '');
    return trimmed.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'));
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? '';
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      if (!fence) fence = { marker: marker[0] ?? '', length: marker.length };
      else if (marker[0] === fence.marker && marker.length >= fence.length && /^ {0,3}(?:`+|~+)\s*$/.test(line)) fence = null;
      tableColumnCount = 0;
      continuingListItem = false;
      continue;
    }
    if (fence) continue;
    const heading = /^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) {
      const depth = heading[1]?.length ?? 0;
      if (level && depth <= level) level = 0;
      if (!level && /checklist/i.test(heading[2] ?? '')) level = depth;
      tableColumnCount = 0;
      continuingListItem = false;
      continue;
    }
    if (!level) continue;

    const nextLine = lines[i + 1] ?? '';
    if (/(?<!\\)\|/.test(line) && /(?<!\\)\|/.test(nextLine) &&
        cells(nextLine).every((cell) => /^:?-{3,}:?$/.test(cell))) {
      const header = cells(line);
      const separator = cells(lines[i + 1] ?? '');
      tableColumnCount = header.length === separator.length && header.some((cell) =>
        /^(?:step|task|action(?: needed)?|check(?:s)?|key checks|what to check|item|document)$/i.test(stripMarkdown(cell)),
      ) ? header.length : 0;
      continuingListItem = false;
      i++;
      continue;
    }
    if (tableColumnCount && /(?<!\\)\|/.test(line)) {
      const row = cells(line);
      if (row.length === tableColumnCount) {
        const values = row.map(stripMarkdown).filter((cell) => cell && !/^\[[ xX]\]$/.test(cell));
        if (values.length) items.push(values.join(' — '));
      }
      continuingListItem = false;
      continue;
    }
    tableColumnCount = 0;
    const item = /^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.+)$/.exec(line);
    if (item) {
      const value = stripMarkdown(item[1] ?? '');
      if (value) items.push(value);
      continuingListItem = Boolean(value);
    } else if (continuingListItem && /^\s{2,}\S/.test(line) && !/^\s*(?:[-*+]|\d+[.)])\s/.test(line)) {
      items[items.length - 1] = `${items[items.length - 1]} ${stripMarkdown(line)}`;
    } else {
      continuingListItem = false;
    }
  }
  return items;
}

export function toGuide(post: PostFile, ymyl: boolean): GuideRecord {
  const where = `${post.hub}/${post.rel}`;
  const data = post.data;
  if (!data) throw new Error(`${where}: missing frontmatter`);
  const slug = text(data.slug);
  const type = text(data.type) === 'pillar' ? 'pillar' : 'supporting';
  const level = data.level;
  if (level !== undefined && (typeof level !== 'string' || !LEVELS.includes(level as Level))) {
    throw new Error(`${where}: invalid level`);
  }
  const words = post.body.split(/\s+/).filter(Boolean).length;
  const checklist = checklistItems(post.body);
  return {
    id: `${post.hub}/${slug}`,
    hub: post.hub,
    slug,
    canonicalPath: postHref(post.hub, slug, canonicalPostPath(post.hub, slug, text(data.category), text(data.subcategory))),
    title: text(data.title),
    area: areaOfHub(post.hub).slug,
    level: levelOf({ level: level as Level | undefined }),
    category: text(data.category),
    type,
    summary: keyPoints(post.body, text(data.tldr), text(data.description)),
    checklist,
    minutes: Math.max(1, Math.round(words / 220)),
    lastChecked: text(data.lastChecked),
    ymyl,
  };
}
export function buildGuidesFromDir(hub: string, files: Array<{ slug: string; metadata?: any }>): Guide[] {
  return files.map((f) => buildGuide(hub, f.slug, f.metadata))
}
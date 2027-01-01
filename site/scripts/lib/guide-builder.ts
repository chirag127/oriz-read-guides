// Builds the study data of one guide (summary, checklist, level, area) from its MDX post.
import { areaOfHub, LEVELS, levelOf, type Level } from '../../src/lib/areas.ts';
import type { GuideRecord } from '../../src/lib/guides.ts';
import { canonicalPostPath, postHref } from '../../src/lib/hubs.ts';
import type { PostFile } from './hub-files.ts';
import { text } from './hub-files.ts';

export interface Frontmatter {
  hub?: string;
  slug?: string;
  title?: string;
  description?: string;
  published?: string | null;
  updated?: string | null;
  lastChecked?: string | null;
  checked?: string | null;
  verified?: string | null;
  readingProgress?: number;
  quizProgress?: number;
  [key: string]: unknown;
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
  checkedAt: string | null;
}

export interface GuideRecord {
  hub: string;
  slug: string;
  url: string;
  title: string;
  description: string | null;
  published: string | null;
  updated: string | null;
  lastChecked: string | null;
  isChecked: boolean;
  checklist: ChecklistItem[];
  readingProgress: number;
  quizProgress: number;
}

const DATE_RE = /^\\d{4}-\\d{2}-\\d{2}$/;

function extractText(node: Parent): string {
  const parts: string[] = [];
  const walk = (n: Parent | Text | string | null): void => {
    if (!n) return;
    if (typeof n === "string") {
      parts.push(n);
      return;
    }
    if (n.type === "text") {
      parts.push((n as Text).value);
      return;
    }
    if ("children" in n && Array.isArray(n.children)) {
      for (const child of n.children) walk(child);
    }
  };
  walk(node);
  return parts.join("").trim();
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
    hub,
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

export async function buildGuide(filePath: string, root: string): Promise<GuideRecord> {
  const content = await readFile(filePath, "utf8");
  const relativePath = relative(root, filePath);
  const parts = relativePath.split(sep);
  const slug = parts[parts.length - 1].replace(/\\.(md|mdx)$/, "");
  const hub = parts.length > 1 ? parts[parts.length - 2] : "";
  return parseGuideContent(content, { hub, slug });
}
import { readFile } from "node:fs/promises";
import { relative, sep } from "node:path";
import matter from "gray-matter";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import type { Root, Parent, Table, TableRow, TableCell, Text } from "mdast";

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

function isCheckboxCell(text: string): boolean {
  const t = text.toLowerCase().trim();
  return t === "[ ]" || t === "[x]" || t === "[X]" || t === "done" || t === "true";
}

function extractDateFromCell(text: string): string | null {
  const t = text.trim();
  return DATE_RE.test(t) ? t : null;
}

function extractChecklistItems(tree: Root): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  let counter = 0;

  const visit = (node: Parent | null): void => {
    if (!node) return;

    if (node.type === "list") {
      for (const child of node.children) {
        if (child.type !== "listItem") continue;
        const text = extractText(child);
        if (!text) continue;
        items.push({
          id: `step-${++counter}`,
          text,
          checked: child.checked === true,
          checkedAt: null,
        });
      }
    } else if (node.type === "table") {
      const rows = node.children.filter((r): r is TableRow => r.type === "tableRow");
      if (rows.length < 2) return;

      const looksLikeChecklist = rows.slice(1).some((row) => {
        const first = row.children[0];
        if (!first || first.type !== "tableCell") return false;
        return isCheckboxCell(extractText(first));
      });

      if (!looksLikeChecklist) return;

      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const cells = row.children.filter((c): c is TableCell => c.type === "tableCell");
        if (cells.length === 0) continue;

        const firstText = extractText(cells[0]).trim();
        const checked = isCheckboxCell(firstText);

        const textCells = cells
          .slice(1)
          .map((c) => extractText(c).trim())
          .filter(Boolean);
        let text = textCells.join(" | ");
        if (!text) text = firstText;
        if (!text) continue;

        let checkedAt: string | null = null;
        const lastCell = cells[cells.length - 1];
        if (lastCell) {
          checkedAt = extractDateFromCell(extractText(lastCell));
        }

        items.push({
          id: `step-${++counter}`,
          text,
          checked,
          checkedAt,
        });
      }
    }

    if ("children" in node && Array.isArray(node.children)) {
      for (const child of node.children) visit(child);
    }
  };

  visit(tree);
  return items;
}

function resolveCheckedDate(fm: Frontmatter): string | null {
  const candidates = [fm.lastChecked, fm.checked, fm.verified];
  for (const value of candidates) {
    if (typeof value === "string" && value.length > 0) return value;
  }
  return null;
}

export function parseGuideContent(
  content: string,
  options: { hub: string; slug: string; url?: string }
): GuideRecord {
  const { data, content: body } = matter<Frontmatter>(content);
  const tree = remark().use(remarkGfm).parse(body as string);
  const checklist = extractChecklistItems(tree);

  const hub = (data.hub || options.hub).toString();
  const slug = (data.slug || options.slug).toString();
  const url = options.url ?? `/guides/${hub}/${slug}`;
  const title = (data.title || "").toString();
  const description = data.description ?? null;
  const published = data.published ?? null;
  const updated = data.updated ?? null;

  const lastChecked = resolveCheckedDate(data);
  const isChecked = lastChecked !== null;

  const readingProgress = typeof data.readingProgress === "number" ? data.readingProgress : 0;
  const quizProgress = typeof data.quizProgress === "number" ? data.quizProgress : 0;

  return {
    hub,
    slug,
    url,
    title,
    description,
    published,
    updated,
    lastChecked,
    isChecked,
    checklist,
    readingProgress,
    quizProgress,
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
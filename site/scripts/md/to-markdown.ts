// One-way migration: an Oriz guide in MDX becomes GitHub Markdown. scripts/md/oriz-md.mjs is the way back.
// Every conversion checks itself: the Markdown must turn back into the same MDX (charts are reprinted in one
// layout with the same props), and no component tag may be left in the prose.
import { posix } from 'node:path';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { mathFromMarkdown } from 'mdast-util-math';
import { mdxFromMarkdown } from 'mdast-util-mdx';
import { gfm } from 'micromark-extension-gfm';
import { math } from 'micromark-extension-math';
import { mdxjs } from 'micromark-extension-mdxjs';
import {
  type AlertKind,
  COMPONENT_TAG,
  chartHolder,
  closesFence,
  FENCE_OPEN,
  frontmatterValue,
  outsideCode,
  printChart,
  proseLines,
  type SiteConfig,
  splitFrontmatter,
  toMdx,
} from './oriz-md.mjs';

export interface ToolInfo {
  /** Link text when the ToolLink has no label. */
  readonly text: string;
  readonly href: string;
  /** Short text the site shows with the tool; written after the link when the link is on its own line. */
  readonly description?: string;
}

export interface ConvertContext {
  readonly config: SiteConfig;
  /** Guide path inside content/ with the .md extension. */
  readonly file: string;
  /** Every guide path of the topic, with the .md extension. */
  readonly files: ReadonlySet<string>;
  readonly tool: (app: string, tool: string, label?: string) => ToolInfo;
}

interface Point {
  readonly offset?: number;
}
interface JsxAttribute {
  readonly type: string;
  readonly name?: string;
  readonly value?: string | null | { readonly value: string };
}
interface MdNode {
  readonly type: string;
  readonly name?: string | null;
  readonly attributes?: readonly JsxAttribute[];
  readonly children?: readonly MdNode[];
  readonly position?: { readonly start: Point; readonly end: Point };
}

interface Converted {
  readonly md: string;
  readonly mdx: string;
}

const COMPONENTS = new Set(['Callout', 'ToolLink', 'Chart', 'NotAdvice', 'CrisisBox']);

function fail(ctx: ConvertContext, message: string): never {
  throw new Error(`${ctx.file}: ${message}`);
}

function parse(text: string, ctx: ConvertContext): MdNode {
  const base = { extensions: [mdxjs(), gfm()], mdastExtensions: [mdxFromMarkdown(), gfmFromMarkdown()] };
  try {
    return fromMarkdown(text, base) as unknown as MdNode;
  } catch {
    // Posts with $$ math (tech, style) only parse with the math extension, as their sites do.
    try {
      return fromMarkdown(text, {
        extensions: [...base.extensions, math()],
        mdastExtensions: [...base.mdastExtensions, mathFromMarkdown()],
      }) as unknown as MdNode;
    } catch (error) {
      fail(ctx, `MDX does not parse: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

function collect(node: MdNode, ctx: ConvertContext, out: MdNode[]): MdNode[] {
  for (const child of node.children ?? []) {
    if (child.type === 'mdxJsxFlowElement' || child.type === 'mdxJsxTextElement') {
      if (!child.name || !COMPONENTS.has(child.name)) fail(ctx, `unknown component <${child.name ?? ''}>`);
      out.push(child);
    } else if (child.type === 'mdxjsEsm') {
      fail(ctx, 'import or export in the body');
    } else collect(child, ctx, out);
  }
  return out;
}

function quote(lines: readonly string[]): string[] {
  return lines.map((line) => (line === '' ? '>' : `> ${line}`));
}

function alertKind(type: string, ctx: ConvertContext): { kind: AlertKind; type: string } {
  const canonical = ctx.config.aliases?.[type] ?? type;
  for (const [kind, siteType] of Object.entries(ctx.config.alerts)) {
    if (siteType === canonical) return { kind: kind as AlertKind, type: canonical };
  }
  return fail(ctx, `Callout type "${type}" has no alert in oriz-md.json`);
}

function box(
  open: string,
  close: string,
  kind: string,
  title: string,
  inner: string | undefined,
  ctx: ConvertContext,
) {
  if (title.startsWith('*') || title.endsWith('*') || title.trim() !== title || title === '') {
    fail(ctx, `title "${title}" cannot be a bold alert title`);
  }
  const body = inner === undefined ? undefined : convertFragment(inner, ctx);
  const md = [`> [!${kind}]`, `> **${title}**`, '>', ...(body ? quote(body.md.split('\n')) : [])].join('\n');
  const mdx = body ? `${open}\n${body.mdx}\n${close}` : `${open}\n${close}`;
  return { md, mdx };
}

function escapeLinkText(text: string): string {
  return text.replace(/[\\[\]*_`<]/g, '\\$&');
}

function toolLink(node: MdNode, raw: string, text: string, start: number, end: number, ctx: ConvertContext) {
  const m = /^<ToolLink app="([^"\s]+)" tool="([^"\s]+)"(?: label="([^"]*)")? \/>$/.exec(raw);
  if (!m) fail(ctx, `ToolLink not in the form <ToolLink app="" tool="" label="" />: ${raw}`);
  const [, app = '', tool = '', label] = m;
  const info = ctx.tool(app, tool, label);
  const lineStart = text.lastIndexOf('\n', start - 1) + 1;
  const lineEnd = text.indexOf('\n', end);
  const before = text.slice(lineStart, start);
  const after = text.slice(end, lineEnd < 0 ? undefined : lineEnd);
  const alone = /^\s*(?:[-*+]\s+|\d+\.\s+)?$/.test(before) && after === '';
  const description = alone && info.description ? info.description.replace(/\s+/g, ' ').trim() : '';
  if (/[\s()]/.test(info.href)) fail(ctx, `tool href "${info.href}" cannot be a Markdown link`);
  if (node.type !== 'mdxJsxFlowElement' && node.type !== 'mdxJsxTextElement') fail(ctx, 'bad ToolLink node');
  const flags = `${label !== undefined ? ' label' : ''}${description ? ' desc' : ''}`;
  const md = `[${escapeLinkText(label ?? info.text)}](${info.href})<!-- tool: ${app} ${tool}${flags} -->${description ? `: ${description}` : ''}`;
  return { md, mdx: raw };
}

function evaluate(source: string, ctx: ConvertContext): unknown {
  try {
    return new Function(`return (${source});`)();
  } catch (error) {
    return fail(
      ctx,
      `chart prop does not evaluate: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

function cellText(v: unknown, ctx: ConvertContext): string {
  if (typeof v === 'number') {
    if (!Number.isFinite(v) || Number(String(v)) !== v) fail(ctx, `chart number ${v} does not round-trip`);
    return String(v);
  }
  if (typeof v !== 'string' || v === '' || v.trim() !== v || /[\n\r]/.test(v)) {
    fail(ctx, `chart cell ${JSON.stringify(v)} cannot be a table cell`);
  }
  return v.replace(/\|/g, '\\|');
}

function chart(node: MdNode, ctx: ConvertContext): Converted {
  const props: Record<string, unknown> = {};
  for (const a of node.attributes ?? []) {
    if (a.type !== 'mdxJsxAttribute' || !a.name) fail(ctx, 'Chart has a spread attribute');
    const v = a.value;
    props[a.name] = v === null || v === undefined ? true : typeof v === 'string' ? v : evaluate(v.value, ctx);
  }
  const meta = JSON.parse(JSON.stringify(props)) as Record<string, unknown>;
  const holder = chartHolder(props);
  const metaHolder = chartHolder(meta);
  let header: string[];
  let rows: unknown[][];
  let series = false;
  if (Array.isArray(holder.data) && holder.data.length > 0) {
    const data = holder.data as Record<string, unknown>[];
    header = Object.keys(data[0] ?? {});
    for (const row of data) {
      if (Object.keys(row).join('\u0000') !== header.join('\u0000'))
        fail(ctx, 'chart rows have different keys');
    }
    rows = data.map((row) => header.map((k) => row[k]));
    metaHolder.data = 'table';
  } else if (Array.isArray(holder.series) && holder.series.length > 0) {
    const list = holder.series as { name?: unknown; data?: unknown }[];
    const first = list[0]?.data;
    if (!Array.isArray(first)) fail(ctx, 'chart has no data');
    const xs = (first as unknown[][]).map((pair) => pair[0]);
    for (const s of list) {
      if (Object.keys(s).join(',') !== 'name,data' || typeof s.name !== 'string' || !Array.isArray(s.data)) {
        fail(ctx, 'chart series must be { name, data }');
      }
      const pairs = s.data as unknown[][];
      if (pairs.length !== xs.length || pairs.some((p, i) => p.length !== 2 || p[0] !== xs[i])) {
        fail(ctx, 'chart series do not share the same x values');
      }
    }
    series = true;
    const x = holder.x as { label?: unknown } | undefined;
    header = [typeof x?.label === 'string' ? x.label : 'x', ...list.map((s) => String(s.name))];
    rows = xs.map((xv, i) => [xv, ...list.map((s) => (s.data as unknown[][])[i]?.[1])]);
    metaHolder.series = 'table';
  } else {
    return fail(ctx, 'chart has neither data rows nor series');
  }
  const textColumns = header.map((_, c) => c).filter((c) => rows.some((row) => typeof row[c] === 'string'));
  meta.$table = series ? { text: textColumns, series: true } : { text: textColumns };
  const json = JSON.stringify(meta);
  if (json.includes('-->')) fail(ctx, 'chart data contains "-->"');
  const title = metaHolder.title;
  if (title !== undefined && (typeof title !== 'string' || title.includes('\n')))
    fail(ctx, 'chart title is not one line');
  const lines = [`<!-- chart: ${json} -->`];
  if (typeof title === 'string') lines.push(`**${title}**`, '');
  lines.push(`| ${header.map((h) => cellText(h, ctx)).join(' | ')} |`);
  lines.push(`| ${header.map((_, c) => (textColumns.includes(c) ? '---' : '---:')).join(' | ')} |`);
  for (const row of rows) lines.push(`| ${row.map((v) => cellText(v, ctx)).join(' | ')} |`);
  return { md: lines.join('\n'), mdx: printChart(props) };
}

function convertNode(
  node: MdNode,
  raw: string,
  text: string,
  start: number,
  end: number,
  ctx: ConvertContext,
) {
  const { config } = ctx;
  switch (node.name) {
    case 'Callout': {
      const m = /^<Callout type="([^"]*)" title="([^"]*)">\n(?:([\s\S]*)\n)?<\/Callout>$/.exec(raw);
      if (!m)
        fail(ctx, `Callout not in the form <Callout type="" title="">...</Callout>: ${raw.slice(0, 80)}`);
      const { kind, type } = alertKind(m[1] ?? '', ctx);
      const title = m[2] ?? '';
      return box(`<Callout type="${type}" title="${title}">`, '</Callout>', kind, title, m[3], ctx);
    }
    case 'NotAdvice': {
      const m = /^<NotAdvice kind="([^"]*)">\n(?:([\s\S]*)\n)?<\/NotAdvice>$/.exec(raw);
      const title = m ? config.notAdviceAlert?.[m[1] ?? ''] : undefined;
      if (!m || !title)
        fail(ctx, `NotAdvice must be the first line of the body, or have its own text: ${raw.slice(0, 80)}`);
      return box(`<NotAdvice kind="${m[1]}">`, '</NotAdvice>', 'IMPORTANT', title, m[2], ctx);
    }
    case 'CrisisBox': {
      const m = /^<CrisisBox region="([^"]*)" \/>$/.exec(raw);
      const lines = m ? config.crisisBox?.[m[1] ?? ''] : undefined;
      if (!m || !lines) fail(ctx, `CrisisBox has no alert text in oriz-md.json: ${raw}`);
      return { md: ['> [!CAUTION]', ...quote(lines)].join('\n'), mdx: raw };
    }
    case 'ToolLink':
      return toolLink(node, raw, text, start, end, ctx);
    case 'Chart':
      return chart(node, ctx);
    default:
      return fail(ctx, `unknown component <${node.name ?? ''}>`);
  }
}

/** Converts the components of a fragment. md is the Markdown, mdx the MDX it must turn back into. */
function convertFragment(text: string, ctx: ConvertContext): Converted {
  if (!proseLines(text).some((line) => COMPONENT_TAG.test(line))) return { md: text, mdx: text };
  const nodes = collect(parse(text, ctx), ctx, []);
  let md = '';
  let mdx = '';
  let last = 0;
  for (const node of nodes) {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) fail(ctx, 'component without a source position');
    const raw = text.slice(start, end);
    const r = convertNode(node, raw, text, start, end, ctx);
    md += text.slice(last, start) + r.md;
    mdx += text.slice(last, start) + r.mdx;
    last = end;
  }
  return { md: md + text.slice(last), mdx: mdx + text.slice(last) };
}

function linkPattern(form: string): RegExp {
  const [before = '', after = ''] = form.split('{slug}');
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  return new RegExp(`^${esc(before)}([a-z0-9][a-z0-9-]*)${esc(after)}$`);
}

/** Links to a guide of the same topic become relative links to its .md file. */
function relativeLinks(md: string, ctx: ConvertContext): string {
  const pattern = linkPattern(ctx.config.linkForm);
  const bySlug = new Map([...ctx.files].map((f) => [posix.basename(f, '.md'), f]));
  const from = posix.dirname(ctx.file);
  let fence: string | null = null;
  return md
    .split('\n')
    .map((line) => {
      const bare = line.replace(/^(?:> ?)+/, '');
      if (fence) {
        if (closesFence(bare, fence)) fence = null;
        return line;
      }
      const f = FENCE_OPEN.exec(bare);
      if (f) {
        fence = f[1] ?? '```';
        return line;
      }
      return outsideCode(line, (part) =>
        part.replace(/\]\((\/[^)\s#]*)(#[^)\s]*)?\)/g, (whole, path: string, frag: string | undefined) => {
          const slug = pattern.exec(path)?.[1];
          const target = slug ? bySlug.get(slug) : undefined;
          return target ? `](${posix.relative(from, target) || posix.basename(target)}${frag ?? ''})` : whole;
        }),
      );
    })
    .join('\n');
}

/** Matches the self-closing disclaimer at the top of the body against the topic's notAdvice tags. */
function notAdviceKey(tag: string, fm: readonly string[], ctx: ConvertContext): string {
  for (const [key, template] of Object.entries(ctx.config.notAdvice ?? {})) {
    const filled = template.replace(/\{(\w+)\}/g, (_, k: string) => frontmatterValue(fm, k) ?? `{${k}}`);
    if (filled === tag) return key;
  }
  return fail(ctx, `${tag} matches no notAdvice tag in oriz-md.json`);
}

/** Converts one MDX guide to GitHub Markdown. Keeps the line endings. Running it on Markdown changes nothing. */
export function toMarkdown(source: string, ctx: ConvertContext): string {
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  const text = source.replace(/\r\n/g, '\n');
  const { lines: fm, body } = splitFrontmatter(text, ctx.file);
  const head = /^(\n?(?:<CrisisBox [^\n]*\/>\n\n)?)(<NotAdvice\b[^\n]*\/>)\n\n/.exec(body);
  let rest = body;
  let key: string | undefined;
  if (head) {
    if (fm.some((line) => line.startsWith('notAdvice:'))) fail(ctx, 'front matter already has notAdvice');
    key = notAdviceKey(head[2] ?? '', fm, ctx);
    rest = (head[1] ?? '') + body.slice(head[0].length);
  }
  const converted = convertFragment(rest, ctx);
  const mdBody = relativeLinks(converted.md, ctx);
  const outFm = key === undefined ? fm : [...fm, `notAdvice: ${key}`];
  const md = `---\n${outFm.join('\n')}\n---\n${mdBody}`;
  if (md !== text) {
    const at = (head?.[1] ?? '').length;
    const mdxBody = head
      ? `${converted.mdx.slice(0, at)}${head[2]}\n\n${converted.mdx.slice(at)}`
      : converted.mdx;
    const expected = `---\n${fm.join('\n')}\n---\n${mdxBody}`;
    const back = toMdx(md, ctx);
    if (back !== expected) {
      const i = [...back].findIndex((ch, n) => ch !== expected[n]);
      fail(
        ctx,
        `round trip differs near: ${JSON.stringify(expected.slice(Math.max(0, i - 60), i + 60))} vs ${JSON.stringify(back.slice(Math.max(0, i - 60), i + 60))}`,
      );
    }
    for (const line of proseLines(md)) {
      const tag = COMPONENT_TAG.exec(line);
      if (tag) fail(ctx, `<${tag[1]}> is left in the Markdown`);
    }
  }
  return md.replace(/\n/g, eol);
}

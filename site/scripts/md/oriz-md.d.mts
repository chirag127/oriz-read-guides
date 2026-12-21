// Types for oriz-md.mjs (plain JavaScript so the hubs can run it with Node and no install).
export type AlertKind = 'NOTE' | 'TIP' | 'IMPORTANT' | 'WARNING' | 'CAUTION';

/** A topic's oriz-md.json: how its Markdown maps to the MDX components its site renders. */
export interface SiteConfig {
  /** URL slug of the topic: https://oriz.in/blog/<topic>/. */
  topic: string;
  name: string;
  summary: string;
  /** How a guide links to another guide of the same topic, for example "/blog/{slug}/". */
  linkForm: string;
  /** Alert kind to the Callout type of this site. */
  alerts: Partial<Record<AlertKind, string>>;
  /** Callout types that render the same as another type. The Markdown uses the other type's alert. */
  aliases?: Record<string, string>;
  /** Front matter notAdvice value to the NotAdvice tag; {field} is a front matter value. */
  notAdvice?: Record<string, string>;
  /** NotAdvice kind (with its own text) to the IMPORTANT alert title that stands for it. */
  notAdviceAlert?: Record<string, string>;
  /** CrisisBox region to the lines of the CAUTION alert that stands for it. */
  crisisBox?: Record<string, string[]>;
}

export interface MdxContext {
  readonly config: SiteConfig;
  /** Guide path inside content/, for example "income-tax/slabs/a-guide.md". */
  readonly file: string;
  /** Every guide path of the topic. */
  readonly files: ReadonlySet<string>;
}

export const ALERT_KINDS: readonly AlertKind[];
export const COMPONENT_TAG: RegExp;
export const README_NOTE: string;
export const FENCE_OPEN: RegExp;
export function outsideCode(line: string, fn: (part: string) => string): string;
export function closesFence(line: string, fence: string): boolean;
export function proseLines(text: string): string[];
export function splitFrontmatter(text: string, file?: string): { lines: string[]; body: string };
export function frontmatterValue(lines: readonly string[], key: string): string | undefined;
export function printChart(props: Record<string, unknown>): string;
export function chartHolder(props: Record<string, unknown>): Record<string, unknown>;
export function tableCells(line: string): string[];
export function chartProps(
  meta: Record<string, unknown>,
  header: string[],
  rows: string[][],
  file?: string,
): Record<string, unknown>;
export function toMdx(md: string, ctx: MdxContext): string;
export function readConfig(siteDir: string): SiteConfig;
export function listGuides(siteDir: string): string[];
export function siteDirs(root: string): string[];
export function writeMdx(siteDir: string): { total: number; written: number; removed: number };
export function renderReadmes(root: string): Map<string, string>;
export function writeReadmes(root: string): string[];
export function checkHub(root: string): string[];

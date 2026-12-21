// One-time migration of the hub guides from MDX to GitHub Markdown (owner decision 2026-12-20).
//   node scripts/md/migrate.ts            dry run: convert every guide in memory and report problems
//   node scripts/md/migrate.ts --apply    git mv each .mdx to .md, write the Markdown, write oriz-md.json
// The ToolLink targets come from each site's own tool code, so the GitHub links match the site's links.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { listFiles } from '../lib/hub-files.ts';
import type { SiteConfig } from './oriz-md.mjs';
import { type ToolInfo, toMarkdown } from './to-markdown.ts';

// The sites' tool modules import './site' without an extension (Vite resolves it); Node needs '.ts'.
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (specifier.startsWith('.') && !/\.[a-z]+$/.test(specifier)) return next(`${specifier}.ts`, context);
      throw error;
    }
  },
});

type ToolFn = (app: string, tool: string, label?: string) => ToolInfo;
type Loader = (siteDir: string) => Promise<ToolFn>;

const SUBS = resolve(import.meta.dirname, '..', '..', '..', 'subs');

async function load(siteDir: string, file: string): Promise<Record<string, unknown>> {
  return import(pathToFileURL(join(siteDir, file)).href);
}

/** A function export of a site module. Throws when the site no longer has it. */
function exported(mod: Record<string, unknown>, name: string): (...args: (string | undefined)[]) => unknown {
  const f = mod[name];
  if (typeof f !== 'function') throw new Error(`the site module has no function ${name}`);
  return f as (...args: (string | undefined)[]) => unknown;
}

function need(label: string | undefined, app: string, tool: string): string {
  if (label === undefined) throw new Error(`ToolLink ${app}/${tool} has no label`);
  return label;
}

const plain =
  (href: (app: string, tool: string) => string): ToolFn =>
  (app, tool, label) => ({
    text: need(label, app, tool),
    href: href(app, tool),
  });

const orizPath = (app: string, tool: string) =>
  `https://oriz.in/${encodeURIComponent(app)}/${encodeURIComponent(tool)}/`;
const orizUrl = (app: string, tool: string) => new URL(`/${app}/${tool}/`, 'https://oriz.in').href;
const LEISURE_PATHS: Record<string, string> = {
  'money/inflation': '/money/inflation/',
  'cards/compare': '/cards/compare/',
  'design/contrast': '/design/contrast/',
  'images/compress': '/images/compress/',
};

/** title + description + href from a resolver, as the card on the site shows them. */
function card(file: string, fn: string): Loader {
  return async (dir) => {
    const mod = await load(dir, file);
    return (app, tool, label) => {
      const t = exported(mod, fn)(app, tool) as { title: string; description: string; href: string };
      return { text: label ?? t.title, href: t.href, description: t.description };
    };
  };
}

const LOADERS: Record<string, Loader> = {
  banking: async () => plain(orizPath),
  livestock: async () => plain(orizPath),
  business: async (dir) => {
    const { TOOLS } = (await load(dir, 'src/lib/tools.ts')) as unknown as {
      TOOLS: Record<string, { href: string; title: string; text: string }>;
    };
    return (app, tool, label) => {
      const t = TOOLS[`${app}/${tool}`];
      if (!t) throw new Error(`unknown tool ${app}/${tool}`);
      return { text: label ?? t.title, href: t.href, description: t.text };
    };
  },
  careers: async (dir) =>
    plain((await load(dir, 'src/lib/site.ts')).toolHref as (a: string, t: string) => string),
  gov: async (dir) => {
    const resolveTool = exported(await load(dir, 'src/lib/tools.ts'), 'resolveTool');
    return plain((a, t) => (resolveTool(a, t) as { href: string }).href);
  },
  family: async (dir) =>
    plain((await load(dir, 'src/lib/site.ts')).toolUrl as (a: string, t: string) => string),
  health: card('src/lib/tools.ts', 'toolTarget'),
  food: async (dir) =>
    plain((await load(dir, 'src/lib/routes.ts')).resolveToolHref as (a: string, t: string) => string),
  home: card('lib/tools.ts', 'resolveToolLink'),
  style: card('src/lib/tools.ts', 'getTool'),
  invest: card('src/lib/tools.ts', 'resolveToolMeta'),
  tax: card('src/lib/tools.ts', 'resolveToolLink'),
  learn: async (dir) => {
    const resolveToolLink = exported(await load(dir, 'src/lib/tools.ts'), 'resolveToolLink');
    return (app, tool, label) => {
      const t = resolveToolLink(app, tool) as { href: string; description: string };
      return { text: need(label, app, tool), href: t.href, description: t.description };
    };
  },
  ai: async (dir) => {
    const resolveToolLink = exported(await load(dir, 'src/lib/tools.ts'), 'resolveToolLink');
    return (app, tool, label) => {
      const t = resolveToolLink(app, tool, label) as {
        label: string;
        href: string;
        description: string;
      };
      return { text: t.label, href: t.href, description: t.description };
    };
  },
  tech: async () => (app, tool, label) => ({
    text: label ?? `Open the free ${tool.replace(/-/g, ' ')} tool on your device`,
    href: orizUrl(app, tool),
  }),
  travel: async () => plain(orizUrl),
  leisure: async () => plain((a, t) => `https://oriz.in${LEISURE_PATHS[`${a}/${t}`] ?? `/${a}/${t}/`}`),
};

const STD = { NOTE: 'info', TIP: 'tip', WARNING: 'warning' } as const;
const NOTE = { NOTE: 'note', TIP: 'tip', WARNING: 'warning' } as const;
const BLOG = '/blog/{slug}/';

export const SITES: readonly { readonly dir: string; readonly config: SiteConfig }[] = [
  {
    dir: 'oriz-read-guides-banking/site',
    config: {
      topic: 'banking',
      name: 'Banking',
      summary: 'Accounts, deposits, credit cards, credit scores, UPI and insurance.',
      linkForm: BLOG,
      alerts: STD,
      notAdvice: { true: '<NotAdvice />' },
    },
  },
  {
    dir: 'oriz-read-guides-careers/site/business',
    config: {
      topic: 'business',
      name: 'Business',
      summary: 'GST for sellers, setup and compliance, selling online and creators.',
      linkForm: BLOG,
      alerts: STD,
      notAdvice: { true: '<NotAdvice />' },
    },
  },
  {
    dir: 'oriz-read-guides-careers/site/careers',
    config: {
      topic: 'careers',
      name: 'Careers',
      summary: 'Salary and CTC, job search, offers, workplace rights and growth.',
      linkForm: BLOG,
      alerts: STD,
      // note and info have the same tone and markup in src/components/Callout.astro.
      aliases: { note: 'info' },
    },
  },
  {
    dir: 'oriz-read-guides-gov/site',
    config: {
      topic: 'gov',
      name: 'Government and law',
      summary: 'IDs and documents, schemes, consumer rights, RTI and NRI life.',
      linkForm: BLOG,
      alerts: STD,
    },
  },
  {
    dir: 'oriz-read-guides-health/site/family',
    config: {
      topic: 'family',
      name: 'Family',
      summary: 'Family money, pregnancy and babies, kids, marriage and senior care.',
      linkForm: BLOG,
      alerts: { ...STD, IMPORTANT: 'not-advice' },
    },
  },
  {
    dir: 'oriz-read-guides-health/site/health',
    config: {
      topic: 'health',
      name: 'Health',
      summary: 'Healthcare access and costs, mental health, nutrition and fitness.',
      linkForm: BLOG,
      alerts: STD,
      notAdvice: {
        true: '<NotAdvice kind="medical" />',
        'medical-legal': '<NotAdvice kind="medical-legal" />',
      },
      crisisBox: {
        IN: [
          '**If you are in danger now, get help now**',
          '',
          '- Emergency: call [112](tel:112) or go to the nearest hospital emergency department.',
          '- Tele-MANAS (free, any time, many languages): [14416](tel:14416) or [1-800-891-4416](tel:18008914416).',
        ],
      },
    },
  },
  {
    dir: 'oriz-read-guides-home/site/food',
    config: {
      topic: 'food',
      name: 'Food',
      summary: 'Technique, Indian regional cooking, labels and safety, kitchen gear.',
      linkForm: BLOG,
      alerts: { TIP: 'tip', WARNING: 'warn' },
      // Each food disclaimer has its own text, so it stays in the body as an IMPORTANT alert.
      notAdviceAlert: {
        health: 'General information, not medical advice',
        legal: 'General consumer information, not legal advice',
      },
    },
  },
  {
    dir: 'oriz-read-guides-home/site/home',
    config: {
      topic: 'home',
      name: 'Home and land',
      summary: 'Buying and renting, land records, home improvement, farming and climate.',
      linkForm: BLOG,
      alerts: NOTE,
    },
  },
  {
    dir: 'oriz-read-guides-home/site/style',
    config: {
      topic: 'style',
      name: 'Style',
      summary: 'Clothing and fit, skincare, hair, grooming, jewellery and shopping.',
      linkForm: BLOG,
      alerts: STD,
    },
  },
  {
    dir: 'oriz-read-guides-invest/site/invest',
    config: {
      topic: 'invest',
      name: 'Investing',
      summary: 'Mutual funds, stocks, gold, bonds and financial planning.',
      linkForm: BLOG,
      alerts: STD,
    },
  },
  {
    dir: 'oriz-read-guides-invest/site/tax',
    config: {
      topic: 'tax',
      name: 'Tax',
      summary: 'Income tax under the 2025 Act, capital gains, TDS, ITR and NRI tax.',
      linkForm: '/{slug}/',
      alerts: STD,
      notAdvice: { true: '<NotAdvice lastChecked="{lastChecked}" />' },
    },
  },
  {
    dir: 'oriz-read-guides-learn/site',
    config: {
      topic: 'learn',
      name: 'Learning',
      summary: 'Exams, study skills, science and space, books and reading.',
      linkForm: BLOG,
      alerts: STD,
    },
  },
  {
    dir: 'oriz-read-guides-livestock/site',
    config: {
      topic: 'livestock',
      name: 'Livestock',
      summary: 'Cattle, buffalo, goat and poultry care, feed, dairy business and schemes.',
      linkForm: '/blog/livestock/{slug}/',
      alerts: STD,
      notAdvice: { true: '<NotAdvice />' },
    },
  },
  {
    dir: 'oriz-read-guides-tech/site/ai',
    config: {
      topic: 'ai',
      name: 'AI',
      summary: 'AI assistants, coding agents, local AI, prompts, media and pricing.',
      linkForm: BLOG,
      alerts: NOTE,
    },
  },
  {
    dir: 'oriz-read-guides-tech/site/tech',
    config: {
      topic: 'tech',
      name: 'Tech',
      summary: 'Phones, computers, privacy and security, scams and smart buying.',
      linkForm: BLOG,
      alerts: NOTE,
      notAdvice: { true: '<NotAdvice />' },
    },
  },
  {
    dir: 'oriz-read-guides-travel/site/leisure',
    config: {
      topic: 'leisure',
      name: 'Leisure',
      summary: 'Movies and TV, music, games, photography and collecting.',
      linkForm: BLOG,
      alerts: NOTE,
    },
  },
  {
    dir: 'oriz-read-guides-travel/site/travel',
    config: {
      topic: 'travel',
      name: 'Travel and vehicles',
      summary: 'Cars, driving, India travel, international trips and travel rewards.',
      linkForm: BLOG,
      alerts: STD,
    },
  },
];

async function main(apply: boolean): Promise<number> {
  let total = 0;
  const errors: string[] = [];
  const stats = { notAdvice: 0, alerts: 0, tools: 0, charts: 0, links: 0 };
  for (const { dir, config } of SITES) {
    const siteDir = join(SUBS, ...dir.split('/'));
    const tool = await LOADERS[config.topic]?.(siteDir);
    if (!tool) throw new Error(`no tool loader for ${config.topic}`);
    const content = join(siteDir, 'content');
    const sources = listFiles(content, '.mdx').map((full) => ({
      full,
      file: full
        .slice(content.length + 1)
        .split('\\')
        .join('/')
        .replace(/\.mdx$/, '.md'),
    }));
    const files = new Set(sources.map((s) => s.file));
    const out: { full: string; md: string }[] = [];
    for (const { full, file } of sources) {
      try {
        const md = toMarkdown(readFileSync(full, 'utf8'), { config, file, files, tool });
        stats.notAdvice += /^notAdvice: /m.test(md) ? 1 : 0;
        stats.alerts += (md.match(/^> \[!/gm) ?? []).length;
        stats.tools += (md.match(/<!-- tool: /g) ?? []).length;
        stats.charts += (md.match(/^<!-- chart: /gm) ?? []).length;
        stats.links += (md.match(/\]\([^)\s:]+\.md(#[^)]*)?\)/g) ?? []).length;
        out.push({ full, md });
      } catch (error) {
        errors.push(`${dir}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    total += out.length;
    console.log(`${dir}: ${out.length}/${sources.length} guides convert`);
    if (apply && errors.length === 0) {
      writeFileSync(join(siteDir, 'oriz-md.json'), `${JSON.stringify(config, null, 2)}\n`);
      for (const { full, md } of out) {
        const target = full.replace(/\.mdx$/, '.md');
        execFileSync('git', ['mv', full, target], { cwd: siteDir, stdio: 'pipe' });
        writeFileSync(target, md);
      }
    }
  }
  for (const error of errors) console.error(error);
  console.log(
    `migrate: ${total} guides, ${errors.length} errors. Front matter notAdvice ${stats.notAdvice}, alerts ${stats.alerts}, tool links ${stats.tools}, charts ${stats.charts}, relative guide links ${stats.links}.${apply ? '' : ' Dry run: nothing written.'}`,
  );
  return errors.length ? 1 : 0;
}

process.exitCode = await main(process.argv.includes('--apply'));

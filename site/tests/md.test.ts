// Guides are stored as GitHub Markdown. scripts/md/to-markdown.ts turns the old MDX into Markdown and
// scripts/md/oriz-md.mjs turns the Markdown back into the MDX the hub sites render. Both must round-trip.
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkHub, type SiteConfig, toMdx, writeReadmes } from '../scripts/md/oriz-md.mjs';
import { type ConvertContext, toMarkdown } from '../scripts/md/to-markdown.ts';

const FM =
  '---\ntitle: "A guide"\ndescription: "One line."\nslug: a-guide\nupdated: 2026-12-11\nlastChecked: 2026-12-11\n---\n';

const CONFIG: SiteConfig = {
  topic: 'tax',
  name: 'Tax',
  summary: 'Income tax guides.',
  linkForm: '/blog/{slug}/',
  alerts: { NOTE: 'info', TIP: 'tip', WARNING: 'warning', CAUTION: 'danger' },
  aliases: { note: 'info' },
  notAdvice: { true: '<NotAdvice lastChecked="{lastChecked}" />', short: '<NotAdvice />' },
  notAdviceAlert: { legal: 'General consumer information, not legal advice' },
  crisisBox: { IN: ['**Get help now**', '', '- Call [112](tel:112).'] },
};

const FILE = 'income-tax/slabs/a-guide.md';
const FILES = new Set([FILE, 'income-tax/slabs/other-guide.md', 'gst/returns/gst-returns.md']);

function ctx(config: SiteConfig = CONFIG): ConvertContext {
  return {
    config,
    file: FILE,
    files: FILES,
    tool: (app, tool, label) => ({
      text: label ?? `${tool.toUpperCase()} tool`,
      href: `https://oriz.in/${app}/${tool}/`,
      description: label ? undefined : 'Runs on your device.',
    }),
  };
}

const back = (md: string, config: SiteConfig = CONFIG) => toMdx(md, { config, file: FILE, files: FILES });

describe('callouts', () => {
  const mdx = `${FM}\nBefore.\n\n<Callout type="warning" title="Check the date">\nA list:\n\n- one\n  - nested\n- two\n\n\`\`\`ts\nconst a = b < c ? '<Callout>' : 1;\n\`\`\`\n</Callout>\n\nAfter.\n`;

  it('becomes a GitHub alert with a bold title line', () => {
    const md = toMarkdown(mdx, ctx());
    expect(md).toContain(
      "> [!WARNING]\n> **Check the date**\n>\n> A list:\n>\n> - one\n>   - nested\n> - two\n>\n> ```ts\n> const a = b < c ? '<Callout>' : 1;\n> ```\n\nAfter.",
    );
    expect(md).not.toContain('<Callout type');
    expect(back(md)).toBe(mdx);
  });

  it('keeps blank lines inside the callout', () => {
    const src = `${FM}\n<Callout type="tip" title="T">\n\nBody.\n\n</Callout>\n`;
    expect(back(toMarkdown(src, ctx()))).toBe(src);
  });

  it('maps an alias type to the site type', () => {
    const src = `${FM}\n<Callout type="note" title="T">\nBody.\n</Callout>\n`;
    const md = toMarkdown(src, ctx());
    expect(md).toContain('> [!NOTE]');
    expect(back(md)).toBe(src.replace('type="note"', 'type="info"'));
  });

  it('fails on a callout type the site cannot render', () => {
    expect(() => toMarkdown(`${FM}\n<Callout type="success" title="T">\nx\n</Callout>\n`, ctx())).toThrow(
      /success/,
    );
  });
});

describe('NotAdvice and CrisisBox', () => {
  it('moves the box to a front matter flag', () => {
    const src = `${FM}\n<NotAdvice lastChecked="2026-12-11" />\n\n## In short\n`;
    const md = toMarkdown(src, ctx());
    expect(md).toBe(`${FM.replace('\n---\n', '\nnotAdvice: true\n---\n')}\n## In short\n`);
    expect(back(md)).toBe(src);
  });

  it('keeps the crisis box before the disclaimer', () => {
    const src = `${FM}\n<CrisisBox region="IN" />\n\n<NotAdvice />\n\n<Callout type="warning" title="T">\nx\n</Callout>\n`;
    const md = toMarkdown(src, ctx());
    expect(md).toContain(
      'notAdvice: short\n---\n\n> [!CAUTION]\n> **Get help now**\n>\n> - Call [112](tel:112).\n\n> [!WARNING]',
    );
    expect(back(md)).toBe(src);
  });

  it('turns a disclaimer with its own text into an IMPORTANT alert', () => {
    const src = `${FM}\n<NotAdvice kind="legal">\nThis post is general information. Last checked on 11 December 2026.\n</NotAdvice>\n\nText.\n`;
    const md = toMarkdown(src, ctx());
    expect(md).toContain(
      '> [!IMPORTANT]\n> **General consumer information, not legal advice**\n>\n> This post is general information.',
    );
    expect(back(md)).toBe(src);
  });
});

describe('ToolLink', () => {
  it('becomes a link with the description after it on its own line', () => {
    const src = `${FM}\nText.\n\n<ToolLink app="money" tool="fd" />\n\nMore.\n`;
    const md = toMarkdown(src, ctx());
    expect(md).toContain(
      '\n[FD tool](https://oriz.in/money/fd/)<!-- tool: money fd desc -->: Runs on your device.\n',
    );
    expect(back(md)).toBe(src);
  });

  it('keeps a label as the link text, inline and in lists', () => {
    const src = `${FM}\nUse <ToolLink app="text" tool="summarize" label="the summary tool" /> or:\n\n- <ToolLink app="tools/dev" tool="url-encode" label="Check where a 'phone found' link points" />\n`;
    const md = toMarkdown(src, ctx());
    expect(md).toContain(
      'Use [the summary tool](https://oriz.in/text/summarize/)<!-- tool: text summarize label --> or:',
    );
    expect(md).toContain(
      "- [Check where a 'phone found' link points](https://oriz.in/tools/dev/url-encode/)<!-- tool: tools/dev url-encode label -->",
    );
    expect(back(md)).toBe(src);
  });
});

describe('Chart', () => {
  it('becomes a titled table after a chart comment', () => {
    const src = `${FM}\nText.\n\n<Chart\n  type="bar"\n  title="Tax by year"\n  x="year"\n  y={["tax"]}\n  data={[\n    { year: "2024", tax: 100 },\n    { year: "2025", tax: 120.5 }\n  ]}\n/>\n\nAfter.\n`;
    const md = toMarkdown(src, ctx());
    expect(md).toContain(
      '<!-- chart: {"type":"bar","title":"Tax by year","x":"year","y":["tax"],"data":"table","$table":{"text":[0]}} -->\n**Tax by year**\n\n| year | tax |\n| --- | ---: |\n| 2024 | 100 |\n| 2025 | 120.5 |\n\nAfter.',
    );
    expect(back(md)).toBe(src);
  });

  it('handles a spec prop and series data', () => {
    const src = `${FM}\n<Chart\n  spec={{\n    type: "line",\n    title: "Balance (Rs)",\n    x: { label: "Months", type: "linear" },\n    series: [\n      { name: "Minimum", data: [[0, 1000], [6, 900]] },\n      { name: "Full", data: [[0, 1000], [6, 0]] }\n    ],\n    note: "Illustrative | rough."\n  }}\n/>\n`;
    const md = toMarkdown(src, ctx());
    expect(md).toContain(
      '| Months | Minimum | Full |\n| ---: | ---: | ---: |\n| 0 | 1000 | 1000 |\n| 6 | 900 | 0 |',
    );
    expect(back(md)).toBe(src);
  });

  it('escapes pipes in table cells', () => {
    const src = `${FM}\n<Chart\n  type="bar"\n  title="T"\n  data={[\n    { label: "a | b", value: 1 }\n  ]}\n/>\n`;
    const md = toMarkdown(src, ctx());
    expect(md).toContain('| a \\| b | 1 |');
    expect(back(md)).toBe(src);
  });
});

describe('untouched Markdown', () => {
  it('leaves code blocks, inline code and tables alone', () => {
    const src = `${FM}\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n\`<ToolLink app="x" tool="y" />\` stays.\n\n\`\`\`mdx\n<Chart type="bar" />\n<Callout type="info" title="x">\n</Callout>\n\`\`\`\n`;
    expect(toMarkdown(src, ctx())).toBe(src);
    expect(back(src)).toBe(src);
  });
});

describe('links between guides', () => {
  it('turns same-site links into relative .md links and keeps the rest', () => {
    const src = `${FM}\nSee [other](/blog/other-guide/), [GST](/blog/gst-returns/#filing) and [banking](/blog/banking/).\n\n<Callout type="info" title="T">\nRead [this](/blog/a-guide/).\n</Callout>\n`;
    const md = toMarkdown(src, ctx());
    expect(md).toContain(
      '[other](other-guide.md), [GST](../../gst/returns/gst-returns.md#filing) and [banking](/blog/banking/)',
    );
    expect(md).toContain('> Read [this](a-guide.md).');
    expect(back(md)).toBe(src);
  });

  it('fails on a relative link to a missing guide', () => {
    expect(() => back(`${FM}\n[x](missing.md)\n`)).toThrow(/missing\.md/);
  });
});

describe('idempotence and line endings', () => {
  it('gives the same Markdown when run twice and keeps CRLF', () => {
    const src =
      `${FM}\n<NotAdvice />\n\nUse <ToolLink app="money" tool="sip" />.\n\n<Chart\n  type="bar"\n  title="T"\n  data={[\n    { label: "a", value: 1 }\n  ]}\n/>\n`.replaceAll(
        '\n',
        '\r\n',
      );
    const once = toMarkdown(src, ctx());
    expect(once).toContain('\r\n');
    expect(toMarkdown(once, ctx())).toBe(once);
    expect(back(once)).toBe(src);
  });
});

describe('hub converter copies', () => {
  for (const hub of ['invest', 'tech']) {
    const copy = new URL(`../../subs/oriz-read-guides-${hub}/scripts/oriz-md.mjs`, import.meta.url);
    it.skipIf(!existsSync(copy))(`matches the canonical converter in the ${hub} checkout`, () => {
      expect(readFileSync(copy)).toEqual(readFileSync(new URL('../scripts/md/oriz-md.mjs', import.meta.url)));
    });
  }
});

describe('READMEs and check', () => {
  let dir = '';
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = '';
  });

  it('runs generated MDX commands from the repository root, including topic paths with spaces', () => {
    dir = mkdtempSync(join(tmpdir(), 'oriz-md-'));
    mkdirSync(join(dir, 'scripts'));
    copyFileSync(new URL('../scripts/md/oriz-md.mjs', import.meta.url), join(dir, 'scripts', 'oriz-md.mjs'));
    const topics = ['tax', 'topic with spaces'];
    const markdown = `${FM}\nA tiny guide.\n`;
    for (const topic of topics) {
      const site = join(dir, 'site', topic);
      mkdirSync(join(site, 'content'), { recursive: true });
      writeFileSync(join(site, 'oriz-md.json'), JSON.stringify(CONFIG));
      writeFileSync(join(site, 'content', 'a-guide.md'), markdown);
    }
    writeReadmes(dir);
    const hub = readFileSync(join(dir, 'README.md'), 'utf8');
    expect(hub).not.toContain('dated official sources');
    expect(hub).toContain('node scripts/oriz-md.mjs mdx site/tax');
    expect(hub).toContain('node scripts/oriz-md.mjs mdx "site/topic with spaces"');
    const commands = [...hub.matchAll(/`(node scripts\/oriz-md\.mjs mdx[^`]*)`/g)].map((match) => match[1]!);
    for (const command of commands) {
      execSync(command, { cwd: dir, encoding: 'utf8', timeout: 5_000 });
    }
    expect(commands).toHaveLength(topics.length);
    for (const topic of topics) {
      expect(readFileSync(join(dir, 'site', topic, 'content', 'a-guide.mdx'), 'utf8')).toBe(markdown);
    }
  });

  it('writes hub and topic READMEs and checks them', () => {
    dir = mkdtempSync(join(tmpdir(), 'oriz-md-'));
    const site = join(dir, 'site');
    mkdirSync(join(site, 'content', 'income-tax', 'slabs'), { recursive: true });
    writeFileSync(join(site, 'oriz-md.json'), JSON.stringify(CONFIG));
    writeFileSync(
      join(site, 'content', 'income-tax', 'slabs', 'a-guide.md'),
      `${FM}\nBody with [x](a-guide.md).\n`,
    );
    expect(checkHub(dir).length).toBeGreaterThan(0);
    writeReadmes(dir);
    const hub = readFileSync(join(dir, 'README.md'), 'utf8');
    expect(hub).toContain('[Tax](site/content/README.md)');
    const topic = readFileSync(join(site, 'content', 'README.md'), 'utf8');
    expect(topic).toContain('| [A guide](income-tax/slabs/a-guide.md) | One line. | 2026-12-11 |');
    expect(checkHub(dir)).toEqual([]);
    writeFileSync(
      join(site, 'content', 'income-tax', 'slabs', 'a-guide.md'),
      `${FM}\n<Chart type="bar" />\n`,
    );
    expect(checkHub(dir).join('\n')).toMatch(/JSX/);
  });
});

// Starts a new single-site area under subs/oriz-read-guides-<slug>, without the template's articles.
// Usage: node scripts/new-hub.ts <slug> [--from tech] [--apply]
// Default is a dry run. --apply writes a new directory; it never creates a repository or deploys it.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { HUB_SLUGS } from '../src/lib/hubs.ts';
import { hubDir, hubSiteDir } from './lib/hub-files.ts';
import { EMPTY_MIGRATION, isTemplateFile, isTextFile, retarget, validateNewSlug } from './lib/new-hub.ts';

const argv = process.argv.slice(2);
const apply = argv.includes('--apply');
const fromIndex = argv.indexOf('--from');
const from = fromIndex >= 0 ? (argv[fromIndex + 1] ?? '') : 'tech';
const slug = argv.find((a, i) => !a.startsWith('--') && (fromIndex < 0 || i !== fromIndex + 1)) ?? '';
const root = process.cwd();

const invalid = validateNewSlug(slug, HUB_SLUGS);
if (invalid) {
  console.error(`new-hub: ${invalid}. Usage: node scripts/new-hub.ts <slug> [--from tech] [--apply]`);
  process.exit(1);
}
const sourceRepo = hubDir(root, from);
const source = hubSiteDir(root, from);
const target = hubDir(root, slug);
const targetSite = hubSiteDir(root, slug);
if (!existsSync(join(source, 'package.json'))) {
  console.error(`new-hub: template hub ${from} is not checked out at ${source}.`);
  process.exit(1);
}
if (existsSync(target)) {
  console.error(`new-hub: ${target} already exists.`);
  process.exit(1);
}
const prefix = `${relative(sourceRepo, source).split(sep).join('/')}/`;
const files = execFileSync('git', ['-C', sourceRepo, 'ls-files', '--', prefix], { encoding: 'utf8' })
  .split(/\r?\n/)
  .filter((f) => f.startsWith(prefix))
  .map((f) => f.slice(prefix.length))
  .filter((f) => f && isTemplateFile(f));
const generator = join(sourceRepo, 'scripts', 'oriz-md.mjs');
if (!existsSync(generator)) throw new Error(`Missing template generator ${generator}`);
const splitTemplate = prefix.split('/').filter(Boolean).length === 2;
const today = new Date().toISOString().slice(0, 10);
console.log(`new-hub: oriz-read-guides-${slug} from ${from}: ${files.length} site files, generator, content/.gitkeep and an empty migration.json.`);
for (const f of files) console.log(`  site/${f}`);
if (!apply) {
  console.log('Dry run: nothing written. Re-run with --apply to write the folder.');
} else {
  for (const rel of files) {
    const out = join(targetSite, rel);
    mkdirSync(dirname(out), { recursive: true });
    const bytes = readFileSync(join(source, rel));
    if (isTextFile(rel)) {
      let content = retarget(bytes.toString('utf8'), from, slug);
      if (splitTemplate) content = content.replaceAll('../scripts/oriz-md.mjs', 'scripts/oriz-md.mjs');
      writeFileSync(out, content);
    } else {
      writeFileSync(out, bytes);
    }
  }
  mkdirSync(join(target, 'scripts'), { recursive: true });
  writeFileSync(join(target, 'scripts', 'oriz-md.mjs'), readFileSync(generator));
  mkdirSync(join(targetSite, 'content'), { recursive: true });
  writeFileSync(join(targetSite, 'content', '.gitkeep'), '');
  writeFileSync(join(targetSite, 'migration.json'), EMPTY_MIGRATION(slug, today));
  console.log(`Wrote ${target}. Edit its taxonomy, site facts and notes before creating its repository and route.`);
}

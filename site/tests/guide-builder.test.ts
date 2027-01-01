import { describe, expect, it } from 'vitest';
import { toGuide } from '../scripts/lib/guide-builder.ts';
import type { PostFile } from '../scripts/lib/hub-files.ts';

const post = (body: string, dates: Record<string, string> = {}): PostFile => ({
  hub: 'tax',
  rel: 'test.mdx',
  data: { slug: 'test', title: 'Test guide', type: 'supporting', ...dates },
  body,
});

describe('study guide extraction', () => {
  it('uses taxonomy metadata for canonical routes while retaining guide IDs', () => {
    const source: PostFile = {
      hub: 'invest', rel: 'gold-and-alternatives/p2p-lending/ordinary.md', body: '',
      data: { slug: 'ordinary', title: 'Guide', category: 'gold-and-alternatives', subcategory: 'p2p-lending' },
    };
    expect(toGuide(source, true)).toMatchObject({ id: 'invest/ordinary', canonicalPath: '/guides/invest/p2p/ordinary/' });
    expect(toGuide({ ...source, data: { ...source.data, subcategory: 'gold' } }, true).canonicalPath)
      .toBe('/blog/invest/ordinary/');
    expect(toGuide(post(''), false).canonicalPath).toBe('/blog/tax/test/');
  });

  it('extracts nested checklist lists in order without including fenced examples or the next section', () => {
    const guide = toGuide(post(`
\`\`\`md
## Fake checklist
- Do not include this.
\`\`\`
## Insurance
### Super top-up checklist
1. **Deductible per policy year**, not per hospital stay.
2. Check the waiting period.
   Keep the policy document.
### Riders
- This is not a checklist step.
`), true);
    expect(guide.id).toBe('tax/test');
    expect(guide.checklist).toEqual([
      'Deductible per policy year, not per hospital stay.',
      'Check the waiting period. Keep the policy document.',
    ]);
  });

  it('extracts real checklist table rows with their context, preserving order and escaped pipes', () => {
    const guide = toGuide(post(`
## A checklist for your first foreign client
| Step | Done when |
| --- | --- |
| Check the five export tests | Client location and payment route are clear |
| File the LUT | ARN downloaded |

### Monthly tasks
| When | Task |
| :--- | ---: |
| Every month | Reconcile purchases \\| returns |

| Country | Tax rate |
| --- | --- |
| India | 18% |
## Other information
| Step | Result |
| --- | --- |
| Outside the checklist | Not included |
`), false);
    expect(guide.checklist).toEqual([
      'Check the five export tests — Client location and payment route are clear',
      'File the LUT — ARN downloaded',
      'Every month — Reconcile purchases | returns',
    ]);
  });

  it('does not invent steps from unrelated material or fenced checklist content', () => {
    const guide = toGuide(post(`
## Ordinary table
| Step | Result |
| --- | --- |
| Not a checklist | Not included |
## Checklist
~~~markdown
- Fake step
| Task | Done when |
| --- | --- |
| Fake table step | Never |
~~~
Plain explanatory text.
## Next section
- Not a checklist step
`), true);
    expect(guide.checklist).toEqual([]);
  });

  it('keeps short checklist steps and every item rather than truncating the checklist', () => {
    const steps = ['Save', ...Array.from({ length: 12 }, (_, i) => `Review document ${i + 1}`)];
    const guide = toGuide(post(`## Checklist\n${steps.map((step) => `- [ ] ${step}`).join('\n')}`), false);
    expect(guide.checklist).toEqual(steps);
  });

  it('uses only the explicit checked date, never the publication or update date', () => {
    expect(toGuide(post('', {
      published: '2026-01-01', updated: '2026-02-01', lastChecked: '2026-03-01',
    }), true).lastChecked).toBe('2026-03-01');
    expect(toGuide(post('', { published: '2026-01-01', updated: '2026-02-01' }), true).lastChecked).toBe('');
    expect(toGuide(post('', { published: '2026-01-01' }), true).lastChecked).toBe('');
  });
});

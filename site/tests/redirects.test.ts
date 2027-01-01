import { describe, expect, it, vi } from 'vitest';
import { CloudflareLists } from '../scripts/lib/cloudflare.ts';
import {
  checkTargets,
  collectClaims,
  diffItems,
  parseOldUrl,
  resolveClaims,
  targetMap,
  toItems,
} from '../scripts/lib/redirects.ts';

describe('old URL parsing', () => {
  it('keeps oriz.in zone paths and drops other hosts', () => {
    expect(parseOldUrl('https://oriz.in/a/b/')).toEqual({ kind: 'path', path: '/a/b' });
    expect(parseOldUrl('https://blog.oriz.in/x/')).toEqual({ kind: 'path', path: '/x' });
    expect(parseOldUrl('/bare/path/')).toEqual({ kind: 'path', path: '/bare/path' });
    expect(parseOldUrl('/bare/path/?q=x#part')).toEqual({ kind: 'path', path: '/bare/path' });
    expect(parseOldUrl('https://oriz.in/a/b/?q=x#part')).toEqual({ kind: 'path', path: '/a/b' });
    expect(parseOldUrl('//example.org/a')).toEqual({ kind: 'invalid' });
    expect(parseOldUrl('https://chirag127.github.io/x/')).toEqual({
      kind: 'off-zone',
      host: 'chirag127.github.io',
    });
    expect(parseOldUrl('')).toEqual({ kind: 'none' });
    expect(parseOldUrl(null)).toEqual({ kind: 'none' });
    expect(parseOldUrl('https://oriz.in/')).toEqual({ kind: 'root' });
    expect(parseOldUrl('not a url')).toEqual({ kind: 'invalid' });
  });
});

describe('redirect list', () => {
  const hubs = [
    {
      hub: 'tax',
      items: [
        { old_url_guess: 'https://oriz.in/old/a/', new_slug: 'a', status: 'migrated' },
        { old_url_guess: '/shared/', new_slug: 'tax-pick', status: 'merged' },
        { old_url_guess: 'https://chirag127.github.io/z/', new_slug: 'z', status: 'merged' },
        { old_url_guess: '', new_slug: 'n', status: 'merged' },
        { old_url_guess: '/p/', new_slug: 'p', status: 'pending' },
      ],
    },
    {
      hub: 'invest',
      items: [{ old_url_guess: 'https://blog.oriz.in/shared', new_slug: 'inv', status: 'merged' }],
    },
    {
      hub: 'health',
      items: [{ old_url_guess: '/films/', new_slug: 'films', status: 'merged', owner_hub: 'leisure' }],
    },
  ];

  it('collects claims and counts what is left out', () => {
    const { claims, counts } = collectClaims(hubs);
    expect(counts).toEqual({ included: 4, noUrl: 1, offZone: 1, invalid: 0, notDone: 1 });
    expect(claims.get('/shared')).toHaveLength(2);
    expect(claims.get('/films')?.[0]?.target).toBe('https://oriz.in/blog/leisure/films/');
  });

  it('targets source-derived canonical paths by owning hub and preserves query strings', () => {
    const paths = new Map([
      ['invest/ordinary', '/guides/invest/p2p/ordinary/'],
      ['tax/p2p-named', '/blog/tax/p2p-named/'],
    ]);
    const { claims } = collectClaims([
      { hub: 'tax', items: [
        { old_url_guess: '/old/ordinary/?q=x#part', new_slug: 'ordinary', status: 'migrated', owner_hub: 'invest' },
        { old_url_guess: '/old/tax', new_slug: 'p2p-named', status: 'merged' },
      ] },
    ], paths);
    expect(claims.get('/old/ordinary')?.[0]?.target).toBe('https://oriz.in/guides/invest/p2p/ordinary/');
    expect(claims.get('/old/tax')?.[0]?.target).toBe('https://oriz.in/blog/tax/p2p-named/');
    const { targets } = resolveClaims(claims, new Map());
    const redirects = toItems(targets).filter((i) => i.redirect.source_url.startsWith('oriz.in/old/ordinary'));
    expect(redirects).toHaveLength(2);
    expect(redirects.every((i) => i.redirect.preserve_query_string && i.redirect.status_code === 301)).toBe(true);
    expect(() => collectClaims([{ hub: 'invest', items: [
      { old_url_guess: '/old/ordinary', new_slug: 'ordinary', status: 'migrated' },
    ] }], new Map([['invest/ordinary', 'https://example.org/ordinary/']]))).toThrow(/canonical path/i);
  });

  it('keeps the live pick for a conflict and reports others as unresolved', () => {
    const { claims } = collectClaims(hubs);
    const kept = resolveClaims(claims, new Map([['oriz.in/shared', 'https://oriz.in/blog/invest/inv/']]));
    expect(kept.unresolved).toEqual([]);
    expect(kept.keptPicks).toEqual(['/shared']);
    expect(kept.targets.get('/shared')).toBe('https://oriz.in/blog/invest/inv/');

    const open = resolveClaims(claims, new Map());
    expect(open.unresolved.map((u) => u.path)).toEqual(['/shared']);
  });

  it('lists each path with and without the slash, 301, query kept, and diffs against the live list', () => {
    const items = toItems(new Map([['/old/a', 'https://oriz.in/blog/tax/a/']]));
    expect(items).toEqual([
      {
        redirect: {
          source_url: 'oriz.in/old/a',
          target_url: 'https://oriz.in/blog/tax/a/',
          status_code: 301,
          preserve_query_string: true,
        },
      },
      {
        redirect: {
          source_url: 'oriz.in/old/a/',
          target_url: 'https://oriz.in/blog/tax/a/',
          status_code: 301,
          preserve_query_string: true,
        },
      },
    ]);
    const live = [
      {
        redirect: {
          source_url: 'oriz.in/old/a',
          target_url: 'https://oriz.in/blog/tax/old/',
          status_code: 301,
          preserve_query_string: true,
        },
      },
      {
        redirect: {
          source_url: 'oriz.in/gone',
          target_url: 'https://oriz.in/x/',
          status_code: 301,
          preserve_query_string: true,
        },
      },
    ];
    const diff = diffItems(items, live);
    expect(diff.added).toEqual(['oriz.in/old/a/']);
    expect(diff.removed).toEqual(['oriz.in/gone']);
    expect(diff.changed).toHaveLength(1);
    expect(targetMap(live).get('oriz.in/gone')).toBe('https://oriz.in/x/');
  });

  it('flags targets that do not answer 200, using a mocked fetch', async () => {
    const fetchImpl = vi.fn(
      async (url: string) => new Response('', { status: url.endsWith('/bad/') ? 404 : 200 }),
    );
    const failed = await checkTargets(
      ['https://oriz.in/ok/', 'https://oriz.in/bad/', 'https://oriz.in/ok/'],
      fetchImpl,
    );
    expect(failed).toEqual([{ url: 'https://oriz.in/bad/', status: 404 }]);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});

describe('Cloudflare lists client (mocked fetch, no network)', () => {
  const ok = (result: unknown, extra: Record<string, unknown> = {}) =>
    new Response(JSON.stringify({ success: true, errors: [], result, ...extra }), { status: 200 });

  it('finds the existing list and refuses a missing one', async () => {
    const fetchImpl = vi.fn(async () =>
      ok([{ id: 'L1', name: 'oriz_blog_migration', kind: 'redirect', num_items: 2 }]),
    );
    const cf = new CloudflareLists('acct', 'token', fetchImpl);
    expect((await cf.findList('oriz_blog_migration')).id).toBe('L1');
    await expect(cf.findList('other')).rejects.toThrow(/No list named/);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.cloudflare.com/client/v4/accounts/acct/rules/lists');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer token');
  });

  it('pages through items, replaces them and waits for the bulk operation', async () => {
    const r = {
      source_url: 'oriz.in/a',
      target_url: 'https://oriz.in/b/',
      status_code: 301,
      preserve_query_string: true,
    };
    const responses = [
      ok([{ id: '1', redirect: r }], { result_info: { cursors: { after: 'c2' } } }),
      ok([{ id: '2', redirect: { ...r, source_url: 'oriz.in/a/' } }], { result_info: { cursors: {} } }),
      ok({ operation_id: 'op1' }),
      ok({ status: 'running' }),
      ok({ status: 'completed' }),
    ];
    const fetchImpl = vi.fn(async (_url: string, _init?: RequestInit) => responses.shift() as Response);
    const cf = new CloudflareLists('acct', 'token', fetchImpl, async () => {});
    const items = await cf.listItems('L1');
    expect(items.map((i) => i.redirect.source_url)).toEqual(['oriz.in/a', 'oriz.in/a/']);
    expect(String(fetchImpl.mock.calls[1]?.[0])).toContain('cursor=c2');
    expect(await cf.replaceItems('L1', items)).toBe('op1');
    expect(fetchImpl.mock.calls[2]?.[1]?.method).toBe('PUT');
    await cf.waitForOperation('op1');
    expect(fetchImpl).toHaveBeenCalledTimes(5);
  });

  it('surfaces API errors', async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ success: false, errors: [{ message: 'denied' }], result: null }), {
          status: 403,
        }),
    );
    await expect(new CloudflareLists('a', 't', fetchImpl).findList('x')).rejects.toThrow(/denied/);
  });
});

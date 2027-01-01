import { buildRssXml } from '~/lib/feed.ts';
import { getFeedItems } from '~/lib/snapshot.ts';

export function GET() {
  return new Response(buildRssXml(getFeedItems()), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}

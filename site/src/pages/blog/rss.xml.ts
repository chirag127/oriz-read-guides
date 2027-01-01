import { getNoteMetas } from '~/lib/note-entries.ts';
import { buildNotesRss } from '~/lib/notes.ts';

export async function GET() {
  return new Response(buildNotesRss(await getNoteMetas()), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}

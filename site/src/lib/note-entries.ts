// Loads published notes from the content collection (drafts are left out of pages, the index and the feed).
import { getCollection } from 'astro:content';
import { buildNoteSeries, type NoteMeta, sortNotes } from './notes.ts';

export async function getNotes() {
  const entries = await getCollection('notes');
  buildNoteSeries(entries.map((entry) => ({ id: entry.id, draft: entry.data.draft, series: entry.data.series })));
  return entries.filter((entry) => !entry.data.draft).sort((a, b) => b.data.published.localeCompare(a.data.published));
}

export async function getNoteMetas(): Promise<NoteMeta[]> {
  const entries = await getNotes();
  return sortNotes(
    entries.map((e) => ({
      slug: e.id,
      title: e.data.title,
      description: e.data.description,
      kind: e.data.kind,
      published: e.data.published,
      updated: e.data.updated,
      tags: e.data.tags,
      series: e.data.series,
    })),
  );
}

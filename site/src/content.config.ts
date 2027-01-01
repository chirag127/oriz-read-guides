import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// YAML reads an unquoted 2026-12-12 as a Date, so accept both and keep a YYYY-MM-DD string.
const date = z.coerce.date().transform((d) => d.toISOString().slice(0, 10));

// The /notes/ blog: personal essays, news takes and short notes.
const notes = defineCollection({
  loader: glob({ base: './src/content/notes', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string().min(3),
    description: z.string().min(10),
    kind: z.enum(['essay', 'take', 'note']),
    published: date,
    updated: date.optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    series: z.object({
      id: z.string().trim().min(1),
      title: z.string().trim().min(1),
      order: z.number().int().positive(),
    }).optional(),
  }),
});

export const collections = { notes };

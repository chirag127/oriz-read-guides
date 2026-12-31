/** An article's kind is part of its identity: guide and blog IDs may overlap. */
export interface ArticleRef {
  readonly kind: 'guide' | 'blog';
  readonly id: string;
}

export interface SeriesManifest {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly articles: readonly ArticleRef[];
}

/** The caller supplies all targets, including drafts, so draft references can be rejected. */
export interface SeriesArticle extends ArticleRef {
  readonly draft?: boolean;
}

/** Validate authored series against the supplied article catalogue. */
export function assertSeries(raw: unknown, catalogue: readonly SeriesArticle[]): SeriesManifest[] {
  if (!Array.isArray(raw)) throw new Error('series must be an array');
  const targets = new Map<ArticleRef['kind'], Map<string, SeriesArticle>>();
  for (const article of catalogue) {
    let byId = targets.get(article.kind);
    if (!byId) targets.set(article.kind, (byId = new Map()));
    byId.set(article.id, article);
  }
  const ids = new Set<string>();
  return raw.map((value: unknown, index) => {
    const series = (value ?? {}) as Partial<SeriesManifest>;
    const where = `series ${index} (${series.id})`;
    if (typeof series.id !== 'string' || !series.id.trim()) throw new Error(`${where}: missing id`);
    if (ids.has(series.id)) throw new Error(`${where}: duplicate id`);
    ids.add(series.id);
    if (typeof series.title !== 'string' || !series.title.trim()) throw new Error(`${where}: missing title`);
    if (typeof series.description !== 'string' || !series.description.trim()) throw new Error(`${where}: missing description`);
    if (!Array.isArray(series.articles) || series.articles.length === 0) throw new Error(`${where}: empty articles`);
    const seen = new Map<ArticleRef['kind'], Set<string>>();
    for (const value of series.articles as unknown[]) {
      const ref = (value ?? {}) as Partial<ArticleRef>;
      if ((ref.kind !== 'guide' && ref.kind !== 'blog') || typeof ref.id !== 'string' || !ref.id.trim()) {
        throw new Error(`${where}: invalid article reference`);
      }
      let kindIds = seen.get(ref.kind);
      if (!kindIds) seen.set(ref.kind, (kindIds = new Set()));
      if (kindIds.has(ref.id)) throw new Error(`${where}: duplicate article ${ref.kind}/${ref.id}`);
      kindIds.add(ref.id);
      const target = targets.get(ref.kind)?.get(ref.id);
      if (!target) throw new Error(`${where}: missing article ${ref.kind}/${ref.id}`);
      if (target.draft) throw new Error(`${where}: draft article ${ref.kind}/${ref.id}`);
    }
    return series as SeriesManifest;
  });
}

/** Only the selected manifest defines a sequence; standalone and nonmember articles have none. */
export function seriesNeighbours(
  series: SeriesManifest | undefined,
  article: ArticleRef,
): { prev: ArticleRef | undefined; next: ArticleRef | undefined } {
  const index = series?.articles.findIndex((ref) => ref.kind === article.kind && ref.id === article.id) ?? -1;
  if (!series || index < 0) return { prev: undefined, next: undefined };
  return { prev: series.articles[index - 1], next: series.articles[index + 1] };
}

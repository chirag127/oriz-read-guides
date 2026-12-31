import type { Guide } from '@/site/scripts/lib/guide-builder'
import { resolveDifficulty, resolveSeries } from '@/src/lib/areas'
export interface SortedGuides {
  guides: Guide[]
  previous: Map<string, Guide>
  next: Map<string, Guide>
}
export function sortGuides(guides: Guide[]): SortedGuides {
  const seriesGuides: Guide[] = []
  const unsequencedGuides: Guide[] = []
  for (const g of guides) {
    if (g.series && g.orderInSeries !== null) seriesGuides.push(g)
    else unsequencedGuides.push(g)
  }
  seriesGuides.sort((a, b) => (a.orderInSeries ?? 0) - (b.orderInSeries ?? 0))
  const previousMap = new Map<string, Guide>()
  const nextMap = new Map<string, Guide>()
  for (let i = 0; i < seriesGuides.length; i++) {
    if (i > 0) previousMap.set(seriesGuides[i].slug, seriesGuides[i - 1])
    if (i < seriesGuides.length - 1) nextMap.set(seriesGuides[i].slug, seriesGuides[i + 1])
  }
  const sortedUnsequenced = unsequencedGuides.sort((a, b) => a.title.localeCompare(b.title))
  return {
    guides: [...seriesGuides, ...sortedUnsequenced],
    previous: previousMap,
    next: nextMap
  }
}
export function getPreviousInSeries(guides: Guide[], currentSlug: string): Guide | null {
  const current = guides.find((g) => g.slug === currentSlug)
  if (!current || !current.series) return null
  const seriesGuides = guides.filter((g) => g.series === current.series && g.orderInSeries !== null)
  const index = seriesGuides.findIndex((g) => g.slug === currentSlug)
  if (index === -1 || index <= 0) return null
  return seriesGuides[index - 1]
}
export function getNextInSeries(guides: Guide[], currentSlug: string): Guide | null {
  const current = guides.find((g) => g.slug === currentSlug)
  if (!current || !current.series) return null
  const seriesGuides = guides.filter((g) => g.series === current.series && g.orderInSeries !== null)
  const index = seriesGuides.findIndex((g) => g.slug === currentSlug)
  if (index === -1 || index >= seriesGuides.length - 1) return null
  return seriesGuides[index + 1]
}
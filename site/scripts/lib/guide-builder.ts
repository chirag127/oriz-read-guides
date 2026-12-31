import { resolveDifficulty, resolveSeries } from '@/src/lib/areas'
export interface Guide {
  hub: string
  slug: string
  title: string
  difficulty: DifficultyLevel
  series: string | null
  orderInSeries: number | null
}
export function buildGuide(hub: string, slug: string, metadata?: { difficulty?: DifficultyLevel; series?: string; orderInSeries?: number }): Guide {
  const diff = resolveDifficulty(metadata)
  const { series, orderInSeries: ord } = resolveSeries(metadata ?? {})
  return { hub, slug, title: metadata?.title ?? slug, difficulty: diff, series, orderInSeries: ord }
}
export function buildGuidesFromDir(hub: string, files: Array<{ slug: string; metadata?: any }>): Guide[] {
  return files.map((f) => buildGuide(hub, f.slug, f.metadata))
}
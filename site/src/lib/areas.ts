export type DifficultyLevel = 'unknown' | 'beginner' | 'intermediate' | 'advanced' | 'expert'
export interface AreaMetadata {
  difficulty?: DifficultyLevel
  series?: string | null
  orderInSeries?: number | null
}
export function resolveDifficulty(metadata: AreaMetadata | undefined): DifficultyLevel {
  if (metadata?.difficulty) return metadata.difficulty
  return 'unknown'
}
export function resolveSeries(metadata: AreaMetadata | undefined): { series: string | null; orderInSeries: number | null } {
  if (!metadata?.series) return { series: null, orderInSeries: null }
  return { series: metadata.series, orderInSeries: metadata.orderInSeries ?? null }
}
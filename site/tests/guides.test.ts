import { describe, it, expect } from 'vitest'
import { sortGuides, getPreviousInSeries, getNextInSeries } from '@/site/src/lib/guides'
describe('Guide difficulty and series navigation', () => {
  describe('difficulty representation', () => {
    it('should use explicitly authored difficulty when supplied', () => {
      const { guides } = sortGuides([{ hub: 'test', slug: 'a', title: 'A', difficulty: 'advanced', series: 's1', orderInSeries: 1 }])
      expect(guides[0].difficulty).toBe('advanced')
    })
    it('should represent absent difficulty as unknown, not inferred from slugs or titles', () => {
      const { guides } = sortGuides([{ hub: 'test', slug: 'beginner-tutorial', title: 'Beginner Tutorial', difficulty: undefined, series: null }])
      expect(guides[0].difficulty).toBe('unknown')
    })
    it('should default to unknown even when slug suggests a level', () => {
      const { guides } = sortGuides([{ hub: 'test', slug: 'advanced-topic', title: 'Advanced Topic', difficulty: undefined, series: null }])
      expect(guides[0].difficulty).toBe('unknown')
    })
  })
  describe('authored series ordering', () => {
    it('should sort guides by authored series order for nav', () => {
      const { guides, previous, next } = sortGuides([
        { hub: 'test', slug: 'third', title: 'Third', difficulty: 'advanced', series: 's1', orderInSeries: 3 },
        { hub: 'test', slug: 'first', title: 'First', difficulty: 'beginner', series: 's1', orderInSeries: 1 },
        { hub: 'test', slug: 'second', title: 'Second', difficulty: 'intermediate', series: 's1', orderInSeries: 2 }
      ])
      expect(guides[0].slug).toBe('first')
      expect(guides[1].slug).toBe('second')
      expect(guides[2].slug).toBe('third')
      expect(getPreviousInSeries(guides, 'third')).toEqual(guides[1])
      expect(getNextInSeries(guides, 'first')).toEqual(guides[1])
    })
    it('should return null previous for first guide in series', () => {
      const { previous } = sortGuides([{ hub: 'test', slug: 'first', title: 'First', difficulty: 'beginner', series: 's1', orderInSeries: 1 }])
      expect(previous.get('first')).toBeUndefined()
    })
    it('should return null next for last guide in series', () => {
      const { next } = sortGuides([{ hub: 'test', slug: 'last', title: 'Last', difficulty: 'advanced', series: 's1', orderInSeries: 3 }])
      expect(next.get('last')).toBeUndefined()
    })
    it('should have no implied sequence for articles without an authored series', () => {
      const { guides, previous, next } = sortGuides([
        { hub: 'test', slug: 'no-series-1', title: 'No Series 1', difficulty: 'unknown', series: null },
        { hub: 'test', slug: 'no-series-2', title: 'No Series 2', difficulty: 'unknown', series: null }
      ])
      expect(previous.get('no-series-1')).toBeUndefined()
      expect(next.get('no-series-1')).toBeUndefined()
      expect(previous.get('no-series-2')).toBeUndefined()
      expect(next.get('no-series-2')).toBeUndefined()
      expect(getPreviousInSeries(guides, 'no-series-1')).toBeNull()
      expect(getNextInSeries(guides, 'no-series-2')).toBeNull()
    })
    it('should handle invalid/missing series references explicitly without creating unrelated neighbours', () => {
      const { guides, previous, next } = sortGuides([{ hub: 'test', slug: 'a', title: 'A', difficulty: 'beginner', series: 's1', orderInSeries: 1 }])
      expect(previous.get('a')).toBeUndefined()
      expect(next.get('a')).toBeUndefined()
      expect(getPreviousInSeries(guides, 'a')).toBeNull()
      expect(getNextInSeries(guides, 'a')).toBeNull()
    })
    it('should preserve hub/slug guide IDs and not reorder based on heuristic level sorting', () => {
      const { guides } = sortGuides([
        { hub: 'test', slug: 'z-slug', title: 'Z Guide', difficulty: 'unknown', series: null },
        { hub: 'test', slug: 'a-slug', title: 'A Guide', difficulty: 'unknown', series: 's1', orderInSeries: 1 }
      ])
      expect(guides[0].slug).toBe('a-slug')
      expect(guides[1].slug).toBe('z-slug')
    })
  })
}
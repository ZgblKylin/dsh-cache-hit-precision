import { describe, expect, it } from 'vitest'
import { correctedCacheHitPercent } from '../src/client/percent.ts'

describe('correctedCacheHitPercent', () => {
  it('returns null when no usage is available', () => {
    expect(correctedCacheHitPercent(undefined)).toBeNull()
  })

  it('returns null when nothing was billed on the input side', () => {
    expect(correctedCacheHitPercent({
      uncachedInputTokens: 0,
      outputTokens: 10,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
    })).toBeNull()
  })

  it('keeps two decimal places', () => {
    expect(correctedCacheHitPercent({
      uncachedInputTokens: 104,
      outputTokens: 0,
      cacheReadTokens: 896,
      cacheWriteTokens: 0,
    })).toBe('89.60')
    expect(correctedCacheHitPercent({
      uncachedInputTokens: 1_044,
      outputTokens: 0,
      cacheReadTokens: 8_956,
      cacheWriteTokens: 0,
    })).toBe('89.56')
  })

  it('includes cache writes in the denominator like the stock stats line', () => {
    expect(correctedCacheHitPercent({
      uncachedInputTokens: 50,
      outputTokens: 0,
      cacheReadTokens: 40,
      cacheWriteTokens: 10,
    })).toBe('40.00')
  })

  it('rounds to the nearest two-decimal value', () => {
    expect(correctedCacheHitPercent({
      uncachedInputTokens: 2,
      outputTokens: 0,
      cacheReadTokens: 1,
      cacheWriteTokens: 0,
    })).toBe('33.33')
    expect(correctedCacheHitPercent({
      uncachedInputTokens: 1,
      outputTokens: 0,
      cacheReadTokens: 199_988,
      cacheWriteTokens: 0,
    })).toBe('99.99')
  })

  it('caps at 99.99% and never shows 100%', () => {
    expect(correctedCacheHitPercent({
      uncachedInputTokens: 0,
      outputTokens: 0,
      cacheReadTokens: 1_000,
      cacheWriteTokens: 0,
    })).toBe('99.99')
    expect(correctedCacheHitPercent({
      uncachedInputTokens: 5,
      outputTokens: 0,
      cacheReadTokens: 99_995,
      cacheWriteTokens: 0,
    })).toBe('99.99')
  })
})

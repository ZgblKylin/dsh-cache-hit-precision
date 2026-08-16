/**
 * Display-value math for the composer stats line's cache-hit segment.
 *
 * The stock StatsLine rounds the durable token-usage projection to an
 * integer percent. This module computes the same share at two-decimal
 * precision and caps it at 99.99% so a fully cached session never shows
 * 100%.
 */

/**
 * Durable provider usage buckets for the complete session log — the shape
 * of dsh-token-meter's `TokenUsageProjection`, restated locally so the
 * plugin never imports harness packages at runtime.
 */
export interface TokenUsageProjectionLike {
  /** Provider input tokens billed at full price. */
  uncachedInputTokens: number
  /** Provider output tokens billed. */
  outputTokens: number
  /** Prompt tokens served from the provider cache. */
  cacheReadTokens: number
  /** Prompt tokens written into the provider cache. */
  cacheWriteTokens: number
}

/** Display cap: a full hit rounds to 99.99% instead of showing 100%. */
const MAX_PERCENT = 99.99

/**
 * Cache-hit share of prompt-side input as a two-decimal display string.
 *
 * Mirrors the stock StatsLine denominator (the three disjoint billing
 * buckets: uncached input, cache reads, cache writes). Returns null when
 * nothing was billed on the input side, so the caller leaves the product's
 * own omission logic untouched.
 * @param usage - the session's token-usage projection value.
 * @returns a string like `"89.56"`, or null when no input was billed.
 */
export function correctedCacheHitPercent(usage: TokenUsageProjectionLike | undefined): string | null {
  if (usage === undefined) return null
  const billed = usage.uncachedInputTokens + usage.cacheReadTokens + usage.cacheWriteTokens
  if (billed <= 0) return null
  const raw = usage.cacheReadTokens / billed * 100
  const rounded = Math.round(raw * 100) / 100
  return Math.min(MAX_PERCENT, rounded).toFixed(2)
}

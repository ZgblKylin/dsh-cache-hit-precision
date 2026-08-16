/**
 * DOM rewrite of the stock stats line's cache-hit group.
 *
 * The stock StatsLine (dsh-client-ui-conversation) renders one group span
 * per stat inside the composer dock outlet anchor
 * (`[data-slot="conversation.composer.dock"]`); the cache-hit group is
 * `缓存命中 <integer>%` (zh) or `Cache hit <integer>%` (en). This module
 * rewrites that span's digits at two-decimal precision while keeping the
 * product's label text, and remembers every write so the Cordis effect
 * disposer can restore exactly what this activation changed.
 */

/** Stock cache-hit group spans in the two shipped locales. */
const CACHE_HIT_PATTERN = /^(缓存命中|Cache hit)\s+(\d+(?:\.\d+)?)%$/

/** Stable slot-outlet anchor around every `conversation.composer.dock` entry. */
export const DOCK_ANCHOR_SELECTOR = "[data-slot='conversation.composer.dock']"

/** One owned write: the product text it covered and the text written over it. */
interface PatchRecord {
  original: string
  patched: string
}

/**
 * Tracks the DOM writes of one plugin activation so disposal restores only
 * what it changed.
 */
export class StatsPatchLedger {
  private readonly records = new Map<Element, PatchRecord>()

  /**
   * Rewrite every stock cache-hit group under `root` to the given display
   * string. Elements whose text already equals the target are left alone.
   * @param root - scan root (normally `document`).
   * @param target - two-decimal display string such as `"89.56"`.
   * @returns whether any element changed in this pass.
   */
  rewrite(root: ParentNode, target: string): boolean {
    let changed = false
    for (const anchor of root.querySelectorAll(DOCK_ANCHOR_SELECTOR)) {
      for (const element of anchor.querySelectorAll('span')) {
        const current = element.textContent ?? ''
        const match = CACHE_HIT_PATTERN.exec(current)
        if (match === null) continue
        const patched = `${match[1]} ${target}%`
        if (current === patched) continue
        const previous = this.records.get(element)
        // Keep the latest product rendering as the restore baseline; our own
        // previous write (current === previous.patched) must not become it.
        const original = previous !== undefined && current === previous.patched
          ? previous.original
          : current
        this.records.set(element, { original, patched })
        element.textContent = patched
        changed = true
      }
    }
    return changed
  }

  /**
   * Restore every element still showing this activation's text and forget
   * the ledger. Elements the product re-rendered since the last write are
   * left alone — their current text is the product's.
   */
  restore(): void {
    for (const [element, record] of this.records) {
      if (element.textContent === record.patched) element.textContent = record.original
    }
    this.records.clear()
  }
}

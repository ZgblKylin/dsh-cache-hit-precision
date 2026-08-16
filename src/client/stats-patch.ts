/**
 * DOM rewrite of the stock stats line's cache-hit text.
 *
 * The stock StatsLine (dsh-client-ui-conversation) renders one group span
 * per stat inside the composer dock outlet anchor
 * (`[data-slot="conversation.composer.dock"]`); the cache-hit group is
 * `缓存命中 <integer>%` (zh) or `Cache hit <integer>%` (en). The same
 * line also feeds the product's native hover tooltip — a leaf
 * `[role="tooltip"]` bubble inside the same anchor that shows the full
 * line while the row is truncated. This module rewrites the cache-hit
 * digits in both surfaces at two-decimal precision while keeping every
 * other character, and remembers each write so the Cordis effect disposer
 * can restore exactly what this activation changed.
 */

/** Cache-hit segment anywhere in a leaf's text (group span or tooltip line). */
const CACHE_HIT_ANYWHERE = /^(.*?)(缓存命中|Cache hit)\s+(\d+(?:\.\d+)?)%(.*)$/s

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
   * Rewrite the cache-hit digits under `root` to the given display string —
   * in the stock group span and in the native tooltip line alike. Only leaf
   * elements are touched: the stats root's textContent concatenates its
   * child groups, and writing it back would destroy the product's DOM.
   * Elements whose digits already equal the target are left alone.
   * @param root - scan root (normally `document`).
   * @param target - two-decimal display string such as `"89.56"`.
   * @returns whether any element changed in this pass.
   */
  rewrite(root: ParentNode, target: string): boolean {
    let changed = false
    for (const anchor of root.querySelectorAll(DOCK_ANCHOR_SELECTOR)) {
      for (const element of anchor.querySelectorAll('*')) {
        if (element.children.length > 0) continue
        const current = element.textContent ?? ''
        const match = CACHE_HIT_ANYWHERE.exec(current)
        if (match === null) continue
        const patched = `${match[1]}${match[2]} ${target}%${match[4]}`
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
      // Tooltip bubbles unmount on every hover-out; forget records for
      // detached elements so the ledger cannot grow per hover cycle.
      for (const element of this.records.keys()) {
        if (!element.isConnected) this.records.delete(element)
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

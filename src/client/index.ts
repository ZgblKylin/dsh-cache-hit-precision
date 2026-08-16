/**
 * dsh-cache-hit-precision browser half: the composer stats line's
 * cache-hit group keeps two decimal places and never shows 100%.
 *
 * The plugin reads the current session's `tokenUsage` projection through
 * the client runtime's outward `ctx.sessions` face — the same durable
 * source the stock StatsLine rounds to an integer — computes the
 * two-decimal share capped at 99.99%, and rewrites the digits in the
 * stock group span and in the native hover tooltip's copy of the line.
 * Every DOM write is tracked by the ledger and restored when the fiber
 * disposes.
 */
import { correctedCacheHitPercent, type TokenUsageProjectionLike } from './percent.ts'
import { DOCK_ANCHOR_SELECTOR, StatsPatchLedger } from './stats-patch.ts'

/** Bare observable face (the client runtime's ObservableSnapshot contract). */
interface ObservableSnapshotLike<T> {
  getSnapshot(): T
  subscribe(listener: () => void): () => void
}

/** Outward sessions face slice used here (dsh-client-runtime's ISessions). */
interface SessionsLike {
  list: ObservableSnapshotLike<{ current: string | undefined }>
  binding(id: string): {
    session: { projections: { faceOf(key: string): ObservableSnapshotLike<unknown> } }
  } | undefined
}

/** Client Cordis context slice: the sessions kernel face plus ctx.effect. */
interface ClientContextLike {
  sessions: SessionsLike
  effect(disposer: () => () => void, label?: string): void
}

/** Required client service: the sessions kernel face. */
export const inject = ['sessions']

/** Whether a mutation can have changed the stats line under the dock anchor. */
function touchesDock(record: MutationRecord): boolean {
  const target = record.target
  const element = target instanceof Element
    ? target
    : target instanceof Text
      ? target.parentElement
      : null
  if (element !== null
    && (element.matches(DOCK_ANCHOR_SELECTOR) || element.closest(DOCK_ANCHOR_SELECTOR) !== null)) {
    return true
  }
  for (const node of record.addedNodes) {
    if (node instanceof Element
      && (node.matches(DOCK_ANCHOR_SELECTOR) || node.querySelector(DOCK_ANCHOR_SELECTOR) !== null)) {
      return true
    }
  }
  return false
}

/**
 * Browser plugin body: follow the current session's token-usage projection
 * and keep the stats line's cache-hit digits at two-decimal precision.
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContextLike): void {
  const sessions = ctx.sessions
  const ledger = new StatsPatchLedger()

  let usageFace: ObservableSnapshotLike<unknown> | undefined
  let unsubscribeUsage: (() => void) | undefined
  let unsubscribeList: (() => void) | undefined
  let observer: MutationObserver | undefined

  // Cleanup is registered before the wiring below so disposal always
  // retracts the subscriptions, the observer, and every DOM write.
  ctx.effect(() => () => {
    unsubscribeList?.()
    unsubscribeUsage?.()
    observer?.disconnect()
    ledger.restore()
  }, 'dsh-cache-hit-precision: two-decimal cache-hit stats')

  const rewrite = (): void => {
    const usage = usageFace?.getSnapshot() as TokenUsageProjectionLike | undefined
    const target = correctedCacheHitPercent(usage)
    if (target !== null) ledger.rewrite(document, target)
  }

  const followCurrent = (): void => {
    const id = sessions.list.getSnapshot().current
    const face = id === undefined
      ? undefined
      : sessions.binding(id)?.session.projections.faceOf('tokenUsage')
    if (face !== usageFace) {
      unsubscribeUsage?.()
      unsubscribeUsage = face?.subscribe(rewrite)
      usageFace = face
    }
    rewrite()
  }

  unsubscribeList = sessions.list.subscribe(followCurrent)
  followCurrent()

  // The stock row re-renders on turn activity (counts, durations) without a
  // projection change; the observer re-applies the precise digits whenever a
  // mutation lands inside the dock anchor.
  observer = new MutationObserver((records) => {
    if (records.some(touchesDock)) rewrite()
  })
  observer.observe(document.body, { childList: true, characterData: true, subtree: true })
}

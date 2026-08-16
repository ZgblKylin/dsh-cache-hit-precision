// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { StatsPatchLedger } from '../src/client/stats-patch.ts'

function mountDock(): HTMLElement {
  const anchor = document.createElement('div')
  anchor.setAttribute('data-slot', 'conversation.composer.dock')
  const statsRoot = document.createElement('div')
  anchor.append(statsRoot)
  document.body.append(anchor)
  return anchor
}

function group(anchor: HTMLElement, text: string): HTMLSpanElement {
  const span = document.createElement('span')
  span.textContent = text
  anchor.append(span)
  return span
}

describe('StatsPatchLedger', () => {
  it('rewrites the stock cache-hit digits to two decimals and restores them', () => {
    const anchor = mountDock()
    const span = group(anchor, '缓存命中 90%')
    const ledger = new StatsPatchLedger()
    expect(ledger.rewrite(document, '89.56')).toBe(true)
    expect(span.textContent).toBe('缓存命中 89.56%')
    expect(ledger.rewrite(document, '89.56')).toBe(false)
    ledger.restore()
    expect(span.textContent).toBe('缓存命中 90%')
    anchor.remove()
  })

  it('keeps the english label intact', () => {
    const anchor = mountDock()
    const span = group(anchor, 'Cache hit 90%')
    const ledger = new StatsPatchLedger()
    ledger.rewrite(document, '89.56')
    expect(span.textContent).toBe('Cache hit 89.56%')
    ledger.restore()
    expect(span.textContent).toBe('Cache hit 90%')
    anchor.remove()
  })

  it('ignores other stats groups', () => {
    const anchor = mountDock()
    const cache = group(anchor, '缓存命中 90%')
    const tokens = group(anchor, '输入 100 tok · 输出 5 tok')
    const ledger = new StatsPatchLedger()
    expect(ledger.rewrite(document, '89.56')).toBe(true)
    expect(cache.textContent).toBe('缓存命中 89.56%')
    expect(tokens.textContent).toBe('输入 100 tok · 输出 5 tok')
    anchor.remove()
  })

  it('rebases the restore baseline when the product re-renders between writes', () => {
    const anchor = mountDock()
    const span = group(anchor, '缓存命中 90%')
    const ledger = new StatsPatchLedger()
    ledger.rewrite(document, '89.56')
    span.textContent = '缓存命中 91%'
    ledger.rewrite(document, '90.12')
    expect(span.textContent).toBe('缓存命中 90.12%')
    ledger.restore()
    expect(span.textContent).toBe('缓存命中 91%')
    anchor.remove()
  })

  it('leaves product re-renders alone when they happened after the last write', () => {
    const anchor = mountDock()
    const span = group(anchor, '缓存命中 90%')
    const ledger = new StatsPatchLedger()
    ledger.rewrite(document, '89.56')
    span.textContent = '缓存命中 92%'
    ledger.restore()
    expect(span.textContent).toBe('缓存命中 92%')
    anchor.remove()
  })
})

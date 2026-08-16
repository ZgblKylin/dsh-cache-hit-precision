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

  it('rewrites the cache-hit segment inside the native hover tooltip line', () => {
    const anchor = mountDock()
    const bubble = document.createElement('span')
    bubble.setAttribute('role', 'tooltip')
    bubble.textContent = '1 轮 · 1 步 | 缓存命中 90% | 输入 100 tok · 输出 5 tok'
    anchor.append(bubble)
    const ledger = new StatsPatchLedger()
    expect(ledger.rewrite(document, '89.56')).toBe(true)
    expect(bubble.textContent).toBe('1 轮 · 1 步 | 缓存命中 89.56% | 输入 100 tok · 输出 5 tok')
    expect(ledger.rewrite(document, '89.56')).toBe(false)
    ledger.restore()
    expect(bubble.textContent).toBe('1 轮 · 1 步 | 缓存命中 90% | 输入 100 tok · 输出 5 tok')
    anchor.remove()
  })

  it('keeps parent elements with child groups untouched', () => {
    const anchor = mountDock()
    const statsRoot = document.createElement('div')
    const cache = group(statsRoot, '缓存命中 90%')
    const tokens = group(statsRoot, '输入 100 tok · 输出 5 tok')
    anchor.append(statsRoot)
    const ledger = new StatsPatchLedger()
    expect(ledger.rewrite(document, '89.56')).toBe(true)
    expect(statsRoot.children).toHaveLength(2)
    expect(cache.textContent).toBe('缓存命中 89.56%')
    expect(tokens.textContent).toBe('输入 100 tok · 输出 5 tok')
    anchor.remove()
  })
})

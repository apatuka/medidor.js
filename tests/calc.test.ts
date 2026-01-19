import { describe, it, expect } from 'vitest'
import { calcBlockAmount, calcIva10FromTotal, parseNumberLoose } from '../src/lib/calc'

describe('calcIva10FromTotal (IVA incluido)', () => {
  it('11000 -> IVA 1000, gravado 10000', () => {
    const r = calcIva10FromTotal(11000)
    expect(r.iva).toBe(1000)
    expect(r.gravado).toBe(10000)
  })

  it('0 -> IVA 0, gravado 0', () => {
    const r = calcIva10FromTotal(0)
    expect(r.iva).toBe(0)
    expect(r.gravado).toBe(0)
  })
})

describe('parseNumberLoose', () => {
  it('parses digits with punctuation', () => {
    expect(parseNumberLoose('12.300')).toBe(12.3)
  })

  it('parses currency-like strings', () => {
    expect(parseNumberLoose('Gs. 55.000')).toBe(55)
  })

  it('returns null on empty', () => {
    expect(parseNumberLoose('')).toBeNull()
  })
})

describe('calcBlockAmount', () => {
  const blocks = [
    { upto: 10, price: 100 },
    { upto: 20, price: 200 },
    { upto: Infinity, price: 300 },
  ] as const

  it('5 => 5*100', () => {
    const r = calcBlockAmount(5, [...blocks])
    expect(r.total).toBe(500)
    expect(r.detail.length).toBe(1)
  })

  it('15 => 10*100 + 5*200', () => {
    const r = calcBlockAmount(15, [...blocks])
    expect(r.total).toBe(10 * 100 + 5 * 200)
    expect(r.detail.length).toBe(2)
  })

  it('0 => total 0', () => {
    const r = calcBlockAmount(0, [...blocks])
    expect(r.total).toBe(0)
    expect(r.detail.length).toBe(0)
  })
})

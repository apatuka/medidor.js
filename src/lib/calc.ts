export function formatPYG(n: number) {
  try {
    return new Intl.NumberFormat('es-PY').format(Math.round(n))
  } catch {
    return String(Math.round(n))
  }
}

export function parseNumberLoose(v: unknown): number | null {
  if (v == null) return null
  const s = String(v).replace(/[^0-9.]/g, '')
  if (!s) return null
  const num = Number(s)
  return Number.isFinite(num) ? num : null
}

export function calcIva10FromTotal(total: number) {
  const iva = Math.round(total / 11)
  const gravado = Math.max(0, Math.round(total - iva))
  return { iva, gravado }
}

export type TariffBlock = { upto: number | typeof Infinity; price: number }

export function calcBlockAmount(consumption: number, blocks: TariffBlock[]) {
  let remaining = Math.max(0, consumption)
  let lastUpto = 0
  const detail: { qty: number; price: number; amount: number; upto: number | typeof Infinity }[] = []

  for (const b of blocks) {
    const cap = b.upto === Infinity ? Infinity : b.upto
    const tranche = cap === Infinity ? remaining : Math.max(0, Math.min(remaining, cap - lastUpto))

    if (tranche > 0) {
      detail.push({ qty: tranche, price: b.price, amount: tranche * b.price, upto: b.upto })
      remaining -= tranche
    }

    lastUpto = cap === Infinity ? lastUpto : cap
    if (remaining <= 0) break
  }

  const total = detail.reduce((acc, d) => acc + d.amount, 0)
  return { total, detail }
}

export function daysAgoISO(isoDate: string) {
  const d = new Date(isoDate)
  if (Number.isNaN(d.getTime())) return ''
  const now = new Date()
  const diff = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24))
  if (diff <= 0) return 'hoy'
  if (diff === 1) return 'hace 1 día'
  return `hace ${diff} días`
}

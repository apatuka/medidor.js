import React, { useEffect, useMemo, useRef, useState } from 'react'
import { MOCK_CUSTOMERS, type Customer } from './mock/customers'
import {
  calcBlockAmount,
  calcIva10FromTotal,
  daysAgoISO,
  formatPYG,
  parseNumberLoose,
} from './lib/calc'
import ReceiptModal, { type ReceiptData } from './components/ReceiptModal'

type Toast = { kind: 'ok' | 'warn' | 'error'; title: string; message: string }

type SavePayload = {
  customerId: string
  meterId: string
  meterNumber: string
  readingAt: string
  lastReading: number
  currentReading: number
  eventType: 'normal' | 'rollover' | 'meter_change' | 'correction'
  note: string | null
  consumption: number
}

export default function App() {
  const searchRef = useRef<HTMLInputElement | null>(null)
  const readingRef = useRef<HTMLInputElement | null>(null)

  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Customer | null>(null)
  const [currentReading, setCurrentReading] = useState('')

  const [eventType, setEventType] = useState<SavePayload['eventType']>('normal')
  const [note, setNote] = useState('')

  const [toast, setToast] = useState<Toast | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingSave, setPendingSave] = useState<SavePayload | null>(null)

  const [receiptOpen, setReceiptOpen] = useState(false)
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null)
  const [receiptSeq, setReceiptSeq] = useState(43293)

  useEffect(() => {
    searchRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault()
        searchRef.current?.focus()
      }
      if (e.key === 'Escape') {
        if (confirmOpen || receiptOpen) return
        setCurrentReading('')
        setEventType('normal')
        setNote('')
        searchRef.current?.focus()
      }
      if (e.key === 'Enter') {
        if (confirmOpen || receiptOpen) return

        const active = document.activeElement
        const isSearch = active === searchRef.current
        const isReading = active === readingRef.current

        if (!selected && isSearch) {
          handleLookup()
          return
        }

        if (selected && (isReading || !isSearch)) {
          handleSave()
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selected, confirmOpen, receiptOpen, currentReading, eventType, note])

  const lookupCandidates = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return MOCK_CUSTOMERS.filter((c) => {
      return (
        c.code.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.meter.number.toLowerCase().includes(q)
      )
    })
  }, [query])

  function handleLookup() {
    const q = query.trim()
    if (!q) return

    if (lookupCandidates.length === 1) {
      selectCustomer(lookupCandidates[0])
      return
    }

    if (lookupCandidates.length > 1) {
      selectCustomer(lookupCandidates[0])
      setToast({
        kind: 'warn',
        title: 'Múltiples coincidencias',
        message: 'Se seleccionó automáticamente el primer resultado.',
      })
      return
    }

    setToast({
      kind: 'error',
      title: 'No encontrado',
      message: 'No hay abonado/medidor con ese código.',
    })
  }

  function selectCustomer(c: Customer) {
    setSelected(c)
    setCurrentReading('')
    setEventType('normal')
    setNote('')
    setToast(null)
    setTimeout(() => readingRef.current?.focus(), 0)
  }

  function resetSelection() {
    setSelected(null)
    setQuery('')
    setCurrentReading('')
    setEventType('normal')
    setNote('')
    setToast(null)
    setConfirmOpen(false)
    setPendingSave(null)
    setReceiptOpen(false)
    setReceiptData(null)
    setTimeout(() => searchRef.current?.focus(), 0)
  }

  const last = selected?.lastReading.value ?? null
  const currNum = parseNumberLoose(currentReading)

  const computed = useMemo(() => {
    if (!selected || currNum == null || last == null) {
      return {
        consumption: null as number | null,
        warn: null as string | null,
        preview: null as null | {
          fixed: number
          blocks: { qty: number; price: number; amount: number; upto: number | typeof Infinity }[]
          blockTotal: number
          subtotal: number
          tax: number
          total: number
        },
      }
    }

    const normalConsumption = currNum - last
    let consumption = normalConsumption

    if (eventType === 'rollover') {
      consumption = (selected.meter.maxValue - last) + currNum + 1
    }

    const negative = consumption < 0

    const hist = selected.history.map((h) => h.consumption).filter((x) => Number.isFinite(x))
    const avg = hist.length ? hist.reduce((a, b) => a + b, 0) / hist.length : null
    const outlier = avg != null ? consumption > avg * 3 : consumption > 500

    let warn: string | null = null
    if (negative && eventType === 'normal') {
      warn = "La lectura actual es menor a la anterior. Verificá el valor o seleccioná 'Rollover' / 'Cambio de medidor'."
    } else if (outlier) {
      warn = 'Consumo inusualmente alto comparado al historial. Verificá antes de confirmar.'
    }

    const tariff = selected.meter.tariff
    const block = calcBlockAmount(consumption, tariff.blocks)
    const subtotal = tariff.fixed + block.total
    const tax = subtotal * tariff.taxRate
    const total = subtotal + tax

    return {
      consumption,
      warn,
      preview: {
        fixed: tariff.fixed,
        blocks: block.detail,
        blockTotal: block.total,
        subtotal,
        tax,
        total,
      },
    }
  }, [selected, currNum, last, eventType])

  function buildSavePayload(): SavePayload | null {
    if (!selected) return null
    if (currNum == null) return null
    if (last == null) return null
    if (computed.consumption == null) return null

    return {
      customerId: selected.id,
      meterId: selected.meter.id,
      meterNumber: selected.meter.number,
      readingAt: new Date().toISOString(),
      lastReading: last,
      currentReading: currNum,
      eventType,
      note: note.trim() ? note.trim() : null,
      consumption: computed.consumption,
    }
  }

  function handleSave() {
    const payload = buildSavePayload()
    if (!payload) {
      setToast({
        kind: 'error',
        title: 'Falta información',
        message: 'Seleccioná un abonado e ingresá una lectura válida.',
      })
      return
    }

    if (computed.warn) {
      setPendingSave(payload)
      setConfirmOpen(true)
      return
    }

    commitSave(payload)
  }

  function commitSave(payload: SavePayload) {
    setToast({
      kind: 'ok',
      title: 'Lectura registrada',
      message: 'La lectura fue registrada correctamente.',
    })

    const period = new Date().toISOString().slice(0, 7)
    const concept = `Registro de medición de consumo (${period})`

    const qty = 1
    const unitPrice = 11000
    const lineTotal = qty * unitPrice
    const tax = calcIva10FromTotal(lineTotal)

    const receiptNo = `010-004-${String(receiptSeq).padStart(7, '0')}`

    setReceiptData({
      company: {
        name: 'MI EMPRESA S.A.',
        ruc: '80000000-0',
        address: 'Asunción, Paraguay',
        phone: '(097) 000 000',
      },
      receipt: {
        number: receiptNo,
        issuedAt: new Date().toISOString().slice(0, 10),
        currency: 'PYG',
        taxLabel: 'IVA 10%',
      },
      subscriber: {
        id: selected?.id ?? payload.customerId,
        code: selected?.code ?? '',
        name: selected?.name ?? '',
        address: selected?.address ?? '',
        meterNumber: selected?.meter.number ?? payload.meterNumber,
        meterType: selected?.meter.type ?? 'water',
        unit: selected?.meter.unit ?? '',
      },
      measurement: {
        lastReading: payload.lastReading,
        currentReading: payload.currentReading,
        consumption: payload.consumption,
        unit: selected?.meter.unit ?? '',
        eventType: payload.eventType,
        note: payload.note,
      },
      items: [
        {
          code: 'MS-READ',
          description: concept,
          qty,
          unit: 'servicio',
          unitPrice,
          taxRate: 10,
          lineTotal,
          tax,
        },
      ],
      totals: {
        subtotal: lineTotal,
        gravado10: tax.gravado,
        iva10: tax.iva,
        total: lineTotal,
      },
    })

    setReceiptOpen(true)
    setReceiptSeq((n) => n + 1)

    setSelected((prev) => {
      if (!prev) return prev
      const p = new Date().toISOString().slice(0, 7)
      return {
        ...prev,
        lastReading: { value: payload.currentReading, at: new Date().toISOString().slice(0, 10) },
        history: [{ period: p, value: payload.currentReading, consumption: payload.consumption }, ...prev.history].slice(0, 5),
      }
    })

    setCurrentReading('')
    setEventType('normal')
    setNote('')
    setConfirmOpen(false)
    setPendingSave(null)
    setTimeout(() => readingRef.current?.focus(), 0)
  }

  const badgeType = selected?.meter.type === 'energy' ? 'Energía' : 'Agua'

  return (
    <div className="container py-4">
      <div className="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-3">
        <div>
          <h1 className="h3 mb-1">MI EMPRESA S.A.</h1>
          <div className="text-secondary small">
            Módulo de Lecturas de Medidores • Atajos: <span className="badge text-bg-light border">F2</span> buscar,{' '}
            <span className="badge text-bg-light border">Enter</span> guardar, <span className="badge text-bg-light border">Esc</span> limpiar
          </div>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary" onClick={resetSelection}>
            Nueva búsqueda
          </button>
        </div>
      </div>

      {toast && (
        <div className={`alert ${toast.kind === 'ok' ? 'alert-success' : toast.kind === 'warn' ? 'alert-warning' : 'alert-danger'} d-flex justify-content-between align-items-start`}>
          <div>
            <div className="fw-semibold">{toast.title}</div>
            <div className="small">{toast.message}</div>
          </div>
          <button className="btn btn-sm btn-outline-secondary" onClick={() => setToast(null)}>
            Cerrar
          </button>
        </div>
      )}

      <div className="row g-3">
        <div className="col-12 col-lg-7">
          <div className="card shadow-sm">
            <div className="card-body">
              <label className="form-label">Código / RUC / Cta / Medidor</label>
              <div className="d-flex gap-2">
                <input
                  ref={searchRef}
                  className="form-control"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ej: 80012345-6 o AG-889912"
                />
                <button className="btn btn-primary" onClick={handleLookup} style={{ minWidth: 120 }}>
                  Buscar
                </button>
              </div>
              {query.trim() && !selected && (
                <div className="small text-secondary mt-2">
                  {lookupCandidates.length ? `Coincidencias: ${lookupCandidates.length}` : 'Sin coincidencias'}
                </div>
              )}
            </div>
          </div>

          <div className="card shadow-sm mt-3">
            <div className="card-body">
              {!selected ? (
                <div className="text-secondary">Buscá un abonado para cargar la lectura.</div>
              ) : (
                <>
                  <div className="d-flex justify-content-between align-items-start gap-3">
                    <div>
                      <div className="d-flex align-items-center gap-2">
                        <div className="h5 mb-0">{selected.name}</div>
                        <span className="badge text-bg-secondary">{badgeType}</span>
                      </div>
                      <div className="text-secondary">{selected.address}</div>
                      <div className="small mt-1">
                        <span className="text-secondary">Cliente:</span> <span className="fw-semibold">{selected.id}</span>
                        <span className="text-secondary mx-2">•</span>
                        <span className="text-secondary">Código:</span> <span className="fw-semibold">{selected.code}</span>
                      </div>
                    </div>
                    <div className="text-end small">
                      <div className="text-secondary">Medidor</div>
                      <div className="fw-semibold">{selected.meter.number}</div>
                      <div className="text-secondary">Unidad: {selected.meter.unit}</div>
                    </div>
                  </div>

                  <hr />

                  <div className="row g-2">
                    <div className="col-12 col-md-4">
                      <div className="border rounded-3 p-3">
                        <div className="text-secondary small">Última lectura</div>
                        <div className="h4 mb-0">{formatPYG(selected.lastReading.value)}</div>
                        <div className="text-secondary small">
                          {selected.lastReading.at} ({daysAgoISO(selected.lastReading.at)})
                        </div>
                      </div>
                    </div>
                    <div className="col-12 col-md-4">
                      <div className="border rounded-3 p-3">
                        <div className="text-secondary small">Promedio (historial)</div>
                        <div className="h4 mb-0">
                          {(() => {
                            const hs = selected.history.map((h) => h.consumption)
                            const avg = hs.length ? hs.reduce((a, b) => a + b, 0) / hs.length : 0
                            return `${formatPYG(avg)} ${selected.meter.unit}`
                          })()}
                        </div>
                        <div className="text-secondary small">últimos {Math.min(3, selected.history.length)} periodos</div>
                      </div>
                    </div>
                    <div className="col-12 col-md-4">
                      <div className="border rounded-3 p-3">
                        <div className="text-secondary small">Cargo fijo</div>
                        <div className="h4 mb-0">Gs. {formatPYG(selected.meter.tariff.fixed)}</div>
                        <div className="text-secondary small">+ variable + IVA 10%</div>
                      </div>
                    </div>
                  </div>

                  <div className="border rounded-3 p-3 mt-3">
                    <div className="fw-semibold mb-2">Historial reciente</div>
                    <div className="table-responsive">
                      <table className="table table-sm mb-0">
                        <thead>
                          <tr className="text-secondary">
                            <th>Periodo</th>
                            <th className="text-end">Lectura</th>
                            <th className="text-end">Consumo</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selected.history.slice(0, 3).map((h) => (
                            <tr key={h.period}>
                              <td>{h.period}</td>
                              <td className="text-end">{formatPYG(h.value)}</td>
                              <td className="text-end">
                                {formatPYG(h.consumption)} {selected.meter.unit}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="card shadow-sm">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <div className="fw-semibold">Nueva lectura</div>
                <span className="badge text-bg-light border">Periodo: {new Date().toISOString().slice(0, 7)}</span>
              </div>

              <label className="form-label">Tipo de evento</label>
              <select
                className="form-select"
                value={eventType}
                onChange={(e) => setEventType(e.target.value as SavePayload['eventType'])}
                disabled={!selected}
              >
                <option value="normal">Normal</option>
                <option value="rollover">Rollover (vuelve a 0)</option>
                <option value="meter_change">Cambio de medidor</option>
                <option value="correction">Corrección</option>
              </select>

              <div className="mt-3">
                <label className="form-label">Lectura actual</label>
                <input
                  ref={readingRef}
                  className="form-control form-control-lg"
                  inputMode="numeric"
                  value={currentReading}
                  onChange={(e) => setCurrentReading(e.target.value)}
                  disabled={!selected}
                  placeholder={selected ? `Ej: ${selected.lastReading.value + 25}` : 'Seleccioná un abonado'}
                />
                <div className="small text-secondary mt-1">Unidad: {selected?.meter.unit ?? '—'}</div>
              </div>

              <div className="mt-3">
                <label className="form-label">Observación (opcional)</label>
                <input
                  className="form-control"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  disabled={!selected}
                  placeholder="Ej: medidor nuevo / lectura estimada"
                />
              </div>

              {selected && computed.consumption != null && (
                <div className={`border rounded-3 p-3 mt-3 ${computed.warn ? 'border-warning' : ''}`}>
                  <div className="d-flex justify-content-between align-items-start gap-2">
                    <div>
                      <div className="small text-secondary">Consumo calculado</div>
                      <div className="h3 mb-0">
                        {formatPYG(computed.consumption)} <span className="fs-6 text-secondary">{selected.meter.unit}</span>
                      </div>
                    </div>
                    <span className={`badge ${computed.warn ? 'text-bg-warning' : 'text-bg-success'}`}>{computed.warn ? 'Revisar' : 'OK'}</span>
                  </div>
                  {computed.warn && <div className="small text-secondary mt-2">{computed.warn}</div>}
                  <div className="small text-secondary mt-2">
                    Fórmula: {eventType === 'rollover' ? '(max - anterior) + actual + 1' : 'actual - anterior'}
                  </div>
                </div>
              )}

              <div className="d-flex gap-2 mt-3">
                <button className="btn btn-success flex-fill" onClick={handleSave} disabled={!selected}>
                  Guardar
                </button>
                <button className="btn btn-outline-secondary flex-fill" onClick={handleSave} disabled={!selected}>
                  Guardar + Siguiente
                </button>
              </div>
            </div>
          </div>

          <div className="card shadow-sm mt-3">
            <div className="card-body">
              <div className="fw-semibold mb-2">Vista previa de comprobante</div>
              {!selected || !computed.preview || computed.consumption == null ? (
                <div className="text-secondary">Ingresá una lectura para ver el cálculo.</div>
              ) : (
                <>
                  <div className="d-flex justify-content-between">
                    <span className="text-secondary">Cargo fijo</span>
                    <span>Gs. {formatPYG(computed.preview.fixed)}</span>
                  </div>

                  <div className="border rounded-3 p-2 mt-2">
                    <div className="small text-secondary mb-1">Consumo por bloques</div>
                    {computed.preview.blocks.length ? (
                      computed.preview.blocks.map((b, idx) => (
                        <div key={idx} className="d-flex justify-content-between small">
                          <span>
                            {formatPYG(b.qty)} × {formatPYG(b.price)}{' '}
                            <span className="text-secondary">(hasta {b.upto === Infinity ? '∞' : b.upto})</span>
                          </span>
                          <span>Gs. {formatPYG(b.amount)}</span>
                        </div>
                      ))
                    ) : (
                      <div className="text-secondary small">—</div>
                    )}

                    <hr className="my-2" />
                    <div className="d-flex justify-content-between small">
                      <span className="text-secondary">Total variable</span>
                      <span>Gs. {formatPYG(computed.preview.blockTotal)}</span>
                    </div>
                  </div>

                  <div className="d-flex justify-content-between mt-2">
                    <span className="text-secondary">Subtotal</span>
                    <span>Gs. {formatPYG(computed.preview.subtotal)}</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span className="text-secondary">IVA (10%)</span>
                    <span>Gs. {formatPYG(computed.preview.tax)}</span>
                  </div>
                  <hr />
                  <div className="d-flex justify-content-between fw-semibold">
                    <span>Total estimado</span>
                    <span>Gs. {formatPYG(computed.preview.total)}</span>
                  </div>
                  <div className="small text-secondary mt-2">Preliquidación referencial (IVA 10%).</div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmación (Bootstrap puro, modal React) */}
      {confirmOpen && (
        <div className="modal-backdrop-custom">
          <div className="modal-custom" role="dialog" aria-modal="true">
            <div className="card shadow">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-start">
                  <div>
                    <div className="h5 mb-1">Confirmar lectura</div>
                    <div className="text-secondary small">Se detectó un valor fuera de lo normal. ¿Guardar igualmente?</div>
                  </div>
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => setConfirmOpen(false)}>
                    Cerrar
                  </button>
                </div>

                <div className="border rounded-3 p-3 mt-3 small">
                  <div className="d-flex justify-content-between">
                    <span className="text-secondary">Lectura anterior</span>
                    <span className="fw-semibold">{selected ? formatPYG(selected.lastReading.value) : '—'}</span>
                  </div>
                  <div className="d-flex justify-content-between mt-1">
                    <span className="text-secondary">Lectura actual</span>
                    <span className="fw-semibold">{currNum != null ? formatPYG(currNum) : '—'}</span>
                  </div>
                  <div className="d-flex justify-content-between mt-1">
                    <span className="text-secondary">Consumo</span>
                    <span className="fw-semibold">
                      {computed.consumption != null ? formatPYG(computed.consumption) : '—'} {selected?.meter.unit ?? ''}
                    </span>
                  </div>
                  {computed.warn && <div className="text-secondary mt-2">{computed.warn}</div>}
                </div>

                <div className="d-flex gap-2 mt-3">
                  <button className="btn btn-outline-secondary flex-fill" onClick={() => setConfirmOpen(false)}>
                    Cancelar
                  </button>
                  <button
                    className="btn btn-primary flex-fill"
                    onClick={() => {
                      if (pendingSave) commitSave(pendingSave)
                    }}
                  >
                    Guardar igualmente
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ReceiptModal
        open={receiptOpen}
        data={receiptData}
        onClose={() => setReceiptOpen(false)}
      />

      <style>{`
        .modal-backdrop-custom {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,.45);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          z-index: 1050;
        }
        .modal-custom {
          width: 100%;
          max-width: 720px;
        }
        @media print {
          body { background: white !important; }
          .modal-backdrop-custom { background: white !important; }
        }
      `}</style>
    </div>
  )
}

import React from 'react'
import { formatPYG } from '../lib/calc'

type ReceiptItem = {
  code: string
  description: string
  qty: number
  unit: string
  unitPrice: number
  taxRate: 10
  lineTotal: number
  tax: { iva: number; gravado: number }
}

export type ReceiptData = {
  company: { name: string; ruc: string; address: string; phone: string }
  receipt: { number: string; issuedAt: string; currency: string; taxLabel: string }
  subscriber: {
    id: string
    code: string
    name: string
    address: string
    meterNumber: string
    meterType: 'water' | 'energy'
    unit: string
  }
  measurement: {
    lastReading: number
    currentReading: number
    consumption: number
    unit: string
    eventType: 'normal' | 'rollover' | 'meter_change' | 'correction'
    note: string | null
  }
  items: ReceiptItem[]
  totals: { subtotal: number; gravado10: number; iva10: number; total: number }
}

export default function ReceiptModal({
  open,
  data,
  onClose,
}: {
  open: boolean
  data: ReceiptData | null
  onClose: () => void
}) {
  if (!open) return null

  return (
    <div className="modal-backdrop-custom">
      <div className="modal-custom" role="dialog" aria-modal="true">
        <div className="card shadow">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-start gap-3">
              <div>
                <div className="h5 mb-1">Comprobante de Medición</div>
                <div className="text-secondary small">Documento generado al registrar la lectura (IVA 10%).</div>
              </div>
              <div className="d-flex gap-2">
                <button className="btn btn-outline-secondary btn-sm" onClick={onClose}>
                  Cerrar
                </button>
                <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
                  Imprimir
                </button>
              </div>
            </div>

            {!data ? (
              <div className="text-secondary mt-3">—</div>
            ) : (
              <>
                <div className="border rounded-3 p-3 mt-3">
                  <div className="row g-3">
                    <div className="col-12 col-md-7">
                      <div className="fw-semibold">{data.company.name}</div>
                      <div className="small text-secondary">RUC: {data.company.ruc}</div>
                      <div className="small text-secondary">{data.company.address}</div>
                      <div className="small text-secondary">Tel: {data.company.phone}</div>
                    </div>
                    <div className="col-12 col-md-5 text-md-end">
                      <div className="small text-secondary">Comprobante N°</div>
                      <div className="fw-semibold">{data.receipt.number}</div>
                      <div className="small text-secondary">Emisión: {data.receipt.issuedAt}</div>
                      <div className="small text-secondary">Moneda: {data.receipt.currency}</div>
                    </div>
                  </div>
                </div>

                <div className="border rounded-3 p-3 mt-3">
                  <div className="fw-semibold mb-2">Datos del abonado</div>
                  <div className="row g-2 small">
                    <div className="col-12 col-md-6">
                      <span className="text-secondary">Cliente:</span> <span className="fw-semibold">{data.subscriber.name}</span>
                    </div>
                    <div className="col-12 col-md-6">
                      <span className="text-secondary">Código:</span> <span className="fw-semibold">{data.subscriber.code}</span>
                    </div>
                    <div className="col-12">
                      <span className="text-secondary">Dirección:</span> <span className="fw-semibold">{data.subscriber.address}</span>
                    </div>
                    <div className="col-12 col-md-6">
                      <span className="text-secondary">Medidor:</span> <span className="fw-semibold">{data.subscriber.meterNumber}</span>
                    </div>
                    <div className="col-12 col-md-6">
                      <span className="text-secondary">Tipo:</span> <span className="fw-semibold">{data.subscriber.meterType === 'energy' ? 'Energía' : 'Agua'}</span>
                    </div>
                  </div>
                </div>

                <div className="border rounded-3 p-3 mt-3">
                  <div className="fw-semibold mb-2">Detalle</div>
                  <div className="table-responsive">
                    <table className="table table-sm align-middle mb-0">
                      <thead>
                        <tr className="text-secondary">
                          <th>Código</th>
                          <th>Concepto</th>
                          <th className="text-end">Cantidad</th>
                          <th className="text-end">Precio Unit.</th>
                          <th className="text-end">IVA</th>
                          <th className="text-end">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.items.map((it, idx) => (
                          <tr key={idx}>
                            <td>{it.code}</td>
                            <td>{it.description}</td>
                            <td className="text-end">{formatPYG(it.qty)}</td>
                            <td className="text-end">Gs. {formatPYG(it.unitPrice)}</td>
                            <td className="text-end">{it.taxRate}%</td>
                            <td className="text-end">Gs. {formatPYG(it.lineTotal)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="row g-3 mt-2">
                    <div className="col-12 col-md-6">
                      <div className="border rounded-3 p-3 small">
                        <div className="fw-semibold mb-1">Medición registrada</div>
                        <div className="d-flex justify-content-between">
                          <span className="text-secondary">Lectura anterior</span>
                          <span>{formatPYG(data.measurement.lastReading)}</span>
                        </div>
                        <div className="d-flex justify-content-between mt-1">
                          <span className="text-secondary">Lectura actual</span>
                          <span>{formatPYG(data.measurement.currentReading)}</span>
                        </div>
                        <div className="d-flex justify-content-between mt-1">
                          <span className="text-secondary">Consumo</span>
                          <span className="fw-semibold">{formatPYG(data.measurement.consumption)} {data.measurement.unit}</span>
                        </div>
                        {data.measurement.note && (
                          <div className="text-secondary mt-2">Obs: {data.measurement.note}</div>
                        )}
                      </div>
                    </div>
                    <div className="col-12 col-md-6">
                      <div className="border rounded-3 p-3 small">
                        <div className="d-flex justify-content-between">
                          <span className="text-secondary">SUBTOTAL</span>
                          <span>Gs. {formatPYG(data.totals.subtotal)}</span>
                        </div>
                        <div className="d-flex justify-content-between mt-1">
                          <span className="text-secondary">Gravado 10%</span>
                          <span>Gs. {formatPYG(data.totals.gravado10)}</span>
                        </div>
                        <div className="d-flex justify-content-between mt-1">
                          <span className="text-secondary">IVA 10%</span>
                          <span>Gs. {formatPYG(data.totals.iva10)}</span>
                        </div>
                        <hr className="my-2" />
                        <div className="d-flex justify-content-between fw-semibold">
                          <span>TOTAL</span>
                          <span>Gs. {formatPYG(data.totals.total)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="small text-secondary mt-3">
                  {data.receipt.taxLabel} • Concepto de servicio inventado para demo.
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .modal-backdrop-custom {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,.55);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          z-index: 2000;
        }
        .modal-custom { width: 100%; max-width: 900px; }

        @media print {
          .modal-backdrop-custom { background: white !important; padding: 0 !important; }
          .modal-custom { max-width: 100% !important; }
          button { display: none !important; }
          .container { display: none !important; }
        }
      `}</style>
    </div>
  )
}

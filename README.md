# Meter System (Demo)

Demo web para presentar a stakeholders: **carga de lecturas de medidores (agua/energía)** + **comprobante automático** (IVA 10%).

## Qué incluye
- Búsqueda de abonado por código/RUC/medidor (mock en memoria)
- Ficha del abonado + última lectura + mini historial
- Carga de lectura actual
- Cálculo de consumo (normal / rollover)
- Preliquidación referencial (cargo fijo + variable por bloques + IVA)
- **Comprobante al guardar** con:
  - Datos del abonado
  - Concepto “Registro de medición de consumo (YYYY-MM)”
  - Cantidad, precio unitario (inventado), IVA 10%
  - Totales (Gravado 10% + IVA 10%)

> Nota: Este proyecto es **solo frontend**, pensado como **demo**. Los datos son mock.

---

## Requisitos
- Node.js 18+ (recomendado 20+)
- npm (incluido con Node)

## Instalación
```bash
npm install
```

## Ejecutar en modo desarrollo
```bash
npm run dev
```
Luego abrí: http://localhost:5173

## Build de producción
```bash
npm run build
```
El build queda en `dist/`.

## Preview del build
```bash
npm run preview
```

## Tests (unitarios simples)
```bash
npm test
```

---

## Publicar (opciones recomendadas)

### Opción A — Netlify (recomendado)
1. Subí este repo a GitHub.
2. En Netlify: **New site from Git** → elegí el repo.
3. Configuración:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. Deploy ✅

### Opción B — Vercel
1. Importá el repo en Vercel.
2. Framework: Vite
3. Deploy ✅

---

## Personalización rápida
- Datos mock de abonados: `src/mock/customers.ts`
- Cálculos (IVA/blocks): `src/lib/calc.ts`
- Comprobante: `src/components/ReceiptModal.tsx`

---

## Sugerencia para demo al directorio
- Mostrar búsqueda rápida (F2), cargar lectura, guardar.
- Se abre el **comprobante**.
- Usar **Imprimir** si querés “efecto documento”.

export type MeterType = 'water' | 'energy'

export type Customer = {
  id: string
  code: string
  name: string
  address: string
  meter: {
    id: string
    number: string
    type: MeterType
    unit: string
    maxValue: number
    tariff: {
      fixed: number
      blocks: { upto: number | typeof Infinity; price: number }[]
      taxRate: number
    }
  }
  lastReading: { value: number; at: string }
  history: { period: string; value: number; consumption: number }[]
}

export const MOCK_CUSTOMERS: Customer[] = [
  {
    id: 'C-0001',
    code: '80012345-6',
    name: 'Comercial San Miguel S.A.',
    address: 'Av. España 1234, Asunción',
    meter: {
      id: 'M-1001',
      number: 'AG-889912',
      type: 'water',
      unit: 'm³',
      maxValue: 99999,
      tariff: {
        fixed: 12000,
        blocks: [
          { upto: 10, price: 950 },
          { upto: 20, price: 1350 },
          { upto: Infinity, price: 1750 },
        ],
        taxRate: 0.1,
      },
    },
    lastReading: { value: 15320, at: '2025-12-31' },
    history: [
      { period: '2025-12', value: 15320, consumption: 18 },
      { period: '2025-11', value: 15302, consumption: 21 },
      { period: '2025-10', value: 15281, consumption: 16 },
    ],
  },
  {
    id: 'C-0002',
    code: 'CT-2040-9988',
    name: 'Residencial Las Palmas (Casa 7)',
    address: 'B° Las Palmas, Luque',
    meter: {
      id: 'M-2002',
      number: 'EN-550012',
      type: 'energy',
      unit: 'kWh',
      maxValue: 999999,
      tariff: {
        fixed: 18000,
        blocks: [
          { upto: 100, price: 420 },
          { upto: 200, price: 560 },
          { upto: Infinity, price: 690 },
        ],
        taxRate: 0.1,
      },
    },
    lastReading: { value: 88410, at: '2025-12-31' },
    history: [
      { period: '2025-12', value: 88410, consumption: 132 },
      { period: '2025-11', value: 88278, consumption: 108 },
      { period: '2025-10', value: 88170, consumption: 121 },
    ],
  },
]

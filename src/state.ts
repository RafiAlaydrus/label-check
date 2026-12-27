import {
  type Basis,
  type Reading,
  type Goal,
  type Scan,
  numberOf,
} from './nutrition'
export type Candidate = {
  heading: string
  basis?: Basis
  serving: boolean
  size?: number
  rows: Partial<
    Record<
      Goal,
      {
        raw: string
        unit: 'g' | 'mg'
        source: string
        missingUnit?: boolean
        boxes?: { x0: number; y0: number; x1: number; y1: number }[]
      }
    >
  >
}
export class Review {
  rows: Scan['rows'] = {}
  sources: Partial<Record<Goal, string>> = {}
  size = ''
  serving = false
  selected = -1
  basis?: Basis
  constructor(
    public columns: Candidate[] = [],
    basis?: Basis,
  ) {
    this.basis = basis
  }
  choose(i: number) {
    this.selected = i
    const c = this.columns[i]
    this.serving = c.serving
    this.size = String(c.size ?? '')
    this.basis = c.basis
    this.rows = {}
    this.sources = {}
    for (const g of Object.keys(c.rows) as Goal[]) {
      const { raw, unit, source } = c.rows[g]!
      this.sources[g] = source
      this.rows[g] = { raw, unit, amount: numberOf(raw), state: 'review' }
    }
  }
  row(g: Goal): Reading {
    return (this.rows[g] ??= {
      raw: '',
      unit: 'g',
      amount: null,
      state: 'review',
    })
  }
  scan(): Scan {
    if (!this.basis) throw Error('Choose basis')
    return {
      column: this.serving
        ? {
            kind: 'serving',
            unit: this.basis === '100g' ? 'g' : 'ml',
            size: numberOf(this.size)!,
          }
        : { kind: 'standard', basis: this.basis },
      rows: this.rows,
    }
  }
}

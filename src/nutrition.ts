import { Decimal } from 'decimal.js'

Decimal.set({ precision: 48 })
export const goals = ['protein', 'fibre', 'sugars'] as const
export type Goal = (typeof goals)[number]
export type Basis = '100ml' | '100g'
export type Targets = Partial<Record<Goal, number>>
export type Preferences = {
  version: 1
  active: Goal[]
  basis: Basis
  targets: Record<Basis, Targets>
}
export type Column =
  | { kind: 'standard'; basis: Basis }
  | { kind: 'serving'; size: number; unit: 'g' | 'ml' }
export type Reading = {
  raw: string
  amount: number | null
  unit: 'g' | 'mg'
  state: 'review' | 'confirmed' | 'unknown'
}
export type Scan = { column: Column; rows: Partial<Record<Goal, Reading>> }
export const names = {
  protein: 'Protein',
  fibre: 'Fibre',
  sugars: 'Total sugars',
}
export const examples = {
  '100ml': { protein: 5, fibre: 1, sugars: 5 },
  '100g': { protein: 10, fibre: 3, sugars: 5 },
}
export const basisText = (b: Basis) => (b === '100ml' ? '100 mL' : '100 g')
export const sign = (g: Goal) => (g === 'sugars' ? '≤' : '≥')
export function numberOf(raw: string) {
  const s = raw.trim().replace(',', '.')
  if (
    !/^(?:\d+\.?\d*|\.\d+)$/.test(s) ||
    !Number.isFinite(+s) ||
    !new Decimal(s).eq(+s)
  )
    return null
  return +s
}
export function format(x: Decimal, precise = false) {
  const rounded = x.toDecimalPlaces(2)
  return precise || (rounded.isZero() && !x.isZero())
    ? x.toSignificantDigits(18).toString()
    : rounded.toString()
}
export function evaluate(p: Preferences, scan: Scan) {
  const c = scan.column
  const size = c.kind === 'serving' ? c.size : 100
  if (
    !(size > 0 && Number.isFinite(size)) ||
    p.basis !== (c.kind === 'standard' ? c.basis : '100' + c.unit)
  )
    throw Error('Check column')
  return p.active.map((goal) => {
    const r = scan.rows[goal],
      target = p.targets[p.basis][goal]!
    if (!Number.isFinite(target) || target < 0 || r?.state === 'review')
      throw Error('Review required')
    if (!r || r.state === 'unknown')
      return {
        goal,
        target,
        status: 'Unknown',
        amount: '—',
        outcome: 'unknown',
      }
    const value = numberOf(r.raw)
    if (value === null) throw Error('Invalid reading')
    const numerator = new Decimal(value).times(r.unit === 'mg' ? 0.1 : 100)
    const delta = numerator.minus(new Decimal(target).times(size))
    const amount = numerator.div(size)
    const met = goal === 'sugars' ? delta.lte(0) : delta.gte(0)
    const gap = format(delta.abs().div(size))
    const direction = goal === 'sugars' ? 'Over' : 'Below'
    return {
      goal,
      target,
      amount:
        format(
          amount,
          !met &&
            (goal === 'sugars'
              ? amount.toDP(2).lte(target)
              : amount.toDP(2).gte(target)),
        ) + ' g',
      status: met ? 'Met' : direction + ' by ' + gap + ' g',
      gap,
      outcome: met ? 'met' : direction.toLowerCase(),
    }
  })
}
export function summary(rows: ReturnType<typeof evaluate>, basis: Basis) {
  const met = rows.filter((r) => r.outcome === 'met'),
    unknown = rows.filter((r) => r.outcome === 'unknown')
  const misses = rows.filter(
      (r) => r.outcome === 'below' || r.outcome === 'over',
    ),
    n = rows.length
  const title =
    n === 1
      ? (rows[0].goal === 'sugars' ? 'Sugar' : names[rows[0].goal]) +
        ' goal ' +
        (met.length ? 'met' : unknown.length ? 'unknown' : 'missed')
      : unknown.length
        ? [
            met.length && met.length + ' met',
            misses.length && misses.length + ' missed',
            unknown.length + ' unknown',
          ]
            .filter(Boolean)
            .join(' · ')
        : met.length === n
          ? 'All ' + n + ' goals met'
          : met.length + ' of ' + n + ' goals met'
  const miss = misses[0],
    absent = unknown[0]
  const lead =
    met.length === 2 && miss?.goal === 'sugars'
      ? 'Protein and fibre meet your targets. '
      : ''
  const detail = miss
    ? lead +
      (miss.goal === 'sugars'
        ? 'Sugars are ' +
          miss.gap +
          ' g over your limit per ' +
          basisText(basis)
        : names[miss.goal] + ' is ' + miss.gap + ' g below your target') +
      '.'
    : absent
      ? (absent.goal === 'sugars'
          ? 'Total sugars aren’t'
          : names[absent.goal] + ' isn’t') +
        ' listed. We can’t check that goal.'
      : 'The label meets ' + (n === 1 ? 'your target.' : 'all your targets.')
  return { title, detail }
}

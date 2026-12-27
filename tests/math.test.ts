import test from 'node:test'
import assert from 'node:assert/strict'
import {
  goals,
  examples,
  evaluate,
  summary,
  numberOf,
  type Column,
  type Preferences,
  type Scan,
} from '../src/nutrition'
function check(
  values: (number | null)[],
  column: Column = { kind: 'standard', basis: '100ml' },
  mg = false,
) {
  const basis =
    column.kind === 'standard'
      ? column.basis
      : column.unit === 'ml'
        ? '100ml'
        : '100g'
  const p: Preferences = {
    version: 1,
    basis,
    targets: examples,
    active: [...goals],
  }
  const scan: Scan = { column, rows: {} }
  values.forEach(
    (amount, i) =>
      (scan.rows[goals[i]] = {
        amount,
        raw: String(amount),
        state: amount === null ? 'unknown' : 'confirmed',
        unit: mg ? 'mg' : 'g',
      }),
  )
  const rows = evaluate(p, scan)
  return { rows, ...summary(rows, basis) }
}
test('A', () => {
  const a = check([15, 3, 18], { kind: 'serving', unit: 'ml', size: 250 })
  assert.deepEqual(
    a.rows.map((x) => x.amount),
    ['6 g', '1.2 g', '7.2 g'],
  )
  assert.equal(a.title, '2 of 3 goals met')
  assert.equal(
    a.detail,
    'Protein and fibre meet your targets. Sugars are 2.2 g over your limit per 100 mL.',
  )
})
test('B', () => {
  assert.equal(check([5.4, null, 4]).title, '2 met · 1 unknown')
  assert.equal(check([5.4, 0, 4]).detail, 'Fibre is 1 g below your target.')
})
test('C', () =>
  assert.equal(
    check([10, 4, 5], { kind: 'standard', basis: '100g' }).title,
    'All 3 goals met',
  ))
test('precision and units', () => {
  assert.equal(
    check([0, 500, 0], { kind: 'serving', size: 50, unit: 'g' }, true).rows[1]
      .amount,
    '1 g',
  )
  assert.equal(check([5, 1, 5.001]).rows[2].status, 'Over by 0.001 g')
  assert.equal(numberOf('1,5'), 1.5)
  for (const raw of ['', '-2', 'Infinity', '1..2'])
    assert.equal(numberOf(raw), null)
})

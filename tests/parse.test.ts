import test from 'node:test'
import assert from 'node:assert/strict'
import { parse } from '../src/parse'
function panel(...rows: string[][]) {
  return parse(
    rows.flatMap((row, y) =>
      row.map((text, i) => ({
        text,
        bbox: {
          x0: i * 210,
          x1: i * 210 + text.length * 8,
          y0: y * 32,
          y1: y * 32 + 20,
        },
      })),
    ),
  )
}
test('bilingual two-column cereal, duplicate rows and DV', () => {
  const { columns, preferred } = panel(
    ['', 'Per 40 g serving', 'Per 100 g', '%DV'],
    ['Protein', '4 g', '10 g', '20%'],
    ['Serat makanan', '1,6 g', '4 g', '11 %'],
    ['Dietary fibre', '1.6 g', '4 g'],
    ['Jumlah gula', '2 g', '5 g'],
    ['Gula tambahan', '1 g', '2 g'],
  )
  assert.equal(preferred, 1)
  assert.deepEqual(
    Object.values(columns[1].rows).map((r) => r.raw),
    ['10', '4', '5'],
  )
  assert.equal(columns[0].size, 40)
})
test('serving, excluded sugars, printed zero', () => {
  const {
    columns: [c],
  } = panel(
    ['Saiz hidangan: 250 mL'],
    ['', 'Setiap hidangan'],
    ['Protein', '0 g'],
    ['Added sugars', '2 g'],
    ['Glucose', '1 g'],
  )
  assert.equal(c.size, 250)
  assert.equal(c.basis, '100ml')
  assert.equal(c.rows.protein?.raw, '0')
  assert.equal(c.rows.sugars, undefined)
  assert.equal(c.rows.fibre, undefined)
})
test('conflict, trace, bounds', () => {
  const {
    columns: [c],
  } = panel(
    ['', 'Per 100g'],
    ['Protein', '10 g'],
    ['Protein', '11 g'],
    ['Total sugars', '<1 g'],
    ['Fiber', 'trace'],
  )
  assert.deepEqual(
    Object.values(c.rows).map((r) => r.raw),
    ['', '', ''],
  )
})
test('leading decimal and lower bounds', () => {
  const {
    columns: [c],
  } = panel(['', 'Per 100g'], ['Protein', '.5 g'], ['Total sugars', '≥3 g'])
  assert.equal(c.rows.protein?.raw, '.5')
  assert.equal(c.rows.sugars?.raw, '')
})

export function synthetic() {
  const c = document.createElement('canvas')
  c.width = 1100
  c.height = 560
  const ctx = c.getContext('2d')!
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.fillStyle = 'black'
  ctx.font = '44px Arial'
  for (const [i, row] of [
    ['Nutrition Facts', 'Per 100 mL'],
    ['Energy', '120 kcal'],
    ['Protein', '6 g'],
    ['Dietary fibre', '2 g'],
    ['Total sugars', '8 g'],
    ['Sodium', '45 mg'],
  ].entries()) {
    ctx.fillText(row[0], 60, 80 + 80 * i)
    ctx.fillText(row[1], 670, 80 + 80 * i)
  }
  return c.toDataURL().split(',')[1]
}

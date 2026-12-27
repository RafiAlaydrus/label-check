import { numberOf, type Goal, type Basis } from './nutrition'
import type { Candidate } from './state'
export type Word = {
  text: string
  bbox: { x0: number; x1: number; y0: number; y1: number }
}
function lines(words: Word[]) {
  const rows: Word[][] = []
  for (const word of [...words].sort((a, b) => a.bbox.y0 - b.bbox.y0)) {
    const b = word.bbox
    const row = rows.find((r) => {
      const a = r[0].bbox
      return (
        Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) >
        0.45 * Math.min(a.y1 - a.y0, b.y1 - b.y0)
      )
    })
    if (row) row.push(word)
    else rows.push([word])
  }
  return rows.map((row) => {
    row.sort((a, b) => a.bbox.x0 - b.bbox.x0)
    let text = '',
      xs: number[] = []
    for (const { text: t, bbox: b } of row) {
      text += t + ' '
      for (let i = 0; i <= t.length; i++)
        xs.push(b.x0 + ((b.x1 - b.x0) * i) / t.length)
    }
    return { text, xs, words: row }
  })
}
function nutrient(s: string): Goal | undefined {
  if (
    /\b(added|tambahan|lactose|fructose|glucose|maltose|sucrose|laktosa|sukrosa|glukosa|fruktosa|galactose|maltosa|polyols|naturally|additional|soluble|insoluble|alcohol|high|low|rich|free|source|tinggi|rendah)\b/i.test(
      s,
    )
  )
    return
  if (/\bprotein\b/i.test(s)) return 'protein'
  if (/\b(fibre|fiber|serat)\b/i.test(s)) return 'fibre'
  if (/\b(sugars?|jumlah\s*gula|gula)\b/i.test(s)) return 'sugars'
}
export function parse(words: Word[]) {
  const rows = lines(words.filter((w) => w.text.trim()))
  const panel = rows.map((r) => r.text).join('\n')
  const size = panel.match(
    /(?:serving\s*size|saiz\s*hidangan)\s*[:=]?\s*(?:[^\n(]*\()?\s*(\d+(?:[.,]\d+)?)\s*(ml|g)\b/i,
  )
  const columns: (Candidate & { x: number })[] = []
  for (const { text, xs } of rows) {
    if (nutrient(text) || /(serving\s*size|saiz\s*hidangan)/i.test(text))
      continue
    for (const m of text.matchAll(
      /\b(?:(?:per|setiap|bagi(?:\s*setiap)?)\s*)?(?:(\d+(?:[.,]\d+)?)\s*(ml|g)\b(?:\s*(?:serving|hidangan))?|(?:serving|hidangan)\b(?:\s*\(?(\d+(?:[.,]\d+)?)\s*(ml|g)\)?)?)/gi,
    )) {
      if (
        !/^(per|setiap|bagi|100\s*(ml|g))/i.test(m[0]) ||
        (/^(?:per|setiap)\s*(?:serving|hidangan)/i.test(m[0]) &&
          /servings? per (pack|container)/i.test(text))
      )
        continue
      const standard =
        !!m[1] && +m[1] === 100 && !/serving|hidangan/i.test(m[0])
      const amount = numberOf(m[1] || m[3] || size?.[1] || '') ?? undefined
      const u = (m[2] || m[4] || size?.[2])?.toLowerCase()
      const basis: Basis | undefined =
        u === 'g' ? '100g' : u === 'ml' ? '100ml' : undefined
      const x = (xs[m.index] + xs[m.index + m[0].length]) / 2
      if (
        columns.some(
          (c) =>
            Math.abs(c.x - x) < 15 &&
            c.basis === basis &&
            c.serving === !standard,
        )
      )
        continue
      columns.push({
        x,
        basis,
        serving: !standard,
        size: standard ? undefined : amount,
        heading: m[0],
        rows: {},
      })
    }
  }
  columns.sort((a, b) => a.x - b.x)
  const noHeading = !columns.length
  const dvPositions = rows.flatMap(({ text, xs }) =>
    [...text.matchAll(/%\s*(?:dv|daily|nrv|ri)/gi)].map((m) => xs[m.index]),
  )
  if (noHeading)
    columns.push({ x: 0, serving: false, heading: 'Unclear heading', rows: {} })
  for (const { text, xs, words } of rows) {
    const g = nutrient(text)
    if (!g || /^(?:\s*\d)|\b(per|setiap)\b/i.test(text)) continue
    const matches = [
      ...text.matchAll(
        /(?:[<≤>≥−-]\s*)?(?:\d+(?:[.,]\d+)?|[.,]\d+)\s*(?:mg|g|%)?|trace\b/gi,
      ),
    ].filter((m) => !m[0].includes('%'))
    if (noHeading && matches.length !== 1) continue
    for (const m of matches) {
      const x = xs[m.index]
      const c = columns.reduce((a, b) =>
        Math.abs(a.x - x) < Math.abs(b.x - x) ? a : b,
      )
      if (
        dvPositions.some((pos) => Math.abs(pos - x) < Math.abs(c.x - x)) &&
        !/mg|g/i.test(m[0])
      )
        continue
      const raw =
        m[0].trim().match(/^(\d+(?:[.,]\d+)?|[.,]\d+)\s*(?:mg|g)?$/i)?.[1] ?? ''
      const unit =
        /mg$/i.test(m[0]) || (/\(mg\)/i.test(text) && !/g$/i.test(m[0]))
          ? 'mg'
          : 'g'
      const prev = c.rows[g]
      const source = (prev ? prev.source + ' / ' : '') + text.trim()
      const conflict =
        prev && (numberOf(prev.raw) !== numberOf(raw) || prev.unit !== unit)
      c.rows[g] = {
        raw: conflict ? '' : raw,
        unit,
        source,
        boxes: words.map((w) => w.bbox),
        missingUnit: !(/g$/i.test(m[0]) || /\(m?g\)/i.test(text)),
      }
    }
  }
  const standards = columns.filter((c) => !c.serving)
  const mixed = /prepared|dry|disediakan|kering|as sold/i.test(panel)
  const preferred = mixed
    ? -1
    : standards.length === 1
      ? columns.indexOf(standards[0])
      : columns.length === 1
        ? 0
        : -1
  for (const c of columns) {
    const serving = columns.find(
      (other) => other.serving && other.basis === c.basis && other.size,
    )
    if (!c.serving && !mixed)
      c.size =
        serving?.size ??
        (size?.[2].toLowerCase() === (c.basis === '100g' ? 'g' : 'ml')
          ? (numberOf(size[1]) ?? undefined)
          : undefined)
  }
  return { columns, preferred }
}

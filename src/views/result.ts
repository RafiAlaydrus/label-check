import { Decimal } from 'decimal.js'
import {
  format,
  evaluate,
  summary,
  basisText,
  names,
  sign,
  type Preferences,
} from '../nutrition'
import { type Review } from '../state'
import { btn, primary, icon } from './common'
export function result(p: Preferences, d: Review) {
  const scan = d.scan(),
    rows = evaluate(p, scan),
    { title, detail } = summary(rows, p.basis)
  const c = scan.column
  const selected = d.columns[d.selected]
  const serving =
    c.kind === 'serving'
      ? c.size
      : selected?.basis === p.basis && !selected.serving
        ? selected.size
        : undefined
  function portion(g: (typeof p.active)[number]) {
    const r = d.row(g)
    if (r.state === 'unknown') return 'Unknown'
    if (c.kind === 'serving') return r.amount + ' ' + r.unit
    return (
      format(
        new Decimal(r.amount!)
          .times(serving!)
          .div(r.unit === 'mg' ? 100000 : 100),
      ) + ' g'
    )
  }
  return `<header><strong>Label Check</strong>${btn('edit', 'Edit goals')}</header>
 <h1>${title}</h1><p>${detail}</p><h2>Per ${basisText(p.basis)}</h2>
 ${rows
   .map(
     (
       r,
     ) => `<section class="out ${r.outcome}"><div class="between"><strong>${names[r.goal]}</strong><strong>${r.amount}</strong></div>
 <div class="between"><small>Target ${sign(r.goal)} ${r.target} g</small><b>${r.outcome === 'met' ? icon('check') : r.outcome === 'unknown' ? '?' : r.outcome === 'over' ? '↑' : '↓'} ${r.status}</b></div></section>`,
   )
   .join('')}
 ${
   serving
     ? `<details><summary>View per serving</summary>Per ${serving} ${p.basis === '100ml' ? 'mL' : 'g'}${p.active
         .map((g) => {
           return `<p>${names[g]} · ${portion(g)}</p>`
         })
         .join('')}</details>`
     : ''
 }
 <footer>${primary('scan', icon('scan') + 'Scan next')}${btn('correct', 'Correct numbers')}</footer>`
}

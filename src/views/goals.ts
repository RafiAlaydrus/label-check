import {
  goals,
  examples,
  numberOf,
  type Preferences,
  type Basis,
} from '../nutrition'
import { input, $, btn, primary, icon, back, esc } from './common'
export function setup(
  p: Preferences,
  returning: boolean,
  done: (p: Preferences) => void,
) {
  const values = (basis: Basis) =>
    Object.fromEntries(goals.map((g) => [g, String(p.targets[basis][g] ?? '')]))
  const drafts = { '100ml': values('100ml'), '100g': values('100g') }
  const labels = {
    protein: 'More protein',
    fibre: 'More fibre',
    sugars: 'Less sugar',
  }
  function draw(focus = '') {
    const b = p.basis
    $('main').innerHTML =
      `${returning ? '<header>' + back() + btn('reset', 'Reset goals') + '</header>' : '<div class="intro">' + icon('scan') + 'Label Check</div>'}
 <h1>What matters to you?</h1><p>Choose as many as you like.</p>
 <section>${goals
   .map(
     (g) => `<div class="goal">
 <button id="${g}" aria-pressed="${p.active.includes(g)}">${icon(g)}<span>${labels[g]}${g === 'sugars' ? '<small>Total sugars, including naturally occurring sugars</small>' : ''}</span><i>${icon('check')}</i></button>
 ${p.active.includes(g) ? `<label class="target">${g === 'sugars' ? 'At most' : 'At least'} <input id="t${g}" aria-label="${g} target" inputmode="decimal" placeholder="—" value="${esc(drafts[b][g])}"> g</label><small class="error" id="e${g}" role="alert"></small>` : ''}</div>`,
   )
   .join('')}</section>
 <div class="segments">${(['100ml', '100g'] as const).map((k) => `<button id="b${k}" aria-pressed="${k === b}">${k === '100ml' ? 'Drinks · per 100 mL' : 'Food · per 100 g'}</button>`).join('')}</div>
 <div class="examples">${btn('examples', 'Try example targets')}<small>Examples only · adjust to your preference</small></div>
 <footer>${primary('save', 'Save goals')}</footer>`
    function validate() {
      input('save').disabled =
        !p.active.length ||
        p.active.some((g) => numberOf(drafts[b][g]) === null)
    }
    for (const g of goals) {
      input(g).onclick = () => {
        p.active = goals.filter((k) =>
          k === g ? !p.active.includes(k) : p.active.includes(k),
        )
        draw(g)
      }
      if (p.active.includes(g)) {
        const el = input('t' + g)
        if (el.value && numberOf(el.value) === null)
          input('e' + g).textContent = 'Enter zero or a positive number.'
        el.oninput = () => {
          drafts[b][g] = el.value
          input('e' + g).textContent =
            numberOf(el.value) === null
              ? 'Enter zero or a positive number.'
              : ''
          validate()
        }
      }
    }
    for (const k of ['100ml', '100g'] as const)
      input('b' + k).onclick = () => {
        p.basis = k
        draw('b' + k)
      }
    input('examples').onclick = () => {
      if (!p.active.length) p.active = [...goals]
      for (const g of p.active) drafts[b][g] = String(examples[b][g])
      draw('examples')
    }
    input('save').onclick = () => {
      for (const k of ['100ml', '100g'] as const)
        for (const g of goals) {
          const v = numberOf(drafts[k][g])
          if (v !== null) p.targets[k][g] = v
          else delete p.targets[k][g]
        }
      done(p)
    }
    validate()
    if (focus) input(focus)?.focus()
  }
  draw()
}

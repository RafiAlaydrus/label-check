import { basisText, names, numberOf, type Preferences } from '../nutrition'
import { Review } from '../state'
import { back, btn, primary, input, $, esc, targets } from './common'
export function review(
  p: Preferences,
  d: Review,
  image?: HTMLCanvasElement,
  error = '',
) {
  const b = d.basis,
    unit = b === '100g' ? 'g' : 'mL'
  const mismatch = b && b !== p.basis
  $('main').innerHTML =
    `<header>${back()}${image ? btn('crop', 'Adjust crop') : ''}</header><h1>Check the label</h1>
 ${image ? '<button id="zoom" aria-label="Zoom label"></button>' : ''}
 ${error ? '<p role="alert">' + error + '</p>' + btn('retry', 'Retry') + btn('enter', 'Enter numbers') : ''}
 ${d.columns.length ? `<label>${d.columns.length === 1 ? 'Label heading' : 'Which column are you using?'}<select id="column"><option value="-1">Choose column</option>${d.columns.map((c, i) => `<option value="${i}" ${i === d.selected ? 'selected' : ''}>${i + 1}. ${esc(c.heading)}</option>`).join('')}</select></label>` : ''}
 <label>Source column<select id="basis"><option value="">Choose label basis</option>
 ${['100ml', '100g', 's100ml', 's100g'].map((k, i) => `<option value="${k}" ${k === (d.serving ? 's' : '') + b ? 'selected' : ''}>${['Per 100 mL', 'Per 100 g', 'Per serving (mL)', 'Per serving (g)'][i]}</option>`).join('')}</select></label>
 ${d.serving ? `<label class="line">Serving size <input id="size" inputmode="decimal" value="${esc(d.size)}"> ${unit}</label><small id="sizeError" role="alert"></small>` : ''}
 ${mismatch ? `<strong>Use ${b === '100g' ? 'food' : 'drink'} targets for this label?</strong><div class="targets">${targets({ ...p, basis: b })}</div>${btn('switch', 'Review and use targets')}` : ''}
 ${p.active
   .map((g) => {
     const r = d.row(g),
       unknown = r.state === 'unknown'
     return `<section class="reading"><div class="line"><label for="n${g}">${names[g]}</label>
 <input id="n${g}" inputmode="decimal" value="${esc(r.raw)}" ${unknown ? 'disabled' : ''}>
 <select aria-label="${g} unit" id="u${g}" ${unknown ? 'disabled' : ''}><option>g</option><option ${r.unit === 'mg' ? 'selected' : ''}>mg</option></select></div>
 ${d.sources[g] ? `<small id="source${g}" hidden>${esc(d.sources[g]!)}</small>` : ''}
 <div class="between"><small role="status" id="hint${g}"></small>${btn('confirm' + g, 'Confirm')}<label><input type="checkbox" id="x${g}" ${unknown ? 'checked' : ''}> Not listed</label></div></section>`
   })
   .join('')}
 <small id="reason"></small><footer>${primary('result', 'See result')}${btn('scan', 'Retake')}</footer>`
  if (image) {
    input('zoom').append(image)
    input('zoom').onclick = () => {
      input('zoom').classList.toggle('large')
    }
  }
  const redraw = (id: string) => {
    review(p, d, image, error)
    input(id).focus({ preventScroll: true })
  }
  if (d.columns.length)
    input('column').onchange = () => {
      const i = +input('column').value
      if (i >= 0) d.choose(i)
      else Object.assign(d, new Review(d.columns))
      redraw('column')
    }
  input('basis').onchange = () => {
    const k = input('basis').value
    d.serving = k.startsWith('s')
    d.basis = k ? (k.endsWith('ml') ? '100ml' : '100g') : undefined
    redraw('basis')
  }
  function validate() {
    const badSize = d.serving && !(Number(numberOf(d.size)) > 0)
    if (d.serving)
      input('sizeError').textContent = badSize
        ? 'Enter a positive serving size.'
        : ''
    const empty = p.active.every((g) => d.row(g).state === 'unknown')
    input('reason').textContent = empty
      ? 'No values to check. Enter a number or retake the photo.'
      : ''
    input('result').disabled =
      !b ||
      !!mismatch ||
      badSize ||
      empty ||
      (!!d.columns.length && d.selected < 0) ||
      p.active.some((g) => d.row(g).state === 'review')
    for (const g of p.active) {
      const r = d.row(g)
      input('confirm' + g).setAttribute('aria-label', 'Confirm ' + names[g])
      input('x' + g).setAttribute('aria-label', names[g] + ' not listed')
      const unclearUnit = d.columns[d.selected]?.rows[g]?.missingUnit
      input('confirm' + g).hidden =
        r.state !== 'review' || r.amount === null || !!unclearUnit
      input('hint' + g).textContent =
        r.state === 'review'
          ? r.amount !== null
            ? unclearUnit
              ? 'Unit unclear. Retype the value and check the unit.'
              : 'Check this number'
            : r.raw
              ? 'Invalid number'
              : 'Enter value'
          : r.state === 'confirmed'
            ? '✓ Checked'
            : 'Unknown'
    }
  }
  if (d.serving)
    input('size').oninput = () => {
      d.size = input('size').value
      validate()
    }
  for (const g of p.active) {
    const el = input('n' + g),
      r = d.row(g)
    el.closest('section')!.onclick = () => {
      if (d.sources[g]) input('source' + g).hidden = false
    }
    el.onfocus = () => {
      if (d.sources[g]) input('source' + g).hidden = false
    }
    el.oninput = () => {
      r.raw = el.value
      r.amount = numberOf(r.raw)
      r.state = r.amount === null ? 'review' : 'confirmed'
      validate()
    }
    input('u' + g).onchange = () => {
      r.unit = input('u' + g).value as 'mg' | 'g'
      validate()
    }
    input('confirm' + g).onclick = () => {
      r.state = 'confirmed'
      validate()
    }
    input('x' + g).onchange = () => {
      el.disabled = input('u' + g).disabled = input('x' + g).checked
      r.state = el.disabled ? 'unknown' : 'review'
      validate()
    }
  }
  validate()
}

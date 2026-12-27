import { basisText, names, sign, type Preferences } from '../nutrition'
export const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
export const input = (id: string) => $<HTMLInputElement>('#' + id)
export const esc = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const paths = {
  scan: 'M3 9V5Q3 3 5 3H9M15 3H19Q21 3 21 5V9M21 15V19Q21 21 19 21H15M9 21H5Q3 21 3 19V15M6 12H18',
  protein:
    'M4 14C1 11 4 6 8 6C12 6 14 2 18 4C23 6 21 14 17 18C12 23 7 19 4 14ZM9 12a2 2 0 1 0 0 .1M14 14Q17 12 17 9',
  fibre:
    'M4 21L17 8M17 8Q16 3 22 2Q22 8 17 8ZM13 12Q8 10 11 5Q15 8 13 12ZM9 16Q4 14 7 9Q11 12 9 16ZM13 12Q18 10 20 13Q16 17 13 12ZM9 16Q14 14 16 17Q12 21 9 16Z',
  sugars: 'M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22',
  check: 'M5 12L10 17L19 7',
  back: 'M15 5L8 12L15 19',
  photo: 'M3 4H21V20H3ZM3 16L9 10L14 15L17 12L21 16M16 8h.2',
  edit: 'M4 16L16 4Q18 2 20 4Q22 6 20 8L8 20L3 21ZM14 6L18 10',
}
export const icon = (key: keyof typeof paths) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`
export const btn = (id: string, label: string, cls = '') =>
  `<button id="${id}" class="${cls}">${label}</button>`
export const primary = (id: string, label: string) => btn(id, label, 'primary')
export const back = () => btn('back', icon('back') + 'Back')
export const basisLine = (p: Preferences) =>
  (p.basis === '100ml' ? 'Drinks' : 'Food') + ' · per ' + basisText(p.basis)
export const targets = (p: Preferences) =>
  p.active
    .map(
      (g) =>
        `<span>${g === 'sugars' ? 'Sugars' : names[g]} ${sign(g)} ${p.targets[p.basis][g] ?? '…'} g</span>`,
    )
    .join('')
export const options = () =>
  `<nav>${btn('photo', icon('photo') + 'Choose photo')}${btn('manual', icon('edit') + 'Enter numbers')}</nav>`
export const ready = (p: Preferences, error: string) => `
<header><h1 class="brand">${icon('scan')}Label Check</h1>${btn('edit', 'Edit goals')}</header>
<div class="between"><strong>${basisLine(p)}</strong>${btn('change', 'Change')}</div>
<div class="targets">${targets(p)}</div>
<section class="center">${
  error
    ? `<p role="alert">${error}</p>`
    : `<svg class="panel" aria-hidden="true" viewBox="0 0 180 160">
<path d="M10 39V22Q10 10 22 10H39M141 10H158Q170 10 170 22V39M170 121V138Q170 150 158 150H141M39 150H22Q10 150 10 138V121" stroke-width="4"/>
<rect x="35" y="26" width="110" height="108" rx="6" fill="white"/>
<path d="M47 44H110" stroke-width="7"/><path d="M47 58H133" stroke-width="4"/>
<path d="M47 72H84M115 72H133M47 88H96M115 88H133M47 104H77M115 104H133M47 120H89M115 120H133" stroke-width="3"/></svg>
<p>Fit the whole table in the frame, including the headings.</p>`
}</section>
<footer>${primary('scan', icon('scan') + 'Scan label')}${options()}</footer>`

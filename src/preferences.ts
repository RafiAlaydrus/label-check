import { goals, type Preferences } from './nutrition'
const key = 'label-check.preferences.v1'
export const fresh = (): Preferences => ({
  version: 1,
  basis: '100ml',
  active: [],
  targets: { '100ml': {}, '100g': {} },
})
export let warning = ''
export function read(): Preferences {
  try {
    const p: Preferences = JSON.parse(localStorage.getItem(key) || 'null')
    if (
      p?.version === 1 &&
      ['100ml', '100g'].includes(p.basis) &&
      Array.isArray(p.active) &&
      p.active.length &&
      new Set(p.active).size === p.active.length &&
      p.active.every(
        (g) => goals.includes(g) && p.targets[p.basis][g] != null,
      ) &&
      [p.targets['100ml'], p.targets['100g']].every((t) =>
        Object.entries(t).every(
          ([k, v]) =>
            goals.some((g) => g === k) && Number.isFinite(v) && v >= 0,
        ),
      )
    )
      return p
  } catch {
    warning = 'Goals will last for this session.'
  }
  return fresh()
}
export function save(p: Preferences) {
  try {
    if (p.active.length) localStorage.setItem(key, JSON.stringify(p))
    else localStorage.removeItem(key)
  } catch {
    warning = 'Goals will last for this session.'
  }
}

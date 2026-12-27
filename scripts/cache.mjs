import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const files = readdirSync('dist', { recursive: true })
  .filter((f) => f.includes('.'))
  .sort()
const sw = readFileSync('scripts/sw.js', 'utf8')
const hash = createHash('sha256').update(sw)
for (const f of files) hash.update(f).update(readFileSync('dist/' + f))
writeFileSync(
  'dist/sw.js',
  sw
    .replace(
      '__FILES__',
      JSON.stringify(files.filter((f) => !f.startsWith('ocr/'))),
    )
    .replace('__HASH__', hash.digest('hex').slice(0, 16)),
)

import { mkdirSync, copyFileSync, readdirSync } from 'node:fs'
import sharp from 'sharp'
const dir = 'public/ocr/'
mkdirSync(dir, { recursive: true })
function copy(source, name = source.split('/').pop()) {
  copyFileSync('node_modules/' + source, dir + name)
}
for (const file of [
  'worker.min.js',
  'worker.min.js.LICENSE.txt',
  'tesseract.min.js.LICENSE.txt',
])
  copy('tesseract.js/dist/' + file)
for (const file of readdirSync('node_modules/tesseract.js-core'))
  if (file.endsWith('-lstm.wasm.js') || file.endsWith('-lstm.wasm'))
    copy('tesseract.js-core/' + file)
copy('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz')
for (const lib of ['tesseract.js', 'tesseract.js-core'])
  copy(
    lib + (lib === 'tesseract.js' ? '/LICENSE.md' : '/LICENSE'),
    lib + '-LICENSE.txt',
  )
for (const size of [180, 192, 512])
  await sharp('scripts/icon.svg')
    .resize(size)
    .png()
    .toFile('public/' + size + '.png')

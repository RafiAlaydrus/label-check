import { parse } from './parse'
import type { Page } from 'tesseract.js'

const root = new URL(import.meta.env.BASE_URL + 'ocr/', location.origin).href

// Use the pinned Tesseract.js 7 worker protocol directly so Cancel can
// terminate a worker even while it is downloading or initializing the model.
export async function recognize(
  image: HTMLCanvasElement,
  signal: AbortSignal,
  status: (s: string) => void,
) {
  const worker = new Worker(root + 'worker.min.js')
  function job<T = void>(action: string, payload: object) {
    return new Promise<T>((resolve, reject) => {
      worker.onerror = () => reject()
      worker.onmessage = ({ data: message }) => {
        if (message.jobId !== action) return
        const { data } = message
        if (message.status === 'resolve') resolve(data)
        else if (message.status === 'reject') reject()
        else if (data.status === 'recognizing text')
          status('Reading label… ' + Math.round(data.progress * 100) + '%')
      }
      worker.postMessage({ workerId: 'reader', jobId: action, action, payload })
    })
  }
  async function run() {
    await job('load', { options: { lstmOnly: true, corePath: root } })
    await job('loadLanguage', {
      langs: 'eng',
      options: {
        gzip: true,
        langPath: root,
        lstmOnly: true,
        cacheMethod: 'none',
      },
    })
    await job('initialize', { langs: 'eng', oem: 1, config: {} })
    status('Reading label…')
    await job('setParameters', {
      params: { tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' },
    })
    async function pass(scale: number, stretch = 1) {
      const work = document.createElement('canvas')
      work.width = Math.round(image.width * scale * stretch)
      work.height = Math.round(image.height * scale)
      work.getContext('2d')!.drawImage(image, 0, 0, work.width, work.height)
      const blob = await new Promise<Blob>((resolve, reject) =>
        work.toBlob((b) => (b ? resolve(b) : reject())),
      )
      work.width = work.height = 0
      const data = await job<Page>('recognize', {
        image: new Uint8Array(await blob.arrayBuffer()),
        options: {},
        output: { blocks: true },
      })
      return parse(
        (data.blocks ?? []).flatMap((b) =>
          b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)),
        ),
      )
    }
    const large = Math.max(image.width, image.height) >= 1000
    const first = await pass(large ? 0.8 : 1)
    const detected = (panel: typeof first) =>
      panel.columns.flatMap((c) => Object.values(c.rows))
    const score = (panel: typeof first) =>
      detected(panel).filter((r) => r.raw && !r.missingUnit).length
    // OCR can read a printed g as 9. Prefer a complete alternate pass
    // with more explicit units. Never splice rows or strip a final digit.
    if (!detected(first).length || detected(first).some((r) => r.missingUnit)) {
      status('Checking units…')
      // Wider characters can separate digits from adjacent unit letters.
      const second = await pass(large ? 0.8 : 1.25, 1.3)
      if (score(second) > score(first)) return second
    }
    return first
  }
  let timer = 0
  try {
    return await Promise.race([
      run(),
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(reject, 60000)
        signal.addEventListener('abort', () => reject(), { once: true })
      }),
    ])
  } finally {
    clearTimeout(timer)
    worker.terminate()
  }
}

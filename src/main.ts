import './styles.css'
import { read, save, fresh, warning } from './preferences'
import { Review } from './state'
import { setup } from './views/goals'
import { review } from './views/review'
import { result } from './views/result'
import { $, ready } from './views/common'
import type { Basis } from './nutrition'

type Screen =
  'ready' | 'goals' | 'review' | 'result' | 'camera' | 'reading' | 'crop'
let prefs = read(),
  draft = new Review(),
  screen: Screen = prefs.active.length ? 'ready' : 'goals'
let returnFocus = 'edit'
let prior: Screen = 'ready',
  error = '',
  image: HTMLCanvasElement | undefined
const main = $('main')
import { camera, reading, adjust } from './views/camera'
import { input } from './views/common'
import {
  decode,
  frame,
  full,
  crop,
  stop,
  release,
  guideRect,
  draggable,
} from './capture'
import { recognize } from './ocr'
let stream: MediaStream | undefined,
  original: HTMLCanvasElement | undefined,
  rect = full(),
  previous = full()
let id = 0,
  controller: AbortController | undefined
function cancel() {
  id++
  controller?.abort()
  stop(stream)
  stream = undefined
}
function clear() {
  cancel()
  release(original)
  release(image)
  original = image = undefined
  error = ''
  draft = new Review()
}
const picker = input('picker')
picker.onchange = async () => {
  const file = picker.files?.[0]
  if (!file) return
  picker.value = ''
  clear()
  const token = id
  show('reading')
  $('h1').textContent = 'Opening photo…'
  try {
    const photo = await decode(file)
    if (id !== token) return release(photo)
    original = photo
    rect = full()
    void processImage()
  } catch {
    if (token === id)
      fallback(
        'Couldn’t open that image. Choose another photo or enter numbers.',
      )
  }
}
function fallback(message: string) {
  clear()
  error = message
  show('ready')
}
async function start() {
  clear()
  show('camera')
  const token = id
  const video = $<HTMLVideoElement>('video')
  const fail = () => {
    if (id === token)
      fallback(
        'Camera unavailable. Check camera access, choose a photo or enter numbers.',
      )
  }
  const timeout = setTimeout(fail, 30000)
  try {
    const media = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1920 },
        height: { ideal: 1920 },
      },
    })
    if (token !== id) return stop(media)
    stream = media
    video.muted = true
    video.srcObject = media
    await video.play()
    if (token !== id) return
    if (!video.videoWidth || !video.videoHeight) return fail()
    input('shutter').disabled = false
    input('shutter').onclick = () => {
      try {
        rect = guideRect(video, $('#guide'))
        original = frame(video, video.videoWidth, video.videoHeight)
        void processImage()
      } catch {
        fail()
      }
    }
  } catch {
    fail()
  } finally {
    clearTimeout(timeout)
  }
}
async function processImage() {
  cancel()
  const token = id
  controller = new AbortController()
  release(image)
  image = crop(original!, rect)
  show('reading')
  $('#preview').append(image)
  draft = new Review()
  error = ''
  try {
    const result = await recognize(image, controller.signal, (s) => {
      if (id === token) $('h1').textContent = s
    })
    if (id !== token || !result) return
    if (!result.columns.some((c) => prefs.active.some((g) => c.rows[g])))
      error =
        'Couldn’t read your goals. Adjust the crop, retake or enter numbers.'
    else {
      draft = new Review(result.columns)
      if (result.preferred >= 0) draft.choose(result.preferred)
    }
  } catch {
    if (id !== token) return
    error =
      'Scanner unavailable. Connect to download scanner files and retry, or enter numbers.'
  }
  show('review')
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'camera') home()
})
window.addEventListener('pagehide', () => {
  if (screen === 'camera' || screen === 'reading') home()
})

function show(next: Screen, basis?: Basis) {
  screen = next
  $('#live').textContent = warning
  if (next === 'camera') main.innerHTML = camera
  if (next === 'reading') main.innerHTML = reading
  if (next === 'crop') {
    main.innerHTML = adjust
    $('.crop').prepend(original!)
    draggable($('#box'), rect)
  }
  if (next === 'ready') main.innerHTML = ready(prefs, error)
  if (next === 'goals') {
    const copy = structuredClone(prefs)
    if (basis) copy.basis = basis
    setup(copy, !!prefs.active.length, (p) => {
      prefs = p
      save(p)
      if (prior === 'result') {
        if (
          draft.basis !== p.basis ||
          p.active.some((g) => draft.row(g).state === 'review') ||
          p.active.every((g) => draft.row(g).state === 'unknown')
        )
          return show('review')
      }
      show(prior)
    })
  }
  if (next === 'review') review(prefs, draft, image, error)
  if (next === 'result') main.innerHTML = result(prefs, draft)
  window.scrollTo(0, 0)
  const heading =
    main.querySelector<HTMLElement>('h1,#close,header strong') || main
  heading.tabIndex = -1
  heading.focus({ preventScroll: true })
}
function home() {
  clear()
  show('ready')
}
main.addEventListener('click', (e) => {
  const id = (e.target as Element).closest('button')?.id
  switch (id) {
    case 'edit':
    case 'change':
    case 'switch':
      returnFocus = id
      prior = screen
      show(
        'goals',
        id === 'change'
          ? prefs.basis === '100ml'
            ? '100g'
            : '100ml'
          : id === 'switch'
            ? draft.basis
            : undefined,
      )
      break
    case 'reset':
      if (confirm('Clear saved goals and this scan?')) {
        prefs = fresh()
        save(prefs)
        prior = 'ready'
        home()
        show('goals')
      }
      break
    case 'scan':
      void start()
      break
    case 'photo':
      if (screen === 'camera') home()
      picker.click()
      break
    case 'shutter':
      break
    case 'close':
      home()
      break
    case 'retry':
      void processImage()
      break
    case 'enter':
      error = ''
      draft = new Review([], prefs.basis)
      show('review')
      break
    case 'crop':
      previous = { ...rect }
      show('crop')
      break
    case 'resetCrop':
      rect = full()
      show('crop')
      break
    case 'back':
      if (screen === 'crop') {
        rect = previous
        show('review')
        break
      }
      if (screen === 'goals') {
        show(prior)
        input(returnFocus)?.focus()
      } else {
        home()
        input('scan').focus()
      }
      break
    case 'manual':
      draft = new Review([], prefs.basis)
      error = ''
      show('review')
      break
    case 'result':
      show('result')
      break
    case 'correct':
      show('review')
      break
  }
})
show(screen)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register(import.meta.env.BASE_URL + 'sw.js')
    .catch(() => {
      $('#live').textContent = 'Offline storage unavailable.'
    })
}

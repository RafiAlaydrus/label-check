export const canvas = () => document.createElement('canvas')
export function release(c?: HTMLCanvasElement) {
  if (c) c.width = c.height = 0
}
export function stop(stream?: MediaStream) {
  stream?.getTracks().forEach((t) => t.stop())
}
export function frame(source: CanvasImageSource, w: number, h: number) {
  const c = canvas(),
    scale = Math.min(1, 2000 / Math.max(w, h))
  c.width = Math.round(w * scale)
  c.height = Math.round(h * scale)
  c.getContext('2d')!.drawImage(source, 0, 0, c.width, c.height)
  return c
}
export async function decode(file: File) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return frame(img, img.naturalWidth, img.naturalHeight)
  } finally {
    URL.revokeObjectURL(url)
  }
}
export const full = () => ({ x: 0, y: 0, w: 1, h: 1 })
export type Rect = ReturnType<typeof full>
export function guideRect(v: HTMLVideoElement, guide: HTMLElement) {
  const box = v.getBoundingClientRect(),
    g = guide.getBoundingClientRect()
  const scale = Math.max(box.width / v.videoWidth, box.height / v.videoHeight)
  const w = v.videoWidth * scale,
    h = v.videoHeight * scale
  return {
    x: (g.left - box.left + (w - box.width) / 2) / w,
    y: (g.top - box.top + (h - box.height) / 2) / h,
    w: g.width / w,
    h: g.height / h,
  }
}
export function crop(src: HTMLCanvasElement, r: Rect) {
  const c = canvas()
  c.width = Math.max(1, Math.round(src.width * r.w))
  c.height = Math.max(1, Math.round(src.height * r.h))
  c.getContext('2d')!.drawImage(src, -src.width * r.x, -src.height * r.y)
  return c
}
export function draggable(box: HTMLElement, r: Rect) {
  function update() {
    Object.assign(box.style, {
      left: r.x * 100 + '%',
      top: r.y * 100 + '%',
      width: r.w * 100 + '%',
      height: r.h * 100 + '%',
    })
  }
  update()
  box.onpointerdown = (e) => {
    const bounds = box.parentElement!.getBoundingClientRect(),
      initial = { ...r }
    box.setPointerCapture(e.pointerId)
    const handle = (e.target as HTMLElement).dataset.corner
    const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n))
    box.onpointermove = (ev) => {
      const dx = (ev.clientX - e.clientX) / bounds.width,
        dy = (ev.clientY - e.clientY) / bounds.height
      if (handle === 'end') {
        r.w = Math.max(0.08, clamp(initial.w + dx, 1 - r.x))
        r.h = Math.max(0.08, clamp(initial.h + dy, 1 - r.y))
      } else {
        const right = initial.x + initial.w,
          bottom = initial.y + initial.h
        r.x = clamp(initial.x + dx, handle ? right - 0.08 : 1 - r.w)
        r.y = clamp(initial.y + dy, handle ? bottom - 0.08 : 1 - r.h)
        if (handle) {
          r.w = right - r.x
          r.h = bottom - r.y
        }
      }
      update()
    }
    box.onlostpointercapture = () => (box.onpointermove = null)
  }
}

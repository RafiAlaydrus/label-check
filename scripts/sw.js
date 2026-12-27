const base = self.registration.scope
const prefix = 'label-check:' + encodeURIComponent(base) + ':'
const nameKey = prefix + '__HASH__'
const files = __FILES__.map((f) => base + f)
self.addEventListener('install', (event) =>
  event.waitUntil(caches.open(nameKey).then((c) => c.addAll(files))),
)
// Leave updates waiting until all clients of the previous build close.
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== nameKey) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const url = event.request.url
  if (event.request.method !== 'GET' || !url.startsWith(base)) return
  const target = url === base ? base + 'index.html' : url
  if (!files.includes(target) && !target.startsWith(base + 'ocr/')) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(nameKey)
      const hit = await cache.match(target)
      if (hit) return hit
      const res = await fetch(event.request)
      if (res.ok && !res.headers.get('content-type')?.includes('text/html')) {
        try {
          await cache.put(target, res.clone())
        } catch {}
      }
      return res
    })(),
  )
})

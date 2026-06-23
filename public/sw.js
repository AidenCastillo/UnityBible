const CACHE_NAME = "unitybible-cache-v1"
const STATIC_ASSETS = [
  "/manifest.json",
  "/bible.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png"
]

// Install: cache static assets only
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS))
  )
})

// Activate: clean old caches
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.map(key => key !== CACHE_NAME && caches.delete(key)))
    )
  )
})

// Fetch: ONLY cache static assets, NEVER HTML or navigation
self.addEventListener("fetch", event => {
  const req = event.request

  // Skip non-GET requests
  if (req.method !== "GET") return

  const url = new URL(req.url)

  // If it's a static asset, serve from cache
  if (STATIC_ASSETS.includes(url.pathname)) {
    event.respondWith(
      caches.match(req).then(cached => {
        return (
          cached ||
          fetch(req).then(res => {
            return caches.open(CACHE_NAME).then(cache => {
              cache.put(req, res.clone())
              return res
            })
          })
        )
      })
    )
    return
  }

  // If it's a navigation request (HTML), DO NOT CACHE
  if (req.mode === "navigate") {
    return
  }
})

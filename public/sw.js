self.addEventListener("install", event => {
  event.waitUntil(
    caches.open("unitybible-cache").then(cache => {
      return cache.addAll([
        "/",
        "/manifest.json",
        "/bible.json"
      ])
    })
  )
})

self.addEventListener("fetch", event => {
  event.respondWith(
    caches.match(event.request).then(response => {
      return response || fetch(event.request)
    })
  )
})

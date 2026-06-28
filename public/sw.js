const CACHE_NAME = "unitybible-cache-v1"

// Get each asset from /public/NIV/*.json and add to STATIC_ASSETS
const NIV_BOOKS = [
  "/NIV/Genesis.json",
  "/NIV/Exodus.json",
  "/NIV/Leviticus.json",
  "/NIV/Numbers.json",
  "/NIV/Deuteronomy.json",
  "/NIV/Joshua.json",
  "/NIV/Judges.json",
  "/NIV/Ruth.json",
  "/NIV/1 Samuel.json",
  "/NIV/2 Samuel.json",
  "/NIV/1 Kings.json",
  "/NIV/2 Kings.json",
  "/NIV/1 Chronicles.json",
  "/NIV/2 Chronicles.json",
  "/NIV/Ezra.json",
  "/NIV/Nehemiah.json",
  "/NIV/Esther.json",
  "/NIV/Job.json",
  "/NIV/Psalms.json",
  "/NIV/Proverbs.json",
  "/NIV/Ecclesiastes.json",
  "/NIV/Song of Solomon.json",
  "/NIV/Isaiah.json",
  "/NIV/Jeremiah.json",
  "/NIV/Lamentations.json",
  "/NIV/Ezekiel.json",
  "/NIV/Daniel.json",
  "/NIV/Hosea.json",
  "/NIV/Joel.json",
  "/NIV/Amos.json",
  "/NIV/Obadiah.json",
  "/NIV/Jonah.json",
  "/NIV/Micah.json",
  "/NIV/Nahum.json",
  "/NIV/Habakkuk.json",
  "/NIV/Zephaniah.json",
  "/NIV/Haggai.json",
  "/NIV/Zechariah.json",
  "/NIV/Malachi.json",
  "/NIV/Matthew.json",
  "/NIV/Mark.json",
  "/NIV/Luke.json",
  "/NIV/John.json",
  "/NIV/Acts.json",
  "/NIV/Romans.json",
  "/NIV/1 Corinthians.json",
  "/NIV/2 Corinthians.json",
  "/NIV/Galatians.json",
  "/NIV/Ephesians.json",
  "/NIV/Philippians.json",
  "/NIV/Colossians.json",
  "/NIV/1 Thessalonians.json",
  "/NIV/2 Thessalonians.json",
  "/NIV/1 Timothy.json",
  "/NIV/2 Timothy.json",
  "/NIV/Titus.json",
  "/NIV/Philemon.json",
  "/NIV/Hebrews.json",
  "/NIV/James.json",
  "/NIV/1 Peter.json",
  "/NIV/2 Peter.json",
  "/NIV/1 John.json",
  "/NIV/2 John.json",
  "/NIV/3 John.json",
  "/NIV/Jude.json",
  "/NIV/Revelation.json"
]


const STATIC_ASSETS = [
  "/manifest.json",
  "/bible.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png"
].concat(NIV_BOOKS)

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

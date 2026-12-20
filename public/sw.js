const CACHE_NAME = 'sangam-app-shell-v1'
const APP_ROOT = new URL('/', self.location.origin).href
const SHELL_FILES = [
  APP_ROOT,
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME)
      const shellResponse = await fetch(APP_ROOT)
      if (!shellResponse.ok) {
        throw new Error(`Unable to cache the Sangam app shell: ${shellResponse.status}`)
      }

      const html = await shellResponse.clone().text()
      const assetPaths = [...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)]
        .map((match) => match[1])
        .filter((path) => path.startsWith('/'))
      await cache.put(APP_ROOT, shellResponse)
      await cache.addAll([...new Set([...SHELL_FILES.slice(1), ...assetPaths])])
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys()
      await Promise.all(
        cacheNames
          .filter((cacheName) => cacheName.startsWith('sangam-app-shell-') && cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            void caches.open(CACHE_NAME).then((cache) => cache.put(APP_ROOT, copy))
          }
          return response
        })
        .catch(async () => {
          const cachedShell = await caches.match(APP_ROOT)
          if (!cachedShell) {
            throw new Error('The Sangam app shell is not available offline')
          }
          return cachedShell
        }),
    )
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cachedAsset) => {
        if (cachedAsset) {
          return cachedAsset
        }
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone()
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
      }),
    )
  }
})

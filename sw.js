// Lets JARVIS open without internet. The newest version wins whenever there is a connection.
const FILES = ['./', 'index.html', 'style.css', 'brain.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png']
self.addEventListener('install', event => event.waitUntil(caches.open('jarvis').then(cache => cache.addAll(FILES)).then(() => skipWaiting())))
self.addEventListener('activate', event => event.waitUntil(clients.claim()))
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return
  event.respondWith(fetch(event.request, { cache: 'no-cache' }).then(answer => {
    if (answer.ok) { const copy = answer.clone(); caches.open('jarvis').then(cache => cache.put(event.request, copy)) }
    return answer
  }).catch(() => caches.match(event.request, { ignoreSearch: true })))
})

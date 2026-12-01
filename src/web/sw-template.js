/* Generated at build time from src/web/sw-template.js. Same-origin requests only. */
const VERSION = '__VERSION__';
const CACHE = `lipsum-${VERSION}`;
const PRECACHE = __PRECACHE__;

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(key => key.startsWith('lipsum-') && key !== CACHE).map(key => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const {request} = event;
    const url = new URL(request.url);
    // never touch analytics or any other third-party request
    if(request.method !== 'GET' || url.origin !== self.location.origin) return;

    // pages: network first so updates show up, cache when offline
    if(request.mode === 'navigate'){
        event.respondWith(
            fetch(request)
                .then(response => {
                    const copy = response.clone();
                    caches.open(CACHE).then(cache => cache.put(url.pathname === '/privacy' ? '/privacy' : '/', copy));
                    return response;
                })
                .catch(() => caches.match(url.pathname.startsWith('/privacy') ? '/privacy' : '/'))
        );
        return;
    }

    // hashed assets and icons: cache first
    event.respondWith(caches.match(request).then(cached => cached || fetch(request)));
});

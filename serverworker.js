// service-worker.js
const CACHE_NAME = 'app-cache-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/login',
  '/signup',
  '/dashboard',
  '/tasks',
  '/offline.html',  // Add offline page to cache
  '/public/css/styles.css',
  '/public/js/app.js'
];

// Install event - cache initial resources
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

// Simplified fetch event handler
self.addEventListener('fetch', event => {
  // Only handle HTML navigation requests
  if (event.request.mode === 'navigate') {
    event.respondWith(
      // Try network first
      fetch(event.request)
        .catch(() => {
          // If network fails, serve offline page
          return caches.match('/offline.html');
        })
    );
    return; // Don't handle non-navigation requests
  }

  // For other resources (images, scripts, etc)
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});

// This is the critical part that handles fallbacks
self.addEventListener('fetch', event => {
  if (event.request.mode === 'navigate') { // Only for page navigations
    event.respondWith(
      fetch(event.request)  // 1. Try loading the page normally
        .catch(() => {      // 2. If that fails (offline)
          return caches.match('/offline.html');  // 3. Show offline.html instead
        })
    );
    return;
  }

  // For non-page requests (images, scripts, etc)
  event.respondWith(
    caches.match(event.request)         // 1. Check cache first
      .then(response => 
        response || fetch(event.request) // 2. If not in cache, try network
      )
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Handle sync events for offline data
self.addEventListener('sync', event => {
  if (event.tag === 'sync-tasks') {
    event.waitUntil(syncTasks());
  }
});
// Core HTML pages
const HTML_FILES = [
  '/',
  '/offline.html',
  '/dashboard.html',
  '/tasks.html'
];

// HTML templates
const TEMPLATE_FILES = [
  '/templates/settingsOverlay.html',
  '/templates/topNavOverlay.html'
];

// CSS assets
const STYLE_FILES = [
  '/css/config.css',
  '/css/dashboard.css',
  '/css/settings.css',
  '/css/style.css',
  '/css/tasks.css',
  '/css/toast.css'
];

// PWA assets
const PWA_FILES = [
  '/manifest.json',
  '/icons/16.png',
  '/icons/32.png',
  '/icons/96.png',
  '/icons/144.png',
  '/icons/192.png',
  '/favicon.ico'  // Add favicon to cached files
];

// Core JavaScript utilities
const CORE_JS_FILES = [
  '/indexedDB.js',
  '/offline-handler.js',
  '/toastManager.js',
  '/utils.js'
];

// Feature-specific JavaScript
const FEATURE_JS_FILES = {
  dashboard: [
    '/dashboard/create.js',
    '/dashboard/index.js'
  ],
  database: [
    '/db/index.js'
  ],
  settings: [
    '/settings/changePassword.js',
    '/settings/index.js',
    '/settings/load.js',
    '/settings/securityQuestion.js',
    '/settings/settings.js'
  ],
  tasks: [
    '/tasks/create.js',
    '/tasks/delete.js',
    '/tasks/edit.js',
    '/tasks/index.js',
    '/tasks/taskOperations.js'
  ],
  auth: [
    '/auth/tokens.js'
  ]
};

const CACHE_NAME = 'app-cache-v5';
const urlsToCache = [
  ...HTML_FILES,
  ...TEMPLATE_FILES,
  ...STYLE_FILES,
  ...PWA_FILES,
  ...CORE_JS_FILES,
  ...Object.values(FEATURE_JS_FILES).flat()
];

// Auth-related paths that should never be cached
const AUTH_PATHS = [
  '/account/login',
  '/account/signup',
  '/account/forgetPassword',
  '/auth/login.html',
  '/auth/signup.html',
  '/css/login.css'
];

// Helper function to check if request is auth-related
function isAuthRelatedRequest(request) {
  return AUTH_PATHS.some(path => request.url.includes(path));
}

// Install event - cache initial resources
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {  // Use CACHE_NAME instead of 'v1'
      return cache.addAll(urlsToCache);
    })
  );
});

// Update fetch handler to check authentication
self.addEventListener('fetch', event => {
  // Special handling for favicon requests
  if (event.request.url.endsWith('favicon.ico')) {
    event.respondWith(
      caches.match(event.request)
        .then(response => response || fetch(event.request))
        .catch(() => new Response(null, { status: 204 }))
    );
    return;
  }

  if (event.request.mode === 'navigate') {
    event.respondWith(
      // Check if the request is for authentication-related pages
      isAuthRelatedRequest(event.request)
        ? fetch(event.request) // Always go to network for auth requests
        : fetch(event.request) // Try network first for other pages
            .catch(() => {
              // If offline, check if user has valid token
              return checkAuthToken()
                .then(isAuthenticated => {
                  if (isAuthenticated) {
                    return caches.match(event.request);
                  }
                  return caches.match('/offline.html');
                });
            })
    );
    return;
  }

  // For non-navigation requests, use enhanced cache strategy
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        if (response) {
          return response; // Return cached response if found
        }
        return fetch(event.request)
          .then(response => {
            // Check if we received a valid response
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            // Clone the response since it can only be consumed once
            const responseToCache = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });
            return response;
          })
          .catch(() => {
            // Return a fallback response for images or other resources
            if (event.request.url.match(/\.(jpg|jpeg|png|gif|svg|ico)$/)) {
              return new Response('', { status: 404, statusText: 'Not found' });
            }
            throw new Error('Network error');
          });
      })
  );
});

// Helper function to check authentication token
// You'll need to implement this based on your token storage method
async function checkAuthToken() {
  // Example implementation - adjust according to your auth system
  try {
    const token = await caches.match('/auth/tokens.js')
      .then(response => response && response.json())
      .then(data => data && data.token);
    return !!token;
  } catch {
    return false;
  }
}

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
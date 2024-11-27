//Cache Configuration
const CONFIG = {
  CACHE_NAME: 'Cache-v1-0-3',
  ROUTES: {
    HTML: ['/', '/dashboard', '/tasks', '/login', '/register'],
    TEMPLATES: ['/templates/settings.html', '/templates/topNav.html'],
    STYLES: [
      '/css/config.css', '/css/dashboard.css', '/css/settings.css',
      '/css/style.css', '/css/tasks.css', '/css/toast.css', '/css/login.css'
    ],
    PWA: [
      '/manifest.json',
      '/icons/android-chrome-192x192.png',
      '/icons/android-chrome-512x512.png',
      '/icons/apple-touch-icon.png',
      '/icons/favicon-16x16.png',
      '/icons/favicon-32x32.png',
      '/icons/favicon.ico'
    ],
    CORE_JS: [
      '/js/networkManager.js',
      '/js/toastManager.js', '/js/utils.js'
    ],
    FONTS: [
      'https://fonts.googleapis.com/css2?family=Lexend:wght@400;700&display=swap',
      'https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400;700&display=swap'
    ],
    FEATURE_JS: {
      dashboard: ['/js/dashboard/create.js', '/js/dashboard/index.js'],
      database: ['/js/db/index.js'],
      settings: [
        '/js/settings/changePassword.js',
        '/js/settings/index.js',
        '/js/settings/load.js',
        '/js/settings/securityQuestion.js',
        '/js/settings/settings.js'
      ],
      tasks: [
        '/js/tasks/create.js',
        '/js/tasks/delete.js',
        '/js/tasks/index.js'
      ],
      auth: [
        '/js/auth/tokens.js',
        '/js/auth/authentication.js',
        '/js/auth/index.js'
      ],
      accounts: [
        '/js/account/forgetPassword/index.js',
        '/js/account/login.js',
        '/js/account/register.js',
        '/js/account/index.js'
      ]
    }
  }
};

// Combine all URLs to cache
const urlsToCache = [
  ...CONFIG.ROUTES.HTML,
  ...CONFIG.ROUTES.TEMPLATES,
  ...CONFIG.ROUTES.STYLES,
  ...CONFIG.ROUTES.PWA,
  ...CONFIG.ROUTES.CORE_JS,
  ...CONFIG.ROUTES.FONTS
];

// Install event with improved error handling
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CONFIG.CACHE_NAME)
      .then(cache => {
        console.log('🔧 Installing service worker and caching resources...');
        return cache.addAll(urlsToCache);
      })
      .catch(error => {
        console.error('❌ Service worker installation failed:', error);
        throw error;
      })
  );
});

// Simplified fetch handler
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Ignore Chrome extension requests and API calls
  if (url.protocol.startsWith('chrome-extension') || url.pathname.startsWith('/api/')) {
    return;
  }

  event.respondWith(handleFetch(event.request));
});

async function handleFetch(request) {
  const url = new URL(request.url);

  // Skip unsupported URL schemes
  if (!['http:', 'https:'].includes(url.protocol)) {
    return fetch(request);
  }

  const cache = await caches.open(CONFIG.CACHE_NAME);
  const cachedResponse = await cache.match(request);

  // For navigation requests, try network first, then cache
  if (request.mode === 'navigate' || request.headers.get('Accept').includes('text/html')) {
    try {
      const networkResponse = await fetch(request);
      cache.put(request, networkResponse.clone());
      return networkResponse;
    } catch (error) {
      return cachedResponse || new Response('Service Unavailable', { status: 503 });
    }
  }

  // For other requests, return cached version if available
  if (cachedResponse) {
    return cachedResponse;
  }

  // Otherwise try network and cache the response
  try {
    const networkResponse = await fetch(request);
    cache.put(request, networkResponse.clone());
    return networkResponse;
  } catch (error) {
    return new Response('Resource Unavailable', { status: 503 });
  }
}

self.addEventListener('activate', event => {
  event.waitUntil(
    Promise.all([
      // Clean up old caches
      caches.keys().then(cacheNames =>
        Promise.all(
          cacheNames
            .filter(cacheName => cacheName !== CONFIG.CACHE_NAME)
            .map(cacheName => caches.delete(cacheName))
        )
      ),
      // Take control of all clients immediately
      clients.claim()
    ])
    .then(() => {
      console.log(`🔄 Service worker activated and ready`);

      // Send message to all clients after activation
      return self.clients.matchAll().then(clients => {
        clients.forEach(client => {
          client.postMessage({
            type: 'serviceWorkerReady',
            message: 'App is ready for offline use'
          });
        });
      });
    })
  );
});

/**caches.keys()
  .then(cacheNames => Promise.all(
    cacheNames
      .filter(cacheName => cacheName !== CONFIG.CACHE_NAME)
      .map(cacheName => caches.delete(cacheName))
  ))
  .then(() => {
    console.log('🔄 Service worker activated and old caches cleaned');
  }); */
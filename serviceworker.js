/**
 * Service Worker for PWA Caching and Offline Functionality
 * Handles caching of assets, offline support, and request interception
 */

// Cache Configuration 
const CONFIG = {
  VERSION: self.location.hostname === 'localhost' 
  ? `dev-${new Date().toISOString()}`
  : 'v1.5.3',
  ROUTES: {
    HTML: [
      '/dashboard', 
      '/tasks',
      '/offline'
    ],
    TEMPLATES: ['/templates/settings', '/templates/topNav'],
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
      '/fonts/lexend.woff2',
      '/fonts/librefranklin.woff2'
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
        '/js/account/register.js'
      ]
    }
  }
};

/**
 * Resource Management
 * Combines all cacheable URLs into a single array for installation
 */
const urlsToCache = [
  ...CONFIG.ROUTES.HTML,
  ...CONFIG.ROUTES.TEMPLATES,
  ...CONFIG.ROUTES.STYLES,
  ...CONFIG.ROUTES.PWA,
  ...CONFIG.ROUTES.CORE_JS,
  ...CONFIG.ROUTES.FONTS,
  // Flatten and include all JS files
  ...Object.values(CONFIG.ROUTES.FEATURE_JS).flat()
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CONFIG.VERSION)
      .then(cache => {
        console.log('🔧 Installing service worker and caching resources...');
        return cache.addAll(urlsToCache)
          .then(() => {
            console.log('✅ All resources cached successfully');
          });
      })
      .catch(error => {
        console.error('❌ Service worker installation failed:', error);
        throw error;
      })
  );
});

/**
 * Network Request Handling
 * Implements a network-first strategy for navigation requests
 * and cache-first strategy for other resources
 */
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Ignore Chrome extension requests and API calls
  if (url.protocol.startsWith('chrome-extension') || url.pathname.startsWith('/api/')) {
    return;
  }

  event.respondWith(handleFetch(event.request));
});

/**
 * Helper function to handle network requests with caching
 */
async function fetchAndCache(request, cache) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      await cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    console.error(`Failed to fetch: ${request.url}`, error);
    throw new Error('Network request failed');
  }
}

/**
 * Fetch Handler Implementation
 * Manages caching strategies and network requests
 */
async function handleFetch(request) {
  const url = new URL(request.url);

  if (!['http:', 'https:'].includes(url.protocol)) {
    return fetch(request);
  }

  // For non-navigation requests, try cache first
  const cache = await caches.open(CONFIG.VERSION);
  const cachedResponse = await cache.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }

  // If not in cache, try network
  try {
    const response = await fetchAndCache(request, cache);
    return response;
  } catch (error) {
    if (request.headers.get('Accept')?.includes('text/html')) {
      return cache.match('/offline');
    }
    return new Response('Resource Unavailable', { status: 503 });
  }
}

/**
 * Activation Handler
 * Cleans up old caches and claims clients
 */
self.addEventListener('activate', event => {
  event.waitUntil(
    Promise.all([
      // Clean up old caches
      caches.keys().then(cacheNames =>
        Promise.all(
          cacheNames
            .filter(cacheName => cacheName !== CONFIG.VERSION)
            .map(cacheName => caches.delete(cacheName))
        )
      ),
      // Take control of all clients immediately
      clients.claim()
    ])
  );
});

/**
 * Message Handler
 * Handles messages from clients, specifically for updating
 */
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'FORCEUPDATE') {
    self.skipWaiting();
  }
});
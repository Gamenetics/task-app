// Cache Configuration
const CONFIG = {
  CACHE_NAME: 'Cache-v1',
  ROUTES: {
    HTML: ['/', '/offline', '/dashboard', '/tasks'],
    TEMPLATES: ['/templates/settings.html', '/templates/topNav.html'],
    STYLES: [
      '/css/config.css', '/css/dashboard.css', '/css/settings.css',
      '/css/style.css', '/css/tasks.css', '/css/toast.css'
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
      '/js/indexedDB.js', '/js/registerSW.js',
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
        '/js/tasks/edit.js',
        '/js/tasks/index.js'
      ],
      auth: [
        '/js/auth/tokens.js',
        '/js/auth/authentication.js',
        '/js/auth/index.js'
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
  ...CONFIG.ROUTES.FONTS,
  ...Object.values(CONFIG.ROUTES.FEATURE_JS).flat()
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

// Optimized fetch handler with clear strategy pattern
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  
  const strategy = determineFetchStrategy(url, event.request);
  event.respondWith(strategy(event.request));
});

// Strategy pattern for different request types
function determineFetchStrategy(url, request) {
  if (url.pathname.startsWith('/templates/')) {
    return templateStrategy;
  }
  if (request.mode === 'navigate') {
    return navigationStrategy;
  }
  if (url.pathname.startsWith('/api/')) {
    return apiStrategy;
  }
  return defaultStrategy;
}

// Specialized fetch strategies
async function templateStrategy(request) {
  try {
    const cache = await caches.open(CONFIG.CACHE_NAME);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }

    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
      return networkResponse;
    }
    throw new Error(`Template fetch failed: ${networkResponse.status}`);
  } catch (error) {
    console.error('Template fetch error:', error);
    return new Response('<div>Template temporarily unavailable</div>', {
      status: 200,
      headers: {
        'Content-Type': 'text/html',
        'Cache-Control': 'no-cache'
      }
    });
  }
}

async function navigationStrategy(request) {
  const url = new URL(request.url);
  // Handle login/signup routes
  if (url.pathname === '/login' || url.pathname === '/signup') {
    try {
      const response = await fetch(request, {
        redirect: 'follow',
        credentials: 'include'
      });
      return response;
    } catch {
      const cache = await caches.open(CONFIG.CACHE_NAME);
      return cache.match('/offline');
    }
  }
  try {
    const response = await fetch(request, {
      redirect: 'follow'
    });
    return response;
  } catch {
    const cache = await caches.open(CONFIG.CACHE_NAME);
    const cachedResponse = await cache.match(request) || await cache.match('/offline');
    return cachedResponse;
  }
}

async function apiStrategy(request) {
  try {
    return await fetch(request);
  } catch {
    return new Response(
      JSON.stringify({ 
          error: 'Network error', 
          offline: true 
      }), {
          statusText: 'Network Offline',
          headers: { 
              'Content-Type': 'application/json'
          }
      }
  );
  }
}

async function defaultStrategy(request) {
  // Ignore chrome-extension requests
  if (request.url.startsWith('chrome-extension://')) {
    return fetch(request);
  }

  const cache = await caches.open(CONFIG.CACHE_NAME);
  const cachedResponse = await cache.match(request);
  if (cachedResponse) return cachedResponse;
  
  try {
    const networkResponse = await fetch(request);
    cache.put(request, networkResponse.clone());
    return networkResponse;
  } catch {
    return cachedResponse || new Response('Resource unavailable offline');
  }
}

// Optimized cache cleanup
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(cacheNames => Promise.all(
        cacheNames
          .filter(cacheName => cacheName !== CONFIG.CACHE_NAME)
          .map(cacheName => caches.delete(cacheName))
      ))
      .then(() => {
        console.log('🔄 Service worker activated and old caches cleaned');
      })
  );
});

// Sync event handler
self.addEventListener('sync', event => {
  if (event.tag === 'sync-tasks') {
    event.waitUntil(syncTasks());
  }
});
// Simple Service Worker for PWA
const CACHE_NAME = 'pharma-finance-v10';
const urlsToCache = [
  '/',
  '/index.html',
  '/home.html',
  '/all-branches.html',
  '/branch-qotour.html',
  '/branch-beltaj.html',
  '/branch-samatay.html',
  '/mobile.html',
  '/print.html',
  '/assets/css/style.css',
  '/assets/css/login-pro.css',
  '/assets/css/branch-select-luxury.css',
  '/assets/css/luxury-ui.css',
  '/assets/css/forms-organized.css',
  '/assets/css/home-pages-fix.css',
  '/assets/css/pharma-luxury-final.css',
  '/assets/css/entry-pages-luxury.css',
  '/assets/css/pharma-pro-upgrade.css',
  '/assets/css/cash-pill-mobile-fix.css',
  '/assets/css/final-polish.css',
  '/assets/css/mobile.css',
  '/assets/css/print.css',
  '/assets/js/supabase-config.js',
  '/assets/js/report-builders.js',
  '/assets/js/app.js',
  '/assets/js/print.js',
  '/assets/js/mobile.js',
  '/assets/img/logo.png',
  '/manifest.json'
];

// Install event - cache resources
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
  self.skipWaiting();
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Return cached version or fetch from network
        return response || fetch(event.request);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});


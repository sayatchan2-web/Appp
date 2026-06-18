// ============================================================
// Service Worker - نسخة مُصححة (v4)
// ============================================================
// التغييرات عن v3:
// 1) تصحيح مسارات الملفات لتتوافق مع GitHub Pages (/My-Korean-app/)
// 2) تصحيح start_url و scope في manifest.json
// 3) تحديث CACHE_NAME إلى v4 لإجبار المتصفح على تحديث الكاش
// ============================================================

const CACHE_NAME = 'korean-app-v4';

// ✅ المسارات الصحيحة بما يتوافق مع GitHub Pages
const BASE = '/My-Korean-app/';

const STATIC_ASSETS = [
  BASE + 'index.html',
  BASE + 'style.css',
  BASE + 'script.js',
  BASE + 'data.js',
  BASE + 'data2.js',
  BASE + 'data3.js',
  BASE + 'data4.js',
  BASE + 'manifest.json',
  BASE + 'icon-192.png',
  BASE + 'icon-512.png',
  BASE + 'offline.html',
  BASE + 'app-patches.js',

  // أقسام التطبيق الفرعية
  BASE + 'reading-menu.html',
  BASE + 'reading-system.html',
  BASE + 'reading-data.js',
  BASE + 'listening-system.html',
  BASE + 'listening-data.js',
  BASE + 'listening-engine.js',
  BASE + 'writing-system.html',
  BASE + 'writing-data.js',
  BASE + 'writing-engine.js',
  BASE + 'chat.html',
  BASE + 'stories.html',
  BASE + 'achievements.html',
  BASE + 'learn-center.html'
];

// ========== حدث التثبيت: تخزين الملفات الأساسية ==========
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('📦 جارٍ تخزين الملفات الأساسية...');
      return Promise.allSettled(
        STATIC_ASSETS.map(url =>
          cache.add(url).catch(err => console.warn('⚠️ تعذر تخزين الملف:', url, err))
        )
      );
    })
  );
  self.skipWaiting();
});

// ========== حدث التفعيل: تنظيف الكاش القديم ==========
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// ========== حدث الجلب ==========
self.addEventListener('fetch', event => {
  const request = event.request;

  // نتجاهل أي طلب غير GET
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);

  // -----------------------------------------------------------
  // 1) طلبات التنقل بين الصفحات
  // -----------------------------------------------------------
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
          return response;
        })
        .catch(() =>
          caches.match(request).then(cached => cached || caches.match(BASE + 'offline.html'))
        )
    );
    return;
  }

  // -----------------------------------------------------------
  // 2) الملفات الصوتية
  // -----------------------------------------------------------
  if (requestUrl.pathname.match(/\.(mp3|wav|ogg|m4a|aac)$/i)) {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;

        return fetch(request)
          .then(response => {
            if (response && (response.status === 200 || response.type === 'opaque')) {
              const clonedResponse = response.clone();
              caches.open(CACHE_NAME).then(cache => cache.put(request, clonedResponse));
            }
            return response;
          })
          .catch(() => new Response(null, { status: 408, statusText: 'Offline' }));
      })
    );
    return;
  }

  // -----------------------------------------------------------
  // 3) باقي الملفات: Stale-While-Revalidate
  // -----------------------------------------------------------
  event.respondWith(
    caches.match(request).then(cached => {
      const networkFetch = fetch(request)
        .then(response => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});

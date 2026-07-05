const CACHE_NAME = "shabiba-tahira-v2";
const ASSETS = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/app.js",
  "./js/firebase-config.js",
  "./manifest.json",
  "./icons/icon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// استراتيجية: الشبكة أولاً مع الرجوع للذاكرة المؤقتة (مناسبة لمحتوى يتغيّر باستمرار)
// مهم: نتجاهل تماماً أي طلب ليس من نفس نطاق الموقع (Firestore, Firebase, Google APIs, إلخ)
// لأن هذي الطلبات غالباً اتصالات مستمرة (streaming) لا يصح تخزينها كمؤقت، ومحاولة ذلك تكسر الاتصال
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return; // اترك أي طلب خارجي يمر بشكل طبيعي بدون تدخل

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

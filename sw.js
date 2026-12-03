/* عامل الخدمة: يحفظ ملفات الموقع ليعمل بدون إنترنت،
   ويشغّل التلاوات المحمّلة من ذاكرة الجهاز */
const SHELL = 'fh-shell-v2';
const AUDIO = 'fh-audio';
const FILES = [
  './', 'index.html', 'taraweeh.html', 'prayers.html', 'releases.html', 'favorites.html', 'downloads.html',
  'styles.css', 'app.js', 'data.js', 'manifest.json', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('fh-shell') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  // التلاوات المحمّلة: من الجهاز أولًا
  e.respondWith((async () => {
    const audioHit = await (await caches.open(AUDIO)).match(req.url, { ignoreVary: true });
    if (audioHit) return audioHit;

    // صفحات الموقع وملفاته: من الشبكة، وعند انقطاعها من النسخة المحفوظة
    try {
      const res = await fetch(req);
      if (res.ok && new URL(req.url).origin === location.origin) {
        (await caches.open(SHELL)).put(req, res.clone());
      }
      return res;
    } catch {
      const hit = await caches.match(req, { ignoreSearch: true });
      return hit || caches.match('index.html');
    }
  })());
});

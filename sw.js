/* Service worker Uang Ku — shell aplikasi tersedia offline; data tetap lewat jaringan (GAS). */
const VERSI = 'uangku-v2.0.0';
const SHELL = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/1-core.js', 'js/2-calc.js', 'js/3-views-a.js', 'js/4-views-b.js', 'js/5-views-c.js', 'js/6-forms.js', 'js/auth.js', 'js/7-main.js', 'js/pwa.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSI).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSI).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname === 'script.google.com' || u.hostname.endsWith('googleusercontent.com')) return;   // API: jangan di-cache
  // stale-while-revalidate: tampil instan dari cache, perbarui di latar belakang
  e.respondWith(caches.open(VERSI).then(c => c.match(r, { ignoreSearch: true }).then(hit => {
    const jaringan = fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || jaringan;
  })));
});

/* ============================================================
   PWA: service worker + tombol "Pasang di HP"
   ============================================================ */
let promptPasang = null;
const sudahTerpasang = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptPasang = e; tampilTombolPasang(); });
window.addEventListener('appinstalled', () => { promptPasang = null; tampilTombolPasang(); toast('Uang Ku terpasang di perangkat Anda'); });
function tampilTombolPasang() {
  const b = document.getElementById('btnPasang'); if (!b) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  b.hidden = sudahTerpasang() || !(promptPasang || ios);
}
function pasangAplikasi() {
  if (promptPasang) { promptPasang.prompt(); promptPasang.userChoice.finally(() => { promptPasang = null; tampilTombolPasang(); }); return; }
  toast('Di iPhone/iPad: ketuk tombol Bagikan lalu pilih "Tambah ke Layar Utama".', 'ok');
}
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* abaikan: app tetap jalan tanpa offline shell */ }); });
}

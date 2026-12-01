/* ============================================================
   UANG KU — JavaScript.html (SPA)
   Prinsip gas-instant-ux:
   1) SPA: semua halaman sudah di DOM, navigasi = tampil/sembunyi (0 ms)
   2) Optimistic UI + localStorage: UI berubah dulu, server menyusul (antrian berurutan)
   3) Satu panggilan getInitialData() (cache server per versi) + cache lokal
   4) Batch: tidak ada google.script.run per-sel; filter/cari/hitung semua lokal
   ============================================================ */
'use strict';

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
const NB = ' ';
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const WARNA_CHART = ['#10B981', '#6366F1', '#F59E0B', '#F43F5E', '#0EA5E9', '#EC4899', '#94A3B8'];

/* ── Format angka & tanggal (Rp, titik ribuan, tabular) ── */
const fmtNum = n => { const v = Math.round(Number(n) || 0); return (v < 0 ? '-' : '') + Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
const rp = n => 'Rp' + NB + fmtNum(n);
const rpS = (n, plus) => (n < 0 ? '-' : (plus ? '+' : '')) + rp(Math.abs(n));
const rpShort = n => { const a = Math.abs(n); const t = (x, u) => (n < 0 ? '-' : '') + 'Rp' + NB + (Math.round(x * 10) / 10).toString().replace('.', ',') + u;
  return a >= 1e9 ? t(a / 1e9, ' M') : a >= 1e6 ? t(a / 1e6, ' Jt') : a >= 1e3 ? t(a / 1e3, ' rb') : rp(n); };
const parseUang = s => Number(String(s == null ? '' : s).replace(/\D/g, '')) || 0;
const pct = (a, b) => (b > 0 ? Math.round(a / b * 100) : 0);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const todayStr = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
const nowTime = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' });
const ymOf = s => String(s).slice(0, 7);
const fmtTgl = s => { if (!s) return '-'; const p = String(s).split('-'); return p[2] + ' ' + BLN[+p[1] - 1].slice(0, 3) + ' ' + p[0]; };
const fmtBulan = ym => BLN[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4);
const addBulan = (ym, n) => { let y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + String(m + 1).padStart(2, '0'); };
const hariSel = (a, b) => { const x = a.split('-').map(Number), y = b.split('-').map(Number); return Math.round((Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / 864e5); };
const geserTgl = (tgl, n) => { const p = tgl.split('-').map(Number); const d = new Date(Date.UTC(p[0], p[1] - 1 + n, 1)); const akhir = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(Math.min(p[2], akhir)).padStart(2, '0'); };
const akhirBulan = ym => { const p = ym.split('-').map(Number); return ym + '-' + String(new Date(Date.UTC(p[0], p[1], 0)).getUTCDate()).padStart(2, '0'); };
const sapaan = () => { const h = +new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', hour12: false }); return h < 11 ? 'Pagi' : h < 15 ? 'Siang' : h < 18 ? 'Sore' : 'Malam'; };
function terbilang(n) {
  n = Math.floor(n); if (!n) return 'nol';
  const sat = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  const f = x => {
    if (x < 12) return sat[x]; if (x < 20) return sat[x - 10] + ' belas';
    if (x < 100) return sat[Math.floor(x / 10)] + ' puluh' + (x % 10 ? ' ' + sat[x % 10] : '');
    if (x < 200) return 'seratus' + (x > 100 ? ' ' + f(x - 100) : '');
    if (x < 1000) return sat[Math.floor(x / 100)] + ' ratus' + (x % 100 ? ' ' + f(x % 100) : '');
    if (x < 2000) return 'seribu' + (x > 1000 ? ' ' + f(x - 1000) : '');
    if (x < 1e6) return f(Math.floor(x / 1e3)) + ' ribu' + (x % 1e3 ? ' ' + f(x % 1e3) : '');
    if (x < 1e9) return f(Math.floor(x / 1e6)) + ' juta' + (x % 1e6 ? ' ' + f(x % 1e6) : '');
    if (x < 1e12) return f(Math.floor(x / 1e9)) + ' miliar' + (x % 1e9 ? ' ' + f(x % 1e9) : '');
    return f(Math.floor(x / 1e12)) + ' triliun' + (x % 1e12 ? ' ' + f(x % 1e12) : '');
  };
  return f(n);
}

/* ── Ikon SVG (gaya garis, tanpa emoji) ── */
const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  swap: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
  chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  sliders: '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
  plusc: '<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  trendUp: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  trendDown: '<polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  chevd: '<path d="m6 9 6 6 6-6"/>',
  chevl: '<path d="m15 18-6-6 6-6"/>', chevr: '<path d="m9 18 6-6-6-6"/>',
  arUR: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  arDL: '<path d="M17 7 7 17"/><path d="M17 17H7V7"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  graduation: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  briefcase: '<rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  banknote: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M2 7h20"/><path d="M9 22v-6h6v6"/>',
  tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  landmark: '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
  smartphone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
  creditcard: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  laptop: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  link: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
  alert: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
  cloud: '<path d="M17.5 19a4.5 4.5 0 1 0-1.4-8.8A6 6 0 1 0 5 14.5 4 4 0 0 0 6 19z"/><path d="m9 13 2 2 4-4"/>',
  percent: '<line x1="19" x2="5" y1="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>'
};
const IKON_PILIHAN = ['cart', 'zap', 'home', 'car', 'utensils', 'graduation', 'heart', 'briefcase', 'gift', 'banknote', 'store', 'tag', 'landmark', 'smartphone', 'creditcard', 'plane', 'laptop', 'wallet', 'flag', 'shield', 'sparkles'];
const ico = (n, c) => '<svg class="icon' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || ICONS.tag) + '</svg>';
const WARNA_BOX = { emerald: 'in', indigo: 'indigo', amber: 'amber', rose: 'out', sky: 'sky', pink: 'pink' };
const WARNA_BAR = { emerald: '', indigo: 'indigo', amber: 'amber', rose: 'rose', sky: 'sky', pink: 'pink' };

/* ── State global ── */
const S = {
  ver: '0', user: null, keluarga: [], config: {}, pengguna: [],
  d: { dompet: [], kategori: [], transaksi: [], pos: [], hutang: [], laporan: [] },
  pending: 0, page: 'dashboard', dirty: new Set(), ready: false, _c: null, offline: false,
  ui: {
    bulan: todayStr().slice(0, 7),
    trx: { q: '', bulan: todayStr().slice(0, 7), jenis: 'all', kat: '', dompet: '', oleh: 'all', struk: false, page: 1 },
    lap: { preset: 'bulan', bulan: todayStr().slice(0, 7), dari: '', sampai: '', oleh: 'all', busy: '' },
    hutang: { tab: 'all', q: '' }, pengaturan: { tab: 'dompet' }
  }
};
const HALAMAN = ['dashboard', 'transaksi', 'tabungan', 'hutang', 'target', 'laporan', 'pengaturan'];
const isAdmin = () => !!(S.user && S.user.Peran === 'Admin');
/* Hanya pencatat transaksi yang boleh mengubah/menghapus (suami → catatan suami, istri → catatan istri). Bulan arsip hanya dibaca. */
const bolehUbah = t => !t._arsip && !!S.user && String(t.DibuatOleh || '').toLowerCase() === S.user.Email;

/* ── Cache lokal (stale-while-revalidate → UI muncul instan saat dibuka) ── */
const CACHE_KEY = 'uangku_cache_v1';
let cacheTimer = null;
function simpanCache() {
  clearTimeout(cacheTimer);
  cacheTimer = setTimeout(() => {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ver: S.ver, user: S.user, keluarga: S.keluarga, config: S.config, d: S.d, pengguna: S.pengguna }, (k, v) => (k === '_localBukti' ? undefined : v))); } catch (e) { /* kuota penuh: abaikan */ }
  }, 500);
}
function muatCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (!c || !c.d || !c.user) return false;
    S.ver = c.ver; S.user = c.user; S.keluarga = c.keluarga || []; S.config = c.config || {}; S.d = c.d; S.pengguna = c.pengguna || [];
    return true;
  } catch (e) { return false; }
}

/* ── Jembatan ke Apps Script (promise) & antrian berurutan ── */
const TOKEN_KEY = 'uangku_token', EMAIL_KEY = 'uangku_email';
const ambilToken = () => { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } };
/** Panggil backend GAS (REST). POST text/plain agar tidak memicu preflight CORS. */
function gs(fn) {
  const args = Array.prototype.slice.call(arguments, 1);
  if (typeof GAS_URL === 'undefined' || !/^(https:\/\/script\.google\.com\/|http:\/\/(127\.0\.0\.1|localhost))/.test(GAS_URL)) return Promise.reject(Object.assign(new Error('URL backend belum diisi di js/config.js.'), { code: 'BELUM_SETUP' }));
  return fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: fn, args: args, token: ambilToken() }) })
    .catch(() => { throw Object.assign(new Error('Tidak ada koneksi internet.'), { code: 'OFFLINE' }); })
    .then(res => res.json().catch(() => { throw Object.assign(new Error('Server tidak merespons dengan benar. Coba lagi.'), { code: 'SERVER' }); }))
    .then(r => {
      if (r && r.success) return r.data;
      const e = new Error((r && r.message) || 'Terjadi kesalahan.'); e.code = r && r.code;
      if (e.code === 'TOKEN_INVALID') sesiBerakhir();
      throw e;
    });
}
let antrianTulis = Promise.resolve();
function antri(fn, args) {
  S.pending++; setSync();
  const p = antrianTulis.then(() => gs.apply(null, [fn].concat(args)));
  antrianTulis = p.catch(() => { }).then(() => { S.pending--; setSync(); });
  return p;
}
function terapkanVer(r) {
  if (!r) return;
  if (r.prev === S.ver) S.ver = r.ver;      // tidak ada perubahan pihak lain
  else if (r.ver) { S.ver = '0'; segarkan(); }   // pasangan juga mengubah data → ambil ulang
  simpanCache();
}
function setSync() {
  const el = $('#syncChip'); if (!el) return;
  const d = $('i', el), t = $('span', el);
  if (S.offline) { d.className = 'dot err'; t.textContent = 'Tidak tersambung'; }
  else if (S.pending > 0) { d.className = 'dot warn'; t.textContent = 'Menyimpan…'; }
  else { d.className = 'dot'; t.textContent = 'Tersinkron · Google Sheets'; }
}

/* ── Toast & dialog ── */
function toast(msg, tipe) {
  const root = $('#toasts'); if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (tipe || 'ok');
  el.setAttribute('role', tipe === 'err' ? 'alert' : 'status');
  el.innerHTML = ico(tipe === 'err' ? 'alert' : 'check') + '<span>' + esc(msg) + '</span>';
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(() => el.remove(), 320); }, tipe === 'err' ? 5200 : 2600);
}
const modalStack = [];
function openModal(html, opsi) {
  opsi = opsi || {};
  const wrap = document.createElement('div');
  wrap.className = 'backdrop';
  wrap.innerHTML = '<div class="modal ' + (opsi.cls || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(opsi.label || 'Dialog') + '">' + html + '</div>';
  $('#modalRoot').appendChild(wrap);
  document.body.style.overflow = 'hidden';
  modalStack.push({ el: wrap, onClose: opsi.onClose });
  wrap.addEventListener('mousedown', e => { if (e.target === wrap && !opsi.static) closeModal(); });
  const f = $('input:not([type=hidden]):not([type=file]), select, textarea', wrap); if (f && !opsi.noFocus) setTimeout(() => f.focus({ preventScroll: true }), 50);
  return wrap;
}
function closeModal() {
  const m = modalStack.pop(); if (!m) return;
  m.el.remove(); if (m.onClose) m.onClose();
  if (!modalStack.length) document.body.style.overflow = '';
}
function konfirmasi(judul, pesan, label, bahaya) {
  return new Promise(res => {
    const w = openModal('<div class="modal-head"><div class="ico-box ' + (bahaya ? 'out' : '') + ' lg">' + ico(bahaya ? 'trash' : 'alert') + '</div><div class="grow"><h2>' + esc(judul) + '</h2><p>' + esc(pesan) + '</p></div></div>' +
      '<div class="modal-foot"><button class="btn btn-ghost" data-k="0">Batal</button><button class="btn ' + (bahaya ? 'btn-danger' : 'btn-primary') + '" data-k="1">' + esc(label || 'Ya, lanjutkan') + '</button></div>', { label: judul, cls: 'small-modal' });
    let selesai = false;
    w.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; selesai = true; closeModal(); res(b.dataset.k === '1'); });
    modalStack[modalStack.length - 1].onClose = () => { if (!selesai) res(false); };
  });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && modalStack.length) closeModal(); });
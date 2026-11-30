/* ============================================================
   ROUTER, EVENT, SINKRON, BOOT
   ============================================================ */
const NAV = [
  { id: 'dashboard', l: 'Dashboard', i: 'dashboard' }, { id: 'transaksi', l: 'Transaksi', i: 'receipt' },
  { id: 'tabungan', l: 'Tabungan & Pos Dana', i: 'wallet' }, { id: 'hutang', l: 'Hutang & Piutang', i: 'swap' },
  { id: 'target', l: 'Target Keuangan', i: 'flag' }, { id: 'laporan', l: 'Laporan & Analitik', i: 'chart' },
  { id: 'pengaturan', l: 'Pengaturan', i: 'sliders', admin: true }
];
function safeRender(p) {
  try { RENDER[p](); }
  catch (e) { console.error(e); const el = $('#page-' + p); if (el) el.innerHTML = '<div class="card pad empty">' + ico('alert', 'lg') + '<div><b>Tampilan gagal dimuat</b><br><span class="small">' + esc(e.message) + '</span></div><button class="btn btn-primary btn-sm" data-act="segarkan">Muat ulang data</button></div>'; }
}
function dataBerubahRender() { if (S.dirty.has(S.page)) { S.dirty.delete(S.page); safeRender(S.page); } }
function setNavActive(p) {
  $$('.nav-item').forEach(x => { const on = x.dataset.p === p; x.classList.toggle('active', on); if (on) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
  $$('.bn[data-p]').forEach(x => x.classList.toggle('active', x.dataset.p === p));
}

function go(p) {
  if (HALAMAN.indexOf(p) < 0) p = 'dashboard';
  S.page = p;
  $$('.page').forEach(x => x.classList.toggle('active', x.id === 'page-' + p));
  setNavActive(p);
  if (S.dirty.has(p) || !$('#page-' + p).innerHTML) { S.dirty.delete(p); safeRender(p); }
  tutupDrawer(); tutupPop(); window.scrollTo(0, 0);
}
function renderChrome() {
  const u = S.user || {};
  $('#nav').innerHTML = NAV.filter(n => !n.admin || isAdmin()).map(n => '<button class="nav-item" data-act="nav" data-p="' + n.id + '">' + ico(n.i) + '<span>' + n.l + '</span></button>').join('');
  $('#bottomnav').innerHTML = '<button class="bn" data-act="nav" data-p="dashboard" aria-label="Dashboard">' + ico('dashboard') + '<span>Beranda</span></button>' +
    '<button class="bn" data-act="nav" data-p="transaksi" aria-label="Transaksi">' + ico('receipt') + '<span>Transaksi</span></button>' +
    '<button class="bn fab" data-act="trx-baru" aria-label="Catat transaksi"><span class="f">' + ico('plus', 'lg') + '</span></button>' +
    '<button class="bn" data-act="nav" data-p="hutang" aria-label="Hutang dan piutang">' + ico('swap') + '<span>Hutang</span></button>' +
    '<button class="bn" data-act="menu" aria-label="Menu lainnya">' + ico('menu') + '<span>Lainnya</span></button>';
  $('#userChip').innerHTML = '<span class="avatar ' + (u.Posisi === 'Istri' ? 'istri' : '') + '">' + esc((u.Nama || '?').charAt(0).toUpperCase()) + '</span><div class="hide-m" style="line-height:16px"><b style="display:block;font-size:13px">' + esc(u.Nama || '') + '</b><span class="badge ' + (u.Posisi === 'Istri' ? 'b-wife' : 'b-husband') + '" style="height:20px">' + esc(u.Posisi || '') + (u.Peran === 'Admin' ? ' (Admin)' : '') + '</span></div>';
  const nama = (S.keluarga || []).map(k => k.Nama).filter(Boolean);
  $('#familyChip').innerHTML = ico('users', 'sm') + '<span>Keluarga ' + esc(nama.length ? nama.join(' & ') : (u.Nama || '')) + '</span>';
  $('#sideFoot').innerHTML = ico('cloud') + '<div><small>Sinkronisasi otomatis</small><b>Google Sheets aktif</b></div>' +
    '<div class="btn-row"><button class="btn btn-white sm-full" id="btnPasang" data-act="pasang-app" hidden>' + ico('smartphone', 'sm') + 'Pasang di HP</button>' +
    '<button class="btn btn-white sm-full" data-act="ubah-pin">' + ico('lock', 'sm') + 'Ubah PIN</button>' +
    '<button class="btn btn-white sm-full" data-act="keluar">' + ico('x', 'sm') + 'Keluar</button></div>';
  if (window.tampilTombolPasang) tampilTombolPasang();
  const th = document.documentElement.getAttribute('data-theme');
  $('#themeIco').innerHTML = ico(th === 'dark' ? 'sun' : 'moon');
  setNavActive(S.page); setSync();
}
function tampilApp() {
  $('#boot').hidden = true; $('#gate').hidden = true; $('#app').hidden = false;
  S.ready = true; renderChrome(); HALAMAN.forEach(p => S.dirty.add(p)); go(S.page);
}
function tampilGerbang(judul, pesan, ulang) {
  $('#boot').hidden = true; $('#app').hidden = true; $('#gate').hidden = false;
  $('#gateBody').innerHTML = '<div style="display:grid;gap:12px;justify-items:center"><div class="ico-box lg out">' + ico('lock') + '</div><h2>' + esc(judul) + '</h2><p class="muted">' + esc(pesan) + '</p>' + (ulang ? '<button class="btn btn-primary" data-act="muat-ulang">Coba lagi</button>' : '') + '</div>';
}
function terapkanData(d) {
  S.ver = d.ver; S.user = d.user; S.keluarga = d.keluarga || []; S.config = d.config || {}; S.d = d.data; bulanArsipMuat.clear();
  if (d.pengguna) S.pengguna = d.pengguna;
  S.d.transaksi.forEach(t => { if (!t.Waktu) t.Waktu = '00:00'; });
  dataBerubah();
}
let sedangSegarkan = false;
function segarkan() {
  if (sedangSegarkan) return Promise.resolve();
  sedangSegarkan = true;
  const p = S.pending > 0 ? antri('getInitialData', []) : gs('getInitialData');
  return p.then(d => {
    S.offline = false;
    terapkanData(d);
    if (!S.ready) tampilApp(); else { renderChrome(); dataBerubahRender(); }
    setSync();
  }).catch(e => {
    if (e.code === 'TOKEN_INVALID') return;
    const fatal = ['AKUN_KOSONG', 'AKSES_DITOLAK', 'BELUM_SETUP'].indexOf(e.code) >= 0;
    if (fatal) tampilGerbang(e.code === 'AKSES_DITOLAK' ? 'Akses belum diberikan' : e.code === 'BELUM_SETUP' ? 'Aplikasi belum di-setup' : 'Akun tidak terdeteksi', e.message, true);
    else if (!S.ready) tampilGerbang('Tidak dapat memuat data', e.message, true);
    else { S.offline = true; setSync(); toast('Tidak dapat menyinkronkan: ' + e.message, 'err'); }
  }).finally(() => { sedangSegarkan = false; });
}

/* ── Drawer, tema, popover pengingat ── */
function toggleDrawer() { const s = $('#sidebar'); const buka = !s.classList.contains('open'); s.classList.toggle('open', buka); $('#scrim').classList.toggle('show', buka); }
function tutupDrawer() { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('show'); }
function toggleTema() {
  const now = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', now);
  try { localStorage.setItem('uangku_theme', now); } catch (e) { /* abaikan */ }
  $('#themeIco').innerHTML = ico(now === 'dark' ? 'sun' : 'moon');
  HALAMAN.forEach(p => S.dirty.add(p)); dataBerubahRender();
}
function tutupPop() { const r = $('#popRoot'); if (r) r.innerHTML = ''; }
function togglePop() {
  const r = $('#popRoot'); if (r.innerHTML) { r.innerHTML = ''; return; }
  const items = hutangAktif().map(h => ({ h, i: hutangInfo(h) })).filter(x => !x.i.lunas && x.i.selisih != null && x.i.selisih <= 7).sort((a, b) => a.i.selisih - b.i.selisih);
  r.innerHTML = '<div class="card popover" role="dialog" aria-label="Pengingat"><div class="card-head" style="margin-bottom:8px"><h3>' + ico('bell') + 'Pengingat</h3></div>' +
    (items.length ? items.map(x => '<button class="row-item" data-act="nav" data-p="hutang" style="margin-bottom:8px"><span class="ico-box ' + (x.i.selisih < 0 ? 'out' : 'amber') + '">' + ico('calendar') + '</span><div class="grow"><b class="trunc" style="display:block">' + esc(x.h.Nama) + '</b><span class="small ' + (x.i.selisih < 0 ? 'neg' : 'muted') + '">' + (x.i.selisih < 0 ? 'Terlambat ' + (-x.i.selisih) + ' hari' : x.i.selisih === 0 ? 'Jatuh tempo hari ini' : x.i.selisih + ' hari lagi') + ' · ' + rp(x.h.Cicilan || x.i.sisa) + '</span></div></button>').join('')
      : '<div class="empty small">' + ico('check', 'lg') + '<div>Tidak ada pengingat dalam 7 hari ke depan.</div></div>') + '</div>';
}

/* ── Aksi klik (delegasi tunggal) ── */
function tutupSemuaModal() { while (modalStack.length) closeModal(); }
const ACT = {
  nav: el => go(el.dataset.p),
  menu: () => toggleDrawer(), tema: () => toggleTema(), bell: () => togglePop(),
  segarkan: () => { toast('Menyinkronkan…'); segarkan(); }, 'muat-ulang': () => { $('#gate').hidden = true; $('#boot').hidden = false; segarkan(); },
  'modal-tutup': () => closeModal(),
  'buka-url': el => { const u = el.dataset.url; if (u) window.open(u, '_blank', 'noopener'); },
  /* transaksi */
  'trx-baru': () => bukaTrx(), 'trx-pos': () => bukaTrx({ tab: 'pos' }),
  'trx-detail': el => bukaDetailTrx(el.dataset.id),
  'trx-edit': el => { tutupSemuaModal(); bukaTrx({ id: el.dataset.id }); },
  'trx-hapus': el => { tutupSemuaModal(); hapusTrx(el.dataset.id); },
  bukti: el => bukaBukti(el.dataset.id),
  'muat-lama': el => muatBulanLama(el.dataset.ym),
  'trx-jenis': el => { S.ui.trx.jenis = el.dataset.v; S.ui.trx.page = 1; RENDER.transaksi(); },
  'trx-oleh': el => { S.ui.trx.oleh = el.dataset.v; S.ui.trx.page = 1; RENDER.transaksi(); },
  'trx-struk': () => { S.ui.trx.struk = !S.ui.trx.struk; S.ui.trx.page = 1; RENDER.transaksi(); },
  'trx-page': el => { S.ui.trx.page = +el.dataset.p; renderTrxList(); const l = $('#trxList'); if (l) l.scrollIntoView({ block: 'start', behavior: 'smooth' }); },
  'ekspor-trx': () => {
    const U = S.ui.trx; const tg = S.d.transaksi.map(t => t.Tanggal).sort();
    const dari = U.bulan ? U.bulan + '-01' : (tg[0] || todayStr()), sampai = U.bulan ? akhirBulan(U.bulan) : (tg[tg.length - 1] || todayStr());
    eksporLaporan('xlsx', dari, sampai, U.oleh);
  },
  /* form transaksi */
  'tf-tab': el => {
    const v = el.dataset.v; TF.tab = v;
    if (v === 'pos') { TF.jenis = 'Setor'; TF.refTipe = 'pos'; TF.kategori = ''; if (!TF.refId) { const p = S.d.pos.filter(x => x.Aktif)[0]; TF.refId = p ? p.ID : ''; } }
    else { TF.jenis = v; TF.refTipe = ''; TF.refId = ''; TF.kategori = (kategoriJenis(v)[0] || {}).Nama || ''; }
    rerenderTrx();
  },
  'tf-arah': el => { TF.jenis = el.dataset.v; rerenderTrx(); },
  'tf-oleh': el => { TF.oleh = el.dataset.v; $$('[data-act="tf-oleh"]').forEach(b => b.classList.toggle('active', b === el)); },
  'tf-quick': el => { const n = +el.dataset.v; TF.nominal = n === 0 ? 0 : TF.nominal + n; const i = $('#tfNominal'); if (i) { i.value = TF.nominal ? fmtNum(TF.nominal) : ''; i.focus(); } refreshTrxUI(); },
  'tf-file': () => { const f = $('#tfFile'); if (f) f.click(); },
  'tf-hapus-file': () => { TF.bukti = null; refreshTrxUI(); },
  'tf-simpan': () => simpanTrx(),
  'form-pick': el => {
    const f = el.closest('.field'); const h = $('input[type=hidden]', f); if (h) h.value = el.dataset.v;
    $$('[data-act="form-pick"]', f).forEach(b => b.classList.toggle('active', b === el));
  },
  /* pos */
  'pos-baru': el => formPos(el.dataset.tipe || 'tabungan'), 'pos-edit': el => formPos(null, el.dataset.id), 'pos-arsip': el => arsipPos(el.dataset.id),
  'pos-setor': el => { tutupSemuaModal(); bukaTrx({ tab: 'pos', posId: el.dataset.id, arah: 'Setor' }); },
  'pos-tarik': el => { tutupSemuaModal(); bukaTrx({ tab: 'pos', posId: el.dataset.id, arah: 'Tarik' }); },
  'pos-detail': el => detailPos(el.dataset.id),
  rekom: el => { bukaTrx({ tab: 'pos', posId: el.dataset.id, arah: 'Setor', nominal: +el.dataset.n, ket: 'Alokasi surplus (rekomendasi)' }); },
  /* hutang */
  'hutang-baru': () => formHutang(), 'hutang-edit': el => formHutang(el.dataset.id), 'hutang-arsip': el => arsipHutang(el.dataset.id),
  'hutang-bayar': el => { tutupSemuaModal(); formBayar(el.dataset.id); }, 'hutang-detail': el => detailHutang(el.dataset.id),
  'hutang-tab': el => { S.ui.hutang.tab = el.dataset.v; RENDER.hutang(); },
  /* laporan */
  'lap-preset': el => { S.ui.lap.preset = el.dataset.v; RENDER.laporan(); },
  'lap-oleh': el => { S.ui.lap.oleh = el.dataset.v; RENDER.laporan(); },
  'lap-ekspor': el => { const r = rentangLaporan(); eksporLaporan(el.dataset.v, r.dari, r.sampai, S.ui.lap.oleh); },
  /* pengaturan */
  'set-tab': el => { S.ui.pengaturan.tab = el.dataset.v; RENDER.pengaturan(); },
  'dompet-baru': () => formDompet(), 'dompet-edit': el => formDompet(el.dataset.id), 'dompet-toggle': el => toggleDompet(el.dataset.id),
  'kat-baru': el => formKategori(null, el.dataset.v), 'kat-edit': el => formKategori(el.dataset.id),
  'user-baru': () => formPengguna(), 'user-edit': el => formPengguna(el.dataset.id),
  'ubah-pin': () => formUbahPin(),
  keluar: () => konfirmasi('Keluar dari Uang Ku?', 'Anda perlu memasukkan Email & PIN lagi untuk masuk.', 'Keluar').then(y => { if (y) keluarLokal(); }),
  'pasang-app': () => pasangAplikasi(),
  'pasang-trigger': () => { toast('Memasang trigger…'); gs('pasangTrigger').then(r => { S.config.trigger = r.jumlah; S.dirty.add('pengaturan'); dataBerubahRender(); toast('Trigger otomatis terpasang'); }).catch(e => toast(e.message, 'err')); },
  backup: () => { toast('Membuat cadangan…'); gs('backupSekarang').then(r => toast('Cadangan dibuat: ' + r.nama)).catch(e => toast(e.message, 'err')); }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) { if (!e.target.closest('.popover') && !e.target.closest('[data-act="bell"]')) tutupPop(); return; }
  if (el.disabled) return;
  const fn = ACT[el.dataset.act]; if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('click', e => { if (e.target.id === 'scrim') tutupDrawer(); });

/* ── Input & filter ── */
let debQ = null;
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset && el.dataset.tf && TF) {
    const k = el.dataset.tf;
    if (k === 'nominal') { const n = parseUang(el.value); TF.nominal = n; el.value = n ? fmtNum(n) : ''; refreshTrxUI(); }
    else { TF[k] = el.value; }
    return;
  }
  if (el.hasAttribute && el.hasAttribute('data-money')) { const n = parseUang(el.value); el.value = n ? fmtNum(n) : ''; return; }
  if (el.id === 'trxQ') { clearTimeout(debQ); debQ = setTimeout(() => { S.ui.trx.q = el.value; S.ui.trx.page = 1; renderTrxList(); }, 160); }
  if (el.id === 'hutangQ') {
    clearTimeout(debQ); debQ = setTimeout(() => { S.ui.hutang.q = el.value; RENDER.hutang(); const i = $('#hutangQ'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 200);
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'tfFile') { pilihBerkas(el.files && el.files[0]); el.value = ''; return; }
  const f = el.dataset && el.dataset.f; if (!f) return;
  const p = f.split('.'), g = p[0], k = p[1];
  if (g === 'dash') { S.ui.bulan = el.value; RENDER.dashboard(); }
  else if (g === 'trx') { S.ui.trx[k] = el.value; S.ui.trx.page = 1; RENDER.transaksi(); if (k === 'bulan') muatBulanLama(el.value); }
  else if (g === 'lap') { S.ui.lap[k] = el.value; RENDER.laporan(); }
});

/* ── Boot & polling ── */
function cekVersi() {
  if (document.hidden || S.pending || !S.ready || sedangSegarkan) return;
  gs('getVersion').then(d => { S.offline = false; setSync(); if (d.ver !== S.ver) segarkan(); })
    .catch(e => { if (e.code === 'AKSES_DITOLAK') tampilGerbang('Akses dicabut', e.message, false); else { S.offline = true; setSync(); } });
}
function init() {
  $$('[data-ico]').forEach(el => { el.innerHTML = ico(el.dataset.ico); });
  if (!ambilToken()) { tampilLogin(''); mulaiPolling(); return; }
  const ada = muatCache();
  if (ada) tampilApp();
  segarkan().then(() => { if (S.ready && /[?&]aksi=catat/.test(location.search)) { history.replaceState(null, '', location.pathname); bukaTrx(); } });
  mulaiPolling();
}
function mulaiPolling() {
  if (window._pollMulai) return; window._pollMulai = true;
  setInterval(cekVersi, 25000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cekVersi(); });
  window.addEventListener('online', () => { S.offline = false; setSync(); segarkan(); });
  window.addEventListener('offline', () => { S.offline = true; setSync(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

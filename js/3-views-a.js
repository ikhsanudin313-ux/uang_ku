/* ============================================================
   TAMPILAN: Dashboard & Transaksi
   ============================================================ */
const RENDER = {};
const CH = {};
const badgeOleh = o => '<span class="badge ' + ({ Suami: 'b-husband', Istri: 'b-wife', Bersama: 'b-both' }[o] || '') + '">' + esc(o) + '</span>';
const katIkon = nama => { const k = S.d.kategori.find(x => x.Nama === nama); return k ? k.Ikon : (nama === 'Transfer Pos' ? 'wallet' : 'tag'); };
const namaPos = id => { const p = S.d.pos.find(x => x.ID === id); return p ? p.Nama : 'Pos dihapus'; };
const delta = (a, b) => (b > 0 ? Math.round((a - b) / b * 1000) / 10 : null);
function trendBadge(d, naikBaik) {
  if (d == null) return '<span class="muted">belum ada pembanding</span>';
  const baik = naikBaik ? d >= 0 : d <= 0;
  return '<span class="' + (baik ? 'pos' : 'neg') + '" style="display:inline-flex;gap:4px;align-items:center;font-weight:600">' + ico(d >= 0 ? 'trendUp' : 'trendDown', 'sm') + (d >= 0 ? '+' : '') + String(d).replace('.', ',') + '%</span>';
}
function trxBox(t) {
  if (t.Jenis === 'Masuk') return '<span class="ico-box in">' + ico(katIkon(t.Kategori)) + '</span>';
  if (t.Jenis === 'Keluar') return '<span class="ico-box out">' + ico(katIkon(t.Kategori)) + '</span>';
  return '<span class="ico-box indigo">' + ico(t.Jenis === 'Setor' ? 'upload' : 'download') + '</span>';
}
function trxNominal(t) {
  if (t.Jenis === 'Masuk') return '<span class="money pos">+' + rp(t.Nominal) + '</span>';
  if (t.Jenis === 'Keluar') return '<span class="money neg">-' + rp(t.Nominal) + '</span>';
  return '<span class="money" style="color:var(--secondary-ink)">' + (t.Jenis === 'Setor' ? '-' : '+') + rp(t.Nominal) + '</span>';
}
function trxJudul(t) {
  if (t.RefTipe === 'pos') return (t.Jenis === 'Setor' ? 'Setor ke ' : 'Tarik dari ') + namaPos(t.RefID);
  return t.Keterangan || t.Kategori;
}
function trxSub(t) { return (t.RefTipe === 'pos' ? (t.Keterangan ? esc(t.Keterangan) : 'Transfer Pos') : esc(t.Kategori)); }
function buktiBtn(t) {
  if (t.BuktiUrl || t._localBukti) return '<button class="btn btn-secondary btn-sm" data-act="bukti" data-id="' + esc(t.ID) + '">' + ico('file', 'sm') + 'Lihat Struk</button>';
  return '<span class="muted small">—</span>';
}
function pageHead(crumb, judul, sub, aksi) {
  return '<div class="page-head"><div>' + (crumb ? '<div class="crumb">Keuangan Pasangan › ' + esc(crumb) + '</div>' : '') + '<h1>' + judul + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>' +
    (aksi ? '<div class="actions">' + aksi + '</div>' : '') + '</div>';
}
const opsiBulan = (sel, semua) => (semua ? '<option value="">Semua periode</option>' : '') + daftarBulan(12).map(ym => '<option value="' + ym + '"' + (ym === sel ? ' selected' : '') + '>' + fmtBulan(ym) + '</option>').join('');

/* ── Chart helpers ── */
function whenChart(cb) {
  if (window.Chart) return cb();
  let n = 0; const t = setInterval(() => { if (window.Chart) { clearInterval(t); cb(); } else if (++n > 60) clearInterval(t); }, 150);
}
function gambar(id, cfg) {
  whenChart(() => {
    const cv = document.getElementById(id); if (!cv) return;
    if (CH[id]) { try { CH[id].destroy(); } catch (e) { /* abaikan */ } }
    CH[id] = new Chart(cv, cfg);
  });
}
function chartWarna() { const dark = document.documentElement.getAttribute('data-theme') === 'dark'; return { grid: dark ? 'rgba(148,163,184,.14)' : 'rgba(148,163,184,.22)', teks: dark ? '#94a3b8' : '#64748B', kartu: dark ? '#121b2e' : '#ffffff' }; }
function trendConfig(oleh) {
  const w = chartWarna(), ym = S.page === 'laporan' ? (S.ui.lap.preset === 'bulan' ? S.ui.lap.bulan : ymOf(todayStr())) : S.ui.bulan;
  const bulan = []; for (let i = 5; i >= 0; i--) bulan.push(addBulan(ym, -i));
  const val = (m, k) => { const s = bulanStat(m); return oleh && oleh !== 'all' ? s.oleh[oleh][k] : s[k]; };
  const masuk = bulan.map(m => val(m, 'masuk')), keluar = bulan.map(m => val(m, 'keluar'));
  return {
    bulan, masuk, keluar, surplus: masuk.map((v, i) => v - keluar[i]),
    cfg: {
      data: {
        labels: bulan.map(m => BLN[+m.slice(5, 7) - 1].slice(0, 3) + ' ' + m.slice(2, 4)),
        datasets: [
          { type: 'bar', label: 'Pemasukan', data: masuk, backgroundColor: '#10B981', borderRadius: 6, maxBarThickness: 26, order: 2 },
          { type: 'bar', label: 'Pengeluaran', data: keluar, backgroundColor: '#F43F5E', borderRadius: 6, maxBarThickness: 26, order: 2 },
          { type: 'line', label: 'Surplus', data: masuk.map((v, i) => v - keluar[i]), borderColor: '#6366F1', backgroundColor: 'rgba(99,102,241,.12)', pointBackgroundColor: '#6366F1', pointRadius: 4, tension: .35, fill: true, order: 1 }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + c.dataset.label + ': ' + rp(c.parsed.y) } } },
        scales: { x: { grid: { display: false }, ticks: { color: w.teks, font: { family: 'Inter', size: 11 } } }, y: { grid: { color: w.grid }, border: { display: false }, ticks: { color: w.teks, font: { family: 'Inter', size: 11 }, callback: v => rpShort(v).replace('Rp' + NB, '') } } }
      }
    }
  };
}
function donutData(kat) {
  const arr = Object.keys(kat).map(k => ({ k, v: kat[k] })).sort((a, b) => b.v - a.v);
  const top = arr.slice(0, 5), lain = arr.slice(5).reduce((a, x) => a + x.v, 0);
  if (lain > 0) top.push({ k: 'Lainnya', v: lain });
  return top;
}
function donutConfig(items) {
  const w = chartWarna();
  return { type: 'doughnut', data: { labels: items.map(x => x.k), datasets: [{ data: items.map(x => x.v), backgroundColor: items.map((x, i) => WARNA_CHART[i % WARNA_CHART.length]), borderColor: w.kartu, borderWidth: 3 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '70%', plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + c.label + ': ' + rp(c.parsed) } } } } };
}
function donutLegend(items, total) {
  if (!items.length) return '<div class="empty small">Belum ada pengeluaran pada periode ini.</div>';
  return items.map((x, i) => '<div class="leg-row"><span class="l"><i class="sw" style="background:' + WARNA_CHART[i % WARNA_CHART.length] + '"></i><span class="trunc">' + esc(x.k) + '</span></span><span class="num"><b>' + rp(x.v) + '</b> <span class="muted">(' + pct(x.v, total) + '%)</span></span></div>').join('');
}

/* ============================================================
   DASHBOARD
   ============================================================ */
RENDER.dashboard = function () {
  const ym = S.ui.bulan, st = bulanStat(ym), pv = bulanStat(addBulan(ym, -1)), kb = kekayaanBersih(), pagu = totalPagu();
  const sts = statusKeuangan(st.masuk, st.keluar);
  const nama = S.user ? S.user.Nama : '';
  const surplus = st.masuk - st.keluar;
  const rate = st.masuk > 0 ? Math.round(surplus / st.masuk * 100) : 0;
  const dom = dompetAktif();
  const kasList = dom.slice(0, 3).map(d => d.Nama).join(', ') + (dom.length > 3 ? '…' : '');

  const wallets = dom.map(d => {
    const ik = { bank: 'landmark', ewallet: 'smartphone', tunai: 'wallet', investasi: 'trendUp' }[d.Tipe] || 'wallet';
    const bx = { bank: 'indigo', ewallet: 'pink', tunai: 'amber', investasi: 'in' }[d.Tipe] || '';
    return '<div class="card wallet hover"><div class="ico-box ' + bx + '">' + ico(ik) + '</div><div><div class="w-name trunc">' + esc(d.Nama) + '</div><div class="money">' + rp(getC().saldo[d.ID] || 0) + '</div></div></div>';
  }).join('') + (isAdmin() ? '<button class="card wallet hover" data-act="dompet-baru" style="border-style:dashed;align-content:center;justify-items:center;color:var(--muted);background:var(--soft)">' + ico('plus') + '<span class="small" style="font-weight:600">Tambah Dompet</span></button>' : '');

  const trendRows = trendConfig('all');
  const donut = donutData(st.kat);
  const terbaru = S.d.transaksi.slice(0, 5);
  const targets = S.d.pos.filter(p => p.Aktif && p.Tipe === 'target').map(p => ({ p, i: posInfo(p) })).sort((a, b) => b.i.persen - a.i.persen).slice(0, 2);
  const tabunganUtama = S.d.pos.filter(p => p.Aktif && p.Tipe === 'tabungan').map(p => ({ p, i: posInfo(p) })).sort((a, b) => b.i.target - a.i.target).slice(0, Math.max(0, 2 - targets.length));
  const kartuTarget = targets.concat(tabunganUtama);
  const jt = hutangAktif().map(h => ({ h, i: hutangInfo(h) })).filter(x => !x.i.lunas).sort((a, b) => (a.i.selisih == null ? 9e9 : a.i.selisih) - (b.i.selisih == null ? 9e9 : b.i.selisih)).slice(0, 3);
  const dekat = jt.filter(x => x.i.selisih != null && x.i.selisih <= 7).length;

  $('#page-dashboard').innerHTML =
    '<div class="page-head"><div style="display:flex;gap:14px;align-items:flex-start"><div class="ico-box lg">' + ico('sparkles') + '</div><div><h1>Selamat ' + sapaan() + ', ' + esc(nama) + '</h1><p class="sub" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">Kondisi keuangan keluarga Anda bulan ini <span class="badge ' + sts.c + '">' + sts.t + '</span></p></div></div>' +
    '<div class="actions"><select class="select" style="width:auto;min-width:150px" data-f="dash.bulan" aria-label="Pilih bulan">' + opsiBulan(ym) + '</select>' +
    '<button class="btn btn-white" data-act="nav" data-p="laporan">' + ico('download') + 'Unduh Laporan</button>' +
    '<button class="btn btn-primary" data-act="trx-baru">' + ico('plusc') + 'Catat Transaksi Cepat</button></div></div>' +

    '<div class="grid g4">' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Kekayaan Bersih</span><span class="ico-box indigo">' + ico('landmark') + '</span></div><div class="money k-val">' + rp(kb.bersih) + '</div><div class="k-foot"><span>Aset ' + rpShort(kb.aset) + '</span><span>·</span><span>Kewajiban <b class="neg">' + rpShort(kb.hutang) + '</b></span></div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Pemasukan Bulan Ini</span><span class="ico-box in">' + ico('arDL') + '</span></div><div class="money k-val pos">+' + rp(st.masuk) + '</div><div class="k-foot">' + trendBadge(delta(st.masuk, pv.masuk), true) + '<span>vs bulan lalu</span></div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Pengeluaran Bulan Ini</span><span class="ico-box out">' + ico('arUR') + '</span></div><div class="money k-val neg">-' + rp(st.keluar) + '</div><div style="margin-top:2px"><div class="progress ' + (pagu && st.keluar > pagu ? 'rose' : '') + '"><i style="width:' + clamp(pct(st.keluar, pagu), 0, 100) + '%"></i></div></div><div class="k-foot"><span>' + (pagu ? pct(st.keluar, pagu) + '% dari batas anggaran ' + rpShort(pagu) : 'Atur pagu anggaran di Pengaturan') + '</span></div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Saldo Kas Likuid</span><span class="ico-box amber">' + ico('banknote') + '</span></div><div class="money k-val">' + rp(kb.kas) + '</div><div class="k-foot"><span>' + dom.length + ' kantong dompet</span><span class="trunc" style="max-width:100%">' + esc(kasList) + '</span></div></div>' +
    '</div>' +

    '<section style="margin-top:24px"><div class="card-head"><h3>' + ico('wallet') + 'Rekening & Pos Kas Bersama</h3>' + (isAdmin() ? '<button class="link" data-act="nav" data-p="pengaturan">Kelola Dompet</button>' : '') + '</div><div class="wallets">' + (wallets || '<div class="empty">Belum ada dompet.</div>') + '</div></section>' +

    '<div class="grid split-8-4" style="margin-top:24px">' +
    '<div class="card pad"><div class="card-head"><div><h3>' + ico('chart') + 'Tren Cashflow Keluarga (6 Bulan)</h3><p class="muted small" style="margin-top:2px">Pemasukan vs pengeluaran gabungan, garis = surplus</p></div><div class="legend"><span><i style="background:#10B981"></i>Pemasukan</span><span><i style="background:#F43F5E"></i>Pengeluaran</span><span><i style="background:#6366F1"></i>Surplus</span></div></div>' +
    '<div class="chart-box"><canvas id="chTrend" role="img" aria-label="Grafik tren pemasukan dan pengeluaran enam bulan"></canvas></div>' +
    '<div class="insight"><div class="i-main"><span class="ico-box in">' + ico('percent') + '</span><div><div class="small muted">Tingkat penghematan ' + fmtBulan(ym) + '</div><b>' + (st.masuk > 0 ? rate + '% dari pemasukan' : 'Belum ada pemasukan') + '</b></div></div><div style="text-align:right"><div class="small muted">Surplus bulan ini</div><b class="money ' + (surplus >= 0 ? 'pos' : 'neg') + '">' + rpS(surplus, true) + '</b></div></div></div>' +
    '<div class="card pad"><div class="card-head"><div><h3>' + ico('sparkles') + 'Alokasi Pengeluaran</h3><p class="muted small" style="margin-top:2px">' + fmtBulan(ym) + '</p></div></div>' +
    '<div class="donut-wrap"><div class="donut-box"><canvas id="chDonut" role="img" aria-label="Distribusi pengeluaran per kategori"></canvas><div class="donut-center"><span>Total keluar</span><b>' + rpShort(st.keluar).replace('Rp' + NB, '') + '</b><span>' + donut.length + ' kategori</span></div></div><div>' + donutLegend(donut, st.keluar) + '</div></div>' +
    (isAdmin() ? '<button class="link" style="margin-top:8px" data-act="nav" data-p="pengaturan">Atur batas anggaran kategori ›</button>' : '') + '</div></div>' +

    '<div class="grid split-7-5" style="margin-top:24px">' +
    '<div class="card pad"><div class="card-head"><h3>' + ico('receipt') + 'Transaksi Terbaru</h3><button class="link" data-act="nav" data-p="transaksi">Lihat Semua ' + ico('chevr', 'sm') + '</button></div>' +
    (terbaru.length ? '<div class="trx-list">' + terbaru.map(t => '<button class="trx" data-act="trx-detail" data-id="' + esc(t.ID) + '">' + trxBox(t) + '<div class="t-main"><b class="trunc">' + esc(trxJudul(t)) + '</b><span>' + trxSub(t) + ' · ' + esc(namaDompet(t.DompetID)) + ' · ' + badgeOleh(t.Oleh) + '</span></div><div class="t-amt">' + trxNominal(t) + '<small>' + fmtTgl(t.Tanggal) + ', ' + esc(t.Waktu) + '</small></div></button>').join('') + '</div>'
      : '<div class="empty">' + ico('receipt', 'lg') + '<div>Belum ada transaksi. Catat yang pertama!</div><button class="btn btn-primary btn-sm" data-act="trx-baru">Catat Transaksi</button></div>') + '</div>' +

    '<div class="stack"><div class="card pad"><div class="card-head"><h3>' + ico('flag') + 'Target Keuangan Keluarga</h3><button class="link" data-act="nav" data-p="target">Kelola</button></div>' +
    (kartuTarget.length ? kartuTarget.map(x => '<div class="row-item" style="display:block"><div class="prog-row"><b class="trunc">' + esc(x.p.Nama) + '</b><b class="num">' + Math.round(x.i.persen) + '%</b></div><div class="progress ' + WARNA_BAR[x.p.Warna] + '"><i style="width:' + x.i.persen + '%"></i></div><div class="prog-row small muted" style="margin:6px 0 0"><span>' + rp(x.i.terkumpul) + (x.i.target ? ' / ' + rpShort(x.i.target) : '') + '</span><span>' + (x.i.estimasi ? 'Estimasi ' + fmtBulan(x.i.estimasi) : (x.i.selesai ? 'Tercapai' : '')) + '</span></div></div>').join('')
      : '<div class="empty small">Belum ada target. Buat target impian pertama Anda.</div><button class="btn btn-secondary btn-sm" data-act="pos-baru" data-tipe="target">Buat Target</button>') + '</div>' +

    '<div class="card pad"><div class="card-head"><h3>' + ico('bell') + 'Jatuh Tempo & Kewajiban</h3>' + (dekat ? '<span class="badge b-amber">' + dekat + ' dekat</span>' : '') + '</div>' +
    (jt.length ? jt.map(x => '<button class="row-item" data-act="nav" data-p="hutang"><span class="ico-box ' + (x.h.Jenis === 'Hutang' ? 'out' : 'in') + '">' + ico(x.h.Jenis === 'Hutang' ? 'landmark' : 'users') + '</span><div class="grow"><b class="trunc" style="display:block">' + esc(x.h.Nama) + '</b><span class="small ' + (x.i.status === 'Terlambat' ? 'neg' : 'muted') + '">' + (x.i.selisih == null ? 'Tanpa jatuh tempo' : x.i.selisih < 0 ? 'Terlambat ' + (-x.i.selisih) + ' hari' : x.i.selisih === 0 ? 'Jatuh tempo hari ini' : 'Jatuh tempo ' + fmtTgl(x.h.JatuhTempo) + ' (' + x.i.selisih + ' hari lagi)') + '</span></div><div style="text-align:right"><b class="money">' + rp(x.h.Cicilan || x.i.sisa) + '</b><div><span class="badge ' + (x.i.status === 'Segera' || x.i.status === 'Terlambat' ? 'b-amber' : 'b-in') + '">' + (x.h.Jenis === 'Piutang' ? 'Tagih' : x.i.status === 'Aktif' ? 'Siap bayar' : x.i.status) + '</span></div></div></button>').join('')
      : '<div class="empty small">Tidak ada hutang atau piutang aktif.</div>') + '</div></div></div>';

  gambar('chTrend', trendRows.cfg);
  gambar('chDonut', donutConfig(donut.length ? donut : [{ k: 'Belum ada data', v: 1 }]));
};

/* ============================================================
   TRANSAKSI
   ============================================================ */
function filterTrx() {
  const U = S.ui.trx, q = U.q.trim().toLowerCase();
  return S.d.transaksi.filter(t => {
    if (U.bulan && ymOf(t.Tanggal) !== U.bulan) return false;
    if (U.jenis === 'masuk' && t.Jenis !== 'Masuk') return false;
    if (U.jenis === 'keluar' && t.Jenis !== 'Keluar') return false;
    if (U.jenis === 'transfer' && t.Jenis !== 'Setor' && t.Jenis !== 'Tarik') return false;
    if (U.kat && t.Kategori !== U.kat) return false;
    if (U.dompet && t.DompetID !== U.dompet) return false;
    if (U.oleh !== 'all' && t.Oleh !== U.oleh) return false;
    if (U.struk && !(t.BuktiUrl || t._localBukti)) return false;
    if (q && (t.Keterangan + ' ' + t.Kategori + ' ' + t.Oleh + ' ' + namaDompet(t.DompetID) + ' ' + (t.RefTipe === 'pos' ? namaPos(t.RefID) : '')).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
const PER_HAL = 10;
/* Bulan di luar jendela 6 bulan dimuat sesuai kebutuhan (hanya baca) */
const bulanArsipMuat = new Set();
const bulanLama = ym => !!(S.d.arsip && ym && ym < S.d.arsip.sampai);
function muatBulanLama(ym) {
  if (!bulanLama(ym) || bulanArsipMuat.has(ym)) return Promise.resolve();
  setSync(); toast('Memuat transaksi ' + fmtBulan(ym) + '…');
  return gs('getTransaksiBulan', ym).then(d => {
    bulanArsipMuat.add(ym);
    const ada = new Set(S.d.transaksi.map(t => t.ID));
    d.transaksi.forEach(t => { if (!ada.has(t.ID)) { t._arsip = true; S.d.transaksi.push(t); } });
    sortTrx(); dataBerubah(); renderAktif();
  }).catch(e => toast(e.message, 'err'));
}
const bulanLamaBerikut = () => { if (!S.d.arsip) return ''; let ym = addBulan(S.d.arsip.sampai, -1); for (let i = 0; i < 120 && bulanArsipMuat.has(ym); i++) ym = addBulan(ym, -1); return S.d.arsip.jumlah > 0 ? ym : ''; };
RENDER.transaksi = function () {
  const U = S.ui.trx;
  const kat = S.d.kategori.filter(k => k.Jenis !== 'Sistem' && k.Aktif);
  const jenisSeg = [['all', 'Semua'], ['masuk', 'Pemasukan (+)'], ['keluar', 'Pengeluaran (−)'], ['transfer', 'Transfer Pos']];
  $('#page-transaksi').innerHTML =
    pageHead('Transaksi', 'Buku Transaksi Keluarga', 'Catatan riwayat pemasukan dan pengeluaran harian suami &amp; istri, terhubung langsung ke Google Sheets.',
      '<button class="btn btn-white" data-act="segarkan">' + ico('refresh') + 'Sinkronkan</button><button class="btn btn-white" data-act="ekspor-trx">' + ico('download') + 'Ekspor Excel</button><button class="btn btn-primary" data-act="trx-baru">' + ico('plusc') + 'Catat Transaksi Baru</button>') +
    '<div class="grid g3" id="trxSummary"></div>' +
    '<div class="card filters" style="margin-top:16px"><div class="row"><div class="search"><span aria-hidden="true">' + ico('search') + '</span><input class="input" id="trxQ" type="search" placeholder="Cari keterangan, merchant, kategori…" value="' + esc(U.q) + '" aria-label="Cari transaksi"></div>' +
    '<select class="select" style="width:auto;min-width:160px" data-f="trx.bulan" aria-label="Periode">' + opsiBulan(U.bulan, true) + '</select>' +
    '<button class="switch ' + (U.struk ? 'on' : '') + '" data-act="trx-struk" aria-pressed="' + U.struk + '">' + ico('file', 'sm') + 'Hanya dengan Struk</button></div>' +
    '<div class="row"><div class="seg" role="tablist">' + jenisSeg.map(s => '<button class="' + (U.jenis === s[0] ? 'active' : '') + '" data-act="trx-jenis" data-v="' + s[0] + '">' + s[1] + '</button>').join('') + '</div>' +
    '<select class="select" style="width:auto;min-width:170px" data-f="trx.kat" aria-label="Kategori"><option value="">Semua Kategori</option>' + kat.map(k => '<option' + (U.kat === k.Nama ? ' selected' : '') + '>' + esc(k.Nama) + '</option>').join('') + '</select>' +
    '<select class="select" style="width:auto;min-width:170px" data-f="trx.dompet" aria-label="Dompet"><option value="">Semua Dompet / Rekening</option>' + S.d.dompet.filter(d => d.Aktif).map(d => '<option value="' + d.ID + '"' + (U.dompet === d.ID ? ' selected' : '') + '>' + esc(d.Nama) + '</option>').join('') + '</select>' +
    '<div class="pills">' + [['all', 'Semua (Gabungan)', ''], ['Suami', 'Suami', 'husband'], ['Istri', 'Istri', 'wife']].map(o => '<button class="pill ' + o[2] + ' ' + (U.oleh === o[0] ? 'active' : '') + '" data-act="trx-oleh" data-v="' + o[0] + '">' + o[1] + '</button>').join('') + '</div></div></div>' +
    '<div class="card pad" id="trxList"></div>' +
    (bulanLamaBerikut() ? '<div style="margin-top:16px;text-align:center"><button class="btn btn-white" data-act="muat-lama" data-ym="' + bulanLamaBerikut() + '">' + ico('calendar') + 'Muat transaksi ' + fmtBulan(bulanLamaBerikut()) + '</button><div class="muted small" style="margin-top:6px">Menampilkan 6 bulan terakhir agar aplikasi tetap cepat. Total saldo &amp; laporan sudah mencakup seluruh riwayat.</div></div>' : '') +
    '<div class="callout" style="margin-top:16px"><span>' + ico('shield') + '</span><div><b>Validasi otomatis</b><br>Setiap pengeluaran di atas ' + rp(S.config.strukBatas || 500000) + ' wajib melampirkan foto struk sebagai arsip keuangan rumah tangga bersama (tersimpan di Google Drive).</div></div>';
  renderTrxList();
};
function renderTrxList() {
  const U = S.ui.trx, list = filterTrx();
  let masuk = 0, keluar = 0, trf = 0;
  list.forEach(t => { if (t.Jenis === 'Masuk') masuk += t.Nominal; else if (t.Jenis === 'Keluar') keluar += t.Nominal; else trf += (t.Jenis === 'Setor' ? t.Nominal : -t.Nominal); });
  const nM = list.filter(t => t.Jenis === 'Masuk').length, nK = list.filter(t => t.Jenis === 'Keluar').length;
  const sum = $('#trxSummary');
  if (sum) sum.innerHTML =
    '<div class="card kpi"><div class="k-top"><span class="k-label" style="display:flex;gap:8px;align-items:center"><span class="ico-box in">' + ico('trendUp') + '</span>Pemasukan</span><span class="badge b-in">' + nM + ' transaksi</span></div><div class="money k-val pos">+' + rp(masuk) + '</div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label" style="display:flex;gap:8px;align-items:center"><span class="ico-box out">' + ico('trendDown') + '</span>Pengeluaran</span><span class="badge b-out">' + nK + ' transaksi</span></div><div class="money k-val neg">-' + rp(keluar) + '</div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label" style="display:flex;gap:8px;align-items:center"><span class="ico-box indigo">' + ico('landmark') + '</span>Net Cashflow</span><span class="badge ' + (masuk >= keluar ? 'b-in' : 'b-out') + '">' + (masuk >= keluar ? 'Surplus' : 'Defisit') + '</span></div><div class="money k-val">' + rpS(masuk - keluar, true) + '</div><div class="k-foot"><span>Ke pos tabungan/target: ' + rp(trf) + '</span></div></div>';
  const total = list.length, hal = clamp(U.page, 1, Math.max(1, Math.ceil(total / PER_HAL))); U.page = hal;
  const slice = list.slice((hal - 1) * PER_HAL, hal * PER_HAL);
  const el = $('#trxList'); if (!el) return;
  if (!total) { el.innerHTML = '<div class="empty">' + ico('search', 'lg') + '<div>Tidak ada transaksi yang cocok dengan filter.</div></div>'; return; }
  const aksi = t => '<div style="display:flex;gap:6px;justify-content:flex-end">' + (bolehUbah(t) ? '<button class="btn btn-ghost btn-icon sm" data-act="trx-edit" data-id="' + esc(t.ID) + '" aria-label="Ubah transaksi">' + ico('pencil', 'sm') + '</button><button class="btn btn-danger btn-icon sm" data-act="trx-hapus" data-id="' + esc(t.ID) + '" aria-label="Hapus transaksi">' + ico('trash', 'sm') + '</button>' : '') + '</div>';
  const rows = slice.map(t => '<tr><td class="num" style="white-space:nowrap"><b style="font-weight:600">' + fmtTgl(t.Tanggal) + '</b><div class="muted small">' + esc(t.Waktu) + ' WIB</div></td>' +
    '<td><div class="cell-main">' + trxBox(t) + '<div class="trunc" style="max-width:280px"><b class="trunc">' + esc(trxJudul(t)) + '</b><span class="trunc">' + (t.RefTipe === 'pos' ? 'Transfer Pos' : (t.Keterangan ? esc(t.Kategori) : '')) + '</span></div></div></td>' +
    '<td><span class="badge b-indigo">' + esc(t.Kategori) + '</span></td><td>' + esc(namaDompet(t.DompetID)) + '</td><td>' + badgeOleh(t.Oleh) + '</td><td>' + buktiBtn(t) + '</td><td class="r">' + trxNominal(t) + '</td><td>' + aksi(t) + '</td></tr>').join('');
  const mob = slice.map(t => '<button class="trx" data-act="trx-detail" data-id="' + esc(t.ID) + '">' + trxBox(t) + '<div class="t-main"><b class="trunc">' + esc(trxJudul(t)) + '</b><span>' + esc(t.Kategori) + ' · ' + esc(namaDompet(t.DompetID)) + '</span><span>' + badgeOleh(t.Oleh) + (t.BuktiUrl || t._localBukti ? '<span class="badge b-in">Struk</span>' : '') + '</span></div><div class="t-amt">' + trxNominal(t) + '<small>' + fmtTgl(t.Tanggal) + ', ' + esc(t.Waktu) + '</small></div></button>').join('');
  const nHal = Math.ceil(total / PER_HAL);
  const nomor = []; for (let i = 1; i <= nHal; i++) { if (i === 1 || i === nHal || Math.abs(i - hal) <= 1) nomor.push(i); else if (nomor[nomor.length - 1] !== '…') nomor.push('…'); }
  el.innerHTML = '<div class="only-desk table-wrap"><table class="tbl"><thead><tr><th>Tanggal & Waktu</th><th>Keterangan</th><th>Kategori</th><th>Dompet Sumber</th><th>Dicatat Oleh</th><th>Bukti</th><th class="r">Nominal</th><th><span class="sr-only">Aksi</span></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="only-mob trx-list">' + mob + '</div>' +
    '<div class="pager"><span>Menampilkan <b>' + ((hal - 1) * PER_HAL + 1) + ' - ' + Math.min(total, hal * PER_HAL) + '</b> dari <b>' + total + '</b> riwayat transaksi · <span class="pos" style="font-weight:600">' + (S.pending ? 'menyimpan…' : '100% tersinkron') + '</span></span>' +
    '<div class="pages"><button class="pg" data-act="trx-page" data-p="' + (hal - 1) + '"' + (hal <= 1 ? ' disabled' : '') + ' aria-label="Sebelumnya">' + ico('chevl', 'sm') + '</button>' +
    nomor.map(n => n === '…' ? '<span>…</span>' : '<button class="pg ' + (n === hal ? 'active' : '') + '" data-act="trx-page" data-p="' + n + '">' + n + '</button>').join('') +
    '<button class="pg" data-act="trx-page" data-p="' + (hal + 1) + '"' + (hal >= nHal ? ' disabled' : '') + ' aria-label="Berikutnya">' + ico('chevr', 'sm') + '</button></div></div>';
}

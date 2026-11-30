/* ============================================================
   TAMPILAN: Laporan & Analitik, Pengaturan
   ============================================================ */
RENDER.laporan = function () {
  const L = S.ui.lap, r = rentangLaporan(), st = statRentang(r.dari, r.sampai, L.oleh);
  const surplus = st.masuk - st.keluar;
  const rate = st.masuk ? Math.round(surplus / st.masuk * 1000) / 10 : 0;
  const dsr = st.masuk ? Math.round(st.cicilan / st.masuk * 1000) / 10 : 0;
  const donut = donutData(st.kat), tren = trendConfig(L.oleh);
  const prevBulan = L.preset === 'bulan' ? statRentang(addBulan(L.bulan, -1) + '-01', akhirBulan(addBulan(L.bulan, -1)), L.oleh) : null;
  const sts = statusKeuangan(st.masuk, st.keluar);

  const budget = kategoriJenis('Keluar').filter(k => k.Pagu > 0 || st.kat[k.Nama]).map(k => {
    const pagu = (k.Pagu || 0) * r.bulan, pakai = st.kat[k.Nama] || 0, rasio = pagu ? pakai / pagu : 0;
    const bar = rasio > 1 ? 'rose' : rasio >= .75 ? 'amber' : '';
    const lbl = !pagu ? 'Tanpa pagu' : rasio > 1 ? 'Melebihi' : rasio >= .75 ? 'Waspada' : 'Aman';
    return '<div class="meter-row"><div class="top"><div class="cell-main"><span class="ico-box ' + (rasio > 1 ? 'out' : '') + '">' + ico(k.Ikon) + '</span><div><b>' + esc(k.Nama) + '</b><span>PJ: ' + esc(k.PJ) + '</span></div></div><div style="text-align:right"><b class="money">' + rp(pakai) + '</b><span class="muted small num"> / ' + (pagu ? rp(pagu) : '—') + '</span> <span class="badge ' + (rasio > 1 ? 'b-red' : rasio >= .75 ? 'b-amber' : 'b-in') + '">' + (pagu ? Math.round(rasio * 100) + '% · ' : '') + lbl + '</span></div></div><div class="progress ' + bar + '"><i style="width:' + clamp(rasio * 100, 0, 100) + '%"></i></div></div>';
  }).join('');

  const totM = st.oleh.Suami.masuk + st.oleh.Istri.masuk + st.oleh.Bersama.masuk, totK = st.oleh.Suami.keluar + st.oleh.Istri.keluar + st.oleh.Bersama.keluar;
  const bagi = (o, tot, key) => pct(o[key], tot);
  const bar = (tot, key) => '<div style="display:flex;height:12px;border-radius:9999px;overflow:hidden;background:var(--card-2)">' + [['Suami', '#3B82F6'], ['Istri', '#EC4899'], ['Bersama', '#6366F1']].map(x => '<i style="width:' + (tot ? st.oleh[x[0]][key] / tot * 100 : 0) + '%;background:' + x[1] + '"></i>').join('') + '</div>';
  const leg = (tot, key) => '<div class="legend" style="margin-top:8px">' + [['Suami', '#3B82F6'], ['Istri', '#EC4899'], ['Bersama', '#6366F1']].map(x => '<span><i style="background:' + x[1] + '"></i>' + x[0] + ' ' + bagi(st.oleh[x[0]], tot, key) + '% · ' + rpShort(st.oleh[x[0]][key]) + '</span>').join('') + '</div>';

  const target = S.d.pos.filter(p => p.Aktif && p.TargetNominal > 0).map(p => ({ p, i: posInfo(p) })).filter(x => !x.i.selesai).sort((a, b) => a.i.persen - b.i.persen)[0];
  const terbesar = Object.keys(st.kat).sort((a, b) => st.kat[b] - st.kat[a])[0];
  let rekom;
  if (!st.masuk && !st.keluar) rekom = '<p class="muted">Belum ada data pada periode ini. Catat beberapa transaksi untuk mendapatkan rekomendasi.</p>';
  else if (surplus > 0 && target) {
    const alok = Math.round(surplus * .5 / 1000) * 1000;
    rekom = '<p>Surplus <b>' + esc(r.label) + '</b> (<b class="pos">' + rpS(surplus, true) + '</b>) ' + (rate >= 20 ? 'sangat optimal' : 'cukup baik') + '. Alokasikan <b>50% (' + rp(alok) + ')</b> ke pos <b>' + esc(target.p.Nama) + '</b> dan simpan sisanya sebagai kas operasional.</p><button class="btn btn-primary" style="width:100%;margin-top:12px" data-act="rekom" data-id="' + esc(target.p.ID) + '" data-n="' + alok + '">' + ico('upload') + 'Terapkan ke Pos Tabungan</button>';
  } else if (surplus > 0) rekom = '<p>Surplus <b class="pos">' + rpS(surplus, true) + '</b>. Buat pos tabungan atau target agar surplus bekerja untuk tujuan keluarga.</p><button class="btn btn-secondary" style="width:100%;margin-top:12px" data-act="pos-baru" data-tipe="tabungan">Buat Pos Baru</button>';
  else rekom = '<p>Pengeluaran melebihi pemasukan sebesar <b class="neg">' + rp(-surplus) + '</b>. ' + (terbesar ? 'Kategori terbesar: <b>' + esc(terbesar) + '</b> (' + rp(st.kat[terbesar]) + '). Tinjau pos ini terlebih dahulu.' : '') + '</p>';

  const preset = [['bulan', 'Bulan Ini'], ['kuartal', 'Kuartal Ini'], ['tahun', 'Tahun Ini'], ['kustom', 'Kustom']];
  const busy = L.busy;
  $('#page-laporan').innerHTML = pageHead('Laporan & Analitik', 'Laporan & Analitik Keuangan', 'Evaluasi komprehensif arus kas, distribusi pos anggaran, dan pertumbuhan tabungan bersama.',
    '<button class="btn btn-white" data-act="lap-ekspor" data-v="pdf"' + (busy ? ' disabled' : '') + '>' + ico('file') + (busy === 'pdf' ? 'Membuat PDF…' : 'Unduh Laporan PDF') + '</button><button class="btn btn-white" data-act="lap-ekspor" data-v="xlsx"' + (busy ? ' disabled' : '') + '>' + ico('download') + (busy === 'xlsx' ? 'Membuat Excel…' : 'Ekspor Excel') + '</button>') +
    '<div class="card filters"><div class="row"><div class="seg">' + preset.map(p => '<button class="' + (L.preset === p[0] ? 'active' : '') + '" data-act="lap-preset" data-v="' + p[0] + '">' + p[1] + '</button>').join('') + '</div>' +
    (L.preset === 'bulan' ? '<select class="select" style="width:auto;min-width:160px" data-f="lap.bulan" aria-label="Pilih bulan">' + opsiBulan(L.bulan) + '</select>' : '') +
    (L.preset === 'kustom' ? '<input class="input" type="date" style="width:auto" data-f="lap.dari" value="' + esc(L.dari || r.dari) + '" aria-label="Dari tanggal"><span class="muted">s/d</span><input class="input" type="date" style="width:auto" data-f="lap.sampai" value="' + esc(L.sampai || r.sampai) + '" aria-label="Sampai tanggal">' : '') +
    '<span style="flex:1"></span><span class="label">Tampilan pasangan</span><div class="pills">' + [['all', 'Semua (Gabungan)', ''], ['Suami', 'Suami', 'husband'], ['Istri', 'Istri', 'wife']].map(o => '<button class="pill ' + o[2] + ' ' + (L.oleh === o[0] ? 'active' : '') + '" data-act="lap-oleh" data-v="' + o[0] + '">' + o[1] + '</button>').join('') + '</div></div></div>' +

    '<div class="grid g4"><div class="card kpi"><div class="k-top"><span class="k-label">Pemasukan Bersih</span><span class="ico-box in">' + ico('trendUp') + '</span></div><div class="money k-val">' + rp(st.masuk) + '</div><div class="k-foot">' + (prevBulan ? trendBadge(delta(st.masuk, prevBulan.masuk), true) + '<span>vs bulan lalu</span>' : '<span>' + esc(r.label) + '</span>') + '</div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Pengeluaran Aktual</span><span class="ico-box out">' + ico('trendDown') + '</span></div><div class="money k-val">' + rp(st.keluar) + '</div><div class="k-foot">' + (prevBulan ? trendBadge(delta(st.keluar, prevBulan.keluar), false) + '<span>vs bulan lalu</span>' : '<span>' + st.n + ' transaksi</span>') + '</div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Net Cashflow (Surplus)</span><span class="ico-box indigo">' + ico('landmark') + '</span></div><div class="money k-val ' + (surplus >= 0 ? 'pos' : 'neg') + '">' + rpS(surplus, true) + '</div><div class="k-foot"><span class="badge ' + (surplus >= 0 ? 'b-in' : 'b-out') + '">Savings rate ' + String(rate).replace('.', ',') + '%</span><span class="badge ' + sts.c + '">' + sts.t + '</span></div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Rasio Cicilan (DSR)</span><span class="ico-box amber">' + ico('percent') + '</span></div><div class="money k-val">' + String(dsr).replace('.', ',') + '%</div><div class="k-foot"><span>' + rp(st.cicilan) + ' dari pemasukan</span><span class="badge ' + (dsr <= 30 ? 'b-in' : 'b-amber') + '">' + (dsr <= 30 ? 'Aman (< 30%)' : 'Perlu perhatian') + '</span></div></div></div>' +

    '<div class="grid split-8-4" style="margin-top:20px"><div class="card pad"><div class="card-head"><div><h3>' + ico('chart') + 'Tren Arus Kas 6 Bulan</h3><p class="muted small" style="margin-top:2px">' + fmtBulan(tren.bulan[0]) + ' – ' + fmtBulan(tren.bulan[5]) + '</p></div><div class="legend"><span><i style="background:#10B981"></i>Pemasukan</span><span><i style="background:#F43F5E"></i>Pengeluaran</span><span><i style="background:#6366F1"></i>Surplus</span></div></div><div class="chart-box"><canvas id="chLapTrend" role="img" aria-label="Tren arus kas enam bulan"></canvas></div>' +
    '<div class="insight"><div class="i-main"><span class="ico-box in">' + ico('sparkles') + '</span><div>Rata-rata surplus bulanan semester ini <b class="money">' + rp(tren.surplus.reduce((a, b) => a + b, 0) / 6) + '/bln</b></div></div></div></div>' +
    '<div class="card pad"><div class="card-head"><div><h3>' + ico('sparkles') + 'Distribusi Pengeluaran</h3><p class="muted small" style="margin-top:2px">' + esc(r.label) + '</p></div></div><div class="donut-wrap"><div class="donut-box"><canvas id="chLapDonut" role="img" aria-label="Distribusi pengeluaran per kategori"></canvas><div class="donut-center"><span>Total biaya</span><b>' + rpShort(st.keluar).replace('Rp' + NB, '') + '</b></div></div><div>' + donutLegend(donut, st.keluar) + '</div></div></div></div>' +

    '<div class="grid split-8-4" style="margin-top:20px"><div class="card pad"><div class="card-head"><div><h3>' + ico('flag') + 'Evaluasi Realisasi Anggaran per Kategori</h3><p class="muted small" style="margin-top:2px">Pengeluaran aktual dibanding pagu · ' + esc(r.label) + '</p></div><span class="badge b-indigo">Pagu ' + rp(totalPagu() * r.bulan) + '</span></div>' + (budget || '<div class="empty small">Atur pagu anggaran di Pengaturan › Kategori.</div>') + '</div>' +
    '<div class="stack"><div class="card pad"><div class="card-head"><h3>' + ico('users') + 'Kontribusi Pasangan</h3></div><div class="label" style="margin-bottom:6px">Kontribusi pemasukan</div>' + bar(totM, 'masuk') + leg(totM, 'masuk') + '<div class="label" style="margin:14px 0 6px">Pengeluaran dicatat oleh</div>' + bar(totK, 'keluar') + leg(totK, 'keluar') +
    '<div class="callout" style="margin-top:14px"><span>' + ico('shield') + '</span><div><b>Transparansi</b><br>Semua pengeluaran besar tersimpan lengkap dengan struk digital di Google Drive.</div></div></div>' +
    '<div class="card pad"><div class="card-head"><h3>' + ico('sparkles') + 'Rekomendasi Cerdas</h3></div>' + rekom + '</div></div></div>' +

    '<div class="card pad" style="margin-top:20px"><div class="card-head"><div><h3>' + ico('cloud') + 'Riwayat Laporan Tersimpan</h3><p class="muted small" style="margin-top:2px">Arsip otomatis terintegrasi Google Drive & Google Sheets</p></div>' + (S.config.folderUrl ? '<button class="link" data-act="buka-url" data-url="' + esc(S.config.folderUrl) + '">Buka folder Drive ' + ico('link', 'sm') + '</button>' : '') + '</div>' +
    (S.d.laporan.length ? '<div class="cardgrid">' + S.d.laporan.slice(0, 6).map(l => '<button class="row-item" data-act="buka-url" data-url="' + esc(l.Url) + '"><span class="ico-box ' + (l.Format === 'pdf' ? 'out' : 'in') + '">' + ico('file') + '</span><div class="grow"><b class="trunc" style="display:block">' + esc(l.Nama) + '</b><span class="small muted">' + esc(l.Periode) + ' · ' + esc(l.Oleh) + '</span></div><span class="badge b-neutral">' + esc(String(l.Format).toUpperCase()) + '</span></button>').join('') + '</div>'
      : '<div class="empty small">Belum ada laporan tersimpan. Unduh PDF/Excel untuk membuat arsip pertama.</div>') + '</div>';

  gambar('chLapTrend', tren.cfg);
  gambar('chLapDonut', donutConfig(donut.length ? donut : [{ k: 'Belum ada data', v: 1 }]));
};

/* ============================================================
   PENGATURAN (Admin)
   ============================================================ */
RENDER.pengaturan = function () {
  const el = $('#page-pengaturan');
  if (!isAdmin()) {
    el.innerHTML = pageHead('Pengaturan', 'Pengaturan', '') + '<div class="card pad empty">' + ico('lock', 'lg') + '<div><b>Khusus Admin</b><br>Hanya Admin yang dapat mengelola dompet, kategori, dan pengguna.</div></div>';
    return;
  }
  const tab = S.ui.pengaturan.tab;
  const tabs = [['dompet', 'Rekening & Dompet', 'wallet'], ['kategori', 'Kategori Arus Kas', 'tag'], ['pengguna', 'Pengguna & Hak Akses', 'users'], ['integrasi', 'Integrasi Google', 'link'], ['backup', 'Backup & Keamanan', 'shield']];
  let isi = '';
  if (tab === 'dompet') {
    const tot = totalKas();
    isi = '<div class="card-head"><div><h3>' + ico('wallet') + 'Rekening & Pos Dompet Keluarga</h3><p class="muted small" style="margin-top:2px">Total saldo terdaftar: <b class="num">' + rp(tot) + '</b></p></div><button class="btn btn-primary btn-sm" data-act="dompet-baru">' + ico('plus', 'sm') + 'Tambah Rekening / Dompet</button></div><div class="cardgrid">' +
      S.d.dompet.map(d => '<div class="card pad hover" style="' + (d.Aktif ? '' : 'opacity:.55') + '"><div class="p-head" style="display:flex;gap:12px;align-items:center"><span class="ico-box lg ' + ({ bank: 'indigo', ewallet: 'pink', tunai: 'amber', investasi: 'in' }[d.Tipe] || '') + '">' + ico({ bank: 'landmark', ewallet: 'smartphone', tunai: 'wallet', investasi: 'trendUp' }[d.Tipe] || 'wallet') + '</span><div style="flex:1;min-width:0"><b class="trunc" style="display:block">' + esc(d.Nama) + '</b><span class="muted small">' + esc(d.Tipe) + ' · PJ ' + esc(d.Pemilik) + '</span></div><button class="switch ' + (d.Aktif ? 'on' : '') + '" data-act="dompet-toggle" data-id="' + esc(d.ID) + '" aria-pressed="' + d.Aktif + '">' + (d.Aktif ? 'Aktif' : 'Nonaktif') + '</button></div>' +
        '<div class="label" style="margin-top:14px">Saldo terkoneksi</div><div class="money" style="font-size:22px;line-height:30px">' + rp(getC().saldo[d.ID] || 0) + '</div><div class="p-actions" style="display:flex;gap:8px;margin-top:12px"><button class="btn btn-ghost btn-sm" data-act="dompet-edit" data-id="' + esc(d.ID) + '">' + ico('pencil', 'sm') + 'Edit</button></div></div>').join('') + '</div>';
  } else if (tab === 'kategori') {
    const blok = (jenis, judul, ik) => '<div class="card pad"><div class="card-head"><div><h3>' + ico(ik) + judul + '</h3><p class="muted small" style="margin-top:2px">' + kategoriJenis(jenis).length + ' kategori aktif' + (jenis === 'Keluar' ? ' · total pagu ' + rpShort(totalPagu()) + '/bln' : '') + '</p></div><button class="btn btn-secondary btn-sm" data-act="kat-baru" data-v="' + jenis + '">' + ico('plus', 'sm') + 'Tambah</button></div><div class="stack">' +
      S.d.kategori.filter(k => k.Jenis === jenis).map(k => '<div class="row-item" style="' + (k.Aktif ? '' : 'opacity:.55') + '"><span class="ico-box ' + (jenis === 'Keluar' ? 'out' : 'in') + '">' + ico(k.Ikon) + '</span><div class="grow"><b class="trunc" style="display:block">' + esc(k.Nama) + '</b><span class="small muted">' + (jenis === 'Keluar' ? 'Pagu ' + rp(k.Pagu) + ' · PJ ' + esc(k.PJ) : 'PJ ' + esc(k.PJ)) + '</span></div><button class="btn btn-ghost btn-icon sm" data-act="kat-edit" data-id="' + esc(k.ID) + '" aria-label="Ubah ' + esc(k.Nama) + '">' + ico('pencil', 'sm') + '</button></div>').join('') + '</div></div>';
    isi = '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">' + blok('Keluar', 'Kategori Pengeluaran', 'trendDown') + blok('Masuk', 'Kategori Pemasukan', 'trendUp') + '</div>';
  } else if (tab === 'pengguna') {
    isi = '<div class="card-head"><div><h3>' + ico('users') + 'Hak Akses Anggota Keluarga (RBAC)</h3><p class="muted small" style="margin-top:2px">Hanya akun Google yang terdaftar yang dapat membuka aplikasi.</p></div><button class="btn btn-primary btn-sm" data-act="user-baru">' + ico('plus', 'sm') + 'Tambahkan Akun Google</button></div><div class="cardgrid">' +
      S.pengguna.map(u => { const adm = u.Peran === 'Admin'; const p = (t, ok) => '<div class="' + (ok ? '' : 'no') + '">' + ico(ok ? 'check' : 'x') + '<span>' + t + '</span></div>';
        return '<div class="card user-card" style="' + (u.Aktif ? '' : 'opacity:.55') + '"><div style="display:flex;gap:12px;align-items:center"><span class="avatar ' + (u.Posisi === 'Istri' ? 'istri' : '') + '">' + esc((u.Nama || '?').charAt(0).toUpperCase()) + '</span><div style="flex:1;min-width:0"><b class="trunc" style="display:block">' + esc(u.Nama) + '</b><span class="muted small trunc" style="display:block">' + esc(u.Email) + '</span></div><span class="badge ' + (adm ? 'b-indigo' : u.Posisi === 'Istri' ? 'b-wife' : 'b-husband') + '">' + (adm ? 'Admin' : 'Pasangan') + ' · ' + esc(u.Posisi) + '</span></div>' +
          '<div class="perm">' + p('Dashboard, Laporan & Unduhan', true) + p('Catat transaksi, tabungan, hutang', true) + p('Ubah/hapus transaksi sendiri', true) + p('Ubah transaksi pasangan', adm) + p('Kelola kategori, dompet & pengguna', adm) + '</div>' +
          '<button class="btn btn-ghost btn-sm" data-act="user-edit" data-id="' + esc(u.Email) + '">' + ico('pencil', 'sm') + 'Sesuaikan Otorisasi</button></div>'; }).join('') + '</div>';
  } else if (tab === 'integrasi') {
    isi = '<div class="grid g2"><div class="card pad"><div class="card-head"><h3>' + ico('link') + 'Spreadsheet Database & Drive</h3><span class="badge b-in">Terhubung</span></div>' +
      '<div class="kv"><span class="muted">Google Spreadsheet</span><button class="link" data-act="buka-url" data-url="' + esc(S.config.ssUrl || '') + '">Buka database ' + ico('link', 'sm') + '</button></div>' +
      '<div class="kv"><span class="muted">Folder Drive (struk, laporan, backup)</span><button class="link" data-act="buka-url" data-url="' + esc(S.config.folderUrl || '') + '">Buka folder ' + ico('link', 'sm') + '</button></div>' +
      '<div class="kv"><span class="muted">Batas wajib struk</span><b class="num">' + rp(S.config.strukBatas || 500000) + '</b></div><div class="kv"><span class="muted">Versi aplikasi</span><b>' + esc(S.config.versi || '') + '</b></div>' +
      '<p class="small muted" style="margin-top:10px">ID spreadsheet dan folder tersimpan aman di Script Properties, tidak pernah dikirim ke tampilan publik.</p></div>' +
      '<div class="card pad"><div class="card-head"><h3>' + ico('zap') + 'Otomatisasi & Trigger</h3><span class="badge ' + (S.config.trigger >= 3 ? 'b-in' : 'b-amber') + '">' + (S.config.trigger >= 3 ? 'Aktif' : 'Belum dipasang') + '</span></div>' +
      '<div class="stack"><div class="row-item"><span class="ico-box amber">' + ico('bell') + '</span><div class="grow"><b>Pengingat jatuh tempo</b><div class="small muted">Email H-3, H-1 dan hari-H · 07.00 WIB</div></div></div><div class="row-item"><span class="ico-box indigo">' + ico('file') + '</span><div class="grow"><b>Ringkasan bulanan</b><div class="small muted">Email setiap tanggal 1</div></div></div><div class="row-item"><span class="ico-box in">' + ico('shield') + '</span><div class="grow"><b>Backup mingguan</b><div class="small muted">Setiap Minggu malam, simpan 8 salinan</div></div></div></div>' +
      '<button class="btn btn-primary" style="width:100%;margin-top:12px" data-act="pasang-trigger">' + ico('zap') + (S.config.trigger >= 3 ? 'Perbarui Trigger' : 'Pasang Trigger Otomatis') + '</button></div></div>';
  } else {
    isi = '<div class="grid g2"><div class="card pad"><div class="card-head"><h3>' + ico('shield') + 'Pencadangan Database</h3></div><p class="muted" style="margin-bottom:14px">Salin seluruh database keuangan ke folder Backup di Google Drive. Aplikasi menyimpan 8 salinan terakhir secara otomatis.</p><button class="btn btn-primary" data-act="backup">' + ico('download') + 'Cadangkan Database Sekarang</button></div>' +
      '<div class="card pad"><div class="card-head"><h3>' + ico('lock') + 'Keamanan Data</h3></div><div class="stack"><div class="callout"><span>' + ico('check') + '</span><div>Akses hanya untuk akun Google yang terdaftar. Tidak ada kata sandi atau token di URL.</div></div><div class="callout"><span>' + ico('check') + '</span><div>Setiap perubahan tercatat di sheet <b>Log</b> (siapa, kapan, apa).</div></div><div class="callout"><span>' + ico('check') + '</span><div>Pemulihan: buka salinan di folder Backup, lalu salin isinya ke database utama.</div></div></div></div></div>';
  }
  el.innerHTML = pageHead('Pengaturan & Kategori', 'Pengaturan & Kategori', 'Kelola rekening bersama, kategori arus kas, hak akses, dan integrasi Google Workspace.', '<span class="badge b-indigo">Admin only</span>') +
    '<div class="tabs" role="tablist">' + tabs.map(t => '<button class="tab ' + (tab === t[0] ? 'active' : '') + '" data-act="set-tab" data-v="' + t[0] + '" role="tab" aria-selected="' + (tab === t[0]) + '">' + ico(t[2], 'sm') + t[1] + '</button>').join('') + '</div>' + isi;
};

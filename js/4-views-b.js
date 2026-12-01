/* ============================================================
   TAMPILAN: Tabungan & Pos Dana, Target Keuangan, Hutang & Piutang
   ============================================================ */
function posCard(p) {
  const i = posInfo(p);
  const warna = p.Warna || 'emerald';
  const meta = [];
  if (p.Tipe === 'target' && p.BatasWaktu) meta.push('<span class="badge ' + (i.hariSisa != null && i.hariSisa < 0 && !i.selesai ? 'b-red' : 'b-amber') + '">' + ico('calendar', 'sm') + ' Batas ' + fmtTgl(p.BatasWaktu) + '</span>');
  if (i.selesai) meta.push('<span class="badge b-in">Tercapai</span>');
  else if (i.estimasi) meta.push('<span class="badge b-indigo">Estimasi ' + fmtBulan(i.estimasi) + '</span>');
  return '<div class="card pos-card hover"><div class="p-head"><span class="ico-box lg ' + (WARNA_BOX[warna] || '') + '">' + ico(p.Ikon || 'wallet') + '</span><div style="min-width:0;flex:1"><h4 class="trunc">' + esc(p.Nama) + '</h4><div class="muted small trunc">' + esc(p.Catatan || (p.Tipe === 'target' ? 'Target impian keluarga' : 'Pos dana keluarga')) + '</div></div>' +
    '<button class="btn btn-ghost btn-icon sm" data-act="pos-edit" data-id="' + esc(p.ID) + '" aria-label="Ubah ' + esc(p.Nama) + '">' + ico('pencil', 'sm') + '</button></div>' +
    '<div><div class="prog-row"><span class="muted small">Terkumpul</span>' + (i.target ? '<b class="num">' + (Math.round(i.persen * 10) / 10).toString().replace('.', ',') + '%</b>' : '') + '</div><div class="money" style="font-size:20px;line-height:28px;margin-bottom:8px">' + rp(i.terkumpul) + '</div>' +
    (i.target ? '<div class="progress ' + (WARNA_BAR[warna] || '') + '"><i style="width:' + i.persen + '%"></i></div><div class="prog-row small muted" style="margin:6px 0 0"><span>Kurang ' + rp(i.sisa) + '</span><span>Target ' + rp(i.target) + '</span></div>' : '<div class="muted small">Tanpa target nominal</div>') + '</div>' +
    (meta.length ? '<div class="pills" style="gap:6px">' + meta.join('') + '</div>' : '') +
    (p.Tipe === 'target' && i.perBulanPerlu && !i.selesai ? '<div class="small muted">Disarankan menyetor <b class="num">' + rp(i.perBulanPerlu) + '</b>/bulan agar tepat waktu.</div>' : '') +
    '<div class="p-actions"><button class="btn btn-primary btn-sm grow" data-act="pos-setor" data-id="' + esc(p.ID) + '">' + ico('plus', 'sm') + 'Setor</button>' +
    (i.terkumpul > 0 ? '<button class="btn btn-ghost btn-sm" data-act="pos-tarik" data-id="' + esc(p.ID) + '">Tarik</button>' : '') +
    '<button class="btn btn-ghost btn-sm" data-act="pos-detail" data-id="' + esc(p.ID) + '">Riwayat</button>' +
    '<button class="btn btn-ghost btn-icon sm" data-act="pos-arsip" data-id="' + esc(p.ID) + '" aria-label="Arsipkan ' + esc(p.Nama) + '">' + ico('trash', 'sm') + '</button></div></div>';
}
function riwayatPos(tipe, limit) {
  const ids = new Set(S.d.pos.filter(p => p.Tipe === tipe).map(p => p.ID));
  return S.d.transaksi.filter(t => t.RefTipe === 'pos' && ids.has(t.RefID)).slice(0, limit || 8);
}
function renderPos(tipe) {
  const el = $('#page-' + tipe), isT = tipe === 'target';
  const list = S.d.pos.filter(p => p.Aktif && p.Tipe === tipe).map(p => ({ p, i: posInfo(p) }));
  const terkumpul = list.reduce((a, x) => a + x.i.terkumpul, 0), target = list.reduce((a, x) => a + x.i.target, 0);
  const setorBulan = list.reduce((a, x) => a + x.i.setorBulanIni, 0);
  const aktif = list.filter(x => !x.i.selesai && x.i.target > 0);
  const terdekat = aktif.slice().sort((a, b) => (a.i.hariSisa == null ? 9e9 : a.i.hariSisa) - (b.i.hariSisa == null ? 9e9 : b.i.hariSisa) || b.i.persen - a.i.persen)[0];
  const darurat = list.find(x => /darurat/i.test(x.p.Nama)) || list[0];
  const selesai = list.filter(x => x.i.selesai).length;
  const judul = isT ? 'Target Keuangan Keluarga' : 'Tabungan & Target Impian Keluarga';
  const sub = isT ? 'Pantau progres target jangka panjang dan estimasi tercapainya bersama.' : 'Alokasi pos dana aman (sinking funds) dan akselerasi tujuan finansial bersama.';
  const rw = riwayatPos(tipe, 8);

  const kpi = isT ?
    '<div class="card kpi"><div class="k-top"><span class="k-label">Total Terkumpul</span><span class="ico-box in">' + ico('wallet') + '</span></div><div class="money k-val">' + rp(terkumpul) + '</div><div class="k-foot"><span>Dari target ' + rpShort(target) + ' · ' + pct(terkumpul, target) + '%</span></div><div class="progress"><i style="width:' + clamp(pct(terkumpul, target), 0, 100) + '%"></i></div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Setoran Bulan Ini</span><span class="ico-box indigo">' + ico('calendar') + '</span></div><div class="money k-val">' + rp(setorBulan) + '</div><div class="k-foot"><span>Ke ' + list.length + ' target aktif</span></div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Target Terdekat</span><span class="ico-box amber">' + ico('flag') + '</span></div><div class="k-val" style="font:700 18px/26px var(--f-head)">' + (terdekat ? esc(terdekat.p.Nama) : '—') + '</div><div class="k-foot"><span>' + (terdekat ? (terdekat.i.estimasi ? 'Estimasi ' + fmtBulan(terdekat.i.estimasi) : terdekat.p.BatasWaktu ? 'Batas ' + fmtTgl(terdekat.p.BatasWaktu) : Math.round(terdekat.i.persen) + '% tercapai') : 'Belum ada target aktif') + '</span></div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Sudah Tercapai</span><span class="ico-box in">' + ico('check') + '</span></div><div class="money k-val">' + selesai + '<span class="muted" style="font-size:16px"> / ' + list.length + '</span></div><div class="k-foot"><span>target selesai</span></div></div>'
    :
    '<div class="card kpi"><div class="k-top"><span class="k-label">Total Terkumpul</span><span class="ico-box in">' + ico('wallet') + '</span></div><div class="money k-val">' + rp(terkumpul) + '</div><div class="k-foot"><span>' + (target ? 'Target ' + rpShort(target) + ' · ' + pct(terkumpul, target) + '%' : list.length + ' pos aktif') + '</span></div><div class="progress"><i style="width:' + clamp(pct(terkumpul, target), 0, 100) + '%"></i></div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Setoran Bulan Ini</span><span class="ico-box indigo">' + ico('calendar') + '</span></div><div class="money k-val">' + rp(setorBulan) + '</div><div class="k-foot"><span>Ke ' + list.length + ' pos tabungan</span></div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Target Terdekat</span><span class="ico-box amber">' + ico('flag') + '</span></div><div class="k-val" style="font:700 18px/26px var(--f-head)">' + (terdekat ? esc(terdekat.p.Nama) : '—') + '</div><div class="k-foot"><span>' + (terdekat ? (terdekat.i.estimasi ? 'Estimasi ' + fmtBulan(terdekat.i.estimasi) : Math.round(terdekat.i.persen) + '% tercapai') : 'Belum ada target nominal') + '</span></div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">' + (darurat ? esc(darurat.p.Nama) : 'Dana Darurat') + '</span><span class="ico-box in">' + ico('shield') + '</span></div><div class="money k-val">' + (darurat ? Math.round(darurat.i.persen) + '%' : '—') + '</div><div class="k-foot"><span>' + (darurat && darurat.i.target ? rpShort(darurat.i.terkumpul) + ' / ' + rpShort(darurat.i.target) : 'Belum ada pos') + '</span></div><div class="progress"><i style="width:' + (darurat ? darurat.i.persen : 0) + '%"></i></div></div>';

  el.innerHTML = pageHead(isT ? 'Target Keuangan' : 'Tabungan & Pos Dana', judul, sub,
    '<button class="btn btn-white" data-act="trx-pos">' + ico('upload') + 'Setor Cepat</button><button class="btn btn-primary" data-act="pos-baru" data-tipe="' + tipe + '">' + ico('plusc') + (isT ? 'Buat Target Baru' : 'Buat Pos Baru') + '</button>') +
    '<div class="grid g4">' + kpi + '</div>' +
    '<div class="cardgrid" style="margin-top:20px">' + (list.length ? list.map(x => posCard(x.p)).join('') : '') +
    '<button class="card pos-card hover" data-act="pos-baru" data-tipe="' + tipe + '" style="border-style:dashed;place-content:center;justify-items:center;text-align:center;min-height:180px;background:var(--soft)"><span class="ico-box lg">' + ico('plus') + '</span><b>' + (isT ? 'Rencanakan Target Impian Baru' : 'Buat Pos Dana Baru') + '</b><span class="muted small">Buat pos untuk dana darurat, qurban, renovasi, atau pendidikan.</span></button></div>' +
    '<div class="card pad" style="margin-top:24px"><div class="card-head"><div><h3>' + ico('receipt') + 'Riwayat Setor & Alokasi</h3><p class="muted small" style="margin-top:2px">Aktivitas penambahan dan penarikan dana terverifikasi</p></div></div>' +
    (rw.length ? '<div class="table-wrap only-desk"><table class="tbl" style="min-width:620px"><thead><tr><th>Tanggal</th><th>Pos / Target</th><th>Jenis & Dompet</th><th>Kontributor</th><th class="r">Nominal</th></tr></thead><tbody>' +
      rw.map(t => '<tr><td class="num">' + fmtTgl(t.Tanggal) + '</td><td><b style="font-weight:600">' + esc(namaPos(t.RefID)) + '</b></td><td><span class="badge ' + (t.Jenis === 'Setor' ? 'b-in' : 'b-amber') + '">' + t.Jenis + '</span> <span class="muted small">' + esc(namaDompet(t.DompetID)) + '</span></td><td>' + badgeOleh(t.Oleh) + '</td><td class="r"><span class="money ' + (t.Jenis === 'Setor' ? 'pos' : 'neg') + '">' + (t.Jenis === 'Setor' ? '+' : '-') + rp(t.Nominal) + '</span></td></tr>').join('') + '</tbody></table></div>' +
      '<div class="only-mob trx-list">' + rw.map(t => '<div class="trx">' + trxBox(t) + '<div class="t-main"><b class="trunc">' + esc(namaPos(t.RefID)) + '</b><span>' + t.Jenis + ' · ' + esc(namaDompet(t.DompetID)) + '</span></div><div class="t-amt">' + trxNominal(t) + '<small>' + fmtTgl(t.Tanggal) + '</small></div></div>').join('') + '</div>'
      : '<div class="empty small">Belum ada setoran. Mulai dengan menyetor ke salah satu pos.</div>') + '</div>';
}
RENDER.tabungan = () => renderPos('tabungan');
RENDER.target = () => renderPos('target');

/* ============================================================
   HUTANG & PIUTANG
   ============================================================ */
function hutangCard(h) {
  const i = hutangInfo(h), hutang = h.Jenis === 'Hutang';
  const warna = i.lunas ? 'emerald' : hutang ? (h.Cicilan > 2e6 ? 'emerald' : 'indigo') : 'sky';
  const statusBadge = i.lunas ? '<span class="badge b-in">Lunas</span>' : i.status === 'Terlambat' ? '<span class="badge b-red">Terlambat ' + (-i.selisih) + ' hari</span>' : i.status === 'Segera' ? '<span class="badge b-amber">Segera · ' + (i.selisih === 0 ? 'hari ini' : 'H-' + i.selisih) + '</span>' : (i.sisaTenor != null && i.sisaTenor <= 6 && hutang ? '<span class="badge b-in">Hampir selesai</span>' : '<span class="badge b-indigo">Berjalan</span>');
  return '<div class="card pad hover" style="border-left:4px solid ' + (hutang ? (i.status === 'Terlambat' ? 'var(--expense)' : 'var(--secondary)') : '#0ea5e9') + '"><div style="display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap">' +
    '<span class="ico-box lg ' + (hutang ? 'indigo' : 'sky') + '">' + ico(hutang ? 'landmark' : 'users') + '</span><div style="flex:1;min-width:180px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><h4 style="font-size:16px;line-height:24px">' + esc(h.Nama) + '</h4>' + statusBadge + '</div><div class="muted small">' + (h.Pihak ? esc(h.Pihak) + ' · ' : '') + 'Total pokok ' + rp(h.Total) + (h.Tenor ? ' · tenor ' + h.Tenor + ' bln' : '') + '</div></div>' +
    '<div style="text-align:right"><div class="muted small">' + (hutang ? 'Sisa saldo pokok' : 'Sisa piutang') + '</div><div class="money" style="font-size:20px;line-height:28px">' + rp(i.sisa) + '</div></div></div>' +
    '<div style="margin:14px 0 6px"><div class="prog-row small"><span class="muted">' + (h.Tenor ? 'Cicilan ke-' + Math.min(i.ke, h.Tenor) + ' dari ' + h.Tenor : 'Terbayar ' + rp(i.dibayar)) + '</span><b class="num">' + (Math.round(i.persen * 10) / 10).toString().replace('.', ',') + '% ' + (hutang ? 'lunas' : 'kembali') + '</b></div><div class="progress ' + (hutang ? 'indigo' : 'sky') + '"><i style="width:' + i.persen + '%"></i></div>' +
    (i.sisaTenor != null && h.Tenor ? '<div class="small muted" style="margin-top:6px">' + (i.sisaTenor > 0 ? 'Tersisa ' + i.sisaTenor + ' bulan lagi' : 'Tenor selesai') + '</div>' : '') + '</div>' +
    '<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:space-between"><div style="display:flex;gap:18px;flex-wrap:wrap"><div><div class="muted small">Besar ' + (hutang ? 'cicilan' : 'angsuran') + '</div><b class="money">' + (h.Cicilan ? rp(h.Cicilan) + ' /bln' : '—') + '</b></div>' +
    (h.TanggalHutang ? '<div><div class="muted small">Tanggal ' + (hutang ? 'hutang' : 'piutang') + '</div><b class="num">' + fmtTgl(h.TanggalHutang) + '</b></div>' : '') + '<div><div class="muted small">Jatuh tempo</div><b class="num ' + (i.status === 'Terlambat' ? 'neg' : '') + '">' + (h.JatuhTempo ? fmtTgl(h.JatuhTempo) : '—') + '</b></div><div><div class="muted small">Penanggung jawab</div>' + badgeOleh(h.PJ) + '</div></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" data-act="hutang-detail" data-id="' + esc(h.ID) + '">Detail</button>' +
    (i.lunas ? '' : '<button class="btn btn-primary btn-sm" data-act="hutang-bayar" data-id="' + esc(h.ID) + '">' + ico('check', 'sm') + (hutang ? 'Bayar Cicilan' : 'Catat Angsuran') + '</button>') +
    '<button class="btn btn-ghost btn-icon sm" data-act="hutang-edit" data-id="' + esc(h.ID) + '" aria-label="Ubah">' + ico('pencil', 'sm') + '</button><button class="btn btn-ghost btn-icon sm" data-act="hutang-arsip" data-id="' + esc(h.ID) + '" aria-label="Arsipkan">' + ico('trash', 'sm') + '</button></div></div></div>';
}
RENDER.hutang = function () {
  const U = S.ui.hutang, q = U.q.trim().toLowerCase();
  const semua = S.d.hutang.filter(h => h.Aktif);
  const aktifH = semua.filter(h => h.Jenis === 'Hutang'), aktifP = semua.filter(h => h.Jenis === 'Piutang');
  const info = h => hutangInfo(h);
  const sisaH = aktifH.reduce((a, h) => a + info(h).sisa, 0), pokokH = aktifH.reduce((a, h) => a + h.Total, 0);
  const lunasPct = pokokH ? Math.round((1 - sisaH / pokokH) * 1000) / 10 : 0;
  const berjalan = aktifH.filter(h => !info(h).lunas);
  const beban = berjalan.reduce((a, h) => a + (h.Cicilan || 0), 0);
  const dekat = berjalan.filter(h => h.JatuhTempo).sort((a, b) => a.JatuhTempo < b.JatuhTempo ? -1 : 1)[0];
  const sisaP = aktifP.reduce((a, h) => a + info(h).sisa, 0);
  const nP = aktifP.filter(h => !info(h).lunas).length;
  let tampil = semua.filter(h => U.tab === 'all' || (U.tab === 'Hutang' ? h.Jenis === 'Hutang' : h.Jenis === 'Piutang'));
  if (q) tampil = tampil.filter(h => (h.Nama + ' ' + h.Pihak).toLowerCase().indexOf(q) >= 0);
  tampil.sort((a, b) => (info(a).lunas - info(b).lunas) || ((a.JatuhTempo || '9') < (b.JatuhTempo || '9') ? -1 : 1));
  const bagH = tampil.filter(h => h.Jenis === 'Hutang'), bagP = tampil.filter(h => h.Jenis === 'Piutang');
  const hampir = berjalan.filter(h => info(h).sisaTenor != null && h.Tenor).sort((a, b) => info(a).sisaTenor - info(b).sisaTenor)[0];
  const rw = S.d.transaksi.filter(t => t.RefTipe === 'hutang').slice(0, 8);
  const hNama = id => { const h = S.d.hutang.find(x => x.ID === id); return h ? h.Nama : '—'; };

  $('#page-hutang').innerHTML = pageHead('Hutang & Piutang', 'Hutang & Piutang Keluarga', 'Pantau saldo pokok, progres cicilan, jatuh tempo pembayaran, serta piutang yang dipinjamkan secara transparan.',
    '<button class="btn btn-primary" data-act="hutang-baru">' + ico('plusc') + 'Catat Kewajiban / Piutang</button>') +
    '<div class="grid g4"><div class="card kpi"><div class="k-top"><span class="k-label">Total Sisa Hutang</span><span class="ico-box out">' + ico('trendDown') + '</span></div><div class="money k-val">' + rp(sisaH) + '</div><div class="progress indigo"><i style="width:' + clamp(lunasPct, 0, 100) + '%"></i></div><div class="k-foot"><span>' + String(lunasPct).replace('.', ',') + '% lunas dari pokok ' + rpShort(pokokH) + '</span></div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Beban Cicilan / Bulan</span><span class="ico-box indigo">' + ico('calendar') + '</span></div><div class="money k-val">' + rp(beban) + '</div><div class="k-foot"><span>' + berjalan.length + ' cicilan aktif</span></div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Jatuh Tempo Terdekat</span>' + (dekat ? '<span class="badge b-amber">' + (info(dekat).selisih < 0 ? 'Terlambat' : 'H-' + info(dekat).selisih) + '</span>' : '') + '</div><div class="k-val" style="font:700 17px/24px var(--f-head)">' + (dekat ? esc(dekat.Nama) : 'Tidak ada') + '</div><div class="k-foot">' + (dekat ? '<b class="money neg" style="font-size:15px">' + rp(dekat.Cicilan || info(dekat).sisa) + '</b><span>' + fmtTgl(dekat.JatuhTempo) + '</span>' : '<span>Semua aman</span>') + '</div></div>' +
    '<div class="card kpi"><div class="k-top"><span class="k-label">Total Piutang Berjalan</span><span class="ico-box in">' + ico('users') + '</span></div><div class="money k-val pos">' + rp(sisaP) + '</div><div class="k-foot"><span>Dipinjamkan ke ' + nP + ' pihak</span></div></div></div>' +

    '<div class="card filters" style="margin-top:16px"><div class="row"><div class="seg">' + [['all', 'Semua (' + semua.length + ')'], ['Hutang', 'Hutang Keluarga (' + aktifH.length + ')'], ['Piutang', 'Piutang Dipinjamkan (' + aktifP.length + ')']].map(t => '<button class="' + (U.tab === t[0] ? 'active' : '') + '" data-act="hutang-tab" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
    '<div class="search"><span aria-hidden="true">' + ico('search') + '</span><input class="input" id="hutangQ" type="search" placeholder="Cari pihak / nama cicilan…" value="' + esc(U.q) + '" aria-label="Cari hutang"></div></div></div>' +

    '<div class="grid split-8-4"><div class="stack">' +
    (bagH.length ? '<h3 style="font-size:16px;margin:4px 0 0">Kewajiban Hutang <span class="badge b-red">' + bagH.filter(h => !info(h).lunas).length + ' aktif</span></h3>' + bagH.map(hutangCard).join('') : '') +
    (bagP.length ? '<h3 style="font-size:16px;margin:12px 0 0">Piutang Berjalan <span class="badge b-in">' + bagP.filter(h => !info(h).lunas).length + ' aktif</span></h3>' + bagP.map(hutangCard).join('') : '') +
    (!bagH.length && !bagP.length ? '<div class="card pad empty">' + ico('swap', 'lg') + '<div>Belum ada data. Catat hutang atau piutang pertama Anda.</div><button class="btn btn-primary btn-sm" data-act="hutang-baru">Catat Sekarang</button></div>' : '') + '</div>' +

    '<div class="stack">' +
    '<div class="card pad"><div class="card-head"><h3>' + ico('sparkles') + 'Strategi Bebas Hutang</h3></div>' +
    (hampir ? '<p style="font-weight:600;margin-bottom:6px">' + esc(hampir.Nama) + ' tinggal ' + info(hampir).sisaTenor + ' bulan lagi.</p><p class="muted small">Setelah lunas, arus kas keluarga bertambah lega sebesar:</p><div class="row-item" style="margin:10px 0"><span class="ico-box in">' + ico('wallet') + '</span><div class="grow"><div class="small muted">Alokasi bebas baru</div><b class="money pos" style="font-size:18px">+' + rp(hampir.Cicilan) + ' / bln</b></div></div><p class="small muted">Saran: arahkan dana ini ke pos tabungan atau target agar gaya hidup tetap terkendali.</p><button class="btn btn-secondary" style="width:100%;margin-top:10px" data-act="nav" data-p="target">Rencanakan Alokasi</button>'
      : '<div class="empty small">Tambahkan cicilan dengan tenor untuk melihat estimasi bebas hutang.</div>') + '</div>' +
    '<div class="card pad"><div class="card-head"><h3>' + ico('bell') + 'Pengingat Otomatis</h3></div><p class="small muted">Email pengingat dikirim otomatis ke suami dan istri pada H-3, H-1, dan hari jatuh tempo (pukul 07.00 WIB).' + (isAdmin() ? '' : ' Pengaturan dikelola Admin.') + '</p>' + (isAdmin() ? '<button class="btn btn-ghost btn-sm" style="margin-top:10px" data-act="nav" data-p="pengaturan">Atur di Pengaturan</button>' : '') + '</div></div></div>' +

    '<div class="card pad" style="margin-top:24px"><div class="card-head"><h3>' + ico('receipt') + 'Riwayat Pembayaran & Angsuran Terakhir</h3></div>' +
    (rw.length ? '<div class="table-wrap only-desk"><table class="tbl" style="min-width:620px"><thead><tr><th>Tanggal</th><th>Nama Hutang / Piutang</th><th>Sumber Rekening</th><th>P.J.</th><th class="r">Nominal</th></tr></thead><tbody>' + rw.map(t => '<tr><td class="num">' + fmtTgl(t.Tanggal) + '</td><td><b style="font-weight:600">' + esc(hNama(t.RefID)) + '</b><div class="muted small">' + esc(t.Keterangan || t.Kategori) + '</div></td><td>' + esc(namaDompet(t.DompetID)) + '</td><td>' + badgeOleh(t.Oleh) + '</td><td class="r">' + trxNominal(t) + '</td></tr>').join('') + '</tbody></table></div>' +
      '<div class="only-mob trx-list">' + rw.map(t => '<div class="trx"><span class="ico-box ' + (t.Jenis === 'Keluar' ? 'out' : 'in') + '">' + ico('swap') + '</span><div class="t-main"><b class="trunc">' + esc(hNama(t.RefID)) + '</b><span>' + esc(namaDompet(t.DompetID)) + ' · ' + badgeOleh(t.Oleh) + '</span></div><div class="t-amt">' + trxNominal(t) + '<small>' + fmtTgl(t.Tanggal) + '</small></div></div>').join('') + '</div>'
      : '<div class="empty small">Belum ada pembayaran tercatat.</div>') + '</div>';
};
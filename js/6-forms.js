/* ============================================================
   FORM & AKSI: modal transaksi (struk), form generik, detail, ekspor
   Semua simpan = Optimistic UI: tampilan berubah dulu, server menyusul.
   ============================================================ */
function renderAktif() { dataBerubahRender(); }

/* ── Kirim transaksi baru (dipakai modal utama, bayar hutang, rekomendasi) ── */
function kirimTrxBaru(payload, extra) {
  const local = Object.assign({}, payload, { BuktiID: '', BuktiUrl: '', DibuatOleh: S.user.Email, DibuatPada: new Date().toISOString() }, extra || {});
  delete local.bukti;
  S.d.transaksi.unshift(local); sortTrx();
  if (local.RefTipe === 'hutang') { const h = S.d.hutang.find(x => x.ID === local.RefID); if (h && h.Cicilan > 0 && h.JatuhTempo) h.JatuhTempo = geserTgl(h.JatuhTempo, 1); }
  dataBerubah(); renderAktif();
  antri('addTransaksi', [payload]).then(r => {
    const lt = S.d.transaksi.find(x => x.ID === local.ID);
    if (lt && r.transaksi) { lt.BuktiID = r.transaksi.BuktiID; lt.BuktiUrl = r.transaksi.BuktiUrl; delete lt._localBukti; }
    terapkanVer(r);
    if (r.transaksi && r.transaksi.BuktiUrl) { S.dirty.add(S.page); dataBerubahRender(); }
  }).catch(e => {
    S.d.transaksi = S.d.transaksi.filter(x => x.ID !== local.ID); dataBerubah(); renderAktif();
    toast('Gagal menyimpan: ' + e.message, 'err'); segarkan();
  });
}
function kirimGenerik(fn, obj, daftar, pesan) {
  // daftar = array di S.d (atau S.pengguna); obj sudah memiliki ID/key
  antri(fn, [obj]).then(r => { terapkanVer(r); if (r.info) toast(r.info, 'ok'); }).catch(e => { toast('Gagal menyimpan: ' + e.message, 'err'); segarkan(); });
  if (pesan) toast(pesan);
}

/* ============================================================
   MODAL TRANSAKSI
   ============================================================ */
let TF = null;
function bukaTrx(o) {
  o = o || {};
  const lama = o.id ? S.d.transaksi.find(t => t.ID === o.id) : null;
  if (lama && !bolehUbah(lama)) { toast('Anda hanya dapat mengubah transaksi milik sendiri.', 'warn'); return; }
  const dom = dompetAktif();
  if (!dom.length) { toast('Belum ada dompet aktif. Minta Admin menambahkan dompet.', 'warn'); return; }
  if (lama) {
    TF = { mode: 'edit', id: lama.ID, tab: lama.RefTipe === 'pos' ? 'pos' : lama.RefTipe === 'hutang' ? 'hutang' : lama.Jenis, jenis: lama.Jenis, nominal: lama.Nominal, tanggal: lama.Tanggal, waktu: lama.Waktu,
      kategori: lama.Kategori, dompet: lama.DompetID, oleh: lama.Oleh, ket: lama.Keterangan || '', refTipe: lama.RefTipe, refId: lama.RefID, bukti: null, buktiLama: lama.BuktiUrl || lama._localBukti || '' };
  } else {
    const tab = o.tab || 'Keluar';
    TF = { mode: 'add', id: uid(), tab, jenis: tab === 'pos' ? (o.arah || 'Setor') : tab, nominal: o.nominal || 0, tanggal: todayStr(), waktu: nowTime(), kategori: '', dompet: dom[0].ID,
      oleh: (S.user && S.user.Posisi) || 'Bersama', ket: o.ket || '', refTipe: tab === 'pos' ? 'pos' : '', refId: o.posId || '', bukti: null, buktiLama: '' };
    if (tab === 'pos' && !TF.refId) { const p = S.d.pos.filter(x => x.Aktif)[0]; TF.refId = p ? p.ID : ''; }
    if (tab !== 'pos') TF.kategori = (kategoriJenis(tab)[0] || {}).Nama || '';
  }
  openModal(htmlTrx(), { label: 'Catat transaksi', cls: 'wide-sm', noFocus: false });
}
function perluStruk() { const t = TF; return t.tab === 'Keluar' && !t.refTipe && t.nominal > (S.config.strukBatas || 500000); }
function trxError() {
  const t = TF;
  if (!(t.nominal > 0)) return 'Nominal wajib diisi.';
  if (!t.tanggal) return 'Tanggal wajib diisi.';
  if (t.tab === 'pos' && !t.refId) return 'Pilih pos tabungan/target tujuan.';
  if ((t.tab === 'Masuk' || t.tab === 'Keluar') && !t.kategori) return 'Pilih kategori.';
  if (!t.dompet) return 'Pilih dompet/rekening.';
  if (perluStruk() && !(t.bukti || t.buktiLama)) return 'Unggah struk untuk menyimpan.';
  return '';
}
function htmlStruk() {
  const t = TF, wajib = perluStruk(), ada = !!(t.bukti || t.buktiLama);
  if (t.tab === 'pos' || t.tab === 'hutang' || t.tab === 'Masuk') return '';
  let h = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span class="label" style="display:flex;gap:8px;align-items:center">' + ico('upload', 'sm') + 'Upload bukti struk / invoice (Google Drive)</span>' + (wajib ? '<span class="badge b-red">Wajib diunggah</span>' : '<span class="badge b-in">WebP kompresi aktif</span>') + '</div>';
  if (wajib && !ada) h += '<div class="callout err">' + ico('alert') + '<div><b>Validasi wajib struk (&gt; ' + rp(S.config.strukBatas || 500000) + ')</b><br>Nominal ' + rp(t.nominal) + ' melebihi batas kebijakan keluarga. Foto struk wajib dilampirkan untuk transparansi dan rekonsiliasi.</div></div>';
  if (ada) {
    const prev = t.bukti ? (t.bukti.mime.indexOf('image') === 0 ? '<img src="' + t.bukti.preview + '" alt="Pratinjau struk">' : '<span class="ico-box lg in">' + ico('file') + '</span>') : (t.buktiLama && t.buktiLama.indexOf('data:image') === 0 ? '<img src="' + t.buktiLama + '" alt="Struk">' : '<span class="ico-box lg in">' + ico('file') + '</span>');
    h += '<div class="drop has">' + prev + '<div><b class="trunc" style="display:block">' + esc(t.bukti ? t.bukti.nama : 'Struk tersimpan') + '</b><span class="small">' + (t.bukti ? Math.round(t.bukti.ukuran / 1024) + ' KB · siap diunggah ke Drive' : 'Sudah tersimpan di Drive') + '</span></div><div style="display:flex;gap:6px"><button type="button" class="btn btn-white btn-sm" data-act="tf-file">Ganti</button>' + (t.bukti ? '<button type="button" class="btn btn-danger btn-icon sm" data-act="tf-hapus-file" aria-label="Hapus berkas">' + ico('trash', 'sm') + '</button>' : '') + '</div></div>';
  } else h += '<button type="button" class="drop ' + (wajib ? 'need' : '') + '" data-act="tf-file">' + ico('camera', 'lg') + '<b>Ketuk untuk memotret / pilih struk</b><span class="small">JPG, PNG, WebP atau PDF · otomatis dikompres</span></button>';
  return h;
}
function htmlTrx() {
  const t = TF, edit = t.mode === 'edit', kuncijenis = edit && (t.tab === 'hutang');
  const tabs = [['Keluar', 'Pengeluaran (−)', 'out'], ['Masuk', 'Pemasukan (+)', 'in'], ['pos', 'Transfer ke Pos', 'pos']];
  const dom = dompetAktif();
  const posList = S.d.pos.filter(p => p.Aktif);
  const katList = (t.tab === 'Masuk' || t.tab === 'Keluar') ? kategoriJenis(t.tab) : [];
  const kelas = t.tab === 'Keluar' ? 'out' : t.tab === 'Masuk' ? 'in' : '';
  return '<div class="modal-head"><span class="ico-box ' + (t.tab === 'Keluar' ? 'out' : '') + ' lg">' + ico('receipt') + '</span><div class="grow"><h2>' + (edit ? 'Ubah Transaksi' : 'Catat Transaksi Baru') + '</h2><p>Disimpan langsung & terhubung ke Google Sheets</p></div><button class="btn btn-ghost btn-icon sm" data-act="modal-tutup" aria-label="Tutup">' + ico('x', 'sm') + '</button></div>' +
    '<form id="tfForm" class="modal-body" novalidate>' +
    (edit || kuncijenis ? '' : '<div><div class="label" style="margin-bottom:6px">Jenis transaksi</div><div class="seg full" role="tablist">' + tabs.map(x => '<button type="button" role="tab" class="' + (t.tab === x[0] ? 'active ' + x[2] : '') + '" data-act="tf-tab" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div></div>') +
    '<div class="amount-box ' + kelas + '"><div class="prog-row" style="margin:0"><label class="label" for="tfNominal">Nominal transaksi *</label><span class="badge b-neutral" id="tfWajib">Wajib diisi</span></div><div class="amt-row"><span class="rp">Rp</span><input id="tfNominal" data-tf="nominal" inputmode="numeric" autocomplete="off" placeholder="0" value="' + (t.nominal ? fmtNum(t.nominal) : '') + '" aria-describedby="tfTerb"></div><div class="terbilang" id="tfTerb">' + (t.nominal ? esc(terbilang(t.nominal).replace(/^./, c => c.toUpperCase())) + ' rupiah' : '') + '</div>' +
    '<div class="quick"><span class="small muted">Nominal cepat:</span>' + [50000, 100000, 500000].map(n => '<button type="button" data-act="tf-quick" data-v="' + n + '">+' + (n / 1000) + 'rb</button>').join('') + '<button type="button" data-act="tf-quick" data-v="0">Reset</button></div></div>' +
    '<div class="form-grid two"><div class="field"><label for="tfTgl">Tanggal</label><input id="tfTgl" class="input" type="date" data-tf="tanggal" value="' + esc(t.tanggal) + '" max="' + todayStr() + '"></div><div class="field"><label for="tfJam">Waktu</label><input id="tfJam" class="input" type="time" data-tf="waktu" value="' + esc(t.waktu) + '"></div>' +
    (t.tab === 'pos' ? '<div class="field"><label for="tfPos">Pos tujuan</label><select id="tfPos" class="select" data-tf="refId">' + (posList.length ? posList.map(p => '<option value="' + p.ID + '"' + (t.refId === p.ID ? ' selected' : '') + '>' + esc(p.Nama) + (p.Tipe === 'target' ? ' (target)' : '') + '</option>').join('') : '<option value="">Belum ada pos</option>') + '</select></div><div class="field"><span class="label">Arah</span><div class="seg full"><button type="button" class="' + (t.jenis === 'Setor' ? 'active pos' : '') + '" data-act="tf-arah" data-v="Setor">Setor (+)</button><button type="button" class="' + (t.jenis === 'Tarik' ? 'active pos' : '') + '" data-act="tf-arah" data-v="Tarik">Tarik (−)</button></div></div>'
      : (t.tab === 'hutang' ? '<div class="field"><label>Kategori</label><input class="input" value="' + esc(t.kategori) + '" disabled></div>' : '<div class="field"><label for="tfKat">Kategori pos ' + (t.tab === 'Masuk' ? 'pemasukan' : 'pengeluaran') + '</label><select id="tfKat" class="select" data-tf="kategori">' + katList.map(k => '<option' + (t.kategori === k.Nama ? ' selected' : '') + '>' + esc(k.Nama) + '</option>').join('') + '</select></div>')) +
    '<div class="field"><label for="tfDompet">' + (t.jenis === 'Masuk' || t.jenis === 'Tarik' ? 'Dompet / rekening tujuan' : 'Dompet / rekening sumber') + '</label><select id="tfDompet" class="select" data-tf="dompet">' + dom.map(d => '<option value="' + d.ID + '"' + (t.dompet === d.ID ? ' selected' : '') + '>' + esc(d.Nama) + ' — ' + rp(getC().saldo[d.ID] || 0) + '</option>').join('') + '</select></div>' +
    '<div class="field"><span class="label">Dicatat oleh (penanggung jawab)</span><div class="pills">' + [['Istri', 'wife', 'Istri'], ['Suami', 'husband', 'Suami'], ['Bersama', '', 'Bersama']].map(o => '<button type="button" class="pill ' + o[1] + ' ' + (t.oleh === o[0] ? 'active' : '') + '" data-act="tf-oleh" data-v="' + o[0] + '">' + o[2] + '</button>').join('') + '</div></div></div>' +
    '<div class="field"><label for="tfKet">Keterangan / nama merchant</label><input id="tfKet" class="input" data-tf="ket" maxlength="200" placeholder="mis. Belanja bulanan Superindo" value="' + esc(t.ket) + '"></div>' +
    '<div class="stack" id="tfStruk">' + htmlStruk() + '</div><input type="file" id="tfFile" accept="image/*,application/pdf" hidden></form>' +
    '<div class="modal-foot"><span class="note"><i class="dot"></i>Google Sheets Live Sync · simpan instan, sinkron di latar belakang</span><button class="btn btn-ghost" data-act="modal-tutup">Batal</button><button class="btn btn-primary" id="tfSave" data-act="tf-simpan">' + ico('check') + (edit ? 'Simpan Perubahan' : 'Simpan & Sinkronkan') + '</button></div>';
}
function refreshTrxUI() {
  const t = TF; if (!t) return;
  const terb = $('#tfTerb'); if (terb) terb.textContent = t.nominal ? terbilang(t.nominal).replace(/^./, c => c.toUpperCase()) + ' rupiah' : '';
  const st = $('#tfStruk'); if (st) st.innerHTML = htmlStruk();
  const sv = $('#tfSave');
  if (sv) { const wajibStruk = perluStruk() && !(t.bukti || t.buktiLama); sv.disabled = wajibStruk; sv.innerHTML = wajibStruk ? ico('lock') + 'Unggah Struk untuk Menyimpan' : ico('check') + (t.mode === 'edit' ? 'Simpan Perubahan' : 'Simpan & Sinkronkan'); }
}
function rerenderTrx() {
  const m = $('.modal'); if (!m) return;
  m.innerHTML = htmlTrx(); refreshTrxUI();
}
function kompresGambar(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const max = 1400; let w = img.naturalWidth, h = img.naturalHeight; const sk = Math.min(1, max / Math.max(w, h));
      w = Math.round(w * sk); h = Math.round(h * sk);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
      cv.toBlob(b => {
        if (b && b.type === 'image/webp') res({ blob: b, mime: 'image/webp' });
        else cv.toBlob(b2 => b2 ? res({ blob: b2, mime: 'image/jpeg' }) : rej(new Error('Gagal memproses gambar.')), 'image/jpeg', .8);
      }, 'image/webp', .8);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Berkas bukan gambar yang valid.')); };
    img.src = url;
  });
}
function blobKeBase64(blob) {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => { const s = String(fr.result); res({ data: s.split(',')[1], url: s }); }; fr.onerror = () => rej(new Error('Gagal membaca berkas.')); fr.readAsDataURL(blob); });
}
async function pilihBerkas(file) {
  if (!file || !TF) return;
  try {
    let blob = file, mime = file.type;
    if (mime.indexOf('image/') === 0) { const k = await kompresGambar(file); blob = k.blob; mime = k.mime; }
    else if (mime !== 'application/pdf') throw new Error('Format harus gambar atau PDF.');
    if (blob.size > 3.2 * 1024 * 1024) throw new Error('Ukuran berkas terlalu besar (maks. 3 MB).');
    const b64 = await blobKeBase64(blob);
    TF.bukti = { nama: file.name || 'struk', mime, data: b64.data, preview: b64.url, ukuran: blob.size };
    refreshTrxUI();
  } catch (e) { toast(e.message, 'err'); }
}
function simpanTrx() {
  const err = trxError(); if (err) { toast(err, 'err'); return; }
  const t = TF;
  const payload = { ID: t.id, Jenis: t.jenis, Nominal: t.nominal, Tanggal: t.tanggal, Waktu: t.waktu || nowTime(), Kategori: t.tab === 'pos' ? 'Transfer Pos' : t.kategori, Keterangan: t.ket.trim(), DompetID: t.dompet, Oleh: t.oleh, RefTipe: t.refTipe, RefID: t.refId };
  if (t.bukti) payload.bukti = { mime: t.bukti.mime, data: t.bukti.data, nama: t.bukti.nama };
  const extra = { _localBukti: t.bukti && t.bukti.mime.indexOf('image') === 0 ? t.bukti.preview : (t.bukti ? 'pdf' : '') };
  if (t.mode === 'add') {
    closeModal(); kirimTrxBaru(payload, extra); toast('Transaksi tersimpan');
  } else {
    const idx = S.d.transaksi.findIndex(x => x.ID === t.id); if (idx < 0) { closeModal(); return; }
    const lama = S.d.transaksi[idx];
    S.d.transaksi[idx] = Object.assign({}, lama, payload, { BuktiUrl: t.bukti ? '' : lama.BuktiUrl }, t.bukti ? extra : {}); delete S.d.transaksi[idx].bukti;
    sortTrx(); dataBerubah(); closeModal(); renderAktif(); toast('Perubahan tersimpan');
    antri('editTransaksi', [payload]).then(r => {
      const lt = S.d.transaksi.find(x => x.ID === t.id); if (lt && r.transaksi) { lt.BuktiID = r.transaksi.BuktiID; lt.BuktiUrl = r.transaksi.BuktiUrl; delete lt._localBukti; }
      terapkanVer(r);
    }).catch(e => { toast('Gagal menyimpan: ' + e.message, 'err'); segarkan(); });
  }
}
async function hapusTrx(id) {
  const t = S.d.transaksi.find(x => x.ID === id); if (!t) return;
  if (!bolehUbah(t)) { toast('Anda hanya dapat menghapus transaksi milik sendiri.', 'warn'); return; }
  if (!await konfirmasi('Hapus transaksi?', trxJudul(t) + ' · ' + rp(t.Nominal) + '. Tindakan ini mengubah saldo dompet dan laporan.', 'Hapus', true)) return;
  S.d.transaksi = S.d.transaksi.filter(x => x.ID !== id); dataBerubah(); renderAktif(); toast('Transaksi dihapus');
  antri('hapusTransaksi', [id]).then(terapkanVer).catch(e => { toast('Gagal menghapus: ' + e.message, 'err'); segarkan(); });
}

/* ── Detail transaksi & pratinjau bukti (modal, tidak membuka tab baru) ── */
function idDrive(url) { const m = /\/d\/([a-zA-Z0-9_-]+)/.exec(url || '') || /[?&]id=([a-zA-Z0-9_-]+)/.exec(url || ''); return m ? m[1] : ''; }
function bukaBukti(id) {
  const t = S.d.transaksi.find(x => x.ID === id); if (!t) return;
  const lokal = t._localBukti && t._localBukti.indexOf('data:image') === 0 ? t._localBukti : '';
  const fid = idDrive(t.BuktiUrl);
  let isi;
  if (lokal) isi = '<img src="' + lokal + '" alt="Struk">';
  else if (fid) isi = '<iframe src="https://drive.google.com/file/d/' + fid + '/preview" title="Pratinjau struk" allow="autoplay"></iframe>';
  else isi = '<div class="empty">' + ico('file', 'lg') + '<div>Struk sedang diunggah ke Google Drive…<br><span class="small">Buka kembali beberapa detik lagi.</span></div></div>';
  openModal('<div class="modal-head"><span class="ico-box in lg">' + ico('file') + '</span><div class="grow"><h2>Bukti Transaksi</h2><p>' + esc(trxJudul(t)) + ' · ' + rp(t.Nominal) + '</p></div><button class="btn btn-ghost btn-icon sm" data-act="modal-tutup" aria-label="Tutup">' + ico('x', 'sm') + '</button></div><div class="modal-body">' + isi + '</div>' +
    '<div class="modal-foot">' + (fid ? '<button class="btn btn-ghost" data-act="buka-url" data-url="https://drive.google.com/uc?export=download&id=' + fid + '">' + ico('download') + 'Unduh</button><button class="btn btn-ghost" data-act="buka-url" data-url="' + esc(t.BuktiUrl) + '">' + ico('link') + 'Buka di Drive</button>' : '') + '<button class="btn btn-primary" data-act="modal-tutup">Tutup</button></div>', { cls: 'wide preview', label: 'Bukti transaksi' });
}
function bukaDetailTrx(id) {
  const t = S.d.transaksi.find(x => x.ID === id); if (!t) return;
  const baris = (k, v) => '<div class="kv"><span class="muted">' + k + '</span><span style="text-align:right">' + v + '</span></div>';
  openModal('<div class="modal-head">' + trxBox(t) + '<div class="grow"><h2>' + esc(trxJudul(t)) + '</h2><p>' + fmtTgl(t.Tanggal) + ', ' + esc(t.Waktu) + ' WIB</p></div><button class="btn btn-ghost btn-icon sm" data-act="modal-tutup" aria-label="Tutup">' + ico('x', 'sm') + '</button></div>' +
    '<div class="modal-body"><div style="text-align:center;padding:6px 0 2px"><div class="money" style="font-size:30px;line-height:38px">' + trxNominal(t) + '</div></div><div>' +
    baris('Jenis', t.Jenis === 'Masuk' ? 'Pemasukan' : t.Jenis === 'Keluar' ? 'Pengeluaran' : t.Jenis + ' Pos') + baris('Kategori', esc(t.Kategori)) + baris('Dompet', esc(namaDompet(t.DompetID))) + baris('Dicatat oleh', badgeOleh(t.Oleh)) + (t.Keterangan ? baris('Keterangan', esc(t.Keterangan)) : '') + baris('Bukti', buktiBtn(t)) + '</div></div>' +
    '<div class="modal-foot">' + (bolehUbah(t) ? '<button class="btn btn-danger" data-act="trx-hapus" data-id="' + esc(t.ID) + '">' + ico('trash') + 'Hapus</button><button class="btn btn-primary" data-act="trx-edit" data-id="' + esc(t.ID) + '">' + ico('pencil') + 'Ubah</button>' : '<button class="btn btn-ghost" data-act="modal-tutup">Tutup</button>') + '</div>', { label: 'Detail transaksi' });
}

/* ============================================================
   FORM GENERIK (pos, hutang, dompet, kategori, pengguna, bayar)
   ============================================================ */
function bukaForm(cfg) {
  const v = cfg.nilai || {};
  const fld = f => {
    const val = v[f.k] == null ? '' : v[f.k];
    const id = 'f_' + f.k;
    let inner = '';
    if (f.t === 'money') inner = '<div class="input-group"><span class="adorn">Rp</span><input class="input num" id="' + id + '" name="' + f.k + '" inputmode="numeric" data-money value="' + (val ? fmtNum(val) : '') + '" placeholder="0"' + (f.disabled ? ' disabled' : '') + '></div>';
    else if (f.t === 'select') inner = '<select class="select" id="' + id + '" name="' + f.k + '"' + (f.disabled ? ' disabled' : '') + '>' + f.opts.map(o => '<option value="' + esc(o.v) + '"' + (String(o.v) === String(val) ? ' selected' : '') + '>' + esc(o.l) + '</option>').join('') + '</select>';
    else if (f.t === 'pills') inner = '<input type="hidden" name="' + f.k + '" value="' + esc(val) + '"><div class="pills">' + f.opts.map(o => '<button type="button" class="pill ' + (o.c || '') + ' ' + (String(o.v) === String(val) ? 'active' : '') + '" data-act="form-pick" data-k="' + f.k + '" data-v="' + esc(o.v) + '"' + (f.disabled ? ' disabled' : '') + '>' + esc(o.l) + '</button>').join('') + '</div>';
    else if (f.t === 'icon') inner = '<input type="hidden" name="' + f.k + '" value="' + esc(val) + '"><div class="pills" style="gap:6px">' + IKON_PILIHAN.map(n => '<button type="button" class="pill ' + (n === val ? 'active' : '') + '" style="min-width:40px;min-height:40px;padding:0;justify-content:center" data-act="form-pick" data-k="' + f.k + '" data-v="' + n + '" aria-label="Ikon ' + n + '">' + ico(n, 'sm') + '</button>').join('') + '</div>';
    else if (f.t === 'color') inner = '<input type="hidden" name="' + f.k + '" value="' + esc(val) + '"><div class="pills">' + [['emerald', '#10B981'], ['indigo', '#6366F1'], ['amber', '#F59E0B'], ['rose', '#F43F5E'], ['sky', '#0EA5E9'], ['pink', '#EC4899']].map(c => '<button type="button" class="pill ' + (c[0] === val ? 'active' : '') + '" style="min-width:40px;min-height:40px;padding:0;justify-content:center" data-act="form-pick" data-k="' + f.k + '" data-v="' + c[0] + '" aria-label="Warna ' + c[0] + '"><i style="width:18px;height:18px;border-radius:50%;background:' + c[1] + ';display:block"></i></button>').join('') + '</div>';
    else if (f.t === 'textarea') inner = '<textarea class="textarea" id="' + id + '" name="' + f.k + '" maxlength="200" placeholder="' + esc(f.ph || '') + '">' + esc(val) + '</textarea>';
    else inner = '<input class="input" id="' + id + '" name="' + f.k + '" type="' + (f.t || 'text') + '" value="' + esc(val) + '" placeholder="' + esc(f.ph || '') + '"' + (f.max ? ' maxlength="' + f.max + '"' : '') + (f.t === 'number' ? ' min="0" inputmode="numeric"' : '') + (f.t === 'password' ? ' inputmode="numeric" autocomplete="off" pattern="[0-9]*"' : '') + (f.disabled ? ' disabled' : '') + '>';
    return '<div class="field" style="' + (f.full ? 'grid-column:1/-1' : '') + '"><label' + (['pills', 'icon', 'color'].indexOf(f.t) < 0 ? ' for="' + id + '"' : '') + '>' + esc(f.l) + (f.req ? ' *' : '') + '</label>' + inner + (f.hint ? '<span class="small muted">' + esc(f.hint) + '</span>' : '') + '<span class="err-msg" data-err="' + f.k + '"></span></div>';
  };
  const w = openModal('<div class="modal-head"><span class="ico-box lg ' + (cfg.bahaya ? 'out' : '') + '">' + ico(cfg.ikon || 'plusc') + '</span><div class="grow"><h2>' + esc(cfg.judul) + '</h2>' + (cfg.sub ? '<p>' + esc(cfg.sub) + '</p>' : '') + '</div><button class="btn btn-ghost btn-icon sm" data-act="modal-tutup" aria-label="Tutup">' + ico('x', 'sm') + '</button></div>' +
    '<form class="modal-body" id="genForm" novalidate><div class="form-grid two">' + cfg.fields.map(fld).join('') + '</div></form>' +
    '<div class="modal-foot"><button class="btn btn-ghost" data-act="modal-tutup">Batal</button><button class="btn btn-primary" id="genSubmit">' + ico('check') + esc(cfg.tombol || 'Simpan') + '</button></div>', { label: cfg.judul });
  const form = $('#genForm', w);
  const kirim = () => {
    const out = {}; let ok = true;
    cfg.fields.forEach(f => {
      const el = form.elements[f.k]; let val = el ? el.value : '';
      if (f.t === 'money') val = parseUang(val); else if (f.t === 'number') val = Number(val) || 0;
      out[f.k] = val;
      const em = $('[data-err="' + f.k + '"]', form); if (em) em.textContent = '';
      if (el && el.setAttribute) el.removeAttribute('aria-invalid');
      if (f.req && (val === '' || val === 0 && f.t === 'money')) { ok = false; if (em) em.textContent = 'Wajib diisi.'; if (el && el.setAttribute) el.setAttribute('aria-invalid', 'true'); }
    });
    if (!ok) return;
    closeModal();
    cfg.onSubmit(out);
  };
  $('#genSubmit', w).addEventListener('click', kirim);
  form.addEventListener('submit', e => { e.preventDefault(); kirim(); });
}

/* ── Pos tabungan / target ── */
function formPos(tipe, id) {
  const p = id ? S.d.pos.find(x => x.ID === id) : null; tipe = p ? p.Tipe : tipe;
  const isT = tipe === 'target';
  bukaForm({ judul: p ? 'Ubah ' + (isT ? 'Target' : 'Pos Dana') : (isT ? 'Target Impian Baru' : 'Pos Dana Baru'), sub: isT ? 'Tentukan nominal dan batas waktu target.' : 'Pos untuk dana darurat, qurban, pendidikan, dll.', ikon: isT ? 'flag' : 'wallet', tombol: 'Simpan',
    nilai: p || { Ikon: isT ? 'flag' : 'wallet', Warna: isT ? 'indigo' : 'emerald' },
    fields: [{ k: 'Nama', l: 'Nama', req: true, full: true, ph: isT ? 'mis. Liburan Jepang' : 'mis. Dana Darurat', max: 60 },
      { k: 'TargetNominal', l: isT ? 'Nominal target' : 'Target nominal (opsional)', t: 'money', req: isT }, { k: 'BatasWaktu', l: 'Batas waktu (opsional)', t: 'date' },
      { k: 'Ikon', l: 'Ikon', t: 'icon', full: true }, { k: 'Warna', l: 'Warna', t: 'color', full: true }, { k: 'Catatan', l: 'Catatan', full: true, max: 200 }],
    onSubmit: v => {
      const obj = Object.assign({}, p || { ID: uid(), Tipe: tipe, Aktif: true }, v);
      if (p) Object.assign(p, obj); else S.d.pos.push(obj);
      dataBerubah(); renderAktif();
      kirimGenerik('savePos', obj, S.d.pos, 'Tersimpan');
    } });
}
async function arsipPos(id) {
  const p = S.d.pos.find(x => x.ID === id); if (!p) return;
  if (!await konfirmasi('Arsipkan "' + p.Nama + '"?', 'Pos disembunyikan, riwayat transaksi tetap tersimpan. Saldo terkumpul ' + rp(posInfo(p).terkumpul) + ' tetap ada di dompet asal.', 'Arsipkan', true)) return;
  p.Aktif = false; dataBerubah(); renderAktif(); toast('Diarsipkan');
  antri('hapusPos', [id]).then(terapkanVer).catch(e => { toast('Gagal: ' + e.message, 'err'); segarkan(); });
}
function detailPos(id) {
  const p = S.d.pos.find(x => x.ID === id); if (!p) return;
  const i = posInfo(p), rw = S.d.transaksi.filter(t => t.RefTipe === 'pos' && t.RefID === id);
  openModal('<div class="modal-head"><span class="ico-box lg ' + (WARNA_BOX[p.Warna] || '') + '">' + ico(p.Ikon || 'wallet') + '</span><div class="grow"><h2>' + esc(p.Nama) + '</h2><p>Terkumpul ' + rp(i.terkumpul) + (i.target ? ' dari ' + rp(i.target) : '') + '</p></div><button class="btn btn-ghost btn-icon sm" data-act="modal-tutup" aria-label="Tutup">' + ico('x', 'sm') + '</button></div><div class="modal-body">' +
    (i.target ? '<div class="progress ' + (WARNA_BAR[p.Warna] || '') + '"><i style="width:' + i.persen + '%"></i></div>' : '') +
    (rw.length ? '<div class="trx-list">' + rw.slice(0, 40).map(t => '<div class="trx">' + trxBox(t) + '<div class="t-main"><b class="trunc">' + t.Jenis + ' · ' + esc(namaDompet(t.DompetID)) + '</b><span>' + badgeOleh(t.Oleh) + (t.Keterangan ? ' ' + esc(t.Keterangan) : '') + '</span></div><div class="t-amt">' + trxNominal(t) + '<small>' + fmtTgl(t.Tanggal) + '</small></div></div>').join('') + '</div>' : '<div class="empty small">Belum ada setoran.</div>') + '</div>' +
    '<div class="modal-foot"><button class="btn btn-ghost" data-act="modal-tutup">Tutup</button><button class="btn btn-primary" data-act="pos-setor" data-id="' + esc(id) + '">' + ico('plus') + 'Setor</button></div>', { cls: 'wide', label: 'Riwayat pos' });
}

/* ── Hutang & piutang ── */
function formHutang(id) {
  const h = id ? S.d.hutang.find(x => x.ID === id) : null;
  bukaForm({ judul: h ? 'Ubah Data' : 'Catat Kewajiban / Piutang', sub: 'KPR, kartu kredit, cicilan, atau uang yang dipinjamkan.', ikon: 'swap', tombol: 'Simpan',
    nilai: h || { Jenis: 'Hutang', PJ: (S.user && S.user.Posisi) || 'Bersama', Tenor: 0, CicilanAwal: 0, TanggalHutang: todayStr() },
    fields: [{ k: 'Jenis', l: 'Jenis', t: 'pills', full: true, disabled: !!h, opts: [{ v: 'Hutang', l: 'Hutang (kewajiban kita)' }, { v: 'Piutang', l: 'Piutang (dipinjamkan)' }] },
      { k: 'Nama', l: 'Nama', req: true, full: true, ph: 'mis. KPR Rumah (Bank Syariah)', max: 80 }, { k: 'Pihak', l: 'Pihak terkait', ph: 'Bank / nama orang', max: 80 },
      { k: 'Total', l: 'Total pokok', t: 'money', req: true }, { k: 'Cicilan', l: 'Cicilan / angsuran per bulan', t: 'money' }, { k: 'Tenor', l: 'Tenor (bulan)', t: 'number' },
      { k: 'TanggalHutang', l: 'Tanggal hutang / piutang', t: 'date', hint: 'Tanggal hutang atau piutang ini dimulai (pinjaman diambil/diberikan).' }, { k: 'JatuhTempo', l: 'Jatuh tempo berikutnya', t: 'date' }, { k: 'DibayarAwal', l: 'Sudah dibayar sebelum pakai aplikasi', t: 'money', hint: 'Isi bila cicilan sudah berjalan.' }, { k: 'CicilanAwal', l: 'Sudah cicilan ke-', t: 'number' },
      { k: 'PJ', l: 'Penanggung jawab', t: 'pills', full: true, opts: [{ v: 'Suami', l: 'Suami', c: 'husband' }, { v: 'Istri', l: 'Istri', c: 'wife' }, { v: 'Bersama', l: 'Bersama' }] }, { k: 'Catatan', l: 'Catatan', full: true, max: 200 }],
    onSubmit: v => {
      const obj = Object.assign({}, h || { ID: uid(), Aktif: true }, v);
      if (h) Object.assign(h, obj); else S.d.hutang.push(obj);
      dataBerubah(); renderAktif(); kirimGenerik('saveHutang', obj, S.d.hutang, 'Tersimpan');
    } });
}
async function arsipHutang(id) {
  const h = S.d.hutang.find(x => x.ID === id); if (!h) return;
  if (!await konfirmasi('Arsipkan "' + h.Nama + '"?', 'Data disembunyikan dari daftar; riwayat pembayaran tetap tersimpan.', 'Arsipkan', true)) return;
  h.Aktif = false; dataBerubah(); renderAktif(); toast('Diarsipkan');
  antri('hapusHutang', [id]).then(terapkanVer).catch(e => { toast('Gagal: ' + e.message, 'err'); segarkan(); });
}
function formBayar(id) {
  const h = S.d.hutang.find(x => x.ID === id); if (!h) return;
  const i = hutangInfo(h), hutang = h.Jenis === 'Hutang';
  bukaForm({ judul: hutang ? 'Bayar Cicilan' : 'Catat Angsuran Diterima', sub: h.Nama + ' · sisa ' + rp(i.sisa), ikon: 'check', tombol: 'Simpan Pembayaran',
    nilai: { Nominal: Math.min(h.Cicilan || i.sisa, i.sisa), Tanggal: todayStr(), DompetID: (dompetAktif()[0] || {}).ID, Oleh: h.PJ || (S.user && S.user.Posisi) || 'Bersama', Keterangan: '' },
    fields: [{ k: 'Nominal', l: 'Nominal', t: 'money', req: true }, { k: 'Tanggal', l: 'Tanggal', t: 'date', req: true },
      { k: 'DompetID', l: hutang ? 'Dibayar dari' : 'Diterima di', t: 'select', opts: dompetAktif().map(d => ({ v: d.ID, l: d.Nama + ' — ' + rp(getC().saldo[d.ID] || 0) })) },
      { k: 'Oleh', l: 'Dicatat oleh', t: 'pills', opts: [{ v: 'Suami', l: 'Suami', c: 'husband' }, { v: 'Istri', l: 'Istri', c: 'wife' }, { v: 'Bersama', l: 'Bersama' }] }, { k: 'Keterangan', l: 'Catatan', full: true, max: 200 }],
    onSubmit: v => {
      if (v.Nominal > i.sisa) { toast('Nominal melebihi sisa ' + rp(i.sisa) + '.', 'err'); return; }
      kirimTrxBaru({ ID: uid(), Jenis: hutang ? 'Keluar' : 'Tarik', Nominal: v.Nominal, Tanggal: v.Tanggal, Waktu: nowTime(), Kategori: hutang ? 'Cicilan & Hutang' : 'Piutang Diterima', Keterangan: v.Keterangan || ((hutang ? 'Cicilan ' : 'Angsuran ') + h.Nama), DompetID: v.DompetID, Oleh: v.Oleh, RefTipe: 'hutang', RefID: h.ID });
      toast(hutang ? 'Pembayaran dicatat' : 'Angsuran dicatat');
    } });
}
function detailHutang(id) {
  const h = S.d.hutang.find(x => x.ID === id); if (!h) return;
  const i = hutangInfo(h), rw = S.d.transaksi.filter(t => t.RefTipe === 'hutang' && t.RefID === id);
  const baris = (k, v) => '<div class="kv"><span class="muted">' + k + '</span><b class="num">' + v + '</b></div>';
  openModal('<div class="modal-head"><span class="ico-box lg ' + (h.Jenis === 'Hutang' ? 'indigo' : 'sky') + '">' + ico(h.Jenis === 'Hutang' ? 'landmark' : 'users') + '</span><div class="grow"><h2>' + esc(h.Nama) + '</h2><p>' + esc(h.Pihak || h.Jenis) + '</p></div><button class="btn btn-ghost btn-icon sm" data-act="modal-tutup" aria-label="Tutup">' + ico('x', 'sm') + '</button></div><div class="modal-body"><div class="progress indigo"><i style="width:' + i.persen + '%"></i></div><div>' +
    baris('Tanggal ' + (h.Jenis === 'Hutang' ? 'hutang' : 'piutang'), h.TanggalHutang ? fmtTgl(h.TanggalHutang) : '—') + baris('Total pokok', rp(h.Total)) + baris('Sudah dibayar', rp(i.dibayar)) + baris('Sisa', rp(i.sisa)) + (h.Tenor ? baris('Cicilan', 'ke-' + Math.min(i.ke, h.Tenor) + ' dari ' + h.Tenor) : '') + baris('Jatuh tempo', h.JatuhTempo ? fmtTgl(h.JatuhTempo) : '—') + '</div>' +
    '<h3 style="font-size:15px">Riwayat pembayaran</h3>' + (rw.length ? '<div class="trx-list">' + rw.map(t => '<div class="trx">' + trxBox(t) + '<div class="t-main"><b class="trunc">' + esc(t.Keterangan || t.Kategori) + '</b><span>' + esc(namaDompet(t.DompetID)) + ' · ' + badgeOleh(t.Oleh) + '</span></div><div class="t-amt">' + trxNominal(t) + '<small>' + fmtTgl(t.Tanggal) + '</small></div></div>').join('') + '</div>' : '<div class="empty small">Belum ada pembayaran tercatat di aplikasi.</div>') + '</div>' +
    '<div class="modal-foot"><button class="btn btn-ghost" data-act="modal-tutup">Tutup</button>' + (i.lunas ? '' : '<button class="btn btn-primary" data-act="hutang-bayar" data-id="' + esc(id) + '">' + ico('check') + 'Bayar</button>') + '</div>', { cls: 'wide', label: 'Detail hutang' });
}

/* ── Pengaturan: dompet, kategori, pengguna ── */
function formDompet(id) {
  const d = id ? S.d.dompet.find(x => x.ID === id) : null;
  bukaForm({ judul: d ? 'Ubah Dompet' : 'Tambah Rekening / Dompet', sub: 'Bank, e-wallet, uang tunai, atau investasi.', ikon: 'wallet',
    nilai: d || { Tipe: 'bank', Pemilik: 'Bersama', SaldoAwal: 0 },
    fields: [{ k: 'Nama', l: 'Nama / alias', req: true, full: true, max: 60, ph: 'mis. BCA Tabungan Operasional' },
      { k: 'Tipe', l: 'Jenis', t: 'select', opts: [{ v: 'bank', l: 'Bank / Rekening' }, { v: 'ewallet', l: 'E-Wallet' }, { v: 'tunai', l: 'Uang tunai' }, { v: 'investasi', l: 'Investasi / RDN' }] },
      { k: 'Pemilik', l: 'Penanggung jawab', t: 'select', opts: [{ v: 'Bersama', l: 'Bersama' }, { v: 'Suami', l: 'Suami' }, { v: 'Istri', l: 'Istri' }] },
      { k: 'SaldoAwal', l: 'Saldo awal pembukuan', t: 'money', full: true, hint: 'Saldo sebelum transaksi pertama dicatat di aplikasi.' }],
    onSubmit: v => {
      const obj = Object.assign({}, d || { ID: uid(), Aktif: true, Urutan: S.d.dompet.length + 1 }, v);
      if (d) Object.assign(d, obj); else S.d.dompet.push(obj);
      dataBerubah(); renderAktif(); kirimGenerik('saveDompet', obj, S.d.dompet, 'Tersimpan');
    } });
}
function formKategori(id, jenis) {
  const k = id ? S.d.kategori.find(x => x.ID === id) : null; jenis = k ? k.Jenis : jenis;
  bukaForm({ judul: k ? 'Ubah Kategori' : 'Tambah Kategori ' + (jenis === 'Keluar' ? 'Pengeluaran' : 'Pemasukan'), ikon: 'tag',
    nilai: k || { Jenis: jenis, Ikon: 'tag', PJ: 'Bersama', Pagu: 0 },
    fields: [{ k: 'Nama', l: 'Nama kategori', req: true, full: true, max: 60, disabled: !!k, hint: k ? 'Nama tidak dapat diubah karena dipakai pada transaksi.' : '' }]
      .concat(jenis === 'Keluar' ? [{ k: 'Pagu', l: 'Pagu bulanan', t: 'money', full: true }] : [])
      .concat([{ k: 'PJ', l: 'Penanggung jawab', t: 'pills', full: true, opts: [{ v: 'Bersama', l: 'Bersama' }, { v: 'Suami', l: 'Suami', c: 'husband' }, { v: 'Istri', l: 'Istri', c: 'wife' }] }, { k: 'Ikon', l: 'Ikon', t: 'icon', full: true }]),
    onSubmit: v => {
      if (!k && S.d.kategori.some(x => x.Nama.toLowerCase() === String(v.Nama).trim().toLowerCase())) { toast('Nama kategori sudah ada.', 'err'); return; }
      const obj = Object.assign({}, k || { ID: uid(), Jenis: jenis, Aktif: true }, v, k ? { Nama: k.Nama } : {});
      if (k) Object.assign(k, obj); else S.d.kategori.push(obj);
      dataBerubah(); renderAktif(); kirimGenerik('saveKategori', obj, S.d.kategori, 'Tersimpan');
    } });
}
function formPengguna(email) {
  const u = email ? S.pengguna.find(x => x.Email === email) : null;
  bukaForm({ judul: u ? 'Sesuaikan Otorisasi' : 'Tambahkan Akun Google', sub: u ? u.Email : 'Akun akan otomatis diberi akses ke folder & database di Drive.', ikon: 'users',
    nilai: u || { Peran: 'Pasangan', Posisi: 'Istri', Aktif: true },
    fields: [{ k: 'Email', l: 'Email akun Google', req: true, full: true, t: 'email', disabled: !!u, max: 120 }, { k: 'Nama', l: 'Nama panggilan', req: true, max: 60 },
      { k: 'Pin', l: u ? 'Atur ulang PIN (kosongkan bila tidak diubah)' : 'PIN login awal (6 angka)', t: 'password', req: !u, max: 6, full: true, ph: '••••••' },
      { k: 'Posisi', l: 'Posisi di keluarga', t: 'pills', opts: [{ v: 'Suami', l: 'Suami', c: 'husband' }, { v: 'Istri', l: 'Istri', c: 'wife' }] },
      { k: 'Peran', l: 'Peran akses', t: 'pills', full: true, opts: [{ v: 'Admin', l: 'Admin (akses penuh)' }, { v: 'Pasangan', l: 'Pasangan (terbatas)' }] },
      { k: 'Aktif', l: 'Status', t: 'pills', full: true, opts: [{ v: 'true', l: 'Aktif' }, { v: 'false', l: 'Nonaktif' }] }],
    onSubmit: v => {
      v.Email = String(v.Email).trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.Email)) { toast('Email tidak valid.', 'err'); return; }
      v.Aktif = String(v.Aktif) !== 'false';
      const pin = String(v.Pin || ''); delete v.Pin;
      if ((!u || pin) && !/^\d{6}$/.test(pin)) { toast('PIN harus 6 angka.', 'err'); return; }
      const obj = Object.assign({}, u || {}, v);
      const idx = S.pengguna.findIndex(x => x.Email === obj.Email);
      if (idx >= 0) S.pengguna[idx] = obj; else S.pengguna.push(obj);
      dataBerubah(); renderAktif(); kirimGenerik('savePengguna', pin ? Object.assign({}, obj, { Pin: pin }) : obj, S.pengguna, 'Tersimpan');
    } });
}
function toggleDompet(id) {
  const d = S.d.dompet.find(x => x.ID === id); if (!d) return;
  d.Aktif = !d.Aktif; dataBerubah(); renderAktif(); kirimGenerik('saveDompet', Object.assign({}, d), S.d.dompet, d.Aktif ? 'Dompet diaktifkan' : 'Dompet dinonaktifkan');
}

/* ── Ekspor & unduh ── */
function unduhBase64(b64, mime, nama) {
  try {
    const bin = atob(b64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([arr], { type: mime })), a = document.createElement('a');
    a.href = url; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (e) { toast('Unduhan gagal. Buka berkas dari Riwayat Laporan Tersimpan.', 'warn'); }
}
function eksporLaporan(fmt, dari, sampai, oleh) {
  if (S.ui.lap.busy) return;
  S.ui.lap.busy = fmt; S.dirty.add('laporan'); if (S.page === 'laporan') dataBerubahRender();
  toast('Membuat ' + (fmt === 'pdf' ? 'PDF' : 'Excel') + '…');
  gs('exportLaporan', { format: fmt, dari, sampai, oleh: oleh === 'all' ? '' : oleh }).then(r => {
    unduhBase64(r.base64, r.mime, r.item.Nama);
    S.d.laporan.unshift(r.item); terapkanVer(r); toast('Laporan diunduh & diarsipkan di Drive');
  }).catch(e => toast('Gagal membuat laporan: ' + e.message, 'err')).finally(() => { S.ui.lap.busy = ''; S.dirty.add('laporan'); dataBerubah(); if (S.page === 'laporan') dataBerubahRender(); });
}
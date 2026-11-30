/* ============================================================
   PERHITUNGAN TURUNAN (semua lokal dari S.d → tanpa round-trip server)
   Aturan buku besar: Masuk/Tarik = +saldo dompet, Keluar/Setor = −saldo dompet.
   Setor/Tarik (RefTipe=pos) tidak dihitung sebagai pemasukan/pengeluaran.
   ============================================================ */
function dataBerubah() {
  S._c = null;
  HALAMAN.forEach(p => S.dirty.add(p));
  simpanCache();
}
function sortTrx() { S.d.transaksi.sort((a, b) => ((b.Tanggal + b.Waktu) < (a.Tanggal + a.Waktu) ? -1 : (b.Tanggal + b.Waktu) > (a.Tanggal + a.Waktu) ? 1 : 0)); }
const bulanKosong = () => ({ masuk: 0, keluar: 0, setor: 0, tarik: 0, kat: {}, oleh: { Suami: { masuk: 0, keluar: 0 }, Istri: { masuk: 0, keluar: 0 }, Bersama: { masuk: 0, keluar: 0 } } });

function getC() {
  if (S._c) return S._c;
  const c = { saldo: {}, pos: {}, posBulan: {}, hBayar: {}, hCount: {}, bulan: {}, adaStruk: 0 };
  S.d.dompet.forEach(d => { c.saldo[d.ID] = Number(d.SaldoAwal) || 0; });
  const ar = S.d.arsip;   // ringkasan transaksi lama (dihitung server) — jendela data hanya 6 bulan terakhir
  if (ar) {
    Object.keys(ar.saldo).forEach(k => { c.saldo[k] = (c.saldo[k] || 0) + ar.saldo[k]; });
    Object.assign(c.pos, ar.pos); Object.assign(c.hBayar, ar.hBayar); Object.assign(c.hCount, ar.hCount);
    Object.keys(ar.bulan).forEach(k => { c.bulan[k] = JSON.parse(JSON.stringify(ar.bulan[k])); });
  }
  S.d.transaksi.forEach(t => {
    if (t._arsip) return;   // baris lama hanya untuk dilihat; sudah terhitung di ringkasan
    const plus = t.Jenis === 'Masuk' || t.Jenis === 'Tarik';
    c.saldo[t.DompetID] = (c.saldo[t.DompetID] || 0) + (plus ? t.Nominal : -t.Nominal);
    if (t.RefTipe === 'pos') {
      const v = t.Jenis === 'Setor' ? t.Nominal : -t.Nominal;
      c.pos[t.RefID] = (c.pos[t.RefID] || 0) + v;
      const pb = c.posBulan[t.RefID] = c.posBulan[t.RefID] || {};
      pb[ymOf(t.Tanggal)] = (pb[ymOf(t.Tanggal)] || 0) + v;
    } else if (t.RefTipe === 'hutang') {
      c.hBayar[t.RefID] = (c.hBayar[t.RefID] || 0) + t.Nominal;
      c.hCount[t.RefID] = (c.hCount[t.RefID] || 0) + 1;
    }
    const m = c.bulan[ymOf(t.Tanggal)] = c.bulan[ymOf(t.Tanggal)] || bulanKosong();
    if (t.Jenis === 'Masuk') { m.masuk += t.Nominal; if (m.oleh[t.Oleh]) m.oleh[t.Oleh].masuk += t.Nominal; }
    else if (t.Jenis === 'Keluar') { m.keluar += t.Nominal; m.kat[t.Kategori] = (m.kat[t.Kategori] || 0) + t.Nominal; if (m.oleh[t.Oleh]) m.oleh[t.Oleh].keluar += t.Nominal; }
    else if (t.Jenis === 'Setor') m.setor += t.Nominal;
    else if (t.Jenis === 'Tarik') m.tarik += t.Nominal;
  });
  S._c = c;
  return c;
}
const bulanStat = ym => getC().bulan[ym] || bulanKosong();
const dompetAktif = () => S.d.dompet.filter(d => d.Aktif);
const namaDompet = id => { const d = S.d.dompet.find(x => x.ID === id); return d ? d.Nama : '—'; };
const kategoriJenis = j => S.d.kategori.filter(k => k.Jenis === j && k.Aktif);
const totalKas = () => dompetAktif().reduce((a, d) => a + (getC().saldo[d.ID] || 0), 0);

function posInfo(p) {
  const c = getC();
  const terkumpul = Math.max(0, c.pos[p.ID] || 0);
  const target = p.TargetNominal || 0;
  const persen = target > 0 ? clamp(terkumpul / target * 100, 0, 100) : 0;
  const pb = c.posBulan[p.ID] || {};
  const bulanIni = ymOf(todayStr());
  let jml = 0; for (let i = 0; i < 3; i++) jml += Math.max(0, pb[addBulan(bulanIni, -i)] || 0);
  const rata = jml / 3;
  const sisa = Math.max(0, target - terkumpul);
  let estimasi = '', bulanLagi = null;
  if (target > 0 && sisa > 0 && rata > 0) { bulanLagi = Math.ceil(sisa / rata); estimasi = addBulan(bulanIni, bulanLagi); }
  const hariSisa = p.BatasWaktu ? hariSel(todayStr(), p.BatasWaktu) : null;
  const perBulanPerlu = (p.BatasWaktu && sisa > 0 && hariSisa > 0) ? Math.ceil(sisa / Math.max(1, hariSisa / 30)) : 0;
  return { terkumpul, target, persen, sisa, rata, estimasi, bulanLagi, hariSisa, perBulanPerlu, selesai: target > 0 && terkumpul >= target, setorBulanIni: Math.max(0, pb[bulanIni] || 0) };
}

function hutangInfo(h) {
  const c = getC();
  const dibayar = (h.DibayarAwal || 0) + (c.hBayar[h.ID] || 0);
  const sisa = Math.max(0, h.Total - dibayar);
  const persen = h.Total > 0 ? clamp(dibayar / h.Total * 100, 0, 100) : 0;
  const ke = (h.CicilanAwal || 0) + (c.hCount[h.ID] || 0);
  const sisaTenor = h.Tenor > 0 ? Math.max(0, h.Tenor - ke) : null;
  const selisih = h.JatuhTempo ? hariSel(todayStr(), h.JatuhTempo) : null;
  const lunas = sisa <= 0;
  let status = lunas ? 'Lunas' : selisih != null && selisih < 0 ? 'Terlambat' : selisih != null && selisih <= 3 ? 'Segera' : 'Aktif';
  return { dibayar, sisa, persen, ke, sisaTenor, selisih, lunas, status };
}
const hutangAktif = jenis => S.d.hutang.filter(h => h.Aktif && (!jenis || h.Jenis === jenis));

function kekayaanBersih() {
  const kas = totalKas();
  const pos = S.d.pos.filter(p => p.Aktif).reduce((a, p) => a + Math.max(0, getC().pos[p.ID] || 0), 0);
  const piutang = hutangAktif('Piutang').reduce((a, h) => a + hutangInfo(h).sisa, 0);
  const hutang = hutangAktif('Hutang').reduce((a, h) => a + hutangInfo(h).sisa, 0);
  return { kas, pos, piutang, hutang, aset: kas + pos + piutang, bersih: kas + pos + piutang - hutang };
}
function totalPagu() { return kategoriJenis('Keluar').reduce((a, k) => a + (k.Pagu || 0), 0); }

/** Statistik rentang tanggal (+ filter pasangan) untuk Laporan & ekspor. */
function statRentang(dari, sampai, oleh) {
  const r = { masuk: 0, keluar: 0, setor: 0, tarik: 0, kat: {}, oleh: { Suami: { masuk: 0, keluar: 0 }, Istri: { masuk: 0, keluar: 0 }, Bersama: { masuk: 0, keluar: 0 } }, cicilan: 0, n: 0 };
  S.d.transaksi.forEach(t => {
    if (t.Tanggal < dari || t.Tanggal > sampai) return;
    if (oleh && oleh !== 'all' && t.Oleh !== oleh) return;
    r.n++;
    if (t.Jenis === 'Masuk') { r.masuk += t.Nominal; if (r.oleh[t.Oleh]) r.oleh[t.Oleh].masuk += t.Nominal; }
    else if (t.Jenis === 'Keluar') {
      r.keluar += t.Nominal; r.kat[t.Kategori] = (r.kat[t.Kategori] || 0) + t.Nominal;
      if (r.oleh[t.Oleh]) r.oleh[t.Oleh].keluar += t.Nominal;
      if (t.Kategori === 'Cicilan & Hutang') r.cicilan += t.Nominal;
    } else if (t.Jenis === 'Setor') r.setor += t.Nominal; else if (t.Jenis === 'Tarik') r.tarik += t.Nominal;
  });
  return r;
}
function rentangLaporan() {
  const L = S.ui.lap, now = todayStr(), ym = ymOf(now);
  if (L.preset === 'kuartal') { const m = +ym.slice(5, 7); const q0 = Math.floor((m - 1) / 3) * 3 + 1; const a = ym.slice(0, 4) + '-' + String(q0).padStart(2, '0'); return { dari: a + '-01', sampai: akhirBulan(addBulan(a, 2)), label: 'Kuartal ' + (Math.floor((m - 1) / 3) + 1) + ' ' + ym.slice(0, 4), bulan: 3 }; }
  if (L.preset === 'tahun') return { dari: ym.slice(0, 4) + '-01-01', sampai: ym.slice(0, 4) + '-12-31', label: 'Tahun ' + ym.slice(0, 4), bulan: 12 };
  if (L.preset === 'kustom') {
    const dari = L.dari || ym + '-01', sampai = L.sampai || now;
    return { dari, sampai, label: fmtTgl(dari) + ' – ' + fmtTgl(sampai), bulan: Math.max(1, Math.round((hariSel(dari, sampai) + 1) / 30)) };
  }
  return { dari: L.bulan + '-01', sampai: akhirBulan(L.bulan), label: fmtBulan(L.bulan), bulan: 1 };
}
function daftarBulan(n) {
  const out = []; const now = ymOf(todayStr());
  const set = new Set(Object.keys(getC().bulan)); set.add(now);
  for (let i = 0; i < (n || 12); i++) set.add(addBulan(now, -i));
  return Array.from(set).sort().reverse();
}
function statusKeuangan(masuk, keluar) {
  if (masuk <= 0 && keluar <= 0) return { t: 'Belum ada data', c: 'b-neutral' };
  const rate = masuk > 0 ? (masuk - keluar) / masuk : -1;
  if (rate >= 0.2) return { t: 'Sehat & Terkendali', c: 'b-in' };
  if (rate >= 0) return { t: 'Perlu Dijaga', c: 'b-amber' };
  return { t: 'Defisit', c: 'b-out' };
}

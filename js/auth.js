/* ============================================================
   LOGIN EMAIL + PIN, SESI, UBAH PIN
   Token sesi disimpan di localStorage perangkat (berlaku 30 hari).
   ============================================================ */
function tampilLogin(pesan) {
  $('#boot').hidden = true; $('#app').hidden = true; $('#gate').hidden = true; $('#login').hidden = false;
  try { $('#lgEmail').value = localStorage.getItem(EMAIL_KEY) || ''; } catch (e) { /* abaikan */ }
  $('#lgErr').textContent = pesan || ''; $('#lgPin').value = '';
  setTimeout(() => { ($('#lgEmail').value ? $('#lgPin') : $('#lgEmail')).focus(); }, 50);
}
function sesiBerakhir() {
  try { localStorage.removeItem(TOKEN_KEY); } catch (e) { /* abaikan */ }
  S.ready = false;
  tampilLogin('Sesi berakhir. Silakan masuk lagi.');
}
function keluarLokal() {
  try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(CACHE_KEY); } catch (e) { /* abaikan */ }
  location.reload();
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'loginForm') return;
  e.preventDefault();
  const email = $('#lgEmail').value.trim().toLowerCase(), pin = $('#lgPin').value.trim();
  const err = $('#lgErr'), btn = $('#lgBtn');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = 'Email tidak valid.'; return; }
  if (!/^\d{6}$/.test(pin)) { err.textContent = 'PIN harus 6 angka.'; return; }
  err.textContent = ''; btn.disabled = true; btn.textContent = 'Memeriksa…';
  gs('login', email, pin).then(r => {
    let lama = ''; try { lama = localStorage.getItem(EMAIL_KEY) || ''; } catch (x) { /* abaikan */ }
    try {
      if (lama && lama !== email) localStorage.removeItem(CACHE_KEY);   // ganti akun → buang data lama
      localStorage.setItem(TOKEN_KEY, r.token); localStorage.setItem(EMAIL_KEY, email);
    } catch (x) { /* abaikan */ }
    $('#login').hidden = true; $('#boot').hidden = false;
    S.ver = '0';
    if (muatCache()) tampilApp();
    segarkan();
  }).catch(x => { err.textContent = x.message; })
    .finally(() => { btn.disabled = false; btn.textContent = 'Masuk'; $('#lgPin').value = ''; });
});
function formUbahPin() {
  bukaForm({ judul: 'Ubah PIN', sub: 'Perangkat lain yang sedang masuk akan diminta login ulang.', ikon: 'lock', nilai: {},
    fields: [{ k: 'Lama', l: 'PIN saat ini', t: 'password', req: true, max: 6, full: true }, { k: 'Baru', l: 'PIN baru (6 angka)', t: 'password', req: true, max: 6, full: true }, { k: 'Ulang', l: 'Ulangi PIN baru', t: 'password', req: true, max: 6, full: true }],
    onSubmit: v => {
      if (!/^\d{6}$/.test(v.Baru)) { toast('PIN baru harus 6 angka.', 'err'); return; }
      if (v.Baru !== v.Ulang) { toast('Pengulangan PIN tidak sama.', 'err'); return; }
      gs('ubahPin', v.Lama, v.Baru).then(r => { try { localStorage.setItem(TOKEN_KEY, r.token); } catch (e) { /* abaikan */ } toast('PIN berhasil diubah'); }).catch(e => toast(e.message, 'err'));
    } });
}

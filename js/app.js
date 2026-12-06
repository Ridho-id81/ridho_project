/* ============================================================================
 * app.js — SPA Ridho Project (router hash instan + render 6 section)
 * - Router berbasis hash: #/beranda #/tentang #/projects #/skills
 *   #/pengalaman #/kontak.
 * - Navigasi antar menu INSTAN dari data memori: setelah boot, berpindah
 *   menu = 0 panggilan jaringan. Skeleton hanya tampil bila render > 90 ms.
 * - Konten dirakit di elemen terpisah lalu ditukar sekali; seq guard
 *   mencegah respons lama menimpa halaman yang lebih baru.
 * - Posisi gulir + state filter dipertahankan per halaman (HST).
 * - Filter Projects 100% client-side. Form kontak: 1 panggilan tulis.
 * ========================================================================== */
'use strict';

/* ---------- Utilitas murni (bisa diuji di Node) ---------- */
function esc(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function urlDriveTampil(v) {
  var s = String(v || '').trim(); if (!s) return '';
  var m = s.match(/\/file\/d\/([A-Za-z0-9_-]{10,})/) || s.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
  if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1000';
  if (/^[A-Za-z0-9_-]{20,}$/.test(s)) return 'https://drive.google.com/thumbnail?id=' + s + '&sz=w1000';
  return s;
}
/* Filter murni: kategori + pencarian judul/teknologi/deskripsi. */
function filterProjects(list, kategori, cari) {
  var kat = String(kategori || 'Semua');
  var q = String(cari || '').trim().toLowerCase();
  return (list || []).filter(function (p) {
    if (kat !== 'Semua' && String(p.Kategori) !== kat) return false;
    if (!q) return true;
    var gabung = (String(p.Judul) + ' ' + String(p.Teknologi) + ' ' + String(p.Deskripsi)).toLowerCase();
    return gabung.indexOf(q) !== -1;
  });
}
function parseSosial(json) {
  try { var o = JSON.parse(json || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { filterProjects: filterProjects, esc: esc, urlDriveTampil: urlDriveTampil, parseSosial: parseSosial };
}

/* ---------- Sisa berkas hanya berjalan di peramban ---------- */
if (typeof window !== 'undefined' && typeof document !== 'undefined') (function () {

var DATA = null;              // hasil 'portfolio.boot' (satu-satunya data halaman)
var SEQ = 0;                  // penjaga urutan navigasi
var HALAMAN_SAH = ['beranda', 'tentang', 'projects', 'skills', 'pengalaman', 'kontak'];
var HST = {};                 // state per halaman: {gulir, filter, cari}
HALAMAN_SAH.forEach(function (h) { HST[h] = { gulir: 0, filter: 'Semua', cari: '' }; });
var halamanAktif = '';

function ikon(nama, ukuran) {
  return '<svg class="ikon" width="' + (ukuran || 20) + '" height="' + (ukuran || 20) + '" aria-hidden="true"><use href="#i-' + nama + '"></use></svg>';
}
function labelMono(teks) { return '<p class="label-mono">// ' + esc(teks) + '</p>'; }

/* ================= Render per section ================= */
function renderBeranda(d) {
  var p = d.profil || {};
  var sosial = parseSosial(p.Link_Sosial);
  var tautanSosial = '';
  [['github', sosial.github], ['linkedin', sosial.linkedin], ['instagram', sosial.instagram]].forEach(function (s) {
    if (s[1]) tautanSosial += '<a class="sosial" href="' + esc(s[1]) + '" target="_blank" rel="noopener" aria-label="' + s[0] + '">' + ikon(s[0], 20) + '</a>';
  });
  var cv = p.File_CV
    ? '<a class="btn btn-garis-terang" href="' + esc(p.File_CV) + '" target="_blank" rel="noopener">' + ikon('download', 18) + ' Unduh CV</a>'
    : '<button class="btn btn-garis-terang" type="button" disabled title="CV belum tersedia"> ' + ikon('download', 18) + ' Unduh CV</button>';
  var kode = [
    '<span class="k-kunci">const</span> <span class="k-var">developer</span> = {',
    '  nama: <span class="k-teks">\'' + esc(p.Nama || 'Ridho') + '\'</span>,',
    '  peran: <span class="k-teks">\'' + esc(p.Jabatan || 'Web Developer') + '\'</span>,',
    '  fokus: [<span class="k-teks">\'GAS\'</span>, <span class="k-teks">\'Sheets\'</span>, <span class="k-teks">\'Frontend\'</span>],',
    '  tersedia: <span class="k-bool">true</span>',
    '};'
  ].join('\n');
  return '<section class="hero">' +
    '<div class="wadah hero-dalam">' +
      '<div class="hero-teks">' +
        '<p class="label-mono terang">// halo, saya</p>' +
        '<h1 class="hero-judul">' + esc(p.Nama || 'Ridho') + '</h1>' +
        '<p class="hero-peran">' + esc(p.Jabatan || 'Full-Stack Web Developer') + '</p>' +
        '<p class="hero-tagline">' + esc(p.Tagline || '') + '</p>' +
        '<div class="hero-aksi">' +
          '<a class="btn btn-utama" href="#/projects">Lihat Project ' + ikon('arrow-right', 18) + '</a>' + cv +
        '</div>' +
        (tautanSosial ? '<div class="hero-sosial">' + tautanSosial + '</div>' : '') +
      '</div>' +
      '<div class="jendela-kode" role="img" aria-label="Cuplikan kode profil">' +
        '<div class="jendela-kepala"><span class="titik t-merah"></span><span class="titik t-kuning"></span><span class="titik t-hijau"></span><span class="jendela-judul">profil.js</span></div>' +
        '<pre class="jendela-isi">' + kode + '</pre>' +
      '</div>' +
    '</div>' +
  '</section>' +
  '<section class="wadah seksi"><h2 class="judul-seksi">Project Pilihan</h2>' +
    '<div class="grid-project">' + (d.projects || []).slice(0, 3).map(kartuProject).join('') + '</div>' +
    '<p class="tengah"><a class="btn btn-kedua" href="#/projects">Semua Project ' + ikon('arrow-right', 18) + '</a></p>' +
  '</section>';
}

function kartuProject(p) {
  var gambar = urlDriveTampil(p.Gambar);
  var visual = gambar
    ? '<img class="kartu-gambar" src="' + esc(gambar) + '" alt="' + esc(p.Judul) + '" loading="lazy">'
    : '<div class="kartu-gambar kartu-gambar-kosong">' + ikon('folder', 40) + '</div>';
  var tags = String(p.Teknologi || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean)
    .map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('');
  var aksi = '';
  if (p.Link_Demo) aksi += '<a class="tautan-utama" href="' + esc(p.Link_Demo) + '" target="_blank" rel="noopener">Live Demo ' + ikon('external', 16) + '</a>';
  if (p.Link_Repo) aksi += '<a class="tautan-hantu" href="' + esc(p.Link_Repo) + '" target="_blank" rel="noopener">' + ikon('github', 16) + ' Repository</a>';
  return '<article class="kartu kartu-project">' +
    '<div class="kartu-visual">' + visual + '<span class="lencana lencana-kategori">' + esc(p.Kategori) + '</span></div>' +
    '<div class="kartu-isi"><h3>' + esc(p.Judul) + '</h3><p class="kartu-desk">' + esc(p.Deskripsi) + '</p>' +
    (tags ? '<div class="tag-baris">' + tags + '</div>' : '') +
    (aksi ? '<div class="kartu-aksi">' + aksi + '</div>' : '') +
    '</div></article>';
}

function renderTentang(d) {
  var p = d.profil || {};
  var foto = urlDriveTampil(p.Foto);
  var visual = foto
    ? '<img class="foto-profil" src="' + esc(foto) + '" alt="Foto ' + esc(p.Nama || 'Ridho') + '">'
    : '<div class="foto-profil foto-kosong">' + ikon('user', 64) + '</div>';
  var fakta = '';
  if (p.Alamat) fakta += barisFakta('map-pin', 'Domisili', p.Alamat);
  if (p.Email) fakta += barisFakta('mail', 'Email', p.Email);
  if (p.Jabatan) fakta += barisFakta('briefcase', 'Peran', p.Jabatan);
  return '<section class="wadah seksi">' + labelMono('tentang') +
    '<h2 class="judul-seksi">Tentang Saya</h2>' +
    '<div class="tentang-grid"><div class="kartu foto-bungkus">' + visual + '</div>' +
    '<div><p class="teks-isi">' + esc(p.Deskripsi || '') + '</p>' +
    '<p><span class="lencana lencana-tersedia"><span class="titik-status"></span> Tersedia untuk project</span></p>' +
    (fakta ? '<dl class="fakta">' + fakta + '</dl>' : '') +
    '</div></div></section>';
}
function barisFakta(ic, label, nilai) {
  return '<div class="fakta-baris"><dt>' + ikon(ic, 18) + ' ' + esc(label) + '</dt><dd>' + esc(nilai) + '</dd></div>';
}

function renderProjects(d) {
  var st = HST.projects;
  var kategori = ['Semua', 'Website', 'Web App', 'Lainnya'];
  var pills = kategori.map(function (k) {
    return '<button type="button" class="pill' + (st.filter === k ? ' aktif' : '') + '" data-filter="' + esc(k) + '">' + esc(k) + '</button>';
  }).join('');
  return '<section class="wadah seksi latar-surface">' + labelMono('projects') +
    '<h2 class="judul-seksi">Project &amp; Karya</h2>' +
    '<div class="bilah-filter"><div class="pill-baris" role="group" aria-label="Filter kategori">' + pills + '</div>' +
    '<label class="kotak-cari">' + ikon('search', 18) + '<input id="cari-project" type="search" placeholder="Cari project atau teknologi…" value="' + esc(st.cari) + '" autocomplete="off"></label></div>' +
    '<div id="grid-project">' + gridProjects(d) + '</div></section>';
}
function gridProjects(d) {
  var hasil = filterProjects(d.projects || [], HST.projects.filter, HST.projects.cari);
  if (!hasil.length) {
    return '<div class="keadaan-kosong">' + ikon('search', 40) +
      '<p>Tidak ada project yang cocok dengan filter ini.</p>' +
      '<button type="button" class="btn btn-utama" id="reset-filter">Reset Filter</button></div>';
  }
  return '<div class="grid-project">' + hasil.map(kartuProject).join('') + '</div>';
}

function renderSkills(d) {
  var grup = {};
  (d.skills || []).forEach(function (s) { (grup[s.Kategori] = grup[s.Kategori] || []).push(s); });
  var ikonGrup = { Frontend: 'layout', Backend: 'server', Tools: 'wrench' };
  var isi = Object.keys(grup).map(function (g) {
    var baris = grup[g].map(function (s) {
      var lvl = Math.max(0, Math.min(100, Number(s.Level) || 0));
      return '<div class="skill-baris"><div class="skill-kepala"><span>' + esc(s.Nama_Skill) + '</span><span class="skill-persen">' + lvl + '%</span></div>' +
        '<div class="bilah" role="progressbar" aria-valuenow="' + lvl + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(s.Nama_Skill) + '"><span class="bilah-isi" style="width:' + lvl + '%"></span></div></div>';
    }).join('');
    return '<div class="kartu skill-grup"><h3>' + ikon(ikonGrup[g] || 'star', 20) + ' ' + esc(g) + '</h3>' + baris + '</div>';
  }).join('');
  if (!isi) isi = '<div class="keadaan-kosong">' + ikon('star', 40) + '<p>Skills sedang diperbarui.</p></div>';
  return '<section class="wadah seksi">' + labelMono('skills') + '<h2 class="judul-seksi">Keahlian</h2><div class="grid-skill">' + isi + '</div></section>';
}

function renderPengalaman(d) {
  var item = (d.pengalaman || []).map(function (x) {
    return '<li class="linimasa-item"><span class="linimasa-titik"></span>' +
      '<article class="kartu linimasa-kartu"><h3>' + esc(x.Posisi) + '</h3>' +
      '<p class="linimasa-instansi">' + esc(x.Instansi) + '</p>' +
      (x.Periode ? '<span class="lencana lencana-periode">' + esc(x.Periode) + '</span>' : '') +
      '<p class="kartu-desk">' + esc(x.Deskripsi) + '</p></article></li>';
  }).join('');
  if (!item) item = '<div class="keadaan-kosong">' + ikon('briefcase', 40) + '<p>Pengalaman sedang diperbarui.</p></div>';
  return '<section class="wadah seksi latar-surface">' + labelMono('pengalaman') + '<h2 class="judul-seksi">Pengalaman</h2><ol class="linimasa">' + item + '</ol></section>';
}

function renderKontak(d) {
  var p = d.profil || {};
  var info = '';
  if (p.Email) info += barisInfo('mail', 'Email', p.Email, 'mailto:' + p.Email);
  if (p.No_WA) info += barisInfo('phone', 'WhatsApp', p.No_WA, 'https://wa.me/' + String(p.No_WA).replace(/\D/g, '').replace(/^0/, '62'));
  if (p.Alamat) info += barisInfo('map-pin', 'Domisili', p.Alamat, '');
  var cv = p.File_CV
    ? '<a class="btn btn-utama" href="' + esc(p.File_CV) + '" target="_blank" rel="noopener">' + ikon('download', 18) + ' Unduh CV</a>'
    : '<button class="btn btn-utama" type="button" disabled title="CV belum tersedia">' + ikon('download', 18) + ' Unduh CV</button>';
  return '<section class="wadah seksi">' + labelMono('kontak') +
    '<h2 class="judul-seksi">Hubungi Saya</h2>' +
    '<div class="kontak-grid"><div>' + info + '<p>' + cv + '</p></div>' +
    '<form id="form-kontak" class="kartu form-kartu" novalidate>' +
      kolomForm('nama', 'Nama', '<input id="f-nama" name="nama" type="text" autocomplete="name">') +
      kolomForm('email', 'Email', '<input id="f-email" name="email" type="email" autocomplete="email">') +
      kolomForm('subjek', 'Subjek', '<input id="f-subjek" name="subjek" type="text">') +
      kolomForm('pesan', 'Isi Pesan', '<textarea id="f-pesan" name="pesan" rows="5"></textarea>') +
      '<button class="btn btn-utama btn-penuh" type="submit" id="btn-kirim">' + ikon('send', 18) + ' Kirim Pesan</button>' +
    '</form></div></section>';
}
function barisInfo(ic, label, nilai, href) {
  var nilaiHtml = href ? '<a href="' + esc(href) + '" target="' + (href.indexOf('http') === 0 ? '_blank" rel="noopener' : '_self') + '">' + esc(nilai) + '</a>' : esc(nilai);
  return '<div class="info-baris"><span class="info-ikon">' + ikon(ic, 20) + '</span><span><span class="info-label">' + esc(label) + '</span><span class="info-nilai">' + nilaiHtml + '</span></span></div>';
}
function kolomForm(id, label, kontrol) {
  return '<div class="kolom"><label for="f-' + id + '">' + esc(label) + '</label>' + kontrol +
    '<p class="galat" id="g-' + id + '" hidden></p></div>';
}

var RENDER = { beranda: renderBeranda, tentang: renderTentang, projects: renderProjects, skills: renderSkills, pengalaman: renderPengalaman, kontak: renderKontak };

/* ================= Skeleton & keadaan ================= */
function skeleton() {
  return '<section class="wadah seksi" aria-busy="true"><div class="kerangka k-judul"></div>' +
    '<div class="kerangka k-baris"></div><div class="kerangka k-baris pendek"></div>' +
    '<div class="grid-project"><div class="kerangka k-kartu"></div><div class="kerangka k-kartu"></div><div class="kerangka k-kartu"></div></div></section>';
}
function keadaanGagal(pesan) {
  return '<section class="wadah seksi"><div class="keadaan-kosong">' + ikon('alert', 40) +
    '<p>' + esc(pesan) + '</p><button type="button" class="btn btn-utama" id="coba-lagi">Coba Lagi</button></div></section>';
}

/* ================= Router instan ================= */
function ruteDariHash() {
  var h = String(location.hash || '').replace(/^#\/?/, '').split(/[?/]/)[0];
  return HALAMAN_SAH.indexOf(h) !== -1 ? h : 'beranda';
}
function tampil() {
  var rute = ruteDariHash(), seq = ++SEQ;
  if (halamanAktif && HST[halamanAktif]) HST[halamanAktif].gulir = window.scrollY || 0;
  halamanAktif = rute;
  document.querySelectorAll('.nav-tautan').forEach(function (a) {
    a.classList.toggle('aktif', a.getAttribute('href') === '#/' + rute);
  });
  var menu = document.getElementById('menu-ponsel'); if (menu) menu.hidden = true;
  var isi = document.getElementById('isi');
  var wadahBaru = document.createElement('div');
  function pasang(html) {
    if (seq !== SEQ) return; // halaman sudah berganti: jangan timpa
    wadahBaru.innerHTML = html;
    isi.replaceChildren.apply(isi, Array.prototype.slice.call(wadahBaru.childNodes));
    window.scrollTo(0, HST[rute].gulir || 0);
    ikatHalaman(rute);
  }
  if (DATA) { pasang(RENDER[rute](DATA)); return; } // dari memori: instan, 0 jaringan
  var tampilKerangka = setTimeout(function () { if (seq === SEQ && !DATA) isi.innerHTML = skeleton(); }, 90); // skeleton hanya bila > 90 ms
  Q('portfolio.boot', {}).then(function (d) {
    clearTimeout(tampilKerangka);
    if (seq !== SEQ) return;
    DATA = d; pasang(RENDER[rute](DATA));
  }, function (er) {
    clearTimeout(tampilKerangka);
    if (seq !== SEQ) return;
    pasang(keadaanGagal(er.message || 'Data belum dapat dimuat.'));
  });
}
var Router = window.Router = {
  tampil: tampil,
  segarkanDiam: debounce(function () { // data latar berubah: gambar ulang tanpa menggeser gulir
    if (!halamanAktif) return;
    Q('portfolio.boot', {}).then(function (d) { DATA = d; var y = window.scrollY; tampil(); window.scrollTo(0, y); });
  }, 120)
};

/* ================= Ikatan peristiwa per halaman ================= */
function ikatHalaman(rute) {
  if (rute !== 'projects') return;
  var grid = document.getElementById('grid-project');
  document.querySelectorAll('[data-filter]').forEach(function (b) {
    b.addEventListener('click', function () {
      HST.projects.filter = b.getAttribute('data-filter');
      document.querySelectorAll('[data-filter]').forEach(function (x) { x.classList.toggle('aktif', x === b); });
      grid.innerHTML = gridProjects(DATA); ikatReset();
    });
  });
  var cari = document.getElementById('cari-project');
  if (cari) cari.addEventListener('input', debounce(function () {
    HST.projects.cari = cari.value;
    grid.innerHTML = gridProjects(DATA); ikatReset();
  }, 120));
  ikatReset();
}
function ikatReset() {
  var r = document.getElementById('reset-filter');
  if (r) r.addEventListener('click', function () {
    HST.projects.filter = 'Semua'; HST.projects.cari = ''; tampil();
  });
}

/* ================= Toast ================= */
function toast(jenis, pesan) {
  var t = document.createElement('div');
  t.className = 'toast toast-' + jenis; t.setAttribute('role', 'status');
  t.innerHTML = ikon(jenis === 'sukses' ? 'check' : 'alert', 18) + '<span>' + esc(pesan) + '</span>';
  document.getElementById('toasts').appendChild(t);
  setTimeout(function () { t.classList.add('tampil'); }, 10);
  setTimeout(function () { t.classList.remove('tampil'); setTimeout(function () { t.remove(); }, 300); }, 4200);
}

/* ================= Form kontak (delegasi, 1 panggilan tulis) ================= */
document.addEventListener('submit', function (e) {
  if (e.target.id !== 'form-kontak') return;
  e.preventDefault();
  var ambil = function (id) { return document.getElementById('f-' + id).value.trim(); };
  var data = { nama: ambil('nama'), email: ambil('email'), subjek: ambil('subjek'), pesan: ambil('pesan') };
  var fields = {};
  if (!data.nama) fields.nama = 'Nama wajib diisi.';
  if (!data.email) fields.email = 'Email wajib diisi.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) fields.email = 'Format email tidak valid.';
  if (!data.subjek) fields.subjek = 'Subjek wajib diisi.';
  if (!data.pesan) fields.pesan = 'Isi pesan wajib diisi.';
  ['nama', 'email', 'subjek', 'pesan'].forEach(function (f) {
    var g = document.getElementById('g-' + f);
    if (fields[f]) { g.textContent = fields[f]; g.hidden = false; }
    else g.hidden = true;
  });
  if (Object.keys(fields).length) return; // isian TIDAK dihapus saat gagal
  var btn = document.getElementById('btn-kirim');
  btn.disabled = true; btn.textContent = 'Mengirim…';
  T('kontak.kirim', data).then(function (res) {
    btn.disabled = false; btn.innerHTML = ikon('send', 18) + ' Kirim Pesan';
    e.target.reset();
    toast('sukses', res && res.demo ? 'Mode demo: pesan disimulasikan terkirim.' : 'Pesan terkirim. Terima kasih!');
  }, function (er) {
    btn.disabled = false; btn.innerHTML = ikon('send', 18) + ' Kirim Pesan';
    if (er.fields) Object.keys(er.fields).forEach(function (f) {
      var g = document.getElementById('g-' + f);
      if (g) { g.textContent = er.fields[f]; g.hidden = false; }
    });
    toast('error', er.message || 'Pesan gagal terkirim. Coba lagi.');
  });
});
document.addEventListener('click', function (e) {
  if (e.target.id === 'coba-lagi') { Data.hapusSemua(); DATA = null; tampil(); }
});

/* ================= Prefetch niat + pemanasan ================= */
var niatTerakhir = 0;
['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#/"]');
    if (!a || Date.now() - niatTerakhir < 30000) return;
    niatTerakhir = Date.now();
    Data.prefetch([['portfolio.boot', {}]], true); // ambil segera sebelum klik terjadi
  }, { passive: true });
});

/* ================= Menu ponsel ================= */
document.addEventListener('click', function (e) {
  if (e.target.closest && e.target.closest('#btn-menu')) {
    var m = document.getElementById('menu-ponsel'); m.hidden = !m.hidden;
  }
});

/* ================= Boot ================= */
Data.pulihkanSesi();
window.addEventListener('hashchange', tampil);
tampil();
API.hangatkan('publik');
Data.prefetch([['portfolio.boot', {}]]); // idle: siapkan data untuk menu lain
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
}
var thn = document.getElementById('tahun'); if (thn) thn.textContent = String(new Date().getFullYear());

})();

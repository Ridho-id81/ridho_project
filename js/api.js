/* ============================================================================
 * api.js — Klien API Ridho Project (pola gas-pro-api + gas-scale-turbo2)
 * - POST text/plain;charset=utf-8 ke GAS: TANPA preflight CORS.
 * - Batas waktu 45 detik; pengulangan otomatis HANYA untuk aksi BACA dan
 *   respons SERVER_BUSY. Aksi tulis tidak pernah diulang saat jaringan putus.
 * - Lapisan Data SWR: cache memori + sessionStorage, segar 30 detik,
 *   dedupe permintaan yang sedang berjalan, batcher per-tik untuk baca,
 *   epoch sesudah tulis (data lama tidak menimpa data baru).
 * - Mode demo: bila GAS_API_URL kosong, data contoh lokal dipakai dengan
 *   latensi buatan ±120 ms; tulis kontak hanya disimulasikan.
 * Bahasa komentar: Bahasa Indonesia.
 * ========================================================================== */
'use strict';

var CFG = (typeof window !== 'undefined' && window.CONFIG) || { GAS_API_URL: '', DEMO: true };

function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }

/* ---------------- Data contoh lokal (seed yang sama dengan backend) ---------------- */
var DEMO_DATA = {
  profil: {
    Nama: 'Ridho', Jabatan: 'Full-Stack Web Developer',
    Tagline: 'Membangun aplikasi web yang cepat, aman, dan mudah dipakai.',
    Deskripsi: 'Halo, saya Ridho — web developer yang berfokus pada aplikasi berbasis Google Apps Script, Google Sheets, dan frontend statis modern. Saya membangun sistem antrean, monitoring, dan otomasi untuk instansi, dengan perhatian khusus pada kecepatan dan keamanan.',
    Foto: '', Email: '', No_WA: '', Alamat: 'Palembang, Indonesia',
    Link_Sosial: '{"github":"","linkedin":"","instagram":""}', File_CV: ''
  },
  projects: [
    { ID: 'PRJ-01', Judul: 'SAPA — Sistem Antrean & Pendaftaran Terpadu', Kategori: 'Web App', Deskripsi: 'Antrean & pendaftaran digital 3 jalur (PTSP, persidangan, tamu pimpinan) untuk PTUN Palembang, lengkap dengan tiket QR, Display TV, dan notifikasi WhatsApp grup.', Teknologi: 'Google Apps Script, JavaScript, HTML, CSS, Fonnte', Gambar: '', Link_Demo: 'https://buku-tamu-six.vercel.app/', Link_Repo: '', Tanggal: '2026', Urutan: 1, Status: 'Aktif' },
    { ID: 'PRJ-02', Judul: 'MIS — Monitoring Implementasi SIPP', Kategori: 'Web App', Deskripsi: 'Monitoring pengiriman data perkara SIPP ke server pusat Pusdadiltun, dengan histori kirim data dan ringkasan status per pengiriman.', Teknologi: 'Google Apps Script, Google Sheets, JavaScript', Gambar: '', Link_Demo: '', Link_Repo: '', Tanggal: '2026', Urutan: 2, Status: 'Aktif' },
    { ID: 'PRJ-03', Judul: 'Aplikasi Berita Acara Sidang', Kategori: 'Web App', Deskripsi: 'Membantu menyusun Berita Acara Sidang pemeriksaan saksi: unggah rekaman, transkripsi otomatis, draf tanya-jawab terstruktur, editor koreksi sinkron audio, dan ekspor Word.', Teknologi: 'Python, Whisper, JavaScript, Supabase', Gambar: '', Link_Demo: '', Link_Repo: '', Tanggal: '2026', Urutan: 3, Status: 'Aktif' },
    { ID: 'PRJ-04', Judul: 'Ridho Project — Website Portofolio', Kategori: 'Website', Deskripsi: 'Website portofolio ini sendiri: frontend statis di GitHub Pages + REST API Google Apps Script, konten dikelola lewat Google Sheets, dengan cache 2 lapis agar navigasi antar menu instan.', Teknologi: 'Google Apps Script, GitHub Pages, JavaScript, CSS', Gambar: '', Link_Demo: '', Link_Repo: '', Tanggal: '2026', Urutan: 4, Status: 'Aktif' },
    { ID: 'PRJ-05', Judul: 'CBT Tryout Online', Kategori: 'Lainnya', Deskripsi: 'Rancangan aplikasi tryout online (bank soal, paket & jadwal ujian, timer server-side, autosave jawaban, scoring bertingkat, dan ranking peserta).', Teknologi: 'Supabase, JavaScript, PostgreSQL', Gambar: '', Link_Demo: '', Link_Repo: '', Tanggal: '2026', Urutan: 5, Status: 'Aktif' }
  ],
  skills: [
    { Nama_Skill: 'HTML & CSS', Kategori: 'Frontend', Level: 90, Ikon: '' },
    { Nama_Skill: 'JavaScript', Kategori: 'Frontend', Level: 88, Ikon: '' },
    { Nama_Skill: 'Tailwind CSS', Kategori: 'Frontend', Level: 85, Ikon: '' },
    { Nama_Skill: 'Google Apps Script', Kategori: 'Backend', Level: 92, Ikon: '' },
    { Nama_Skill: 'REST API', Kategori: 'Backend', Level: 86, Ikon: '' },
    { Nama_Skill: 'PHP & MySQL', Kategori: 'Backend', Level: 80, Ikon: '' },
    { Nama_Skill: 'Google Sheets', Kategori: 'Tools', Level: 90, Ikon: '' },
    { Nama_Skill: 'Git & GitHub', Kategori: 'Tools', Level: 84, Ikon: '' }
  ],
  pengalaman: [
    { Posisi: 'Web Developer', Instansi: 'PTUN Palembang', Periode: '2024 – Sekarang', Deskripsi: 'Membangun dan memelihara SAPA (sistem antrean & pendaftaran terpadu) serta MIS untuk monitoring pengiriman data SIPP ke Pusdadiltun.' },
    { Posisi: 'Pengelola Data & IT Support', Instansi: 'PTUN Palembang', Periode: '2023 – 2024', Deskripsi: 'Mengelola data perkara SIPP, menyiapkan laporan semester hakim & panitera, dan mendukung kebutuhan IT satuan kerja.' },
    { Posisi: 'Freelance Web Developer', Instansi: 'Ridho Project', Periode: '2022 – Sekarang', Deskripsi: 'Mengerjakan aplikasi web berbasis Google Apps Script dan frontend statis untuk kebutuhan otomasi dan personal branding klien.' }
  ]
};
function klonDemo_() { return JSON.parse(JSON.stringify(DEMO_DATA)); }

/* ---------------- Registry aksi baca (boleh diulang & digabung) ---------------- */
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('portfolio.boot');

/* ---------------- Klien API ---------------- */
var API = {
  token: '', lastMs: null, versiServer: null, putus: false,
  demo: function () { return !CFG.GAS_API_URL; },
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this;
    if (this.demo()) return this._demo(action, payload || {});
    var req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    return this._kirim(req, o, 0).then(function (res) {
      if (res.tokenBaru) self.token = res.tokenBaru;
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    });
  },
  /* Mode demo: latensi buatan kecil; tulis kontak hanya DISIMULASIKAN sukses. */
  _demo: function (action, payload) {
    return jeda(120).then(function () {
      if (action === 'portfolio.boot') return klonDemo_();
      if (action === 'batch') {
        return (payload.calls || []).map(function (c) {
          return { ok: true, data: c.action === 'portfolio.boot' ? klonDemo_() : null };
        });
      }
      if (action === 'kontak.kirim') {
        if (typeof console !== 'undefined') console.info('[Mode demo] Pesan kontak disimulasikan terkirim — tidak ada data yang disimpan ke server.', payload);
        return { tersimpan: true, demo: true };
      }
      if (action === 'notif.kuras') return { terkirim: 0, gagal: 0, demo: true };
      throw new ApiError('VALIDATION', 'Aksi tidak dikenal: ' + action);
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // simple request: TANPA preflight
      body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Anyone".'); } })
      .then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) {
          return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        }
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true; // TULIS tidak pernah diulang saat jaringan putus
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server.');
      });
  },
  /* Ping pemanasan no-cors, maks. 1x per 4 menit. Di mode demo tidak melakukan apa-apa. */
  hangatkan: function (lingkup) {
    if (this.demo()) return;
    try {
      var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0;
      if (Date.now() - t < 240000) return;
      sessionStorage.setItem(k, String(Date.now()));
      fetch(CFG.GAS_API_URL + '?w=' + encodeURIComponent(lingkup), { mode: 'no-cors' }).catch(function () {});
    } catch (e) {}
  }
};
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () {}); }, 600);

/* ---------------- Lapisan Data: SWR + dedupe + epoch + batcher ---------------- */
var KUNCI_SESI = 'swr_ridho_project';
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  /* BACA: kembalikan cache seketika; revalidasi di latar bila basi.
     Setelah TULIS: wajib ambil baru (entri ditandai tulis). */
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false);
  },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k]; // dedupe: permintaan identik menumpang
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d; // hasil latar dari sebelum TULIS: buang
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k] && typeof Router !== 'undefined') Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  /* Penggabung: semua baca pada tik yang sama -> 1 'batch' (maks. 10). */
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: true })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.ok) j.ok(r.data);
              else j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message, (r.error || {}).fields));
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  /* TULIS: semua cache ditandai wajib-ambil-baru; hasil _sesudah mengisi cache. */
  setelahTulis: function (minta, hasil) {
    this.epoch++; var self = this;
    Object.keys(this.c).forEach(function (k) { self.c[k].basi = true; self.c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) {
      var q = minta && minta[i];
      if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) };
    });
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem(KUNCI_SESI); } catch (e) {} },
  /* Ambil lebih dulu: saat idle (bawaan) atau segera (niat pengguna). */
  prefetch: function (daftar, segera) {
    var self = this, f = function () {
      daftar.forEach(function (x) {
        var k = self.kunci(x[0], x[1]);
        if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true);
      });
    };
    if (segera) f();
    else if (typeof requestIdleCallback !== 'undefined') requestIdleCallback(f, { timeout: 2500 });
    else setTimeout(f, 900);
  },
  /* F5 tidak mulai dari nol: entri terbaru disimpan di sessionStorage (per tab). */
  simpanSesi: debounce(function () {
    try {
      var o = {};
      Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30)
        .forEach(function (k) { o[k] = Data.c[k]; });
      sessionStorage.setItem(KUNCI_SESI, JSON.stringify(o));
    } catch (e) {}
  }, 1200),
  pulihkanSesi: function () {
    try {
      var o = JSON.parse(sessionStorage.getItem(KUNCI_SESI) || '{}');
      Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; });
    } catch (e) {}
  }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }  // baca
function T(a, p, o) { return API.panggil(a, p, o); } // tulis

/* Ekspor untuk uji Node (tidak berpengaruh di peramban). */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { API: API, Data: Data, DEMO_DATA: DEMO_DATA, ApiError: ApiError, hashData: hashData };
}

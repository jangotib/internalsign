/**
 * app.js — Instant Router Turbo2 + 8 Modul Lengkap InternalSign (Modern Neo-Bento)
 */
(function () {
  var HST = {}; // State filter/tab per halaman (reset saat logout)
  var Halaman = {};
  var _seq = 0;
  var _shellRendered = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function initials(nama) {
    var parts = String(nama || 'IS').trim().split(/\s+/);
    return ((parts[0] || '')[0] + (parts[1] ? parts[1][0] : (parts[0] || '')[1] || '')).toUpperCase();
  }

  function badgeHtml(status) {
    var cls = String(status || '').toLowerCase();
    return '<span class="badge ' + esc(cls) + '">' + esc(status) + '</span>';
  }

  function salinTeks(teks) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(teks).then(function () { Toast.tampil('Berhasil disalin ke clipboard.', 'ok'); })
        .catch(function () { prompt('Salin teks berikut (Ctrl+C):', teks); });
    } else {
      prompt('Salin teks berikut (Ctrl+C):', teks);
    }
  }

  // --- Modal Helper ---
  var Modal = {
    buka: function (judul, isiHtml) {
      var root = document.getElementById('modal-root');
      root.innerHTML = '<div class="modal-box"><div class="card-head"><div class="card-title">' + judul + '</div>' +
        '<button type="button" class="btn btn-outline btn-sm" data-modal-close>Tutup</button></div>' + isiHtml + '</div>';
      root.classList.add('open');
      root.setAttribute('aria-hidden', 'false');
    },
    tutup: function () {
      var root = document.getElementById('modal-root');
      root.classList.remove('open');
      root.setAttribute('aria-hidden', 'true');
      root.innerHTML = '';
    }
  };
  document.addEventListener('click', function (e) {
    if (e.target.matches('[data-modal-close]') || e.target.id === 'modal-root') Modal.tutup();
  });

  // --- Shell Neo-Bento (1:1 Referensi Visual) ---
  var Shell = {
    gambar: function () {
      var b = Sesi.boot || {};
      var u = Sesi.me || { nama: 'Pengguna', role: 'USER', email: '' };
      var menus = b.menu || [];
      var badge = b.badge || {};
      var demoTag = API.isDemo() ? '<span class="demo-pill">MODE DEMO</span>' : '';

      var railHtml = menus.map(function (m) {
        var bdg = (m.id === 'sign' && badge.sign > 0) ? '<span class="rail-badge">' + badge.sign + '</span>' : '';
        return '<a href="#/' + m.id + '" class="rail-item" data-nav="' + m.id + '" aria-label="' + esc(m.label) + '">' +
          ik(m.ikon) + bdg + '<span class="rail-tip">' + esc(m.label) + '</span></a>';
      }).join('');

      document.getElementById('app').innerHTML =
        '<div class="shell-wrap"><div class="shell">' +
          '<aside class="rail" aria-label="Navigasi Utama">' +
            '<div class="rail-nav">' + railHtml + '</div>' +
            '<button type="button" class="rail-item danger" id="btn-logout" title="Keluar" aria-label="Keluar">' +
              ik('logout') + '<span class="rail-tip">Keluar</span>' +
            '</button>' +
          '</aside>' +
          '<main class="workspace">' +
            '<header class="topbar">' +
              '<div class="brand-greet">Welcome to <strong>InternalSign</strong>' + demoTag + '</div>' +
              '<div class="topbar-right">' +
                '<form class="search-pill" id="global-search-form">' +
                  '<input type="text" id="global-search-input" placeholder="Cari nomor dokumen, judul, hash...">' +
                  '<button type="submit" class="search-btn" aria-label="Cari">' + ik('search') + '</button>' +
                '</form>' +
                '<button type="button" class="icon-circle" id="btn-refresh" title="Segarkan data terbaru">' + ik('refresh') + '</button>' +
                '<a href="#/sign" class="icon-circle" title="Antrean Pengesahan">' + ik('bell') + (badge.sign > 0 ? '<span class="dot"></span>' : '') + '</a>' +
                '<div class="user-chip">' +
                  '<div class="avatar">' + esc(initials(u.nama)) + '</div>' +
                  '<div class="user-meta"><div class="uname">' + esc(u.nama) + '</div><div class="urole">@' + esc(String(u.role || '').toLowerCase()) + '</div></div>' +
                '</div>' +
              '</div>' +
            '</header>' +
            '<div id="isi"></div>' +
          '</main>' +
        '</div></div>';

      _shellRendered = true;
      document.getElementById('btn-logout').addEventListener('click', function () {
        if (!API.isDemo()) T('auth.logout', {}, { diam: true }).catch(function () {});
        HST = {};
        _shellRendered = false;
        Sesi.hapus();
        Router.ke('login');
      });
      document.getElementById('btn-refresh').addEventListener('click', function () {
        Data.hapusSemua();
        Router.muatUlang();
        Toast.tampil('Menyegarkan data terbaru dari server...', 'info');
      });
      document.getElementById('global-search-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var q = document.getElementById('global-search-input').value.trim();
        HST.dashboard = Object.assign(HST.dashboard || {}, { q: q });
        Router.ke('dashboard');
      });
    },
    tandaiAktif: function (id) {
      document.querySelectorAll('.rail-item[data-nav]').forEach(function (a) {
        a.classList.toggle('aktif', a.getAttribute('data-nav') === id);
      });
    }
  };

  // --- Instant Router (Turbo2 §4.5: skeleton tertunda 90ms, seq guard, segarkanDiam) ---
  var Router = window.Router = {
    cur: null,
    curQ: {},
    parseHash: function () {
      var raw = (location.hash || '').replace(/^#\/?/, '');
      var pts = raw.split('?');
      var id = pts[0] || '';
      var q = {};
      if (pts[1]) {
        pts[1].split('&').forEach(function (kv) {
          var p = kv.split('=');
          if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
        });
      }
      return { id: id, q: q };
    },
    ke: function (id, q) {
      var qs = q ? '?' + Object.keys(q).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&') : '';
      var target = '#/' + id + qs;
      if (location.hash === target) this.tampilkan();
      else location.hash = target;
    },
    tampilkan: function (modeDiam) {
      var parsed = this.parseHash();
      var id = parsed.id;
      var q = parsed.q;

      // Dukung parameter ?verify=... pada URL publik (dari QR Code)
      var urlParams = new URLSearchParams(location.search);
      if (!id && (urlParams.get('page') === 'verify' || urlParams.get('verify'))) {
        id = 'verify';
      }

      var loggedIn = !!API.token && !!Sesi.me;
      if (!id) id = loggedIn ? 'dashboard' : 'login';

      // Halaman tanpa login: login & public verify
      if (!loggedIn && id !== 'login' && id !== 'verify') {
        id = 'login';
      }
      if (loggedIn && id === 'login') {
        id = 'dashboard';
      }

      this.cur = id;
      this.curQ = q;
      var def = Halaman[id] || Halaman.dashboard;
      var seq = ++_seq;
      Data.dipakai = {};

      if (id === 'login' || (id === 'verify' && !loggedIn)) {
        _shellRendered = false;
        var root = document.getElementById('app');
        def.render({ el: root, q: q, basi: function () { return seq !== _seq; }, publicMode: !loggedIn });
        return;
      }

      if (!_shellRendered) Shell.gambar();
      Shell.tandaiAktif(id);

      var isi = document.getElementById('isi');
      var skelTimer = null;
      if (!modeDiam) {
        skelTimer = setTimeout(function () {
          if (seq === _seq) {
            isi.innerHTML = '<div class="bento-3"><div class="skel" style="height:175px"></div><div class="skel" style="height:175px"></div><div class="skel" style="height:175px"></div></div><div class="skel" style="height:260px"></div>';
          }
        }, 90);
      }

      var temp = document.createElement('div');
      temp.className = 'isi-hal';
      var ctx = {
        el: temp,
        q: q,
        basi: function () { return seq !== _seq; },
        publicMode: false
      };

      Promise.resolve(def.render(ctx)).then(function () {
        if (skelTimer) clearTimeout(skelTimer);
        if (seq !== _seq) return;
        var scrollY = window.scrollY;
        isi.innerHTML = '';
        isi.classList.remove('memuat-ulang');
        isi.appendChild(temp);
        if (modeDiam) window.scrollTo(0, scrollY);
      }).catch(function (err) {
        if (skelTimer) clearTimeout(skelTimer);
        if (seq !== _seq) return;
        isi.classList.remove('memuat-ulang');
        isi.innerHTML = '<div class="card"><div class="card-title">Gagal Memuat Halaman</div><p class="muted" style="margin:8px 0 14px">' + esc(err.message || err) + '</p><button class="btn btn-primary" onclick="Router.muatUlang()">Coba Lagi</button></div>';
      });
    },
    muatUlang: function () {
      var isi = document.getElementById('isi');
      if (isi) isi.classList.add('memuat-ulang');
      this.tampilkan(true);
    },
    segarkanDiam: debounce(function () {
      if (Router.cur && Router.cur !== 'login' && Router.cur !== 'sign' && Router.cur !== 'upload') {
        Router.tampilkan(true);
      }
    }, 120)
  };

  // Prefetch saat kursor mendekat / touchstart / focusin (Turbo2 §4.4)
  var niatTerakhir = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]');
      if (!a) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0];
      var d = Halaman[id];
      if (!d || !d.muat || Date.now() - (niatTerakhir[id] || 0) < 30000) return;
      niatTerakhir[id] = Date.now();
      Data.prefetch(d.muat({}), true);
    }, { passive: true });
  });

  // =========================================================================
  // HALAMAN 1: PORTAL VERIFIKASI MANDIRI (PUBLIK TANPA LOGIN & INTERNAL)
  // =========================================================================
  Halaman.verify = {
    render: function (ctx) {
      var nav = ctx.publicMode
        ? '<nav class="public-nav"><div class="brand-greet"><strong>InternalSign</strong> <span class="badge admin" style="margin-left:6px">Verifikasi Publik SHA-256</span></div>' +
          '<a href="#/login" class="btn btn-outline btn-sm">Login Staf Internal</a></nav>'
        : '';

      var wrapStart = ctx.publicMode ? '<div class="public-wrap">' + nav + '<div class="public-main">' : '';
      var wrapEnd = ctx.publicMode ? '</div></div>' : '';

      ctx.el.innerHTML = wrapStart +
        '<div class="page-head"><h1 class="page-title">Portal Verifikasi Integritas PDF</h1>' +
        (API.isDemo() ? '<button type="button" class="btn btn-outline btn-sm" id="btn-test-demo-hash">Uji Hash Valid (Demo)</button>' : '') + '</div>' +
        '<div class="card">' +
          '<p class="muted" style="margin-bottom:16px">Unggah file PDF yang Anda terima. Browser akan menghitung sidik jari kriptografis <b>SHA-256 secara lokal</b> (file PDF Anda <b>tidak pernah diunggah</b> ke server) untuk membuktikan keaslian dokumen.</p>' +
          '<div class="dropzone" id="verify-drop">' +
            '<div class="dropzone-icon">' + ik('shield') + '</div>' +
            '<div class="fw-700" style="font-size:16px">Tarik & Lepas File PDF di Sini</div>' +
            '<div class="muted" style="font-size:12.5px">Perubahan 1 karakter atau 1 piksel saja akan langsung terdeteksi sebagai TIDAK VALID</div>' +
            '<input type="file" id="verify-file" accept="application/pdf" style="display:none">' +
            '<button type="button" class="btn btn-primary" id="btn-pick-verify">Pilih File PDF</button>' +
          '</div>' +
          '<div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap">' +
            '<input type="text" class="input mono" id="verify-hash-input" placeholder="Atau tempel 64-karakter Hash SHA-256 secara manual..." style="flex:1;min-width:240px">' +
            '<button type="button" class="btn btn-dark" id="btn-verify-manual">Verifikasi Hash</button>' +
          '</div>' +
        '</div>' +
        '<div id="verify-result"></div>' +
        wrapEnd;

      var drop = ctx.el.querySelector('#verify-drop');
      var fileInput = ctx.el.querySelector('#verify-file');
      var hashInput = ctx.el.querySelector('#verify-hash-input');
      var resBox = ctx.el.querySelector('#verify-result');

      function cekHash(hash) {
        resBox.innerHTML = '<div class="card"><div class="skel" style="height:20px;width:45%;margin-bottom:10px"></div><div class="skel" style="height:16px;width:85%"></div></div>';
        CryptoPDF.getClientIp().then(function (ip) {
          return API.panggil('verify.hash', { hash: hash, ip: ip, ua: navigator.userAgent });
        }).then(function (r) {
          if (r.valid) {
            var signers = (r.document.signers || []).map(function (s) {
              return '<li><b>' + esc(s.nama) + '</b> (' + esc(s.jabatan || '-') + ') — <span class="mono">' + esc(s.signedAt) + '</span></li>';
            }).join('');
            resBox.innerHTML = '<div class="verify-ok">' +
              '<div class="verify-ok-head">' + ik('check') + ' DOKUMEN ASLI & TERVERIFIKASI SAH (UTUH 100%)</div>' +
              '<div style="padding:20px;display:flex;flex-direction:column;gap:10px">' +
                '<div><b>Instansi:</b> ' + esc(r.companyName) + '</div>' +
                '<div><b>No. Dokumen:</b> <span class="mono fw-700">' + esc(r.document.noDokumen) + '</span> &nbsp;|&nbsp; <b>Kategori:</b> ' + esc(r.document.kategori) + '</div>' +
                '<div><b>Judul:</b> ' + esc(r.document.judul) + '</div>' +
                '<div><b>Tanggal Sah:</b> ' + esc(r.document.tanggalSah) + '</div>' +
                '<div><b>Penandatangan Resmi:</b><ul style="margin:6px 0 0 18px">' + signers + '</ul></div>' +
                '<div style="background:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;padding:10px"><div style="font-size:11px;color:#6B7280;font-weight:700">SHA-256 FINGERPRINT COCOK</div><div class="mono" style="word-break:break-all">' + esc(r.hash) + '</div></div>' +
              '</div></div>';
          } else {
            resBox.innerHTML = '<div class="verify-bad">' +
              '<div class="verify-bad-head">' + ik('shield') + ' DOKUMEN TIDAK VALID ATAU TELAH DIMODIFIKASI</div>' +
              '<div style="padding:20px">' +
                '<p style="margin-bottom:10px">' + esc(r.message) + '</p>' +
                '<div style="background:#FEF2F2;border:1px solid #FECACA;border-radius:10px;padding:10px"><div style="font-size:11px;color:#991B1B;font-weight:700">HASH FILE YANG DIPERIKSA</div><div class="mono" style="word-break:break-all">' + esc(r.hash) + '</div></div>' +
              '</div></div>';
          }
        }).catch(function (er) {
          resBox.innerHTML = '<div class="verify-bad"><div class="verify-bad-head">Gagal Memeriksa</div><div style="padding:16px">' + esc(er.message) + '</div></div>';
        });
      }

      function prosesFile(f) {
        if (!f) return;
        resBox.innerHTML = '<div class="card">Menghitung sidik jari SHA-256 lokal di browser untuk <b>' + esc(f.name) + '</b>...</div>';
        CryptoPDF.sha256File(f).then(function (h) {
          hashInput.value = h;
          cekHash(h);
        });
      }

      ctx.el.querySelector('#btn-pick-verify').addEventListener('click', function () { fileInput.click(); });
      fileInput.addEventListener('change', function () { prosesFile(this.files[0]); });
      drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('drag'); });
      drop.addEventListener('dragleave', function () { drop.classList.remove('drag'); });
      drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('drag'); prosesFile(e.dataTransfer.files[0]); });
      ctx.el.querySelector('#btn-verify-manual').addEventListener('click', function () {
        var h = hashInput.value.trim();
        if (h.length !== 64) { Toast.tampil('Masukkan tepat 64 karakter Hash SHA-256.', 'err'); return; }
        cekHash(h);
      });
      var demoBtn = ctx.el.querySelector('#btn-test-demo-hash');
      if (demoBtn) demoBtn.addEventListener('click', function () { hashInput.value = DEMO.SAMPLE_HASH_1; cekHash(DEMO.SAMPLE_HASH_1); });
    }
  };

  // =========================================================================
  // HALAMAN 2: LOGIN (1-CALL LOGIN + _SESUDAH TURBO2)
  // =========================================================================
  Halaman.login = {
    render: function (ctx) {
      API.hangatkan('login');
      ctx.el.innerHTML =
        '<div class="login-wrap">' +
          '<div class="login-left">' +
            '<div>' +
              '<span class="cat-pill yellow" style="margin-bottom:18px">SHA-256 Cryptographic Integrity</span>' +
              '<h1 style="font-family:var(--font-head);font-size:34px;font-weight:800;line-height:1.2;margin-bottom:14px">InternalSign</h1>' +
              '<p style="color:#D4D4D8;max-width:420px">Sistem Pengesahan Dokumen & Tanda Tangan Digital Internal Perusahaan dengan Verifikasi SHA-256 dan Audit Trail Forensik Otomatis.</p>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:12px;margin-top:32px">' +
              '<div style="display:flex;align-items:center;gap:10px"><span style="width:12px;height:12px;border-radius:50%;background:var(--yellow)"></span><span>Tanpa tanda tangan basah — cepat & teraudit</span></div>' +
              '<div style="display:flex;align-items:center;gap:10px"><span style="width:12px;height:12px;border-radius:50%;background:var(--lavender)"></span><span>Anti manipulasi pasca-pengesahan (Hash SHA-256)</span></div>' +
              '<div style="display:flex;align-items:center;gap:10px"><span style="width:12px;height:12px;border-radius:50%;background:var(--sky)"></span><span>Portal verifikasi publik mandiri tanpa login</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="login-right">' +
            '<div class="login-card">' +
              '<h2 style="font-family:var(--font-head);font-size:24px;font-weight:800;margin-bottom:6px">Masuk ke Workspace</h2>' +
              '<p class="muted" style="margin-bottom:20px">' + (API.isDemo() ? 'Mode Demo Aktif — langsung klik Masuk untuk mencoba.' : 'Gunakan akun perusahaan atau akses darurat Admin.') + '</p>' +
              '<form id="login-form">' +
                '<div class="field"><label>Email Perusahaan / Username Darurat</label><input class="input" id="lg-email" required value="' + (API.isDemo() ? 'finance@perusahaan.co.id' : '') + '" placeholder="nama@perusahaan.co.id"></div>' +
                '<div class="field"><label>Kata Sandi</label><input class="input" type="password" id="lg-pass" required value="' + (API.isDemo() ? 'demo1234' : '') + '" placeholder="Masukkan kata sandi"></div>' +
                '<div id="lg-err" class="field-err" style="margin-bottom:12px"></div>' +
                '<button type="submit" class="btn btn-primary btn-block" id="lg-btn">Masuk ke InternalSign</button>' +
              '</form>' +
              '<div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--divider);text-align:center">' +
                '<a href="#/verify" class="btn btn-outline btn-block">Buka Portal Verifikasi PDF (Tanpa Login)</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      ctx.el.querySelector('#login-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var btn = ctx.el.querySelector('#lg-btn');
        var errEl = ctx.el.querySelector('#lg-err');
        errEl.textContent = '';
        btn.disabled = true; btn.textContent = 'Memverifikasi...';

        // Turbo2 §4.3: Login + auth.boot + dash.data dalam 1 panggilan (_sesudah)!
        T('auth.login', {
          email: ctx.el.querySelector('#lg-email').value.trim(),
          password: ctx.el.querySelector('#lg-pass').value
        }, {
          lengkap: true,
          sesudah: [['auth.boot', {}], ['dash.data', { kategori: 'ALL', q: '' }]]
        }).then(function (res) {
          Sesi.simpan(res.data.token, res.data.me);
          var bootRes = res.sesudah && res.sesudah[0];
          if (bootRes && bootRes.ok) {
            Sesi.terapkanBoot(bootRes.data);
            // Prefetch menu utama saat idle
            Data.prefetch([['sign.queue', {}], ['archive.list', {}], ['audit.list', {}]]);
            Router.ke('dashboard');
          } else {
            return Q('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); Router.ke('dashboard'); });
          }
        }).catch(function (err) {
          btn.disabled = false; btn.textContent = 'Masuk ke InternalSign';
          errEl.textContent = err.message || 'Gagal masuk.';
        });
      });
    }
  };

  // =========================================================================
  // HALAMAN 3: MAIN DASHBOARD (1:1 MODERN NEO-BENTO REFERENSI)
  // =========================================================================
  Halaman.dashboard = {
    muat: function () {
      var st = HST.dashboard || { kategori: 'ALL', q: '' };
      return [['dash.data', { kategori: st.kategori || 'ALL', q: st.q || '' }]];
    },
    render: function (ctx) {
      var st = HST.dashboard = Object.assign({ kategori: 'ALL', q: '' }, HST.dashboard || {});
      return Q('dash.data', { kategori: st.kategori, q: st.q }).then(function (d) {
        if (ctx.basi()) return;
        var cats = ['ALL', 'Money Request', 'Cashbon', 'Close Cashbon', 'Reimburs', 'Formulir', 'Memo'];
        var pillsHtml = cats.map(function (c) {
          return '<button type="button" class="pill-tab ' + (st.kategori === c ? 'aktif' : '') + '" data-cat="' + c + '">' + (c === 'ALL' ? 'Semua Dokumen' : c) + '</button>';
        }).join('');

        var cardColors = ['c-yellow', 'c-lavender', 'c-sky'];
        var pillColors = ['dark', 'yellow', 'lavender'];
        var bentoHtml = (d.priority || []).length
          ? d.priority.map(function (doc, idx) {
              var pct = doc.totalApprover ? Math.round((doc.signedCount / doc.totalApprover) * 100) : 0;
              var avatars = (doc.alur || []).slice(0, 3).map(function (a, ai) {
                var cls = ['yel', 'lav', 'sky'][ai % 3];
                return '<div class="avatar sm ' + cls + '" title="' + esc(a.nama) + '">' + esc(initials(a.nama)) + '</div>';
              }).join('');
              var actionBtn = doc.status === 'MENUNGGU'
                ? '<a href="#/sign?doc=' + esc(doc.id) + '" class="btn btn-primary btn-sm">Tinjau & Sah</a>'
                : '<a href="#/archive" class="btn btn-primary btn-sm">Lihat Arsip</a>';

              return '<div class="bento-card ' + cardColors[idx % 3] + '">' +
                '<div class="bento-top">' +
                  '<span class="cat-pill ' + pillColors[idx % 3] + '">' + esc(doc.kategori) + '</span>' +
                  '<span>' + ik('bookmark') + '</span>' +
                '</div>' +
                '<div><div class="bento-title">' + esc(doc.judul) + '</div><div class="bento-sub">' + esc(doc.noDokumen) + (doc.needDate ? ' · Batas: ' + esc(doc.needDate) : '') + '</div></div>' +
                '<div class="prog-wrap">' +
                  '<div class="prog-label"><span>Progres Pengesahan</span><span>' + doc.signedCount + '/' + doc.totalApprover + ' Approver</span></div>' +
                  '<div class="prog-track"><div class="prog-fill" style="width:' + pct + '%"></div></div>' +
                '</div>' +
                '<div class="bento-foot">' +
                  '<div class="avatar-stack">' + avatars + '<span class="count-pill">' + doc.totalApprover + '</span></div>' +
                  actionBtn +
                '</div>' +
              '</div>';
            }).join('')
          : '<div class="card" style="grid-column:1/-1"><div class="empty-box"><div class="fw-700">Tidak ada dokumen pada filter ini.</div><a href="#/upload" class="btn btn-primary">+ Ajukan Dokumen Baru</a></div></div>';

        var rowsHtml = (d.queue || []).map(function (doc) {
          return '<tr>' +
            '<td><div class="fw-700">' + esc(doc.judul) + '</div><div class="mono muted">' + esc(doc.noDokumen) + ' · ' + esc(doc.kategori) + (doc.needDate ? ' · Need Date: ' + esc(doc.needDate) : '') + '</div></td>' +
            '<td><div style="display:flex;align-items:center;gap:8px"><div class="avatar sm sky">' + esc(initials(doc.requesterNama)) + '</div><span>' + esc(doc.requesterNama) + '</span></div></td>' +
            '<td>' + badgeHtml(doc.status) + '<div class="muted" style="font-size:11px;margin-top:3px">' + esc(String(doc.tanggalDibuat).slice(0, 16)) + '</div></td>' +
          '</tr>';
        }).join('') || '<tr><td colspan="3" class="muted" style="text-align:center;padding:24px">Belum ada aktivitas dokumen.</td></tr>';

        ctx.el.innerHTML =
          '<div class="page-head"><h1 class="page-title">Dokumen Pengesahan</h1><div class="pills">' + pillsHtml + '</div></div>' +
          '<section class="bento-3">' + bentoHtml + '</section>' +
          '<section class="split-65-35">' +
            '<div class="card">' +
              '<div class="card-head"><div class="card-title">Antrean & Aktivitas Terbaru</div><a href="#/archive" class="btn btn-ghost">Lihat semua</a></div>' +
              '<div class="table-wrap"><table class="tbl"><thead><tr><th>Dokumen</th><th>Pengaju</th><th>Status / Waktu</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
            '</div>' +
            '<div class="dark-card">' +
              '<div class="dark-cap">Verifikasi Kriptografi Instan</div>' +
              '<div><span class="cat-pill yellow">SHA-256 Protected</span></div>' +
              '<h3>Cek Keaslian PDF atau Ajukan Dokumen Baru</h3>' +
              '<div class="dark-stat"><span>Dokumen Sah Terkunci</span><strong class="mono" style="font-size:18px;color:var(--yellow)">' + (d.stats ? d.stats.sah : 0) + '</strong></div>' +
              '<div class="dark-stat"><span>Menunggu Pengesahan</span><strong class="mono" style="font-size:18px;color:var(--coral)">' + (d.stats ? d.stats.menunggu : 0) + '</strong></div>' +
              '<a href="#/upload" class="btn btn-primary btn-block">+ Ajukan Dokumen Baru</a>' +
              '<a href="#/verify" class="btn btn-outline btn-block" style="background:transparent;color:#fff;border-color:#52525B">Buka Portal Verifikasi SHA-256</a>' +
            '</div>' +
          '</section>';

        ctx.el.querySelectorAll('.pill-tab[data-cat]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            HST.dashboard.kategori = this.getAttribute('data-cat');
            Router.muatUlang();
          });
        });
      });
    }
  };

  // =========================================================================
  // HALAMAN 4: PENGAJUAN DOKUMEN (UPLOAD & ROUTING BERJENJANG)
  // =========================================================================
  Halaman.upload = {
    render: function (ctx) {
      var approvers = (Sesi.boot && Sesi.boot.approvers) || [];
      var selectedChain = approvers.length ? [approvers[0]] : [];
      var chosenFile = null, pdfBase64 = '', draftHash = '';

      ctx.el.innerHTML =
        '<div class="page-head"><h1 class="page-title">Pengajuan Dokumen & Alur Persetujuan</h1></div>' +
        '<form id="upload-form" class="split-60-40">' +
          '<div class="card">' +
            '<div class="card-title" style="margin-bottom:14px">1. Unggah Draf PDF & Metadata</div>' +
            '<div class="dropzone" id="up-drop" style="margin-bottom:14px">' +
              '<div class="dropzone-icon">' + ik('upload') + '</div>' +
              '<div class="fw-700" id="up-fname">Tarik file PDF draf (Maks. 10 MB) atau klik untuk memilih</div>' +
              '<div class="muted mono" id="up-fhash" style="font-size:11px"></div>' +
              '<input type="file" id="up-file" accept="application/pdf" style="display:none">' +
            '</div>' +
            '<div class="pdf-preview-mini" id="up-pdf-wrap">' +
              '<div class="pdf-toolbar"><span class="fw-700" style="font-size:12.5px">Pratinjau Dokumen PDF</span>' +
                '<div style="display:flex;align-items:center;gap:6px">' +
                  '<button type="button" class="btn btn-outline btn-sm" id="up-prev">‹ Prev</button>' +
                  '<span class="mono" id="up-pinfo">1 / 1</span>' +
                  '<button type="button" class="btn btn-outline btn-sm" id="up-next">Next ›</button>' +
                '</div></div>' +
              '<div class="pdf-canvas-wrap" style="max-width:100%"><canvas id="up-pdf-canvas"></canvas></div>' +
            '</div>' +
            '<div class="field"><label>Nomor Dokumen</label><input class="input" id="up-no" required placeholder="Contoh: INV-2026-1210"></div>' +
            '<div class="field"><label>Judul / Deskripsi Dokumen</label><input class="input" id="up-judul" required placeholder="Contoh: Invoice Vendor PT Sejahtera Q4"></div>' +
            '<div class="field"><label>Jenis Dokumen</label><select class="select" id="up-kat">' +
              '<option value="Money Request">Money Request</option><option value="Cashbon">Cashbon</option>' +
              '<option value="Close Cashbon">Close Cashbon</option><option value="Reimburs">Reimburs</option>' +
              '<option value="Formulir">Formulir</option><option value="Memo">Memo</option>' +
            '</select></div>' +
            '<div class="field"><label>Need Date (Tanggal Maksimal Selesai TTD)</label><input class="input" type="date" id="up-need-date" required></div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="card-title" style="margin-bottom:6px">2. Urutan Approver Berjenjang</div>' +
            '<p class="muted" style="margin-bottom:14px;font-size:12.5px">Dokumen akan mengalir otomatis sesuai urutan tahap berikut.</p>' +
            '<div id="chain-list" style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px"></div>' +
            '<div style="display:flex;gap:8px;margin-bottom:18px">' +
              '<select class="select" id="sel-add-ap" style="flex:1">' +
                approvers.map(function (a) { return '<option value="' + esc(a.email) + '">' + esc(a.nama) + ' (' + esc(a.jabatan || a.role) + ')</option>'; }).join('') +
              '</select>' +
              '<button type="button" class="btn btn-outline" id="btn-add-ap">+ Tambah</button>' +
            '</div>' +
            '<button type="submit" class="btn btn-primary btn-block" id="btn-submit-doc">Kirim untuk Pengesahan</button>' +
          '</div>' +
        '</form>';

      function renderChain() {
        var box = ctx.el.querySelector('#chain-list');
        if (!selectedChain.length) {
          box.innerHTML = '<div class="muted" style="padding:12px;border:1px dashed #CBD5E1;border-radius:10px;text-align:center">Belum ada approver dipilih.</div>';
          return;
        }
        box.innerHTML = selectedChain.map(function (ap, idx) {
          return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1.5px solid var(--ink);border-radius:12px;background:var(--lavender)">' +
            '<div><span class="cat-pill dark" style="margin-right:6px">Tahap ' + (idx + 1) + '</span><b>' + esc(ap.nama) + '</b><div style="font-size:11.5px">' + esc(ap.jabatan || ap.email) + '</div></div>' +
            '<button type="button" class="btn btn-outline btn-sm" data-rm-ap="' + idx + '">Hapus</button>' +
          '</div>';
        }).join('');
        box.querySelectorAll('[data-rm-ap]').forEach(function (b) {
          b.addEventListener('click', function () { selectedChain.splice(Number(this.getAttribute('data-rm-ap')), 1); renderChain(); });
        });
      }
      renderChain();

      var fileEl = ctx.el.querySelector('#up-file');
      ctx.el.querySelector('#up-drop').addEventListener('click', function () { fileEl.click(); });
      fileEl.addEventListener('change', function () {
        var f = this.files[0];
        if (!f) return;
        if (f.size > 10 * 1024 * 1024) { Toast.tampil('Ukuran PDF maksimal 10 MB.', 'err'); return; }
        chosenFile = f;
        ctx.el.querySelector('#up-fname').textContent = 'Terpilih: ' + f.name + ' (' + (f.size / 1024).toFixed(0) + ' KB)';
        Promise.all([CryptoPDF.fileToBase64(f), CryptoPDF.sha256File(f)]).then(function (r) {
          pdfBase64 = r[0]; draftHash = r[1];
          ctx.el.querySelector('#up-fhash').textContent = 'SHA-256 Draf: ' + draftHash.slice(0, 24) + '...';
          // Render pratinjau PDF asli di aplikasi
          var upWrap = ctx.el.querySelector('#up-pdf-wrap');
          var upCanvas = ctx.el.querySelector('#up-pdf-canvas');
          var upInfo = ctx.el.querySelector('#up-pinfo');
          var curP = 1, pdfObj = null;
          function showUpPage(n) {
            if (!pdfObj) return;
            curP = Math.max(1, Math.min(pdfObj.numPages, n));
            upInfo.textContent = curP + ' / ' + pdfObj.numPages;
            CryptoPDF.renderPdfPageToCanvas(pdfObj, curP, upCanvas, 600);
          }
          CryptoPDF.loadPdfDocument(pdfBase64).then(function (docObj) {
            if (!docObj) return;
            pdfObj = docObj;
            upWrap.classList.add('show');
            showUpPage(1);
            ctx.el.querySelector('#up-prev').onclick = function () { showUpPage(curP - 1); };
            ctx.el.querySelector('#up-next').onclick = function () { showUpPage(curP + 1); };
          });
        });
      });

      ctx.el.querySelector('#btn-add-ap').addEventListener('click', function () {
        var em = ctx.el.querySelector('#sel-add-ap').value;
        var found = approvers.find(function (a) { return a.email === em; });
        if (found && !selectedChain.some(function (x) { return x.email === em; })) {
          selectedChain.push(found);
          renderChain();
        }
      });

      ctx.el.querySelector('#upload-form').addEventListener('submit', function (e) {
        e.preventDefault();
        if (!selectedChain.length) { Toast.tampil('Pilih minimal 1 approver.', 'err'); return; }
        if (!pdfBase64 && !API.isDemo()) { Toast.tampil('Unggah file PDF draf terlebih dahulu.', 'err'); return; }
        var btn = ctx.el.querySelector('#btn-submit-doc');
        btn.disabled = true; btn.textContent = 'Mengunggah & Mencatat Audit...';

        CryptoPDF.getClientIp().then(function (ip) {
          return T('doc.create', {
            noDokumen: ctx.el.querySelector('#up-no').value.trim(),
            judul: ctx.el.querySelector('#up-judul').value.trim(),
            kategori: ctx.el.querySelector('#up-kat').value,
            needDate: ctx.el.querySelector('#up-need-date').value,
            approvers: selectedChain,
            fileName: chosenFile ? chosenFile.name : 'draft_demo.pdf',
            pdfBase64: pdfBase64 || 'JVBERi0xLjQK',
            draftHash: draftHash || '-',
            ip: ip, ua: navigator.userAgent
          }, {
            sesudah: [['dash.data', { kategori: 'ALL', q: '' }], ['sign.queue', {}]]
          });
        }).then(function () {
          Toast.tampil('Dokumen berhasil diajukan & notifikasi email diantrekan!', 'ok');
          Router.ke('dashboard');
        }).catch(function (err) {
          btn.disabled = false; btn.textContent = 'Kirim untuk Pengesahan';
          Toast.tampil(err.message || 'Gagal mengajukan dokumen.', 'err');
        });
      });
    }
  };

  // =========================================================================
  // HALAMAN 5: SIGN STUDIO v1.2 (TRANSPARAN + RESIZE + ALEX BRUSH + QR VERCEL)
  // =========================================================================
  Halaman.sign = {
    muat: function () { return [['sign.queue', {}]]; },
    render: function (ctx) {
      return Q('sign.queue', {}).then(function (qData) {
        if (ctx.basi()) return;
        var items = qData.items || [];
        if (!items.length) {
          ctx.el.innerHTML = '<div class="page-head"><h1 class="page-title">Ruang Pengesahan (Sign Studio)</h1></div>' +
            '<div class="card"><div class="empty-box"><div class="dropzone-icon">' + ik('check') + '</div><div class="fw-700" style="font-size:17px">Semua Beres! Tidak ada dokumen menunggu tanda tangan Anda.</div><a href="#/dashboard" class="btn btn-primary">Kembali ke Dashboard</a></div></div>';
          return;
        }
        var activeId = ctx.q.doc || items[0].id;
        var activeDoc = items.find(function (x) { return x.id === activeId; }) || items[0];
        var stampPos = { xPct: 0.56, yPct: 0.76, pageNum: 1, scale: 1.0, style: 'specimen', includeQr: true };
        var loadedPdfData = null;
        var pdfJsDoc = null;
        var qrPreviewDataUrl = '';

        var selectorHtml = items.map(function (it) {
          return '<option value="' + esc(it.id) + '" ' + (it.id === activeDoc.id ? 'selected' : '') + '>' + esc(it.noDokumen) + ' — ' + esc(it.judul) + '</option>';
        }).join('');

        ctx.el.innerHTML =
          '<div class="page-head"><h1 class="page-title">Ruang Pengesahan (Sign Studio)</h1>' +
            '<select class="select" id="sign-doc-select" style="width:auto;min-width:280px">' + selectorHtml + '</select></div>' +
          '<div class="split-70-30">' +
            '<div class="pdf-stage" id="pdf-stage">' +
              '<div class="pdf-toolbar">' +
                '<div class="fw-700" style="font-size:13px"><span class="mono">' + esc(activeDoc.noDokumen) + '</span> · Geser kotak TTD atau tarik sudut oranye untuk ubah ukuran</div>' +
                '<div style="display:flex;align-items:center;gap:6px">' +
                  '<button type="button" class="btn btn-outline btn-sm" id="sign-prev">‹ Hal Sebelumnya</button>' +
                  '<span class="mono fw-700" id="sign-pinfo">Memuat PDF...</span>' +
                  '<button type="button" class="btn btn-outline btn-sm" id="sign-next">Hal Berikutnya ›</button>' +
                '</div>' +
              '</div>' +
              '<div class="pdf-canvas-wrap" id="pdf-sheet">' +
                '<canvas id="sign-pdf-canvas" width="600" height="780"></canvas>' +
                '<div class="stamp-box" id="stamp-box" style="left:56%;top:76%">' +
                  '<div id="stamp-inner" style="display:flex;align-items:center;gap:8px"></div>' +
                  '<div class="stamp-resize-handle" id="stamp-resize" title="Tarik untuk mengubah ukuran TTD"></div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="card">' +
              '<div class="card-title" style="margin-bottom:12px">Panel Pengesahan</div>' +
              '<div style="margin-bottom:14px;font-size:12.5px">' +
                '<div><b>Status:</b> ' + badgeHtml(activeDoc.status) + '</div>' +
                '<div style="margin-top:6px"><b>Tahap:</b> ' + (activeDoc.signedCount + 1) + ' dari ' + activeDoc.totalApprover + '</div>' + (activeDoc.needDate ? '<div style="margin-top:6px"><b>Need Date:</b> <span class="mono fw-700" style="color:var(--coral)">' + esc(activeDoc.needDate) + '</span></div>' : '') +
              '</div>' +
              '<div class="field"><label>Gaya Tanda Tangan (Transparan)</label>' +
                '<select class="select" id="sign-style">' +
                  '<option value="specimen">Spesimen TTD + Info Penandatangan</option>' +
                  '<option value="alex_brush">Tulisan Nama Saja (Font Alex Brush)</option>' +
                '</select></div>' +
              '<div class="field"><label style="display:flex;align-items:center;gap:8px;cursor:pointer">' +
                '<input type="checkbox" id="sign-qr-toggle" checked style="width:16px;height:16px;accent-color:var(--coral)">' +
                '<span>Sertakan QR Verifikasi (internalsign.vercel.app)</span></label></div>' +
              '<div class="field"><label style="display:flex;justify-content:space-between"><span>Ukuran Tanda Tangan</span><span class="mono" id="sign-scale-val">100%</span></label>' +
                '<input type="range" id="sign-scale" min="50" max="180" value="100" style="width:100%;accent-color:var(--coral)"></div>' +
              '<div class="field"><label>Posisi Cepat</label><div style="display:flex;gap:6px">' +
                '<button type="button" class="btn btn-outline btn-sm" data-pos="bl" style="flex:1">Kiri Bawah</button>' +
                '<button type="button" class="btn btn-outline btn-sm" data-pos="br" style="flex:1">Kanan Bawah</button>' +
              '</div></div>' +
              '<div class="field"><label style="display:flex;align-items:center;gap:8px;cursor:pointer">' +
                '<input type="checkbox" id="sign-cert" checked style="width:16px;height:16px;accent-color:var(--coral)">' +
                '<span>Lampirkan Halaman Sertifikat e-Sign (A4)</span></label></div>' +
              '<div class="field"><label>Catatan Pengesahan (Opsional)</label><input class="input" id="sign-note" placeholder="Contoh: Disetujui sesuai anggaran"></div>' +
              '<div class="field"><label>Kata Sandi / PIN Konfirmasi</label><input class="input" type="password" id="sign-pin" value="' + (API.isDemo() ? 'demo1234' : '') + '" placeholder="Masukkan kata sandi akun Anda"></div>' +
              '<button type="button" class="btn btn-primary btn-block" id="btn-approve" style="margin-bottom:10px">Sahkan, Sertifikasi & Kunci SHA-256</button>' +
              '<button type="button" class="btn btn-danger btn-block" id="btn-reject">Tolak Dokumen</button>' +
            '</div>' +
          '</div>';

        var canvas = ctx.el.querySelector('#sign-pdf-canvas');
        var pInfo = ctx.el.querySelector('#sign-pinfo');
        var box = ctx.el.querySelector('#stamp-box');
        var inner = ctx.el.querySelector('#stamp-inner');
        var sheet = ctx.el.querySelector('#pdf-sheet');
        var scaleInput = ctx.el.querySelector('#sign-scale');
        var scaleValEl = ctx.el.querySelector('#sign-scale-val');

        function renderStampPreview() {
          box.classList.toggle('mode-alex', stampPos.style === 'alex_brush');
          box.style.transform = 'scale(' + stampPos.scale + ')';
          scaleValEl.textContent = Math.round(stampPos.scale * 100) + '%';

          var qrHtml = '';
          if (stampPos.includeQr) {
            qrHtml = qrPreviewDataUrl
              ? '<img class="stamp-qr-img" src="' + qrPreviewDataUrl + '" alt="QR">'
              : '<div class="stamp-qr">QR<br>VERIFY</div>';
          }

          if (stampPos.style === 'alex_brush') {
            inner.innerHTML = qrHtml + '<div class="stamp-alex-text">' + esc(Sesi.me.nama) + '</div>';
          } else {
            var sigImgHtml = (loadedPdfData && loadedPdfData.specimenBase64)
              ? '<img class="stamp-sig-img" src="data:image/png;base64,' + loadedPdfData.specimenBase64 + '" alt="TTD">'
              : '';
            inner.innerHTML = qrHtml +
              '<div style="font-size:10px;line-height:1.25">' +
                sigImgHtml +
                '<b>' + esc(Sesi.me.nama) + '</b>' +
                '<div style="color:#374151">' + esc(Sesi.me.jabatan || Sesi.me.role) + '</div>' +
              '</div>';
          }
        }

        renderStampPreview();

        // Generate QR preview transparan menuju https://internalsign.vercel.app/#/verify
        CryptoPDF.makeQrPngBase64(CryptoPDF.DEFAULT_VERIFY_URL, true).then(function (url) {
          if (url && !ctx.basi()) { qrPreviewDataUrl = url; renderStampPreview(); }
        });

        function renderSignPage(n) {
          if (!pdfJsDoc) return;
          stampPos.pageNum = Math.max(1, Math.min(pdfJsDoc.numPages, n));
          pInfo.textContent = 'Halaman ' + stampPos.pageNum + ' / ' + pdfJsDoc.numPages;
          CryptoPDF.renderPdfPageToCanvas(pdfJsDoc, stampPos.pageNum, canvas, 640);
        }

        Q('doc.getPdf', { id: activeDoc.id }).then(function (pdfData) {
          if (ctx.basi()) return;
          loadedPdfData = pdfData;
          renderStampPreview();
          if (pdfData.pdfBase64 && pdfData.pdfBase64.length > 50) {
            CryptoPDF.loadPdfDocument(pdfData.pdfBase64).then(function (docObj) {
              if (!docObj || ctx.basi()) return;
              pdfJsDoc = docObj;
              renderSignPage(docObj.numPages);
            }).catch(function () {
              pInfo.textContent = 'Pratinjau PDF tidak tersedia';
            });
          } else {
            pInfo.textContent = 'Dokumen Demo (Tanpa PDF)';
            var c2d = canvas.getContext('2d');
            c2d.fillStyle = '#FFFFFF'; c2d.fillRect(0, 0, canvas.width, canvas.height);
            c2d.fillStyle = '#1C1C1E'; c2d.font = 'bold 20px sans-serif';
            c2d.fillText(activeDoc.noDokumen + ' - ' + activeDoc.judul.slice(0, 36), 36, 70);
          }
        });

        ctx.el.querySelector('#sign-prev').addEventListener('click', function () { renderSignPage(stampPos.pageNum - 1); });
        ctx.el.querySelector('#sign-next').addEventListener('click', function () { renderSignPage(stampPos.pageNum + 1); });

        // Kontrol Gaya, QR, & Slider Ukuran
        ctx.el.querySelector('#sign-style').addEventListener('change', function () {
          stampPos.style = this.value;
          renderStampPreview();
        });
        ctx.el.querySelector('#sign-qr-toggle').addEventListener('change', function () {
          stampPos.includeQr = this.checked;
          renderStampPreview();
        });
        scaleInput.addEventListener('input', function () {
          stampPos.scale = Number(this.value) / 100;
          renderStampPreview();
        });

        // Drag posisi kotak TTD & Drag sudut untuk Resize
        var dragging = false, resizing = false, startX = 0, startScale = 1;
        var resizeHandle = ctx.el.querySelector('#stamp-resize');

        resizeHandle.addEventListener('pointerdown', function (e) {
          e.stopPropagation();
          resizing = true;
          startX = e.clientX;
          startScale = stampPos.scale;
          resizeHandle.setPointerCapture(e.pointerId);
        });
        resizeHandle.addEventListener('pointermove', function (e) {
          if (!resizing) return;
          e.stopPropagation();
          var dx = e.clientX - startX;
          stampPos.scale = Math.max(0.5, Math.min(1.8, startScale + dx / 180));
          scaleInput.value = String(Math.round(stampPos.scale * 100));
          renderStampPreview();
        });
        resizeHandle.addEventListener('pointerup', function () { resizing = false; });

        box.addEventListener('pointerdown', function (e) {
          if (e.target === resizeHandle) return;
          dragging = true;
          box.setPointerCapture(e.pointerId);
        });
        box.addEventListener('pointermove', function (e) {
          if (!dragging || resizing) return;
          var rect = sheet.getBoundingClientRect();
          var bw = box.offsetWidth * stampPos.scale;
          var bh = box.offsetHeight * stampPos.scale;
          var x = Math.max(6, Math.min(rect.width - bw - 6, e.clientX - rect.left - bw / 2));
          var y = Math.max(6, Math.min(rect.height - bh - 6, e.clientY - rect.top - bh / 2));
          stampPos.xPct = x / rect.width;
          stampPos.yPct = y / rect.height;
          box.style.left = (stampPos.xPct * 100) + '%';
          box.style.top = (stampPos.yPct * 100) + '%';
        });
        box.addEventListener('pointerup', function () { dragging = false; });

        ctx.el.querySelectorAll('[data-pos]').forEach(function (b) {
          b.addEventListener('click', function () {
            var isL = this.getAttribute('data-pos') === 'bl';
            stampPos.xPct = isL ? 0.06 : 0.56;
            stampPos.yPct = 0.76;
            box.style.left = (stampPos.xPct * 100) + '%';
            box.style.top = (stampPos.yPct * 100) + '%';
          });
        });

        ctx.el.querySelector('#sign-doc-select').addEventListener('change', function () {
          Router.ke('sign', { doc: this.value });
        });

        ctx.el.querySelector('#btn-approve').addEventListener('click', function () {
          var pin = ctx.el.querySelector('#sign-pin').value;
          if (!pin) { Toast.tampil('Masukkan kata sandi/PIN konfirmasi terlebih dahulu.', 'err'); return; }
          var btn = this;
          btn.disabled = true; btn.textContent = 'Menyematkan TTD, Sertifikat & SHA-256...';

          var pdfPromise = loadedPdfData ? Promise.resolve(loadedPdfData) : Q('doc.getPdf', { id: activeDoc.id });
          Promise.all([pdfPromise, CryptoPDF.getClientIp()]).then(function (r) {
            var pdfData = r[0], ip = r[1];
            var note = ctx.el.querySelector('#sign-note').value.trim();
            var attachCert = ctx.el.querySelector('#sign-cert').checked;
            var companyName = (Sesi.boot && Sesi.boot.branding && Sesi.boot.branding.companyName) || 'PT InternalSign Korporat Indonesia';

            return CryptoPDF.stampAndHashPdf({
              pdfBase64: pdfData.pdfBase64,
              specimenBase64: pdfData.specimenBase64,
              docId: activeDoc.id,
              docNo: activeDoc.noDokumen,
              docTitle: activeDoc.judul,
              docCategory: activeDoc.kategori,
              companyName: companyName,
              signerName: Sesi.me.nama,
              signerEmail: Sesi.me.email,
              signerTitle: Sesi.me.jabatan || Sesi.me.role,
              ip: ip,
              ua: navigator.userAgent,
              note: note,
              pageNum: stampPos.pageNum,
              xPct: stampPos.xPct,
              yPct: stampPos.yPct,
              scale: stampPos.scale,
              signStyle: stampPos.style,
              includeQr: stampPos.includeQr,
              attachCertificate: attachCert
            }).then(function (stamped) {
              return T('doc.sign', {
                id: activeDoc.id,
                pin: pin,
                catatan: (note ? note + ' | ' : '') + 'Cert: ' + stamped.certId,
                signedPdfBase64: stamped.signedPdfBase64,
                hashSha256: stamped.hashSha256,
                ip: ip,
                ua: navigator.userAgent
              }, {
                sesudah: [['dash.data', { kategori: 'ALL', q: '' }], ['sign.queue', {}], ['archive.list', {}]]
              });
            });
          }).then(function (res) {
            Toast.tampil('Dokumen SAH & bersertifikat! SHA-256: ' + String(res.hashFinal).slice(0, 14) + '...', 'ok');
            Router.ke('archive');
          }).catch(function (err) {
            btn.disabled = false; btn.textContent = 'Sahkan, Sertifikasi & Kunci SHA-256';
            Toast.tampil(err.message || 'Gagal mengesahkan dokumen.', 'err');
          });
        });

        ctx.el.querySelector('#btn-reject').addEventListener('click', function () {
          Modal.buka('Tolak Dokumen ' + esc(activeDoc.noDokumen),
            '<form id="rej-form"><div class="field"><label>Alasan Penolakan (Wajib)</label><textarea class="textarea" id="rej-reason" required placeholder="Jelaskan revisi yang dibutuhkan..."></textarea></div>' +
            '<button type="submit" class="btn btn-danger btn-block">Konfirmasi Penolakan</button></form>');
          document.getElementById('rej-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var reason = document.getElementById('rej-reason').value.trim();
            CryptoPDF.getClientIp().then(function (ip) {
              return T('doc.reject', { id: activeDoc.id, catatan: reason, ip: ip, ua: navigator.userAgent }, {
                sesudah: [['dash.data', { kategori: 'ALL', q: '' }], ['sign.queue', {}]]
              });
            }).then(function () {
              Modal.tutup();
              Toast.tampil('Dokumen ditolak & pengaju diberitahu.', 'warn');
              Router.ke('dashboard');
            }).catch(function (er) { Toast.tampil(er.message, 'err'); });
          });
        });
      });
    }
  };

  // =========================================================================
  // HALAMAN 6: ARSIP DOKUMEN & LAPORAN ANALITIK (GRAFIK SVG + EXCEL/PDF)
  // =========================================================================
  Halaman.archive = {
    muat: function () { return [['archive.list', {}]]; },
    render: function (ctx) {
      return Q('archive.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var an = d.analytics || { monthly: [], byCategory: {}, kpi: {} };
        var items = d.items || [];
        var st = HST.archive = Object.assign({ status: 'ALL', kat: 'ALL', q: '' }, HST.archive || {});

        function filterItems() {
          return items.filter(function (x) {
            if (st.status !== 'ALL' && x.status !== st.status) return false;
            if (st.kat !== 'ALL' && x.kategori !== st.kat) return false;
            if (st.q && (x.noDokumen + ' ' + x.judul + ' ' + x.hashFinal).toLowerCase().indexOf(st.q.toLowerCase()) === -1) return false;
            return true;
          });
        }

        ctx.el.innerHTML =
          '<div class="page-head"><h1 class="page-title">Laporan Analitik & Arsip Dokumen</h1>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
              '<button type="button" class="btn btn-outline" id="btn-exp-xls">' + ik('download') + ' Ekspor Excel (.csv)</button>' +
              '<button type="button" class="btn btn-primary" id="btn-exp-pdf">' + ik('file') + ' Cetak Laporan PDF</button>' +
            '</div></div>' +
          '<section class="bento-3">' +
            '<div class="bento-card c-yellow"><div class="muted fw-700">TOTAL DOKUMEN SAH</div><div style="font-size:32px;font-weight:800;font-family:var(--font-head)">' + (an.kpi.sah || 0) + '</div><div class="muted">Dari total ' + (an.kpi.total || 0) + ' pengajuan</div></div>' +
            '<div class="bento-card c-lavender"><div class="muted fw-700">RATA-RATA SLA PERSETUJUAN</div><div style="font-size:32px;font-weight:800;font-family:var(--font-head)">' + (an.kpi.avgSlaHours || 0) + ' Jam</div><div class="muted">Sejak draf diunggah hingga sah</div></div>' +
            '<div class="bento-card c-sky"><div class="muted fw-700">TINGKAT PENOLAKAN</div><div style="font-size:32px;font-weight:800;font-family:var(--font-head)">' + (an.kpi.rejectRate || 0) + '%</div><div class="muted">Dokumen dikembalikan untuk revisi</div></div>' +
          '</section>' +
          '<section class="split-60-40">' +
            '<div class="card"><div class="card-title" style="margin-bottom:12px">Tren Pengesahan Bulanan</div>' + Charts.renderMonthlyBar(an.monthly) + '</div>' +
            '<div class="card"><div class="card-title" style="margin-bottom:12px">Distribusi Kategori</div>' + Charts.renderCategoryDonut(an.byCategory) + '</div>' +
          '</section>' +
          '<div class="card">' +
            '<div class="card-head">' +
              '<div class="card-title">Tabel Arsip Dokumen</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
                '<input class="input" id="arc-q" value="' + esc(st.q) + '" placeholder="Filter nomor / judul / hash..." style="width:210px;height:36px">' +
                '<select class="select" id="arc-kat" style="width:auto;height:36px"><option value="ALL">Semua Jenis</option><option value="Money Request">Money Request</option><option value="Cashbon">Cashbon</option><option value="Close Cashbon">Close Cashbon</option><option value="Reimburs">Reimburs</option><option value="Formulir">Formulir</option><option value="Memo">Memo</option></select>' +
                '<select class="select" id="arc-st" style="width:auto;height:36px"><option value="ALL">Semua Status</option><option value="SAH">SAH</option><option value="MENUNGGU">MENUNGGU</option><option value="DITOLAK">DITOLAK</option></select>' +
              '</div>' +
            '</div>' +
            '<div class="table-wrap"><table class="tbl"><thead><tr><th>No. Dokumen</th><th>Judul & Kategori</th><th>Status</th><th>SHA-256 Final</th><th>Aksi</th></tr></thead><tbody id="arc-tbody"></tbody></table></div>' +
          '</div>';

        ctx.el.querySelector('#arc-kat').value = st.kat;
        ctx.el.querySelector('#arc-st').value = st.status;

        function renderRows() {
          var list = filterItems();
          ctx.el.querySelector('#arc-tbody').innerHTML = list.map(function (x) {
            var hBtn = x.hashFinal
              ? '<button type="button" class="btn btn-outline btn-sm" data-copy-hash="' + esc(x.hashFinal) + '">' + ik('copy') + ' ' + esc(x.hashFinal.slice(0, 10)) + '...</button>'
              : '<span class="muted">-</span>';
            return '<tr><td class="mono fw-700">' + esc(x.noDokumen) + '</td>' +
              '<td><div class="fw-700">' + esc(x.judul) + '</div><div class="muted" style="font-size:11.5px">' + esc(x.kategori) + ' · ' + esc(x.requesterNama) + (x.needDate ? ' · Need Date: ' + esc(x.needDate) : '') + '</div></td>' +
              '<td>' + badgeHtml(x.status) + '</td><td>' + hBtn + '</td>' +
              '<td><div style="display:flex;gap:6px;flex-wrap:wrap">' +
              '<button type="button" class="btn btn-primary btn-sm" data-dl-pdf="' + esc(x.id) + '" data-dl-no="' + esc(x.noDokumen) + '">' + ik('download') + ' PDF</button>' +
              '<a href="#/audit?doc=' + esc(x.id) + '" class="btn btn-outline btn-sm">Audit</a></div></td></tr>';
          }).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">Tidak ada dokumen yang cocok dengan filter.</td></tr>';
          ctx.el.querySelectorAll('[data-copy-hash]').forEach(function (b) {
            b.addEventListener('click', function () { salinTeks(this.getAttribute('data-copy-hash')); });
          });
          ctx.el.querySelectorAll('[data-dl-pdf]').forEach(function (b) {
            b.addEventListener('click', function () {
              var id = this.getAttribute('data-dl-pdf');
              var no = this.getAttribute('data-dl-no') || id;
              var btn = this;
              btn.disabled = true;
              Q('doc.getPdf', { id: id }).then(function (res) {
                btn.disabled = false;
                if (!res.pdfBase64 || res.pdfBase64.length < 50) {
                  Toast.tampil('File PDF belum tersedia untuk dokumen ini.', 'warn'); return;
                }
                CryptoPDF.downloadPdfBase64(res.pdfBase64, 'InternalSign_' + no + '.pdf');
                Toast.tampil('PDF berhasil diunduh.', 'ok');
              }).catch(function (er) { btn.disabled = false; Toast.tampil(er.message, 'err'); });
            });
          });
        }
        renderRows();

        ctx.el.querySelector('#arc-q').addEventListener('input', function () { st.q = this.value; renderRows(); });
        ctx.el.querySelector('#arc-kat').addEventListener('change', function () { st.kat = this.value; renderRows(); });
        ctx.el.querySelector('#arc-st').addEventListener('change', function () { st.status = this.value; renderRows(); });

        ctx.el.querySelector('#btn-exp-xls').addEventListener('click', function () {
          var rows = filterItems().map(function (x) {
            return [x.id, x.noDokumen, x.judul, x.kategori, x.requesterNama, x.status, x.needDate || '-', x.tanggalDibuat, x.tanggalSah, x.hashFinal];
          });
          CryptoPDF.exportExcelCsv('Arsip_InternalSign_' + new Date().toISOString().slice(0, 10),
            ['ID', 'No Dokumen', 'Judul', 'Jenis Dokumen', 'Pengaju', 'Status', 'Need Date', 'Tanggal Dibuat', 'Tanggal Sah', 'Hash SHA-256'], rows);
          Toast.tampil('File Excel (.csv) berhasil diunduh.', 'ok');
        });

        ctx.el.querySelector('#btn-exp-pdf').addEventListener('click', function () {
          window.print();
        });
      });
    }
  };

  // =========================================================================
  // HALAMAN 7: FORENSIC AUDIT TRAIL & CETAK SERTIFIKAT AUDIT PDF
  // =========================================================================
  Halaman.audit = {
    muat: function (q) { return [['audit.list', { idDokumen: (q && q.doc) || '' }]]; },
    render: function (ctx) {
      var filterDoc = ctx.q.doc || '';
      return Q('audit.list', { idDokumen: filterDoc }).then(function (d) {
        if (ctx.basi()) return;
        var logs = d.items || [];
        var rowsHtml = logs.map(function (l) {
          return '<tr><td class="mono">' + esc(l.Timestamp_WIB) + '</td><td>' + badgeHtml(l.Aksi) + '</td>' +
            '<td><div class="fw-700">' + esc(l.Aktor_Email) + '</div><div class="mono muted">' + esc(l.ID_Dokumen) + '</div></td>' +
            '<td class="mono">' + esc(l.IP_Address) + '<div class="muted" style="font-size:10.5px;max-width:180px" class="truncate">' + esc(String(l.Info_Perangkat).slice(0, 38)) + '</div></td>' +
            '<td>' + esc(l.Catatan) + '</td></tr>';
        }).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">Belum ada catatan audit.</td></tr>';

        ctx.el.innerHTML =
          '<div class="page-head"><h1 class="page-title">Forensic Audit Trail' + (filterDoc ? ' (' + esc(filterDoc) + ')' : '') + '</h1>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
              (filterDoc ? '<a href="#/audit" class="btn btn-outline">Tampilkan Semua</a>' : '') +
              '<button type="button" class="btn btn-outline" id="btn-audit-xls">' + ik('download') + ' Ekspor Excel</button>' +
              '<button type="button" class="btn btn-primary" id="btn-audit-pdf">' + ik('file') + ' Cetak Sertifikat Audit PDF</button>' +
            '</div></div>' +
          '<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>Timestamp (WIB)</th><th>Aksi</th><th>Aktor & Dokumen</th><th>IP & Perangkat</th><th>Catatan</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div></div>';

        ctx.el.querySelector('#btn-audit-xls').addEventListener('click', function () {
          CryptoPDF.exportExcelCsv('Audit_Trail_InternalSign',
            ['Log ID', 'ID Dokumen', 'Aksi', 'Aktor', 'Timestamp WIB', 'IP Address', 'Perangkat', 'Hash Snapshot', 'Catatan'],
            logs.map(function (l) { return [l.Log_ID, l.ID_Dokumen, l.Aksi, l.Aktor_Email, l.Timestamp_WIB, l.IP_Address, l.Info_Perangkat, l.Hash_Snapshot, l.Catatan]; }));
        });
        ctx.el.querySelector('#btn-audit-pdf').addEventListener('click', function () {
          CryptoPDF.printAuditCertificate(d.companyName || 'InternalSign', filterDoc ? { noDokumen: filterDoc, judul: 'Audit Log Dokumen', kategori: '-', status: 'TERCATAT', hashFinal: logs[0] ? logs[0].Hash_Snapshot : '-' } : null, logs);
        });
      });
    }
  };

  // =========================================================================
  // HALAMAN 8: MANAJEMEN USER, SPESIMEN TTD, PENGATURAN & MIGRASI DATABASE
  // =========================================================================
  Halaman.users = {
    muat: function () { return [['user.list', {}]]; },
    render: function (ctx) {
      return Q('user.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var users = d.items || [];
        var set = d.settings || {};

        var rowsHtml = users.map(function (u) {
          return '<tr>' +
            '<td><div style="display:flex;align-items:center;gap:10px"><div class="avatar sm">' + esc(initials(u.nama)) + '</div><div><div class="fw-700">' + esc(u.nama) + '</div><div class="muted" style="font-size:11.5px">' + esc(u.email) + '</div></div></div></td>' +
            '<td>' + esc(u.jabatan || '-') + '</td>' +
            '<td>' + badgeHtml(u.role) + '</td>' +
            '<td>' + (u.hasSpecimen ? '<span class="badge sah">Tersedia</span>' : '<span class="badge menunggu">Belum ada</span>') + '</td>' +
            '<td>' + (u.aktif ? '<span class="badge sah">Aktif</span>' : '<span class="badge ditolak">Nonaktif</span>') + '</td>' +
            '<td><button type="button" class="btn btn-outline btn-sm" data-edit-user="' + esc(u.id) + '">Ubah / TTD</button></td>' +
          '</tr>';
        }).join('');

        ctx.el.innerHTML =
          '<div class="page-head"><h1 class="page-title">Manajemen User, Pengaturan & Migrasi</h1>' +
            '<button type="button" class="btn btn-primary" id="btn-add-user">+ Tambah Pengguna</button></div>' +
          '<section class="bento-3">' +
            '<div class="bento-card c-yellow"><div class="muted fw-700">TOTAL PENGGUNA</div><div style="font-size:30px;font-weight:800">' + users.length + '</div></div>' +
            '<div class="bento-card c-lavender"><div class="muted fw-700">APPROVER AKTIF</div><div style="font-size:30px;font-weight:800">' + users.filter(function (x) { return x.role !== 'REQUESTER' && x.aktif; }).length + '</div></div>' +
            '<div class="bento-card c-sky"><div class="muted fw-700">SPESIMEN TTD TERDAFTAR</div><div style="font-size:30px;font-weight:800">' + users.filter(function (x) { return x.hasSpecimen; }).length + '</div></div>' +
          '</section>' +
          '<div class="card"><div class="card-title" style="margin-bottom:14px">Daftar Pengguna & Hak Akses (RBAC)</div>' +
            '<div class="table-wrap"><table class="tbl"><thead><tr><th>Pengguna</th><th>Jabatan</th><th>Role</th><th>Spesimen TTD</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div></div>' +
          '<section class="split-60-40">' +
            '<div class="card"><div class="card-title" style="margin-bottom:12px">Pengaturan Sistem (Script Properties)</div>' +
              '<form id="set-form">' +
                '<div class="field"><label>Nama Perusahaan (Sertifikat Audit)</label><input class="input" id="set-co" value="' + esc(set.COMPANY_NAME || '') + '"></div>' +
                '<div class="field"><label>URL Frontend Aplikasi (Tautan Email & QR)</label><input class="input" id="set-url" value="' + esc(set.APP_BASE_URL || '') + '" placeholder="https://username.github.io/internalsign/"></div>' +
                '<button type="submit" class="btn btn-dark">Simpan Pengaturan</button>' +
              '</form></div>' +
            '<div class="card"><div class="card-title" style="margin-bottom:6px">Migrasi Database (Spreadsheet Lama)</div>' +
              '<p class="muted" style="font-size:12px;margin-bottom:12px">Upgrade aman tanpa menyentuh spreadsheet lama. Selalu jalankan <b>Pindai (Dry-Run)</b> terlebih dahulu.</p>' +
              '<div class="field"><label>ID atau URL Spreadsheet Lama</label><input class="input mono" id="mig-src" placeholder="https://docs.google.com/spreadsheets/d/..."></div>' +
              '<div style="display:flex;gap:8px">' +
                '<button type="button" class="btn btn-outline" id="btn-mig-dry" style="flex:1">1. Pindai (Dry-Run)</button>' +
                '<button type="button" class="btn btn-primary" id="btn-mig-run" style="flex:1">2. Eksekusi Impor</button>' +
              '</div><div id="mig-out" style="margin-top:12px"></div></div>' +
          '</section>';

        function openUserModal(existing) {
          var u = existing || { id: '', nama: '', email: '', jabatan: '', role: 'REQUESTER', aktif: true };
          Modal.buka(u.id ? 'Ubah Pengguna & Spesimen TTD' : 'Tambah Pengguna Baru',
            '<form id="u-form">' +
              '<div class="field"><label>Nama Lengkap</label><input class="input" id="u-nama" required value="' + esc(u.nama) + '"></div>' +
              '<div class="field"><label>Email Perusahaan</label><input class="input" type="email" id="u-email" required value="' + esc(u.email) + '"></div>' +
              '<div class="field"><label>Jabatan Resmi</label><input class="input" id="u-jab" value="' + esc(u.jabatan) + '"></div>' +
              '<div class="field"><label>Role (RBAC)</label><select class="select" id="u-role">' +
                '<option value="ADMIN" ' + (u.role === 'ADMIN' ? 'selected' : '') + '>ADMIN</option>' +
                '<option value="APPROVER" ' + (u.role === 'APPROVER' ? 'selected' : '') + '>APPROVER</option>' +
                '<option value="REQUESTER" ' + (u.role === 'REQUESTER' ? 'selected' : '') + '>REQUESTER</option>' +
              '</select></div>' +
              '<div class="field"><label>Kata Sandi ' + (u.id ? '(Kosongkan jika tidak diubah)' : '(Wajib min. 6 karakter)') + '</label><input class="input" type="password" id="u-pass" ' + (u.id ? '' : 'required') + '></div>' +
              '<div class="field"><label>Gambar Spesimen Tanda Tangan (Coret langsung di bawah)</label>' +
                '<canvas class="sig-canvas" id="sig-pad" width="460" height="140"></canvas>' +
                '<button type="button" class="btn btn-outline btn-sm" id="btn-clear-sig" style="margin-top:6px;align-self:flex-start">Bersihkan Coretan</button></div>' +
              '<button type="submit" class="btn btn-primary btn-block">Simpan Pengguna</button>' +
            '</form>');

          var canvas = document.getElementById('sig-pad');
          var c2d = canvas.getContext('2d');
          c2d.strokeStyle = '#1C1C1E'; c2d.lineWidth = 2.4; c2d.lineCap = 'round';
          var drawing = false, hasDrawn = false;
          function pt(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) }; }
          canvas.addEventListener('pointerdown', function (e) { drawing = true; hasDrawn = true; var p = pt(e); c2d.beginPath(); c2d.moveTo(p.x, p.y); });
          canvas.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pt(e); c2d.lineTo(p.x, p.y); c2d.stroke(); });
          canvas.addEventListener('pointerup', function () { drawing = false; });
          document.getElementById('btn-clear-sig').addEventListener('click', function () { c2d.clearRect(0, 0, canvas.width, canvas.height); hasDrawn = false; });

          document.getElementById('u-form').addEventListener('submit', function (e) {
            e.preventDefault();
            T('user.save', {
              id: u.id,
              nama: document.getElementById('u-nama').value.trim(),
              email: document.getElementById('u-email').value.trim(),
              jabatan: document.getElementById('u-jab').value.trim(),
              role: document.getElementById('u-role').value,
              password: document.getElementById('u-pass').value,
              specimenBase64: hasDrawn ? canvas.toDataURL('image/png') : ''
            }, { sesudah: [['user.list', {}]] }).then(function () {
              Modal.tutup(); Toast.tampil('Data pengguna berhasil disimpan.', 'ok'); Router.muatUlang();
            }).catch(function (er) { Toast.tampil(er.message, 'err'); });
          });
        }

        ctx.el.querySelector('#btn-add-user').addEventListener('click', function () { openUserModal(null); });
        ctx.el.querySelectorAll('[data-edit-user]').forEach(function (b) {
          b.addEventListener('click', function () {
            var found = users.find(function (x) { return x.id === this.getAttribute('data-edit-user'); }.bind(this));
            openUserModal(found);
          });
        });

        ctx.el.querySelector('#set-form').addEventListener('submit', function (e) {
          e.preventDefault();
          T('admin.simpanPengaturan', {
            COMPANY_NAME: ctx.el.querySelector('#set-co').value.trim(),
            APP_BASE_URL: ctx.el.querySelector('#set-url').value.trim()
          }).then(function () { Toast.tampil('Pengaturan disimpan ke Script Properties.', 'ok'); })
            .catch(function (er) { Toast.tampil(er.message, 'err'); });
        });

        function jalankanMig(dry) {
          var src = ctx.el.querySelector('#mig-src').value.trim();
          if (!src) { Toast.tampil('Masukkan ID/URL Spreadsheet lama.', 'err'); return; }
          var out = ctx.el.querySelector('#mig-out');
          out.innerHTML = '<div class="muted">Memproses...</div>';
          T('admin.migrasi', { sourceId: src, dryRun: dry }).then(function (r) {
            out.innerHTML = '<div style="background:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;padding:10px;font-size:12px">' +
              '<div class="fw-700" style="margin-bottom:6px">' + (r.dryRun ? 'Hasil Pindai (Dry-Run — Belum Menulis)' : 'Migrasi Selesai!') + '</div>' +
              (r.ringkasan || []).map(function (x) {
                return '<div>• <b>' + esc(x.target) + '</b>: +' + x.inserted + ' baru, ' + x.updated + ' diperbarui, ' + x.skipped + ' dilewati</div>';
              }).join('') + '</div>';
          }).catch(function (er) { out.innerHTML = '<div class="field-err">' + esc(er.message) + '</div>'; });
        }
        ctx.el.querySelector('#btn-mig-dry').addEventListener('click', function () { jalankanMig(true); });
        ctx.el.querySelector('#btn-mig-run').addEventListener('click', function () {
          if (confirm('Jalankan sinkronisasi data nyata dari spreadsheet lama ke database aktif?')) jalankanMig(false);
        });
      });
    }
  };

  // --- Bootstrap Aplikasi (Turbo2 §4.3: F5 = 0 menunggu) ---
  window.addEventListener('hashchange', function () { Router.tampilkan(); });
  document.addEventListener('DOMContentLoaded', function () {
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
    var punyaSesi = Sesi.pulihkan();
    var bootLama = punyaSesi ? Sesi.bootTersimpan() : null;
    if (punyaSesi && bootLama) {
      Sesi.terapkanBoot(bootLama);
      Data.pulihkanSesi();
      Router.tampilkan(); // 0 menunggu!
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); _shellRendered = false; Router.tampilkan(true); }
      }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
    } else if (punyaSesi) {
      API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); Router.tampilkan(); })
        .catch(function () { Sesi.hapus(); Router.tampilkan(); });
    } else {
      Router.tampilkan();
    }
  });
})();

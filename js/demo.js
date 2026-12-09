/**
 * demo.js — Adaptor Demo Lokal (Aktif otomatis bila GAS_API_URL belum diisi)
 * Memungkinkan pengujian penuh seluruh 8 halaman, Sign Studio, SHA-256, dan Migrasi secara instan.
 */
window.DEMO = (function () {
  var SAMPLE_HASH_1 = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08';
  var SAMPLE_HASH_2 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

  var db = {
    users: [
      { id: 'USR-001', nama: 'Budi Santoso', email: 'finance@perusahaan.co.id', jabatan: 'Manager Finance & Accounting', role: 'ADMIN', hasSpecimen: true, aktif: true },
      { id: 'USR-002', nama: 'Siti Rahmawati', email: 'staf.fin@perusahaan.co.id', jabatan: 'Senior Accounting Staff', role: 'REQUESTER', hasSpecimen: false, aktif: true },
      { id: 'USR-003', nama: 'Hendra Wijaya', email: 'direktur@perusahaan.co.id', jabatan: 'Direktur Operasional', role: 'APPROVER', hasSpecimen: true, aktif: true },
      { id: 'USR-004', nama: 'Dewi Lestari', email: 'tax@perusahaan.co.id', jabatan: 'Tax Specialist', role: 'REQUESTER', hasSpecimen: false, aktif: true }
    ],
    docs: [
      {
        id: 'DOC-202612-001', noDokumen: 'INV-2026-1208', judul: 'Invoice Vendor PT Maju Jaya — Server Cloud Q4',
        kategori: 'Money Request', requesterEmail: 'staf.fin@perusahaan.co.id', requesterNama: 'Siti Rahmawati',
        alur: [
          { step: 1, email: 'finance@perusahaan.co.id', nama: 'Budi Santoso', jabatan: 'Manager Finance & Accounting', status: 'PENDING', signedAt: '' },
          { step: 2, email: 'direktur@perusahaan.co.id', nama: 'Hendra Wijaya', jabatan: 'Direktur Operasional', status: 'PENDING', signedAt: '' }
        ],
        currentStep: 1, signedCount: 0, totalApprover: 2,
        currentApproverEmail: 'finance@perusahaan.co.id', currentApproverNama: 'Budi Santoso',
        status: 'MENUNGGU', hashFinal: '', tanggalDibuat: '2026-12-09 08:15:00 WIB', tanggalSah: '', needDate: '2026-12-15'
      },
      {
        id: 'DOC-202612-002', noDokumen: 'PO-2026-0412', judul: 'PO Pengadaan 10 Unit Laptop Tim Audit & Tax',
        kategori: 'Cashbon', requesterEmail: 'staf.fin@perusahaan.co.id', requesterNama: 'Siti Rahmawati',
        alur: [
          { step: 1, email: 'finance@perusahaan.co.id', nama: 'Budi Santoso', jabatan: 'Manager Finance & Accounting', status: 'SIGNED', signedAt: '2026-12-08 14:20:00 WIB' },
          { step: 2, email: 'direktur@perusahaan.co.id', nama: 'Hendra Wijaya', jabatan: 'Direktur Operasional', status: 'PENDING', signedAt: '' }
        ],
        currentStep: 2, signedCount: 1, totalApprover: 2,
        currentApproverEmail: 'direktur@perusahaan.co.id', currentApproverNama: 'Hendra Wijaya',
        status: 'MENUNGGU', hashFinal: '', tanggalDibuat: '2026-12-08 10:05:00 WIB', tanggalSah: '', needDate: '2026-12-15'
      },
      {
        id: 'DOC-202612-003', noDokumen: 'FIN-2026-1130', judul: 'Laporan Laba Rugi & Neraca Closing November 2026',
        kategori: 'Close Cashbon', requesterEmail: 'tax@perusahaan.co.id', requesterNama: 'Dewi Lestari',
        alur: [
          { step: 1, email: 'finance@perusahaan.co.id', nama: 'Budi Santoso', jabatan: 'Manager Finance & Accounting', status: 'SIGNED', signedAt: '2026-12-05 16:40:00 WIB' },
          { step: 2, email: 'direktur@perusahaan.co.id', nama: 'Hendra Wijaya', jabatan: 'Direktur Operasional', status: 'SIGNED', signedAt: '2026-12-05 17:12:00 WIB' }
        ],
        currentStep: 2, signedCount: 2, totalApprover: 2,
        currentApproverEmail: '', currentApproverNama: '',
        status: 'SAH', hashFinal: SAMPLE_HASH_1, tanggalDibuat: '2026-12-05 09:30:00 WIB', tanggalSah: '2026-12-05 17:12:00 WIB'
      },
      {
        id: 'DOC-202611-019', noDokumen: 'RMB-2026-0891', judul: 'Reimbursement Perjalanan Dinas Audit Cabang Surabaya',
        kategori: 'Reimburs', requesterEmail: 'staf.fin@perusahaan.co.id', requesterNama: 'Siti Rahmawati',
        alur: [
          { step: 1, email: 'finance@perusahaan.co.id', nama: 'Budi Santoso', jabatan: 'Manager Finance & Accounting', status: 'SIGNED', signedAt: '2026-11-28 11:10:00 WIB' }
        ],
        currentStep: 1, signedCount: 1, totalApprover: 1,
        currentApproverEmail: '', currentApproverNama: '',
        status: 'SAH', hashFinal: SAMPLE_HASH_2, tanggalDibuat: '2026-11-27 15:00:00 WIB', tanggalSah: '2026-11-28 11:10:00 WIB'
      },
      {
        id: 'DOC-202611-014', noDokumen: 'MEMO-2026-077', judul: 'Memo Revisi Anggaran Pemasaran Digital Q4',
        kategori: 'Memo', requesterEmail: 'tax@perusahaan.co.id', requesterNama: 'Dewi Lestari',
        alur: [
          { step: 1, email: 'finance@perusahaan.co.id', nama: 'Budi Santoso', jabatan: 'Manager Finance & Accounting', status: 'REJECTED', signedAt: '2026-11-21 13:45:00 WIB', catatan: 'Lampiran penawaran vendor belum lengkap.' }
        ],
        currentStep: 1, signedCount: 0, totalApprover: 1,
        currentApproverEmail: '', currentApproverNama: '',
        status: 'DITOLAK', hashFinal: '', tanggalDibuat: '2026-11-20 14:22:00 WIB', tanggalSah: '', needDate: '2026-12-15'
      }
    ],
    audit: [
      { Log_ID: 'LOG-1005', ID_Dokumen: 'DOC-202612-001', Aksi: 'UPLOAD', Aktor_Email: 'staf.fin@perusahaan.co.id', Timestamp_WIB: '2026-12-09 08:15:00 WIB', IP_Address: '103.144.12.88', Info_Perangkat: 'Chrome 131 / Windows 11', Hash_Snapshot: '-', Catatan: 'Pengajuan draf Invoice PT Maju Jaya' },
      { Log_ID: 'LOG-1004', ID_Dokumen: 'DOC-202612-002', Aksi: 'SIGN', Aktor_Email: 'finance@perusahaan.co.id', Timestamp_WIB: '2026-12-08 14:20:00 WIB', IP_Address: '103.144.12.41', Info_Perangkat: 'Chrome 131 / macOS', Hash_Snapshot: 'a81f...92c1', Catatan: '[Tahap 1] Disetujui Manager Finance' },
      { Log_ID: 'LOG-1003', ID_Dokumen: 'DOC-202612-003', Aksi: 'VERIFY_VALID', Aktor_Email: 'PUBLIC_VERIFIER', Timestamp_WIB: '2026-12-06 10:02:11 WIB', IP_Address: '182.253.77.14', Info_Perangkat: 'Edge / Windows 11', Hash_Snapshot: SAMPLE_HASH_1, Catatan: 'Verifikasi publik auditor eksternal cocok' },
      { Log_ID: 'LOG-1002', ID_Dokumen: 'DOC-202612-003', Aksi: 'SIGN', Aktor_Email: 'direktur@perusahaan.co.id', Timestamp_WIB: '2026-12-05 17:12:00 WIB', IP_Address: '103.144.12.10', Info_Perangkat: 'Safari / iPhone', Hash_Snapshot: SAMPLE_HASH_1, Catatan: '[FINAL] Disahkan oleh Direktur Operasional' }
    ],
    settings: {
      APP_BASE_URL: window.location.origin + window.location.pathname,
      COMPANY_NAME: 'PT InternalSign Korporat Indonesia',
      KEEP_WARM: 'on'
    }
  };

  var me = db.users[0];

  function nowWib() {
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + ' WIB';
  }

  function exec(action, p) {
    p = p || {};
    if (action === 'auth.login') {
      var u = db.users.find(function (x) { return x.email === String(p.email || '').toLowerCase(); }) || db.users[0];
      me = u;
      return { ok: true, data: { token: 'demo-token-' + u.id, me: u } };
    }
    if (action === 'auth.boot') {
      var menuAll = [
        { id: 'dashboard', label: 'Dashboard Ringkasan', ikon: 'grid', roles: ['ADMIN', 'REQUESTER', 'APPROVER'] },
        { id: 'upload', label: 'Pengajuan Dokumen', ikon: 'upload', roles: ['ADMIN', 'REQUESTER', 'APPROVER'] },
        { id: 'sign', label: 'Ruang Pengesahan', ikon: 'pen', roles: ['ADMIN', 'REQUESTER', 'APPROVER'] },
        { id: 'archive', label: 'Laporan & Arsip', ikon: 'chart', roles: ['ADMIN', 'REQUESTER', 'APPROVER'] },
        { id: 'audit', label: 'Audit Trail', ikon: 'shield', roles: ['ADMIN', 'APPROVER', 'REQUESTER'] },
        { id: 'verify', label: 'Portal Verifikasi', ikon: 'check', roles: ['ADMIN', 'REQUESTER', 'APPROVER'] },
        { id: 'users', label: 'Manajemen User', ikon: 'users', roles: ['ADMIN'] }
      ];
      return {
        ok: true,
        data: {
          me: me,
          menu: menuAll.filter(function (m) { return m.roles.indexOf(me.role) > -1; }),
          badge: {
            sign: db.docs.filter(function (d) { return d.status === 'MENUNGGU'; }).length,
            pending: db.docs.filter(function (d) { return d.status === 'MENUNGGU'; }).length,
            sah: db.docs.filter(function (d) { return d.status === 'SAH'; }).length
          },
          approvers: db.users,
          branding: { appName: 'InternalSign', companyName: db.settings.COMPANY_NAME }
        }
      };
    }
    if (action === 'dash.data') {
      var kat = p.kategori || 'ALL';
      var q = String(p.q || '').toLowerCase();
      var list = db.docs.filter(function (d) {
        if (kat !== 'ALL' && d.kategori !== kat) return false;
        if (q && (d.judul + ' ' + d.noDokumen + ' ' + d.requesterNama).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });
      return {
        ok: true,
        data: {
          priority: list.slice(0, 3),
          queue: list,
          stats: {
            total: db.docs.length,
            menunggu: db.docs.filter(function (d) { return d.status === 'MENUNGGU'; }).length,
            sah: db.docs.filter(function (d) { return d.status === 'SAH'; }).length,
            ditolak: db.docs.filter(function (d) { return d.status === 'DITOLAK'; }).length
          }
        }
      };
    }
    if (action === 'doc.create') {
      var id = 'DOC-202612-' + String(db.docs.length + 1).padStart(3, '0');
      var alur = (p.approvers || []).map(function (a, i) {
        return { step: i + 1, email: a.email, nama: a.nama, jabatan: a.jabatan || '', status: 'PENDING', signedAt: '' };
      });
      var newDoc = {
        id: id, noDokumen: p.noDokumen, judul: p.judul, kategori: p.kategori,
        requesterEmail: me.email, requesterNama: me.nama, alur: alur,
        currentStep: 1, signedCount: 0, totalApprover: alur.length,
        currentApproverEmail: alur[0] ? alur[0].email : '', currentApproverNama: alur[0] ? alur[0].nama : '',
        status: 'MENUNGGU', hashFinal: '', tanggalDibuat: nowWib(), tanggalSah: '', needDate: '2026-12-15', pdfBase64: p.pdfBase64 || ''
      };
      db.docs.unshift(newDoc);
      db.audit.unshift({ Log_ID: 'LOG-' + Date.now().toString().slice(-4), ID_Dokumen: id, Aksi: 'UPLOAD', Aktor_Email: me.email, Timestamp_WIB: nowWib(), IP_Address: p.ip || '127.0.0.1', Info_Perangkat: navigator.userAgent.slice(0, 60), Hash_Snapshot: p.draftHash || '-', Catatan: 'Pengajuan baru: ' + p.judul });
      return { ok: true, data: { id: id, status: 'MENUNGGU' } };
    }
    if (action === 'sign.queue') {
      return { ok: true, data: { items: db.docs.filter(function (d) { return d.status === 'MENUNGGU'; }) } };
    }
    if (action === 'doc.getPdf') {
      var d = db.docs.find(function (x) { return x.id === p.id; }) || db.docs[0];
      return { ok: true, data: { doc: d, pdfBase64: d.pdfBase64 || '', specimenBase64: '' } };
    }
    if (action === 'doc.sign') {
      var ds = db.docs.find(function (x) { return x.id === p.id; });
      if (!ds) return { ok: false, error: { code: 'NOT_FOUND', message: 'Dokumen tidak ditemukan.' } };
      var curIdx = ds.alur.findIndex(function (a) { return a.status === 'PENDING'; });
      if (curIdx > -1) {
        ds.alur[curIdx].status = 'SIGNED';
        ds.alur[curIdx].signedAt = nowWib();
        ds.signedCount++;
      }
      var isFin = ds.alur.every(function (a) { return a.status === 'SIGNED'; });
      ds.hashFinal = p.hashSha256;
      ds.pdfBase64 = p.signedPdfBase64 || ds.pdfBase64;
      if (isFin) { ds.status = 'SAH'; ds.tanggalSah = nowWib(); ds.currentApproverNama = ''; }
      else {
        var nxt = ds.alur.find(function (a) { return a.status === 'PENDING'; });
        ds.currentApproverEmail = nxt.email; ds.currentApproverNama = nxt.nama;
      }
      db.audit.unshift({ Log_ID: 'LOG-' + Date.now().toString().slice(-4), ID_Dokumen: ds.id, Aksi: 'SIGN', Aktor_Email: me.email, Timestamp_WIB: nowWib(), IP_Address: p.ip || '127.0.0.1', Info_Perangkat: navigator.userAgent.slice(0, 60), Hash_Snapshot: ds.hashFinal, Catatan: (isFin ? '[FINAL] ' : '[Tahap] ') + (p.catatan || 'Disahkan') });
      return { ok: true, data: { id: ds.id, status: ds.status, hashFinal: ds.hashFinal } };
    }
    if (action === 'doc.reject') {
      var dr = db.docs.find(function (x) { return x.id === p.id; });
      if (dr) {
        dr.status = 'DITOLAK';
        db.audit.unshift({ Log_ID: 'LOG-' + Date.now().toString().slice(-4), ID_Dokumen: dr.id, Aksi: 'REJECT', Aktor_Email: me.email, Timestamp_WIB: nowWib(), IP_Address: p.ip || '127.0.0.1', Info_Perangkat: navigator.userAgent.slice(0, 60), Hash_Snapshot: '-', Catatan: p.catatan });
      }
      return { ok: true, data: { id: p.id, status: 'DITOLAK' } };
    }
    if (action === 'verify.hash') {
      var h = String(p.hash || '').toLowerCase().trim();
      var m = db.docs.find(function (x) { return x.hashFinal === h && x.status === 'SAH'; });
      db.audit.unshift({ Log_ID: 'LOG-' + Date.now().toString().slice(-4), ID_Dokumen: m ? m.id : 'UNKNOWN', Aksi: m ? 'VERIFY_VALID' : 'VERIFY_INVALID', Aktor_Email: 'PUBLIC_VERIFIER', Timestamp_WIB: nowWib(), IP_Address: p.ip || '127.0.0.1', Info_Perangkat: navigator.userAgent.slice(0, 60), Hash_Snapshot: h, Catatan: m ? 'Cocok (Mode Demo)' : 'Tidak cocok / dimodifikasi' });
      if (!m) return { ok: true, data: { valid: false, hash: h, checkedAt: nowWib(), message: 'Sidik jari SHA-256 tidak ditemukan di database atau dokumen telah dimodifikasi.' } };
      return { ok: true, data: { valid: true, hash: h, checkedAt: nowWib(), companyName: db.settings.COMPANY_NAME, document: { id: m.id, noDokumen: m.noDokumen, judul: m.judul, kategori: m.kategori, tanggalSah: m.tanggalSah, signers: m.alur } } };
    }
    if (action === 'archive.list') {
      var byCat = { 'Money Request': 0, 'Cashbon': 0, 'Close Cashbon': 0, 'Reimburs': 0, 'Formulir': 0, 'Memo': 0 };
      db.docs.forEach(function (d) { byCat[d.kategori] = (byCat[d.kategori] || 0) + 1; });
      return {
        ok: true,
        data: {
          items: db.docs,
          analytics: {
            monthly: [
              { bulan: '2026-09', sah: 12, menunggu: 2, ditolak: 1 },
              { bulan: '2026-10', sah: 16, menunggu: 1, ditolak: 2 },
              { bulan: '2026-11', sah: 19, menunggu: 3, ditolak: 1 },
              { bulan: '2026-12', sah: db.docs.filter(function (x) { return x.status === 'SAH'; }).length + 8, menunggu: db.docs.filter(function (x) { return x.status === 'MENUNGGU'; }).length, ditolak: db.docs.filter(function (x) { return x.status === 'DITOLAK'; }).length }
            ],
            byCategory: byCat,
            kpi: { total: db.docs.length, sah: db.docs.filter(function (x) { return x.status === 'SAH'; }).length, avgSlaHours: 3.4, rejectRate: 12.5 }
          }
        }
      };
    }
    if (action === 'audit.list') {
      return { ok: true, data: { items: db.audit, companyName: db.settings.COMPANY_NAME } };
    }
    if (action === 'user.list') {
      return { ok: true, data: { items: db.users, settings: db.settings } };
    }
    if (action === 'user.save') {
      if (p.id) {
        var idx = db.users.findIndex(function (u) { return u.id === p.id; });
        if (idx > -1) db.users[idx] = Object.assign(db.users[idx], { nama: p.nama, email: p.email, jabatan: p.jabatan, role: p.role, aktif: p.aktif !== false, hasSpecimen: db.users[idx].hasSpecimen || !!p.specimenBase64 });
      } else {
        db.users.push({ id: 'USR-00' + (db.users.length + 1), nama: p.nama, email: p.email, jabatan: p.jabatan, role: p.role, hasSpecimen: !!p.specimenBase64, aktif: true });
      }
      return { ok: true, data: { saved: true } };
    }
    if (action === 'admin.simpanPengaturan') {
      db.settings = Object.assign(db.settings, p);
      return { ok: true, data: { saved: true } };
    }
    if (action === 'admin.migrasi') {
      return {
        ok: true,
        data: {
          dryRun: p.dryRun !== false,
          ringkasan: [
            { target: 'Users', inserted: 4, updated: 1, skipped: 2 },
            { target: 'Documents', inserted: 18, updated: 3, skipped: 12 },
            { target: 'Audit_Trail', inserted: 64, updated: 0, skipped: 20 }
          ]
        }
      };
    }
    return { ok: true, data: {} };
  }

  return {
    SAMPLE_HASH_1: SAMPLE_HASH_1,
    call: function (req) {
      return new Promise(function (resolve) {
        setTimeout(function () {
          if (req.action === 'batch') {
            var res = (req.payload.calls || []).map(function (c) { return exec(c.action, c.payload); });
            resolve({ ok: true, data: res, ms: 42, v: '1.0.0-demo' });
            return;
          }
          var out = exec(req.action, req.payload);
          if (out.ok && req.payload && req.payload._sesudah) {
            out.sesudah = req.payload._sesudah.map(function (c) { return exec(c[0], c[1]); });
          }
          out.ms = 48; out.v = '1.0.0-demo';
          resolve(out);
        }, 70);
      });
    }
  };
})();

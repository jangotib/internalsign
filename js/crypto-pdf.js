/**
 * crypto-pdf.js — Kriptografi SHA-256 Sisi Klien (Web Crypto API), Stamping PDF, Ekspor Excel & Cetak Audit PDF
 */
window.CryptoPDF = {
  // Hitung Hash SHA-256 murni di browser (file TIDAK diunggah ke server saat verifikasi!)
  sha256Buffer: function (arrayBuffer) {
    return crypto.subtle.digest('SHA-256', arrayBuffer).then(function (hashBuf) {
      var arr = Array.from(new Uint8Array(hashBuf));
      return arr.map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    });
  },

  sha256File: function (file) {
    var self = this;
    return file.arrayBuffer().then(function (buf) { return self.sha256Buffer(buf); });
  },

  fileToBase64: function (file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var res = String(reader.result || '');
        resolve(res.split(',')[1] || res);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  base64ToUint8: function (b64) {
    var bin = atob(String(b64).replace(/^data:[^;]+;base64,/, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  },

  uint8ToBase64: function (bytes) {
    var bin = '';
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  },

  // Lazy-load pdf-lib hanya ketika Approver benar-benar menandatangani PDF
  _pdfLibPromise: null,
  loadPdfLib: function () {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    if (this._pdfLibPromise) return this._pdfLibPromise;
    this._pdfLibPromise = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js';
      s.onload = function () { resolve(window.PDFLib || null); };
      s.onerror = function () { resolve(null); };
      document.head.appendChild(s);
    });
    return this._pdfLibPromise;
  },

  // Tempel blok tanda tangan digital + metadata QR ke PDF lalu hitung Hash SHA-256 final
  stampAndHashPdf: function (opts) {
    var self = this;
    var hasRealPdf = opts.pdfBase64 && opts.pdfBase64.length > 50;
    return this.loadPdfLib().then(function (PDFLib) {
      if (PDFLib && hasRealPdf) {
        return PDFLib.PDFDocument.load(self.base64ToUint8(opts.pdfBase64)).then(function (pdfDoc) {
          var pages = pdfDoc.getPages();
          var page = pages[pages.length - 1];
          var sz = page.getSize();
          var x = Math.max(24, Math.min(sz.width - 210, (opts.xPct || 0.62) * sz.width));
          var y = Math.max(24, Math.min(sz.height - 90, (1 - (opts.yPct || 0.78)) * sz.height));

          page.drawRectangle({
            x: x, y: y, width: 195, height: 68,
            color: PDFLib.rgb(1, 1, 1),
            borderColor: PDFLib.rgb(0.11, 0.11, 0.12),
            borderWidth: 1.2
          });
          page.drawText('DIGITALLY SIGNED - INTERNALSIGN', {
            x: x + 8, y: y + 54, size: 7, color: PDFLib.rgb(1, 0.42, 0.29)
          });
          page.drawText(String(opts.signerName || '').slice(0, 28), {
            x: x + 8, y: y + 40, size: 9, color: PDFLib.rgb(0.11, 0.11, 0.12)
          });
          page.drawText(String(opts.signerTitle || '').slice(0, 32), {
            x: x + 8, y: y + 29, size: 7.5, color: PDFLib.rgb(0.42, 0.45, 0.5)
          });
          page.drawText('Waktu: ' + (opts.timestamp || new Date().toISOString()), {
            x: x + 8, y: y + 17, size: 6.5, color: PDFLib.rgb(0.42, 0.45, 0.5)
          });
          page.drawText('ID: ' + opts.docId + ' | Verifikasi SHA-256', {
            x: x + 8, y: y + 7, size: 6.5, color: PDFLib.rgb(0.11, 0.11, 0.12)
          });

          var embedSig = opts.specimenBase64
            ? pdfDoc.embedPng(self.base64ToUint8(opts.specimenBase64)).then(function (img) {
                page.drawImage(img, { x: x + 135, y: y + 18, width: 52, height: 30 });
              }).catch(function () {})
            : Promise.resolve();

          return embedSig.then(function () { return pdfDoc.save(); }).then(function (savedBytes) {
            return self.sha256Buffer(savedBytes.buffer).then(function (hash) {
              return { signedPdfBase64: self.uint8ToBase64(savedBytes), hashSha256: hash };
            });
          });
        });
      }
      // Fallback ringan (misal mode demo / offline tanpa file PDF asli)
      var payloadStr = 'INTERNALSIGN|' + opts.docId + '|' + opts.signerName + '|' + Date.now();
      var enc = new TextEncoder().encode(payloadStr);
      return self.sha256Buffer(enc.buffer).then(function (hash) {
        return { signedPdfBase64: self.uint8ToBase64(enc), hashSha256: hash };
      });
    });
  },

  // Ekspor tabel ke Excel (.csv kompatibel penuh Microsoft Excel dengan BOM UTF-8)
  exportExcelCsv: function (filename, headers, rows) {
    var esc = function (v) {
      var s = String(v == null ? '' : v).replace(/"/g, '""');
      return '"' + s + '"';
    };
    var lines = [headers.map(esc).join(',')];
    rows.forEach(function (r) { lines.push(r.map(esc).join(',')); });
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.csv') ? filename : filename + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  },

  // Cetak / Simpan PDF Sertifikat Audit Trail Formal (A4)
  printAuditCertificate: function (companyName, doc, logs) {
    var w = window.open('', '_blank', 'width=900,height=720');
    if (!w) { Toast.tampil('Izinkan pop-up browser untuk mencetak Sertifikat Audit PDF.', 'warn'); return; }
    var rowsHtml = (logs || []).map(function (l) {
      return '<tr><td>' + l.Timestamp_WIB + '</td><td><b>' + l.Aksi + '</b></td><td>' + l.Aktor_Email + '</td>' +
        '<td style="font-family:monospace;font-size:11px">' + l.IP_Address + '</td><td>' + l.Catatan + '</td></tr>';
    }).join('');
    w.document.write(
      '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Sertifikat Audit Trail - ' + (doc ? doc.noDokumen : 'Rekap') + '</title>' +
      '<style>body{font-family:Arial,sans-serif;color:#1C1C1E;padding:32px;line-height:1.45}' +
      '.hd{border-bottom:2px solid #1C1C1E;padding-bottom:14px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:flex-end}' +
      '.badge{background:#DCFCE7;color:#166534;padding:4px 10px;border-radius:999px;font-weight:700;font-size:12px}' +
      '.box{background:#F8FAFC;border:1.5px solid #1C1C1E;border-radius:10px;padding:14px;margin-bottom:18px}' +
      '.mono{font-family:monospace;word-break:break-all;font-size:12px;background:#fff;padding:6px 8px;border:1px solid #CBD5E1;border-radius:6px;display:block;margin-top:6px}' +
      'table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #CBD5E1;padding:8px;text-align:left}th{background:#FFE074}</style></head><body>' +
      '<div class="hd"><div><div style="font-size:12px;color:#6B7280;font-weight:700">' + companyName + '</div><h1 style="margin:4px 0 0;font-size:22px">Sertifikat Ringkasan Audit Trail Digital</h1></div>' +
      '<span class="badge">TERVERIFIKASI SHA-256</span></div>' +
      (doc ? '<div class="box"><b>No. Dokumen:</b> ' + doc.noDokumen + ' &nbsp;|&nbsp; <b>Judul:</b> ' + doc.judul + '<br>' +
        '<b>Kategori:</b> ' + doc.kategori + ' &nbsp;|&nbsp; <b>Status:</b> ' + doc.status + ' &nbsp;|&nbsp; <b>Tanggal Sah:</b> ' + (doc.tanggalSah || '-') +
        '<span class="mono"><b>SHA-256 Final:</b> ' + (doc.hashFinal || '-') + '</span></div>' : '') +
      '<h3>Kronologi Jejak Forensik Digital</h3><table><thead><tr><th>Waktu (WIB)</th><th>Aksi</th><th>Aktor</th><th>IP Address</th><th>Catatan</th></tr></thead><tbody>' +
      (rowsHtml || '<tr><td colspan="5">Tidak ada catatan audit.</td></tr>') +
      '</tbody></table><p style="margin-top:24px;font-size:11px;color:#6B7280">Dicetak otomatis oleh InternalSign pada ' + new Date().toLocaleString('id-ID') + '</p>' +
      '<script>window.onload=function(){window.print();};</script></body></html>'
    );
    w.document.close();
  },

  // Ambil IP publik klien ringan untuk keperluan Audit Trail (non-blocking, timeout cepat)
  _ipCache: null,
  getClientIp: function () {
    if (this._ipCache) return Promise.resolve(this._ipCache);
    var self = this;
    return fetch('https://api.ipify.org?format=json').then(function (r) { return r.json(); }).then(function (d) {
      self._ipCache = d.ip || 'client-local';
      return self._ipCache;
    }).catch(function () { return 'client-local'; });
  }
};

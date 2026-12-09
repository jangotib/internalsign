/**
 * crypto-pdf.js v1.1.0 — Pratinjau PDF Asli (PDF.js), Stamping TTD & QR (pdf-lib),
 * Sertifikat Pengesahan Digital (Certificate of Completion), SHA-256 Lokal, & Ekspor Excel/PDF
 */
window.CryptoPDF = {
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

  downloadPdfBase64: function (b64, filename) {
    var bytes = this.base64ToUint8(b64);
    var blob = new Blob([bytes], { type: 'application/pdf' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.pdf') ? filename : filename + '.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  },

  // Lazy-load PDF.js untuk merender halaman PDF asli ke <canvas>
  _pdfJsPromise: null,
  loadPdfJs: function () {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (this._pdfJsPromise) return this._pdfJsPromise;
    this._pdfJsPromise = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      s.onload = function () {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        }
        resolve(window.pdfjsLib || null);
      };
      s.onerror = function () { resolve(null); };
      document.head.appendChild(s);
    });
    return this._pdfJsPromise;
  },

  // Lazy-load pdf-lib untuk menyematkan TTD, QR, dan halaman Sertifikat Pengesahan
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

  // Lazy-load QRCode generator untuk membuat QR Code PNG asli (disematkan ke PDF & Sertifikat)
  _qrLibPromise: null,
  loadQrLib: function () {
    if (window.QRCode) return Promise.resolve(window.QRCode);
    if (this._qrLibPromise) return this._qrLibPromise;
    this._qrLibPromise = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode/1.5.1/qrcode.min.js';
      s.onload = function () { resolve(window.QRCode || null); };
      s.onerror = function () { resolve(null); };
      document.head.appendChild(s);
    });
    return this._qrLibPromise;
  },

  makeQrPngBase64: function (text) {
    return this.loadQrLib().then(function (QR) {
      if (!QR || !QR.toDataURL) return '';
      return QR.toDataURL(text, { width: 180, margin: 1, color: { dark: '#1C1C1E', light: '#FFFFFF' } })
        .catch(function () { return ''; });
    });
  },

  // Render halaman PDF tertentu ke elemen <canvas>
  renderPdfPageToCanvas: function (pdfDoc, pageNum, canvas, maxWidth) {
    return pdfDoc.getPage(pageNum).then(function (page) {
      var vp0 = page.getViewport({ scale: 1 });
      var scale = Math.min(2, (maxWidth || 680) / vp0.width);
      var vp = page.getViewport({ scale: scale });
      canvas.width = vp.width;
      canvas.height = vp.height;
      canvas.style.width = '100%';
      canvas.style.height = 'auto';
      var ctx = canvas.getContext('2d');
      return page.render({ canvasContext: ctx, viewport: vp }).promise.then(function () {
        return { width: vp.width, height: vp.height, numPages: pdfDoc.numPages };
      });
    });
  },

  loadPdfDocument: function (base64OrBytes) {
    var self = this;
    return this.loadPdfJs().then(function (pdfjsLib) {
      if (!pdfjsLib) return null;
      var bytes = (typeof base64OrBytes === 'string') ? self.base64ToUint8(base64OrBytes) : base64OrBytes;
      return pdfjsLib.getDocument({ data: bytes }).promise;
    });
  },

  // Buat teks aman untuk font standar pdf-lib (WinAnsi)
  _safeAscii: function (s) {
    return String(s == null ? '' : s).replace(/[^\x20-\x7E]/g, ' ').trim();
  },

  // Tempel TTD + QR Code di halaman & koordinat pilihan + Lampirkan Halaman Sertifikat e-Sign + Hitung SHA-256 Final
  stampAndHashPdf: function (opts) {
    var self = this;
    var hasRealPdf = opts.pdfBase64 && opts.pdfBase64.length > 50;
    var verifyUrl = (opts.verifyBaseUrl || (window.location.origin + window.location.pathname)).replace(/#.*$/, '') + '#/verify';
    var ts = opts.timestamp || new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB';
    var certId = 'CERT-' + String(opts.docId || 'DOC') + '-' + Date.now().toString(36).toUpperCase().slice(-5);

    return Promise.all([this.loadPdfLib(), this.makeQrPngBase64(verifyUrl)]).then(function (libs) {
      var PDFLib = libs[0], qrPngB64 = libs[1];
      if (!PDFLib || !hasRealPdf) {
        var payloadStr = 'INTERNALSIGN|' + opts.docId + '|' + opts.signerName + '|' + certId;
        var enc = new TextEncoder().encode(payloadStr);
        return self.sha256Buffer(enc.buffer).then(function (hash) {
          return { signedPdfBase64: self.uint8ToBase64(enc), hashSha256: hash, certId: certId };
        });
      }

      return PDFLib.PDFDocument.load(self.base64ToUint8(opts.pdfBase64)).then(function (pdfDoc) {
        return Promise.all([
          pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica),
          pdfDoc.embedFont(PDFLib.StandardFonts.HelveticaBold),
          pdfDoc.embedFont(PDFLib.StandardFonts.Courier),
          opts.specimenBase64 ? pdfDoc.embedPng(self.base64ToUint8(opts.specimenBase64)).catch(function () { return null; }) : Promise.resolve(null),
          qrPngB64 ? pdfDoc.embedPng(self.base64ToUint8(qrPngB64)).catch(function () { return null; }) : Promise.resolve(null)
        ]).then(function (res) {
          var fontReg = res[0], fontBold = res[1], fontMono = res[2], sigImg = res[3], qrImg = res[4];
          var pages = pdfDoc.getPages();
          var targetIdx = Math.max(0, Math.min(pages.length - 1, (opts.pageNum || pages.length) - 1));
          var page = pages[targetIdx];
          var sz = page.getSize();

          // 1. Tempel Blok Stempel TTD + QR di koordinat persis pilihan Approver
          var boxW = 215, boxH = 74;
          var x = Math.max(18, Math.min(sz.width - boxW - 18, (opts.xPct != null ? opts.xPct : 0.58) * sz.width));
          var y = Math.max(18, Math.min(sz.height - boxH - 18, sz.height - ((opts.yPct != null ? opts.yPct : 0.75) * sz.height) - boxH));

          page.drawRectangle({
            x: x, y: y, width: boxW, height: boxH,
            color: PDFLib.rgb(1, 1, 1),
            borderColor: PDFLib.rgb(0.11, 0.11, 0.12),
            borderWidth: 1.2
          });
          page.drawRectangle({
            x: x, y: y + boxH - 14, width: boxW, height: 14,
            color: PDFLib.rgb(0.11, 0.11, 0.12)
          });
          page.drawText('DIGITALLY SIGNED - INTERNALSIGN', {
            x: x + 6, y: y + boxH - 10.5, size: 6.5, font: fontBold, color: PDFLib.rgb(1, 0.88, 0.45)
          });

          if (qrImg) {
            page.drawImage(qrImg, { x: x + 6, y: y + 6, width: 48, height: 48 });
          }

          var txX = qrImg ? x + 60 : x + 8;
          if (sigImg) {
            page.drawImage(sigImg, { x: txX, y: y + 30, width: 72, height: 26 });
          }
          page.drawText(self._safeAscii(opts.signerName).slice(0, 26), {
            x: txX, y: y + 21, size: 8, font: fontBold, color: PDFLib.rgb(0.11, 0.11, 0.12)
          });
          page.drawText(self._safeAscii(opts.signerTitle).slice(0, 30), {
            x: txX, y: y + 12.5, size: 6.5, font: fontReg, color: PDFLib.rgb(0.4, 0.42, 0.46)
          });
          page.drawText(self._safeAscii(ts).slice(0, 30), {
            x: txX, y: y + 4.5, size: 6, font: fontMono, color: PDFLib.rgb(0.4, 0.42, 0.46)
          });

          // 2. Tambahkan Halaman Sertifikat Pengesahan Digital (Certificate of Completion)
          if (opts.attachCertificate !== false) {
            var certPage = pdfDoc.addPage([595.28, 841.89]); // A4 Portrait
            var cw = 595.28, ch = 841.89;

            // Header gelap khas Neo-Bento
            certPage.drawRectangle({ x: 36, y: ch - 115, width: cw - 72, height: 78, color: PDFLib.rgb(0.11, 0.11, 0.12) });
            certPage.drawText('CERTIFICATE OF ELECTRONIC SIGNATURE', {
              x: 54, y: ch - 68, size: 15, font: fontBold, color: PDFLib.rgb(1, 0.88, 0.45)
            });
            certPage.drawText(self._safeAscii(opts.companyName || 'PT InternalSign Korporat Indonesia') + '  |  InternalSign Digital Governance', {
              x: 54, y: ch - 90, size: 9.5, font: fontReg, color: PDFLib.rgb(0.92, 0.92, 0.94)
            });

            // Kotak Metadata Dokumen
            certPage.drawRectangle({
              x: 36, y: ch - 235, width: cw - 72, height: 102,
              color: PDFLib.rgb(0.97, 0.98, 0.99),
              borderColor: PDFLib.rgb(0.11, 0.11, 0.12), borderWidth: 1.2
            });
            certPage.drawText('RINGKASAN DOKUMEN TERVERIFIKASI', { x: 52, y: ch - 152, size: 9, font: fontBold, color: PDFLib.rgb(1, 0.42, 0.29) });
            certPage.drawText('ID Sertifikat   : ' + certId, { x: 52, y: ch - 170, size: 9, font: fontMono, color: PDFLib.rgb(0.11, 0.11, 0.12) });
            certPage.drawText('No. Dokumen     : ' + self._safeAscii(opts.docNo || '-'), { x: 52, y: ch - 186, size: 9, font: fontMono, color: PDFLib.rgb(0.11, 0.11, 0.12) });
            certPage.drawText('Judul Dokumen   : ' + self._safeAscii(opts.docTitle || '-').slice(0, 62), { x: 52, y: ch - 202, size: 9, font: fontReg, color: PDFLib.rgb(0.11, 0.11, 0.12) });
            certPage.drawText('Kategori        : ' + self._safeAscii(opts.docCategory || '-') + '   |   Waktu Pengesahan: ' + self._safeAscii(ts), { x: 52, y: ch - 218, size: 8.5, font: fontReg, color: PDFLib.rgb(0.35, 0.37, 0.42) });

            // Kotak Bukti Penandatangan & Jejak Forensik
            certPage.drawRectangle({
              x: 36, y: ch - 430, width: cw - 72, height: 175,
              color: PDFLib.rgb(1, 1, 1),
              borderColor: PDFLib.rgb(0.11, 0.11, 0.12), borderWidth: 1.2
            });
            certPage.drawText('BUKTI PENGESAHAN & JEJAK FORENSIK PENANDATANGAN', { x: 52, y: ch - 275, size: 9, font: fontBold, color: PDFLib.rgb(0.11, 0.11, 0.12) });
            certPage.drawText('Nama Penandatangan : ' + self._safeAscii(opts.signerName), { x: 52, y: ch - 298, size: 9.5, font: fontBold, color: PDFLib.rgb(0.11, 0.11, 0.12) });
            certPage.drawText('Email Terdaftar    : ' + self._safeAscii(opts.signerEmail || '-'), { x: 52, y: ch - 315, size: 9, font: fontReg, color: PDFLib.rgb(0.11, 0.11, 0.12) });
            certPage.drawText('Jabatan            : ' + self._safeAscii(opts.signerTitle || '-'), { x: 52, y: ch - 332, size: 9, font: fontReg, color: PDFLib.rgb(0.11, 0.11, 0.12) });
            certPage.drawText('Waktu Tanda Tangan : ' + self._safeAscii(ts), { x: 52, y: ch - 349, size: 8.5, font: fontMono, color: PDFLib.rgb(0.25, 0.27, 0.3) });
            certPage.drawText('Alamat IP Klien    : ' + self._safeAscii(opts.ip || 'recorded'), { x: 52, y: ch - 365, size: 8.5, font: fontMono, color: PDFLib.rgb(0.25, 0.27, 0.3) });
            certPage.drawText('Perangkat / Agent  : ' + self._safeAscii(opts.ua || '-').slice(0, 56), { x: 52, y: ch - 381, size: 8, font: fontMono, color: PDFLib.rgb(0.35, 0.37, 0.42) });
            certPage.drawText('Catatan Pengesahan : ' + self._safeAscii(opts.note || 'Disetujui & disahkan secara digital').slice(0, 60), { x: 52, y: ch - 398, size: 8.5, font: fontReg, color: PDFLib.rgb(0.11, 0.11, 0.12) });

            if (sigImg) {
              certPage.drawRectangle({ x: cw - 180, y: ch - 365, width: 126, height: 68, borderColor: PDFLib.rgb(0.8, 0.82, 0.85), borderWidth: 1 });
              certPage.drawImage(sigImg, { x: cw - 172, y: ch - 355, width: 110, height: 48 });
              certPage.drawText('Spesimen TTD Resmi', { x: cw - 156, y: ch - 376, size: 7.5, font: fontReg, color: PDFLib.rgb(0.4, 0.42, 0.46) });
            }

            // Kotak Verifikasi QR & SHA-256
            certPage.drawRectangle({
              x: 36, y: ch - 575, width: cw - 72, height: 125,
              color: PDFLib.rgb(0.86, 0.99, 0.91),
              borderColor: PDFLib.rgb(0.09, 0.4, 0.2), borderWidth: 1.5
            });
            if (qrImg) {
              certPage.drawImage(qrImg, { x: 52, y: ch - 558, width: 92, height: 92 });
            }
            var vx = qrImg ? 160 : 52;
            certPage.drawText('VERIFIKASI KEASLIAN KRIPTOGRAFIS (SHA-256)', { x: vx, y: ch - 472, size: 10, font: fontBold, color: PDFLib.rgb(0.09, 0.4, 0.2) });
            certPage.drawText('Keaslian file PDF ini dikunci menggunakan algoritma SHA-256.', { x: vx, y: ch - 492, size: 8.5, font: fontReg, color: PDFLib.rgb(0.11, 0.11, 0.12) });
            certPage.drawText('Perubahan sekecil 1 karakter atau 1 piksel pasca-pengesahan akan', { x: vx, y: ch - 506, size: 8.5, font: fontReg, color: PDFLib.rgb(0.11, 0.11, 0.12) });
            certPage.drawText('mengubah sidik jari digital dan otomatis terdeteksi TIDAK VALID.', { x: vx, y: ch - 520, size: 8.5, font: fontReg, color: PDFLib.rgb(0.11, 0.11, 0.12) });
            certPage.drawText('Portal Verifikasi: ' + self._safeAscii(verifyUrl).slice(0, 56), { x: vx, y: ch - 544, size: 8, font: fontMono, color: PDFLib.rgb(0.09, 0.4, 0.2) });

            certPage.drawText('Diterbitkan otomatis oleh sistem InternalSign. Dokumen ini sah sebagai bukti pengesahan internal perusahaan.', {
              x: 36, y: 42, size: 8, font: fontReg, color: PDFLib.rgb(0.45, 0.47, 0.5)
            });
          }

          return pdfDoc.save().then(function (savedBytes) {
            return self.sha256Buffer(savedBytes.buffer).then(function (hash) {
              return { signedPdfBase64: self.uint8ToBase64(savedBytes), hashSha256: hash, certId: certId };
            });
          });
        });
      });
    });
  },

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

/**
 * charts.js — Grafik Statistik SVG Native (Tanpa CDN, 0 ms render)
 */
window.Charts = {
  renderMonthlyBar: function (monthly) {
    if (!monthly || !monthly.length) {
      return '<div class="empty-box muted">Belum ada data bulanan.</div>';
    }
    var w = 520, h = 210, padL = 34, padB = 30, padT = 16, padR = 14;
    var plotW = w - padL - padR, plotH = h - padT - padB;
    var maxVal = 1;
    monthly.forEach(function (m) {
      maxVal = Math.max(maxVal, m.sah || 0, m.menunggu || 0, m.ditolak || 0);
    });
    var step = plotW / monthly.length;
    var barW = Math.min(18, (step - 16) / 3);
    var svg = '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;display:block">';

    // Gridlines
    for (var g = 0; g <= 4; g++) {
      var y = padT + plotH - (plotH * g / 4);
      var lbl = Math.round(maxVal * g / 4);
      svg += '<line x1="' + padL + '" y1="' + y + '" x2="' + (w - padR) + '" y2="' + y + '" stroke="#E5E7EB" stroke-dasharray="3 3"/>';
      svg += '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10" fill="#6B7280">' + lbl + '</text>';
    }

    monthly.forEach(function (m, idx) {
      var gx = padL + idx * step + (step - barW * 3 - 6) / 2;
      var items = [
        { val: m.sah || 0, fill: '#222222' },
        { val: m.menunggu || 0, fill: '#FFE074' },
        { val: m.ditolak || 0, fill: '#FF6B4A' }
      ];
      items.forEach(function (it, j) {
        var bh = Math.max(2, (it.val / maxVal) * plotH);
        var bx = gx + j * (barW + 3);
        var by = padT + plotH - bh;
        svg += '<rect x="' + bx + '" y="' + by + '" width="' + barW + '" height="' + bh + '" rx="4" fill="' + it.fill + '" stroke="#1C1C1E" stroke-width="1"><title>' + m.bulan + ': ' + it.val + '</title></rect>';
      });
      svg += '<text x="' + (padL + idx * step + step / 2) + '" y="' + (h - 8) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#1C1C1E">' + m.bulan + '</text>';
    });

    svg += '</svg>';
    svg += '<div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:8px;font-size:12px;font-weight:600">' +
      '<span><i style="display:inline-block;width:10px;height:10px;background:#222;border-radius:3px;margin-right:5px"></i>Sah</span>' +
      '<span><i style="display:inline-block;width:10px;height:10px;background:#FFE074;border:1px solid #1C1C1E;border-radius:3px;margin-right:5px"></i>Menunggu</span>' +
      '<span><i style="display:inline-block;width:10px;height:10px;background:#FF6B4A;border-radius:3px;margin-right:5px"></i>Ditolak</span>' +
      '</div>';
    return svg;
  },

  renderCategoryDonut: function (byCat) {
    var palette = {
      'Money Request': '#FFE074',
      'Cashbon': '#D8B4FE',
      'Close Cashbon': '#C5E5FC',
      'Reimburs': '#FF6B4A',
      'Formulir': '#86EFAC',
      'Memo': '#222222'
    };
    var entries = Object.keys(byCat || {}).map(function (k) {
      return { key: k, val: byCat[k] || 0, color: palette[k] || '#94A3B8' };
    }).filter(function (x) { return x.val > 0; });

    var total = entries.reduce(function (a, b) { return a + b.val; }, 0);
    if (!total) return '<div class="empty-box muted">Belum ada dokumen.</div>';

    var r = 56, cx = 80, cy = 80, circ = 2 * Math.PI * r, offset = 0;
    var svg = '<div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;justify-content:center">' +
      '<svg width="160" height="160" viewBox="0 0 160 160">';
    entries.forEach(function (e) {
      var len = (e.val / total) * circ;
      svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + e.color + '" stroke-width="26" ' +
        'stroke-dasharray="' + len + ' ' + circ + '" stroke-dashoffset="' + (-offset) + '" transform="rotate(-90 80 80)"/>';
      offset += len;
    });
    svg += '<circle cx="' + cx + '" cy="' + cy + '" r="43" fill="#fff" stroke="#1C1C1E" stroke-width="1.2"/>' +
      '<text x="80" y="77" text-anchor="middle" font-size="22" font-weight="800" fill="#1C1C1E">' + total + '</text>' +
      '<text x="80" y="94" text-anchor="middle" font-size="10" font-weight="600" fill="#6B7280">DOKUMEN</text>' +
      '</svg><div style="display:flex;flex-direction:column;gap:8px;min-width:140px">';

    entries.forEach(function (e) {
      var pct = Math.round((e.val / total) * 100);
      svg += '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:12.5px">' +
        '<span style="display:flex;align-items:center;gap:7px;font-weight:600"><i style="width:11px;height:11px;border-radius:3px;background:' + e.color + ';border:1px solid #1C1C1E;display:inline-block"></i>' + e.key + '</span>' +
        '<span class="mono fw-700">' + e.val + ' (' + pct + '%)</span></div>';
    });
    svg += '</div></div>';
    return svg;
  }
};

"use strict";

// ---------- formatting + chart helpers ----------
Object.assign(App, {
  esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); },
  pct(n) { return (n > 0 ? '+' : '') + n + '%'; },
  fmtMoney(n) { if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M'; if (n >= 1e3) return '$' + Math.round(n / 1e3) + 'K'; return '$' + Math.round(n); },
  barColor(n) { return n >= 66 ? '#D32436' : n >= 42 ? '#E2700F' : n >= 22 ? '#D9A327' : '#16A06B'; },
  driverLabel(k, s) { return ({ pacing: 'Pacing ' + this.pct(s.pacingDelta), spend: 'Spend ' + this.pct(s.spendTrendMoM), camp: 'Campaigns ' + this.pct(s.campaignCountDelta), roas: 'ROAS ' + this.pct(s.roasDelta), opt: 'Idle ' + s.daysSinceOptimization + 'd', contact: 'No contact ' + s.daysSinceContact + 'd', tickets: s.openTickets + ' open tickets' })[k]; },
  actionFor(k, s) { return ({ pacing: 'Schedule QBR + pacing review', spend: 'Exec check-in on budget plan', camp: 'Run campaign expansion workshop', roas: 'Send optimization review', opt: 'Trigger optimization sprint', contact: 'Re-engage — book a call', tickets: 'Escalate open support tickets' })[k]; },

  // Compact 8-week sparkline points string for a <polyline>.
  sparkPoints(vals) {
    const w = 140, h = 34, p = 4, mn = Math.min(...vals), mx = Math.max(...vals), r = (mx - mn) || 1;
    return vals.map((v, i) => { const x = p + i * (w - 2 * p) / (vals.length - 1); const y = h - p - ((v - mn) / r) * (h - 2 * p); return x.toFixed(1) + ',' + y.toFixed(1); }).join(' ');
  },
  // Full-width line chart (with shaded area) returned as an SVG markup string.
  lineSvg(vals, color) {
    const w = 480, h = 116, pl = 14, pr = 10, pt = 14, pb = 16;
    const mn = Math.min(...vals), mx = Math.max(...vals), r = (mx - mn) || 1;
    const X = i => pl + i * (w - pl - pr) / (vals.length - 1);
    const Y = v => pt + (1 - (v - mn) / r) * (h - pt - pb);
    const pts = vals.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ');
    const area = 'M' + X(0).toFixed(1) + ',' + (h - pb) + ' L' + vals.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' L') + ' L' + X(vals.length - 1).toFixed(1) + ',' + (h - pb) + ' Z';
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block">`
      + `<line x1="${pl}" y1="${h - pb}" x2="${w - pr}" y2="${h - pb}" stroke="#EEF0F3" stroke-width="1"/>`
      + `<path d="${area}" fill="${color}" opacity="0.09"/>`
      + `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
      + `<circle cx="${X(vals.length - 1).toFixed(1)}" cy="${Y(vals[vals.length - 1]).toFixed(1)}" r="3.5" fill="${color}"/>`
      + `</svg>`;
  },
  // Full-width bar chart (last 3 bars emphasized) as an SVG markup string.
  barSvg(vals, color) {
    const w = 480, h = 116, pl = 14, pr = 10, pt = 14, pb = 16, n = vals.length;
    const mx = Math.max(...vals) || 1, slot = (w - pl - pr) / n, gap = 3.5, bw = slot - gap;
    let bars = '';
    vals.forEach((v, i) => { const bh = (v / mx) * (h - pt - pb); bars += `<rect x="${(pl + i * slot + gap / 2).toFixed(1)}" y="${((h - pb) - bh).toFixed(1)}" width="${Math.max(1, bw).toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" fill="${color}" opacity="${i >= n - 3 ? 1 : 0.42}"/>`; });
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block">`
      + `<line x1="${pl}" y1="${h - pb}" x2="${w - pr}" y2="${h - pb}" stroke="#EEF0F3" stroke-width="1"/>`
      + bars + `</svg>`;
  }
});

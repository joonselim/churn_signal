"use strict";

// ---------- view-model builders ----------
// Convert derived agency data into the flat shapes the renderers consume.
Object.assign(App, {
  toRow(c) {
    const a = c.a, s = a.signals, t = c.tier, score = c.cur.score;
    const delta = score - c.prev.score, up = delta > 0;
    const isRisk = t.key === 'AtRisk' || t.key === 'Critical';
    const sv = a.history.slice(8).map(h => h.spend);
    const first = sv[0], last = sv[sv.length - 1];
    return {
      id: a.id, name: a.name, region: a.region, owner: a.owner, vertical: a.vertical,
      tierLabel: t.label, tierFg: t.fg, tierBg: t.bg, tierDot: t.dot,
      score,
      arrowText: delta === 0 ? '0' : (up ? '▲ ' : '▼ ') + Math.abs(delta),
      arrowColor: delta === 0 ? '#9AA1A9' : up ? '#C01526' : '#0F7A52',
      spendText: this.fmtMoney(a.totalSpend),
      atRiskText: isRisk ? this.fmtMoney(a.totalSpend) + ' at risk' : 'On pace',
      atRiskColor: isRisk ? '#B5490C' : '#9AA1A9',
      driverText: this.driverLabel(c.driverKey, s), driverFg: t.fg, driverBg: t.bg,
      action: this.actionFor(c.driverKey, s),
      sparkPoints: this.sparkPoints(sv),
      sparkColor: last < first * 0.985 ? '#D32436' : last > first * 1.015 ? '#16A06B' : '#9AA1A9'
    };
  },
  toDetail(c) {
    const a = c.a, s = a.signals, t = c.tier, cur = c.cur, prev = c.prev;
    const score = cur.score, ds = score - prev.score;
    const defs = [
      { k: 'pacing', label: 'Pacing decline', w: 25, val: this.pct(s.pacingDelta) },
      { k: 'spend', label: 'Spend trend (MoM)', w: 20, val: this.pct(s.spendTrendMoM) },
      { k: 'camp', label: 'Active campaigns', w: 15, val: this.pct(s.campaignCountDelta) },
      { k: 'roas', label: 'Performance (ROAS)', w: 15, val: this.pct(s.roasDelta) },
      { k: 'opt', label: 'Days since optimization', w: 10, val: s.daysSinceOptimization + 'd' },
      { k: 'contact', label: 'Days since rep contact', w: 10, val: s.daysSinceContact + 'd' },
      { k: 'tickets', label: 'Unresolved tickets', w: 5, val: String(s.openTickets) }
    ];
    const signalRows = defs.map(df => {
      const norm = cur.nz[df.k], pn = prev.nz[df.k];
      const worse = norm > pn + 0.5, better = norm < pn - 0.5;
      const isTop = df.k === c.driverKey;
      return {
        label: df.label, valueText: df.val, weightText: df.w + '%',
        contribPts: Math.round(cur.contribs[df.k]), barWidth: Math.round(norm), barColor: this.barColor(norm),
        deltaText: worse ? '▲ worsening' : better ? '▼ improving' : '— stable',
        deltaColor: worse ? '#C01526' : better ? '#0F7A52' : '#9AA1A9',
        rowBg: isTop ? '#FBFAF7' : '#fff'
      };
    });
    const spend = a.history.map(h => h.spend), camps = a.history.map(h => h.camp), roas = a.history.map(h => h.roas);
    return {
      name: a.name, region: a.region, owner: a.owner, vertical: a.vertical, advertisers: a.advertisers, spendText: this.fmtMoney(a.totalSpend),
      tierLabel: t.label, tierFg: t.fg, tierBg: t.bg, tierDot: t.dot, score,
      scoreArrow: ds > 0 ? '▲ +' + ds + ' this week' : ds < 0 ? '▼ ' + ds + ' this week' : '— flat',
      scoreArrowColor: ds > 0 ? '#C01526' : ds < 0 ? '#0F7A52' : '#9AA1A9',
      insight: this.buildInsight(a, c), insightBg: t.bg, insightFg: t.fg,
      productLede: this.buildProductLede(a, c),
      products: a.products.slice().sort((p, q) => (p.momPct + p.roasDeltaPct) - (q.momPct + q.roasDeltaPct)).map(p => ({
        name: p.name,
        status: p.status,
        statusColor: p.status === 'Falling' ? '#D32436' : p.status === 'Growing' ? '#16A06B' : '#B6B3AA',
        barWidth: p.sharePct,
        metaText: p.sharePct + '% · ' + this.fmtMoney(p.spendMo) + '/mo',
        momText: this.pct(p.momPct),
        momColor: p.momPct <= -1 ? '#C01526' : p.momPct >= 1 ? '#0F7A52' : '#9AA1A9',
        roasText: p.roas.toFixed(1) + '×',
        roasDeltaText: this.pct(p.roasDeltaPct),
        roasDeltaColor: p.roasDeltaPct <= -1 ? '#C01526' : p.roasDeltaPct >= 1 ? '#0F7A52' : '#9AA1A9'
      })),
      plays: this.buildPlays(a, c),
      signalRows,
      spendChart: this.lineSvg(spend, t.dot),
      campaignChart: this.barSvg(camps, '#8A929B'),
      roasChart: this.lineSvg(roas, s.roasDelta >= 0 ? '#16A06B' : '#D32436'),
      timeline: this.buildTimeline(a, c)
    };
  },

  // Compute every value the template needs: KPIs, filter options, filtered+
  // sorted rows, seasonality state, and the selected detail panel.
  renderVals() {
    const S = this.state, on = S.seasonalOn;
    const computed = S.agencies.map(a => this.derive(a, on));
    const risky = computed.filter(c => c.tier.key === 'AtRisk' || c.tier.key === 'Critical');
    const atRiskCount = risky.length;
    const spendAtRisk = risky.reduce((s, c) => s + c.a.totalSpend, 0);
    const newAlerts = computed.filter(c => this.tierRank(c.prevTier.key) < this.tierRank(c.tier.key)).length;

    let reclass = 0;
    S.agencies.forEach(a => { if (a.seasonal) { const off = this.tierOf(this.computeScore(a.signals, false, a).score).label; const onl = this.tierOf(this.computeScore(a.signals, true, a).score).label; if (off !== onl) reclass++; } });

    const q = (S.q || '').toLowerCase();
    let arr = computed.filter(c => {
      if (S.fVertical !== 'All' && c.a.vertical !== S.fVertical) return false;
      if (S.fRegion !== 'All' && c.a.region !== S.fRegion) return false;
      if (S.fOwner !== 'All' && c.a.owner !== S.fOwner) return false;
      if (S.fTier !== 'All' && c.tier.label !== S.fTier) return false;
      if (q && !(c.a.name.toLowerCase().includes(q) || c.a.owner.toLowerCase().includes(q) || c.a.vertical.toLowerCase().includes(q))) return false;
      return true;
    });
    const sk = S.sortKey, dir = S.sortDir;
    arr.sort((x, y) => {
      if (sk === 'name') return dir * x.a.name.localeCompare(y.a.name);
      if (sk === 'spend') return dir * (x.a.totalSpend - y.a.totalSpend);
      return dir * (x.cur.score - y.cur.score);
    });

    const uniq = f => ['All', ...Array.from(new Set(S.agencies.map(f)))];
    const sel = S.selectedId ? computed.find(c => c.a.id === S.selectedId) : null;

    return {
      monitored: 248, atRiskCount,
      spendAtRiskText: this.fmtMoney(spendAtRisk), newAlerts,
      verticalOpts: uniq(a => a.vertical), regionOpts: uniq(a => a.region), ownerOpts: uniq(a => a.owner),
      tierOpts: ['All', 'Critical', 'At-Risk', 'Watch', 'Healthy'],
      fVertical: S.fVertical, fRegion: S.fRegion, fOwner: S.fOwner, fTier: S.fTier, q: S.q,
      seasonalOn: on,
      seasonalBg: on ? '#E7F4EE' : '#fff',
      seasonalBorder: on ? '#BFE3D1' : '#E0E3E8',
      seasonalTrack: on ? '#16A06B' : '#CDD2D8',
      seasonalKnob: on ? '17px' : '2px',
      seasonalText: on ? '#0F7A52' : '#3A3F45',
      seasonalNote: on ? '✓ Seasonality on — ' + reclass + ' seasonal account' + (reclass === 1 ? '' : 's') + ' reclassified' : '',
      isTable: S.layout === 'table', isCards: S.layout === 'cards',
      tableTabBg: S.layout === 'table' ? '#fff' : 'transparent', tableTabFg: S.layout === 'table' ? '#191C20' : '#727A83', tableTabShadow: S.layout === 'table' ? '0 1px 2px rgba(0,0,0,.08)' : 'none',
      cardsTabBg: S.layout === 'cards' ? '#fff' : 'transparent', cardsTabFg: S.layout === 'cards' ? '#191C20' : '#727A83', cardsTabShadow: S.layout === 'cards' ? '0 1px 2px rgba(0,0,0,.08)' : 'none',
      rows: arr.map(c => this.toRow(c)),
      resultCount: arr.length,
      panelOpen: !!sel,
      selected: sel ? this.toDetail(sel) : null
    };
  }
});

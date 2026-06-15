"use strict";

// ---------- scoring ----------
// Transparent weighted-sum model: each signal is normalized to 0..100
// (higher = more risk), then blended by its weight into a single score.
Object.assign(App, {
  normSignals(s) {
    const c = x => Math.max(0, Math.min(1, x));
    return {
      pacing: c((8 - s.pacingDelta) / 45) * 100,
      spend: c((6 - s.spendTrendMoM) / 30) * 100,
      camp: c((5 - s.campaignCountDelta) / 35) * 100,
      roas: c((5 - s.roasDelta) / 30) * 100,
      opt: c((s.daysSinceOptimization - 3) / 30) * 100,
      contact: c((s.daysSinceContact - 5) / 40) * 100,
      tickets: c(s.openTickets / 5) * 100
    };
  },
  computeScore(signals, seasonalOn, a) {
    let s = Object.assign({}, signals);
    // Seasonality-adjusted: add the expected seasonal dip back so a normal
    // seasonal slowdown stops reading as churn.
    if (seasonalOn && a.seasonal) { s.pacingDelta += (a.seasonalDip || 0); s.spendTrendMoM += (a.seasonalSpendDip || 0); }
    const nz = this.normSignals(s);
    const W = { pacing: .25, spend: .20, camp: .15, roas: .15, opt: .10, contact: .10, tickets: .05 };
    let score = 0; const contribs = {};
    for (const k in W) { const v = W[k] * nz[k]; contribs[k] = v; score += v; }
    return { score: Math.round(score), nz, contribs };
  },
  tierOf(score) {
    if (score <= 30) return { key: 'Healthy', label: 'Healthy', fg: '#0F7A52', bg: '#E7F4EE', dot: '#16A06B' };
    if (score <= 55) return { key: 'Watch', label: 'Watch', fg: '#8A6310', bg: '#FAF0D6', dot: '#D9A327' };
    if (score <= 75) return { key: 'AtRisk', label: 'At-Risk', fg: '#B5490C', bg: '#FBE7DA', dot: '#E2700F' };
    return { key: 'Critical', label: 'Critical', fg: '#BC1426', bg: '#FBE1E3', dot: '#D32436' };
  },
  tierRank(k) { return { Healthy: 0, Watch: 1, AtRisk: 2, Critical: 3 }[k]; },
  maxKey(o) { let mk = null, mv = -1; for (const k in o) { if (o[k] > mv) { mv = o[k]; mk = k; } } return mk; },
  derive(a, on) {
    const cur = this.computeScore(a.signals, on, a);
    const prev = this.computeScore(a.prevSignals, on, a);
    return { a, cur, prev, tier: this.tierOf(cur.score), prevTier: this.tierOf(prev.score), driverKey: this.maxKey(cur.contribs) };
  }
});

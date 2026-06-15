"use strict";

// ---------- insight, retention plays, timeline ----------
// The "conclusion first" layer: turn raw signals into a sentence, a short
// list of recommended plays, and an activity timeline.
Object.assign(App, {
  buildInsight(a, c) {
    const s = a.signals;
    if (a.seasonal && this.state.seasonalOn) return 'Adjusted for seasonality, this account is back in normal range — the recent dip matches its historical ' + a.vertical + ' Q-pattern. This is not churn; redirect attention to a real risk.';
    if (a.seasonal) return 'Spend is down ' + this.pct(s.spendTrendMoM) + ' MoM, but ' + a.vertical + ' dips this quarter every year. Toggle seasonality-adjusted to test whether this is real churn or a seasonal trap.';
    if (s.roasDelta > 5 && s.pacingDelta < -22) return 'Performance is strong (ROAS ' + this.pct(s.roasDelta) + ') yet pacing fell ' + this.pct(s.pacingDelta) + '. Budget is likely shifting to a competitor — this is a defection signal, not a performance problem.';
    if (c.tier.key === 'Critical') return 'This is sliding on nearly every signal at once — pacing ' + this.pct(s.pacingDelta) + ', spend ' + this.pct(s.spendTrendMoM) + ', ROAS ' + this.pct(s.roasDelta) + '. A save-or-lose week.';
    if (s.pacingDelta < -20 && s.campaignCountDelta < -12 && s.spendTrendMoM > -14) return 'Spend still looks healthy, but pacing (' + this.pct(s.pacingDelta) + ') and active campaigns (' + this.pct(s.campaignCountDelta) + ') have already turned. This is early, quiet churn — flag it before budget is formally pulled.';
    if (s.roasDelta < -5) return 'Performance is slipping (ROAS ' + this.pct(s.roasDelta) + '). Results tend to lead budget — rebuild top campaigns now, before spend follows.';
    if (s.daysSinceContact > 21) return 'No rep contact in ' + s.daysSinceContact + ' days and risk is climbing. The relationship is cooling; re-engage before a competitor does.';
    return 'Risk is elevated and trending up. The dominant driver is ' + this.driverLabel(c.driverKey, s).toLowerCase() + ' — act on it this week.';
  },
  // One-line read on which product lines are dragging the account down.
  buildProductLede(a, c) {
    const s = a.signals;
    const sorted = a.products.slice().sort((p, q) => (p.momPct + p.roasDeltaPct) - (q.momPct + q.roasDeltaPct));
    const worst = sorted[0], best = sorted[sorted.length - 1];
    if (a.seasonal && this.state.seasonalOn) return "Across products the dip is broad and shallow — consistent with a seasonal pullback, not a single failing line.";
    if (s.roasDelta > 5 && s.spendTrendMoM < -8) return "Spend is easing across every line while ROAS holds (" + best.name + " " + best.roas.toFixed(1) + "×, " + worst.name + " " + worst.roas.toFixed(1) + "×) — budget looks redirected, not lost to performance.";
    if (worst.momPct < -12) return "Most of the pullback sits in " + worst.name + " (" + this.pct(worst.momPct) + " spend, ROAS " + worst.roas.toFixed(1) + "× at " + this.pct(worst.roasDeltaPct) + ")" + (best.momPct > 4 ? ", while " + best.name + " is still growing." : ".");
    return "No single line is collapsing — spend is holding across products, so the risk is upstream in pacing, not yet in realized spend.";
  },
  buildPlays(a, c) {
    const s = a.signals, out = [];
    if (a.seasonal) out.push({ tag: 'Seasonality', title: 'Confirm against last year', body: 'Compare this quarter to the same period last year before escalating — ' + a.vertical + ' typically dips now. Use the seasonality toggle to validate.' });
    if (s.roasDelta > 5 && s.pacingDelta < -22) out.push({ tag: 'Competitive', title: 'Competitive incentive review', body: 'Performance is strong but pacing is dropping — budget is likely moving to a competitor. Offer an incentive or co-op package to defend share.' });
    if (s.pacingDelta < -20 && s.campaignCountDelta < -12) out.push({ tag: 'Win-back', title: 'Book a win-back QBR', body: 'Pacing and active campaigns are falling together — the classic quiet-churn pattern. Rebuild the roadmap before budget is pulled.' });
    if (s.roasDelta < -5) out.push({ tag: 'Performance', title: 'Run an optimization workshop', body: 'ROAS is down ' + this.pct(s.roasDelta) + '. Run a hands-on session on top campaigns before weak results push budget out.' });
    if (s.daysSinceContact > 21) out.push({ tag: 'Relationship', title: 'Re-engage the account', body: 'No rep contact in ' + s.daysSinceContact + ' days. Book a relationship call this week to reopen the channel.' });
    if (s.openTickets >= 2) out.push({ tag: 'Support', title: 'Clear the support backlog', body: s.openTickets + ' unresolved tickets are eroding trust. Escalate and close them before the next review.' });
    if (out.length === 0) out.push({ tag: 'Maintain', title: 'Maintain cadence', body: 'No acute signals. Keep the regular optimization and check-in rhythm and re-check next week.' });
    return out.slice(0, 3);
  },
  buildTimeline(a, c) {
    const s = a.signals, muted = '#9AA1A9', red = '#D32436', orange = '#E2700F', amber = '#D9A327', green = '#16A06B';
    const ring = hex => hex === muted ? '#F0F1F4' : hex === red ? '#FBE1E3' : hex === orange ? '#FBE7DA' : hex === amber ? '#FAF0D6' : '#E7F4EE';
    const ev = [
      { label: 'Last optimization', sub: s.daysSinceOptimization + ' days ago', color: s.daysSinceOptimization > 21 ? orange : muted },
      { label: 'Last rep contact', sub: s.daysSinceContact + ' days ago', color: s.daysSinceContact > 21 ? orange : muted },
      s.openTickets > 0 ? { label: 'Open support tickets', sub: s.openTickets + ' unresolved', color: s.openTickets >= 2 ? red : amber } : null,
      { label: 'Spend trend', sub: this.pct(s.spendTrendMoM) + ' month-over-month', color: s.spendTrendMoM < -8 ? red : s.spendTrendMoM < 0 ? amber : green },
      { label: 'Pacing', sub: this.pct(s.pacingDelta) + ' vs prior average', color: s.pacingDelta < -15 ? red : s.pacingDelta < 0 ? amber : muted }
    ].filter(Boolean);
    ev.forEach(e => e.ring = ring(e.color));
    return ev;
  }
});

"use strict";

// ---------- data ----------
// Seeded generator so the demo shows identical data every load.
// Five "crafted" agencies carry the deliberate story cases; the rest are random.
Object.assign(App, {
  buildAgencies() {
    let seed = 20260614;
    const rng = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const verticals = ['CPG', 'Gaming/RMG', 'Entertainment', 'Retail', 'Finance', 'Beauty'];
    const regions = ['US-West', 'US-East', 'US-Central'];
    const owners = ['Natalia Reyes', 'Diego Marin', 'Priya Anand', 'Marcus Cole', 'Sofia Lindqvist', 'Tomás Vidal'];
    const names = ['Cedar Vale Media', 'Vantage Digital', 'Halcyon Partners', 'Pinnacle Labs', 'Meridian Group', 'Kestrel Studios', 'Solstice Collective', 'Ironwood Media', 'Bluewater Digital', 'Coastal Partners', 'Summit Row Labs', 'Lantern Group', 'Granite Studios', 'Harbor Point Media', 'Vertex Digital', 'Lumen Collective', 'Atlas Partners', 'Foundry Labs', 'Crestline Group', 'Junction Studios', 'Wildfire Media'];
    const pick = arr => arr[Math.floor(rng() * arr.length)];

    const list = [];
    const crafted = [
      { name: 'Brightwave Media', vertical: 'Gaming/RMG', region: 'US-West', owner: 'Natalia Reyes', advertisers: 14, totalSpend: 1280000, seasonal: false, signals: { pacingDelta: -36, spendTrendMoM: -6, campaignCountDelta: -31, roasDelta: -9, daysSinceOptimization: 23, daysSinceContact: 17, openTickets: 2 } },
      { name: 'Northgate Digital', vertical: 'Retail', region: 'US-East', owner: 'Diego Marin', advertisers: 11, totalSpend: 940000, seasonal: false, signals: { pacingDelta: -43, spendTrendMoM: -19, campaignCountDelta: -12, roasDelta: 14, daysSinceOptimization: 9, daysSinceContact: 27, openTickets: 1 } },
      { name: 'Maplewood Collective', vertical: 'CPG', region: 'US-Central', owner: 'Priya Anand', advertisers: 16, totalSpend: 1620000, seasonal: true, seasonalDip: 30, seasonalSpendDip: 28, signals: { pacingDelta: -34, spendTrendMoM: -30, campaignCountDelta: -12, roasDelta: -2, daysSinceOptimization: 12, daysSinceContact: 13, openTickets: 0 } },
      { name: 'Redpine Media', vertical: 'Beauty', region: 'US-West', owner: 'Sofia Lindqvist', advertisers: 8, totalSpend: 760000, seasonal: false, signals: { pacingDelta: -48, spendTrendMoM: -34, campaignCountDelta: -30, roasDelta: -22, daysSinceOptimization: 33, daysSinceContact: 38, openTickets: 4 } },
      { name: 'Saltbox Partners', vertical: 'Finance', region: 'US-East', owner: 'Marcus Cole', advertisers: 6, totalSpend: 540000, seasonal: false, signals: { pacingDelta: -40, spendTrendMoM: -28, campaignCountDelta: -22, roasDelta: -14, daysSinceOptimization: 26, daysSinceContact: 24, openTickets: 3 } }
    ];
    crafted.forEach((c, i) => { c.id = 'ag' + i; list.push(c); });

    for (let i = 0; i < 19; i++) {
      const seasonal = rng() < 0.12;
      const a = {
        id: 'ag' + (i + 5),
        name: names[i],
        vertical: pick(verticals), region: pick(regions), owner: pick(owners),
        advertisers: 4 + Math.floor(rng() * 18),
        totalSpend: Math.round((200000 + rng() * 2200000) / 10000) * 10000,
        seasonal: seasonal,
        seasonalDip: seasonal ? 18 + Math.round(rng() * 10) : 0,
        seasonalSpendDip: seasonal ? 16 + Math.round(rng() * 8) : 0,
        signals: {
          pacingDelta: Math.round(8 - rng() * rng() * 60),
          spendTrendMoM: Math.round(6 - rng() * rng() * 42),
          campaignCountDelta: Math.round(6 - rng() * rng() * 40),
          roasDelta: Math.round(9 - rng() * rng() * 34),
          daysSinceOptimization: Math.round(3 + rng() * 40),
          daysSinceContact: Math.round(3 + rng() * rng() * 58),
          openTickets: rng() < 0.5 ? 0 : Math.floor(rng() * 6)
        }
      };
      list.push(a);
    }

    // Last-week snapshot (for the week-over-week arrow) + 16-week history series.
    list.forEach(a => {
      const s = a.signals;
      const rising = rng() < 0.72;
      const k = rising ? 1 : -1;
      a.prevSignals = {
        pacingDelta: s.pacingDelta + k * (6 + Math.round(rng() * 8)),
        spendTrendMoM: s.spendTrendMoM + k * (3 + Math.round(rng() * 6)),
        campaignCountDelta: s.campaignCountDelta + k * (4 + Math.round(rng() * 6)),
        roasDelta: s.roasDelta + k * (2 + Math.round(rng() * 5)),
        daysSinceOptimization: Math.max(0, s.daysSinceOptimization - k * 7),
        daysSinceContact: Math.max(0, s.daysSinceContact - k * 7),
        openTickets: Math.max(0, s.openTickets - (rising ? 1 : 0))
      };
      const wk = a.totalSpend / 4;
      const baseCamp = 16 + a.advertisers * 3;
      const baseRoas = 2 + rng() * 2.4;
      a.history = [];
      for (let i = 0; i < 16; i++) {
        const t = i / 15;
        const ramp = t < 0.5 ? 0 : (t - 0.5) / 0.5;
        a.history.push({
          spend: Math.round(wk * (1 + (s.spendTrendMoM / 100) * ramp) * (1 + (rng() - 0.5) * 0.05)),
          camp: Math.max(1, Math.round(baseCamp * (1 + (s.campaignCountDelta / 100) * ramp))),
          roas: +(baseRoas * (1 + (s.roasDelta / 100) * ramp)).toFixed(2)
        });
      }
      // ---- product (품목) breakdown ----
      // Spread the account's spend over a few product lines, then push most of
      // the decline onto the dominant line so the panel can name what's slipping.
      const pools = {
        'Beauty': ['CeraVe Moisturizer', 'Dior Sauvage', 'Fenty Gloss Bomb', 'Olaplex No.3'],
        'Retail': ['Lululemon Align', 'Nike Air Force 1', 'Dyson V15', 'Ray-Ban Aviator'],
        'CPG': ['Doritos Nacho', 'Coca-Cola Zero', 'Tide Pods', 'Dove Body Wash'],
        'Gaming/RMG': ['Candy Crush', 'Coin Master', 'Clash of Clans', 'DraftKings'],
        'Entertainment': ['Netflix', 'Ticketmaster', 'Spotify Premium', 'Disney+'],
        'Finance': ['Chase Sapphire', 'Robinhood', 'Lemonade', 'SoFi Loans']
      };
      const pool = (pools[a.vertical] || ['Line A', 'Line B', 'Line C', 'Line D']).slice();
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
      const chosen = pool.slice(0, 3 + (rng() < 0.5 ? 0 : 1));
      let shares = chosen.map(() => 0.5 + rng());
      const ssum = shares.reduce((x, y) => x + y, 0);
      shares = shares.map(v => v / ssum);
      const dev = chosen.map(() => (rng() * 2 - 1) * 16);
      const dragIdx = shares.indexOf(Math.max(...shares));
      if (s.spendTrendMoM < -8) dev[dragIdx] -= 16 + rng() * 12;
      const dmean = dev.reduce((x, d, i) => x + shares[i] * d, 0);
      const rmean = dev.reduce((x, d, i) => x + shares[i] * ((d - dmean) * 0.16), 0);
      a.products = chosen.map((name, i) => {
        const momPct = Math.round(s.spendTrendMoM + (dev[i] - dmean));
        const roasDeltaPct = Math.round(s.roasDelta + ((dev[i] - dmean) * 0.16 - rmean) + (rng() * 2 - 1) * 4);
        const roas = +Math.max(0.6, baseRoas * (1 + roasDeltaPct / 130) + (rng() - 0.5) * 0.3).toFixed(2);
        const status = (momPct < -10 || roasDeltaPct < -10) ? 'Falling' : (momPct > 6 ? 'Growing' : 'Steady');
        return { name, sharePct: Math.round(shares[i] * 100), spendMo: Math.round(a.totalSpend * shares[i]), momPct, roas, roasDeltaPct, status };
      });
    });
    return list;
  }
});

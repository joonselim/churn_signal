"use strict";

// ---------- rendering ----------
// Re-renders the whole app from `renderVals()` into #app, then re-wires events.
// Search focus/caret are preserved across the full re-render.
Object.assign(App, {
  selectHtml(id, value, opts) {
    const optsHtml = opts.map(o => `<option value="${this.esc(o)}"${o === value ? ' selected' : ''}>${this.esc(o)}</option>`).join('');
    const caret = "url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2210%22 height=%2210%22><path d=%22M1 3l4 4 4-4%22 stroke=%22%23727A83%22 stroke-width=%221.5%22 fill=%22none%22/></svg>')";
    return `<select data-select="${id}" style="border:1px solid #E0E3E8;background:#fff;border-radius:9px;height:38px;padding:0 28px 0 12px;font-size:13.5px;color:#3A3F45;background-image:${caret};background-repeat:no-repeat;background-position:right 11px center">${optsHtml}</select>`;
  },

  render() {
    const v = this.renderVals();
    const app = document.getElementById('app');

    // preserve search focus / caret across re-render
    const active = document.activeElement;
    const searchHadFocus = active && active.id === 'cr-search';
    const caret = searchHadFocus ? active.selectionStart : null;

    app.innerHTML = `
<div style="min-height:100vh;background:#F4F5F7">
  <div style="max-width:1340px;margin:0 auto;padding:28px 30px 80px">

    <header style="display:flex;align-items:flex-end;justify-content:space-between;gap:24px;flex-wrap:wrap;margin-bottom:22px">
      <div style="display:flex;align-items:center;gap:14px">
        <div style="width:38px;height:38px;border-radius:10px;background:#191C20;display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <div style="width:13px;height:13px;border-radius:50%;border:2.5px solid #fff"></div>
        </div>
        <div>
          <div style="font-size:21px;font-weight:700;letter-spacing:-0.02em;line-height:1.1">Churn Radar</div>
          <div style="font-size:13px;color:#727A83;margin-top:2px">Agency early-warning — flags risk before budget is formally pulled</div>
        </div>
      </div>
      <div style="text-align:right">
        <div data-action="open-pipeline" title="View the Python data pipeline & notebook" style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;font-size:10px;font-weight:600;color:#727A83;border:1px solid #E0E3E8;background:#fff;border-radius:6px;padding:2px 7px;margin-bottom:6px;letter-spacing:0.01em">
          <svg width="10" height="10" viewBox="0 0 16 16" fill="none"><path d="M6 4.5L2.5 8 6 11.5M10 4.5L13.5 8 10 11.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path></svg>Data pipeline
        </div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:12.5px;color:#3A3F45;font-weight:500">Week of Jun 9–13, 2026</div>
        <div style="font-size:12px;color:#9AA1A9;margin-top:3px">Top 24 of 248 monitored · weighted blend of 7 leading signals</div>
      </div>
    </header>

    <!-- KPI STRIP -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:18px">
      <div style="background:#fff;border:1px solid #E6E8EC;border-radius:14px;padding:16px 18px">
        <div style="font-size:12px;color:#727A83;font-weight:500;text-transform:uppercase;letter-spacing:0.04em">Agencies monitored</div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:31px;font-weight:600;letter-spacing:-0.02em;margin-top:8px;line-height:1">${v.monitored}</div>
        <div style="font-size:12px;color:#9AA1A9;margin-top:7px">24 surfaced by risk score</div>
      </div>
      <div style="background:#fff;border:1px solid #E6E8EC;border-radius:14px;padding:16px 18px">
        <div style="font-size:12px;color:#727A83;font-weight:500;text-transform:uppercase;letter-spacing:0.04em">At-Risk or Critical</div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:31px;font-weight:600;letter-spacing:-0.02em;margin-top:8px;line-height:1;color:#B5490C">${v.atRiskCount}</div>
        <div style="font-size:12px;color:#9AA1A9;margin-top:7px">need attention this week</div>
      </div>
      <div style="background:#fff;border:1px solid #E6E8EC;border-radius:14px;padding:16px 18px">
        <div style="font-size:12px;color:#727A83;font-weight:500;text-transform:uppercase;letter-spacing:0.04em">Spend at risk</div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:31px;font-weight:600;letter-spacing:-0.02em;margin-top:8px;line-height:1;color:#BC1426">${v.spendAtRiskText}</div>
        <div style="font-size:12px;color:#9AA1A9;margin-top:7px">monthly, At-Risk + Critical tiers</div>
      </div>
      <div style="background:#fff;border:1px solid #E6E8EC;border-radius:14px;padding:16px 18px">
        <div style="font-size:12px;color:#727A83;font-weight:500;text-transform:uppercase;letter-spacing:0.04em">New alerts this week</div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:31px;font-weight:600;letter-spacing:-0.02em;margin-top:8px;line-height:1">${v.newAlerts}</div>
        <div style="font-size:12px;color:#9AA1A9;margin-top:7px">crossed up into a higher tier</div>
      </div>
    </div>

    <!-- TOOLBAR -->
    <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:14px">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <div style="position:relative;display:flex;align-items:center">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" style="position:absolute;left:11px;pointer-events:none"><circle cx="11" cy="11" r="7" stroke="#9AA1A9" stroke-width="2"></circle><path d="M20 20l-3.5-3.5" stroke="#9AA1A9" stroke-width="2" stroke-linecap="round"></path></svg>
          <input id="cr-search" type="text" placeholder="Search agency, owner…" value="${this.esc(v.q)}" style="border:1px solid #E0E3E8;background:#fff;border-radius:9px;height:38px;padding:0 12px 0 32px;font-size:13.5px;width:210px;outline:none;color:#191C20">
        </div>
        ${this.selectHtml('fTier', v.fTier, v.tierOpts)}
        ${this.selectHtml('fVertical', v.fVertical, v.verticalOpts)}
        ${this.selectHtml('fOwner', v.fOwner, v.ownerOpts)}
        ${this.selectHtml('fRegion', v.fRegion, v.regionOpts)}
      </div>

      <div style="display:flex;align-items:center;gap:14px">
        <div data-action="toggle-seasonal" style="display:flex;align-items:center;gap:10px;cursor:pointer;border:1px solid ${v.seasonalBorder};background:${v.seasonalBg};border-radius:10px;height:38px;padding:0 13px" title="Add back the expected seasonal dip for seasonal verticals. Real churn stays flagged; seasonal dips disappear.">
          <div style="width:34px;height:19px;border-radius:11px;background:${v.seasonalTrack};position:relative;transition:background .15s">
            <div style="width:15px;height:15px;border-radius:50%;background:#fff;position:absolute;top:2px;left:${v.seasonalKnob};transition:left .15s;box-shadow:0 1px 2px rgba(0,0,0,.25)"></div>
          </div>
          <div style="font-size:13px;font-weight:600;color:${v.seasonalText};white-space:nowrap">Seasonality-adjusted</div>
        </div>
        <div style="display:flex;background:#ECEEF1;border-radius:9px;padding:3px;gap:2px">
          <div data-action="layout-table" style="display:flex;align-items:center;gap:6px;padding:6px 12px;border-radius:7px;font-size:13px;font-weight:600;cursor:pointer;background:${v.tableTabBg};color:${v.tableTabFg};box-shadow:${v.tableTabShadow}">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M1.5 4h13M1.5 8h13M1.5 12h13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path></svg>Table</div>
          <div data-action="layout-cards" style="display:flex;align-items:center;gap:6px;padding:6px 12px;border-radius:7px;font-size:13px;font-weight:600;cursor:pointer;background:${v.cardsTabBg};color:${v.cardsTabFg};box-shadow:${v.cardsTabShadow}">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.2" stroke="currentColor" stroke-width="1.5"></rect><rect x="9" y="1.5" width="5.5" height="5.5" rx="1.2" stroke="currentColor" stroke-width="1.5"></rect><rect x="1.5" y="9" width="5.5" height="5.5" rx="1.2" stroke="currentColor" stroke-width="1.5"></rect><rect x="9" y="9" width="5.5" height="5.5" rx="1.2" stroke="currentColor" stroke-width="1.5"></rect></svg>Cards</div>
        </div>
      </div>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;min-height:18px">
      <div style="font-size:12.5px;color:#9AA1A9">${v.resultCount} agencies · sorted by risk score, highest first</div>
      <div style="font-size:12.5px;color:#0F7A52;font-weight:600">${this.esc(v.seasonalNote)}</div>
    </div>

    ${v.isTable ? this.renderTable(v) : this.renderCards(v)}

  </div>

  ${v.panelOpen ? this.renderPanel(v) : ''}
  ${this.state.pipelineOpen ? this.renderPipeline() : ''}
</div>`;

    this.attach();

    if (searchHadFocus) {
      const inp = document.getElementById('cr-search');
      if (inp) { inp.focus(); try { inp.setSelectionRange(caret, caret); } catch (e) {} }
    }
  },

  renderTable(v) {
    const cols = '104px minmax(160px,1.3fr) 112px 104px 124px 152px minmax(170px,1.5fr) 150px';
    const rows = v.rows.map(row => `
      <div data-action="row" data-id="${row.id}" class="cr-row" style="display:grid;grid-template-columns:${cols};align-items:center;gap:14px;padding:15px 18px;border-top:1px solid #F0F1F4;cursor:pointer">
        <div>
          <span style="display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:7px;background:${row.tierBg};color:${row.tierFg};font-size:12px;font-weight:600;white-space:nowrap">
            <span style="width:7px;height:7px;border-radius:50%;background:${row.tierDot}"></span>${row.tierLabel}
          </span>
        </div>
        <div style="min-width:0">
          <div style="font-size:14.5px;font-weight:600;letter-spacing:-0.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${this.esc(row.name)}</div>
          <div style="font-size:12px;color:#9AA1A9;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${this.esc(row.region)} · ${this.esc(row.owner)}</div>
        </div>
        <div style="display:flex;align-items:baseline;gap:7px">
          <span style="font-family:'IBM Plex Mono',monospace;font-size:23px;font-weight:600;letter-spacing:-0.02em">${row.score}</span>
          <span style="font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;color:${row.arrowColor}">${row.arrowText}</span>
        </div>
        <div style="font-size:13px;color:#3A3F45">${this.esc(row.vertical)}</div>
        <div>
          <div style="font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:500">${row.spendText}</div>
          <div style="font-size:11.5px;color:${row.atRiskColor};margin-top:2px">${row.atRiskText}</div>
        </div>
        <div>
          <span style="display:inline-block;padding:4px 9px;border-radius:7px;background:${row.tierBg};color:${row.tierFg};font-size:12px;font-weight:600;font-family:'IBM Plex Mono',monospace">${this.esc(row.driverText)}</span>
        </div>
        <div style="font-size:13px;color:#3A3F45;line-height:1.35">${this.esc(row.action)}</div>
        <div style="display:flex;justify-content:flex-end">
          <svg viewBox="0 0 140 34" width="140" height="34" style="overflow:visible">
            <polyline points="${row.sparkPoints}" fill="none" stroke="${row.sparkColor}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"></polyline>
          </svg>
        </div>
      </div>`).join('');

    return `
    <div style="background:#fff;border:1px solid #E6E8EC;border-radius:14px;overflow:hidden">
      <div style="display:grid;grid-template-columns:${cols};align-items:center;gap:14px;padding:13px 18px;background:#FBFBFC;border-bottom:1px solid #EAECEF;font-size:11.5px;color:#8A929B;font-weight:600;text-transform:uppercase;letter-spacing:0.04em">
        <div>Tier</div>
        <div data-action="sort-name" style="cursor:pointer;display:flex;align-items:center;gap:4px">Agency <span style="color:#C2C8D0">⇅</span></div>
        <div data-action="sort-score" style="cursor:pointer;display:flex;align-items:center;gap:4px">Risk score <span style="color:#C2C8D0">⇅</span></div>
        <div>Vertical</div>
        <div data-action="sort-spend" style="cursor:pointer;display:flex;align-items:center;gap:4px">Spend <span style="color:#C2C8D0">⇅</span></div>
        <div>Top driver</div>
        <div>Recommended action</div>
        <div>8-wk spend</div>
      </div>
      ${rows}
    </div>`;
  },

  renderCards(v) {
    const cards = v.rows.map(row => `
      <div data-action="row" data-id="${row.id}" class="cr-card" style="background:#fff;border:1px solid #E6E8EC;border-radius:14px;padding:0;cursor:pointer;overflow:hidden">
        <div style="height:4px;background:${row.tierDot}"></div>
        <div style="padding:16px 18px 18px">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px">
            <div style="min-width:0">
              <span style="display:inline-flex;align-items:center;gap:6px;padding:3px 9px;border-radius:7px;background:${row.tierBg};color:${row.tierFg};font-size:11.5px;font-weight:600;margin-bottom:9px;white-space:nowrap">
                <span style="width:7px;height:7px;border-radius:50%;background:${row.tierDot}"></span>${row.tierLabel}
              </span>
              <div style="font-size:16px;font-weight:600;letter-spacing:-0.01em">${this.esc(row.name)}</div>
              <div style="font-size:12px;color:#9AA1A9;margin-top:2px">${this.esc(row.vertical)} · ${this.esc(row.region)} · ${this.esc(row.owner)}</div>
            </div>
            <div style="text-align:right;flex-shrink:0">
              <div style="font-family:'IBM Plex Mono',monospace;font-size:30px;font-weight:600;letter-spacing:-0.02em;line-height:1">${row.score}</div>
              <div style="font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;color:${row.arrowColor};margin-top:3px">${row.arrowText}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;margin-top:14px;flex-wrap:wrap">
            <span style="display:inline-block;padding:4px 9px;border-radius:7px;background:${row.tierBg};color:${row.tierFg};font-size:12px;font-weight:600;font-family:'IBM Plex Mono',monospace">${this.esc(row.driverText)}</span>
            <span style="font-family:'IBM Plex Mono',monospace;font-size:13px;color:#3A3F45">${row.spendText}</span>
          </div>
          <div style="margin-top:13px;padding-top:13px;border-top:1px solid #F0F1F4;display:flex;align-items:center;justify-content:space-between;gap:12px">
            <div style="font-size:13px;color:#3A3F45;line-height:1.35">${this.esc(row.action)}</div>
            <svg viewBox="0 0 140 34" width="120" height="30" style="overflow:visible;flex-shrink:0"><polyline points="${row.sparkPoints}" fill="none" stroke="${row.sparkColor}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"></polyline></svg>
          </div>
        </div>
      </div>`).join('');
    return `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(372px,1fr));gap:14px">${cards}</div>`;
  },

  renderPanel(v) {
    const sel = v.selected;
    const plays = sel.plays.map(play => `
      <div style="border:1px solid #E6E8EC;border-radius:12px;padding:14px 16px;display:flex;gap:13px;align-items:flex-start">
        <div style="width:30px;height:30px;border-radius:8px;background:#F1F2F5;display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <div style="width:8px;height:8px;border-radius:2px;background:#191C20"></div>
        </div>
        <div>
          <div style="display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap"><span style="font-size:14px;font-weight:600;line-height:1.3">${this.esc(play.title)}</span><span style="font-size:10.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:#8A929B;background:#F1F2F5;padding:2px 7px;border-radius:5px;flex-shrink:0;white-space:nowrap;margin-top:1px">${this.esc(play.tag)}</span></div>
          <div style="font-size:13px;color:#5A616A;line-height:1.45;margin-top:5px">${this.esc(play.body)}</div>
        </div>
      </div>`).join('');

    const products = sel.products.map(p => `
      <div style="display:grid;grid-template-columns:1fr 92px 98px;gap:12px;align-items:center;padding:13px 16px;border-top:1px solid #F0F1F4">
        <div style="min-width:0">
          <div style="display:flex;align-items:center;gap:7px">
            <span style="width:7px;height:7px;border-radius:50%;background:${p.statusColor};flex-shrink:0"></span>
            <span style="font-size:13.5px;font-weight:600;color:#26271F">${this.esc(p.name)}</span>
            <span style="font-size:11px;font-weight:600;color:${p.statusColor}">${this.esc(p.status)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:9px;margin-top:8px">
            <div style="flex:1;max-width:150px;height:5px;border-radius:4px;background:#EEF0F3;overflow:hidden">
              <div style="height:100%;border-radius:4px;width:${p.barWidth}%;background:${p.statusColor};opacity:0.6"></div>
            </div>
            <span style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:#9AA1A9;white-space:nowrap">${this.esc(p.metaText)}</span>
          </div>
        </div>
        <div style="text-align:right;font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:600;color:${p.momColor}">${this.esc(p.momText)}</div>
        <div style="text-align:right">
          <div style="font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:600;color:#2A2E33">${this.esc(p.roasText)}</div>
          <div style="font-family:'IBM Plex Mono',monospace;font-size:11px;font-weight:600;color:${p.roasDeltaColor};margin-top:1px">${this.esc(p.roasDeltaText)}</div>
        </div>
      </div>`).join('');

    // External market context — real cached data (Google Trends + stock) matched
    // to each product by name. Independent of the churn score (shown as context).
    const extProducts = sel.products.filter(p => this.external[p.name]);
    const extCards = extProducts.map(p => {
      const e = this.external[p.name];
      const metric = (label, change, series, color) => {
        if (change == null || !series || !series.length) return '';
        const down = change < 0;
        const c = color || (down ? '#D32436' : change > 0 ? '#16A06B' : '#9AA1A9');
        const arrow = change > 0 ? '▲' : change < 0 ? '▼' : '—';
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:9px">
            <div style="min-width:0">
              <div style="font-size:11px;color:#9AA1A9">${label}</div>
              <div style="font-family:'IBM Plex Mono',monospace;font-size:13px;font-weight:600;color:${c};margin-top:1px">${arrow} ${Math.abs(change)}% <span style="color:#9AA1A9;font-weight:500">/ qtr</span></div>
            </div>
            <svg viewBox="0 0 140 34" width="118" height="30" style="overflow:visible;flex-shrink:0"><polyline points="${this.sparkPoints(series)}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"></polyline></svg>
          </div>`;
      };
      const stock = e.ticker
        ? metric(`Parent stock · ${this.esc(e.parent)} (${this.esc(e.ticker)})`, e.stockChangePct, e.stockSeries)
        : `<div style="font-size:11.5px;color:#B6B3AA;margin-top:9px">Parent stock · ${this.esc(e.parent)} — no public listing</div>`;
      return `
      <div style="border:1px solid #E6E8EC;border-radius:12px;padding:13px 15px">
        <div style="font-size:13.5px;font-weight:600;color:#26271F">${this.esc(p.name)}</div>
        ${metric('Search interest · Google Trends', e.trendChangePct, e.trendSeries, null)}
        ${stock}
      </div>`;
    }).join('');

    const sigs = sel.signalRows.map(sig => `
      <div style="padding:13px 16px;border-top:1px solid #F0F1F4;background:${sig.rowBg}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px">
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:13.5px;font-weight:600;color:#2A2E33">${this.esc(sig.label)}</span>
            <span style="font-size:11px;color:#9AA1A9">weight ${sig.weightText}</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span style="font-family:'IBM Plex Mono',monospace;font-size:13px;font-weight:600;color:#2A2E33">${this.esc(sig.valueText)}</span>
            <span style="font-size:11px;font-weight:600;color:${sig.deltaColor};width:78px;text-align:right">${sig.deltaText}</span>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <div style="flex:1;height:7px;border-radius:5px;background:#EEF0F3;overflow:hidden">
            <div style="height:100%;border-radius:5px;width:${sig.barWidth}%;background:${sig.barColor}"></div>
          </div>
          <span style="font-family:'IBM Plex Mono',monospace;font-size:11.5px;color:#727A83;width:74px;text-align:right">+${sig.contribPts} pts</span>
        </div>
      </div>`).join('');

    const timeline = sel.timeline.map(ev => `
      <div style="display:flex;gap:13px;align-items:flex-start;padding-bottom:14px;position:relative">
        <div style="width:11px;height:11px;border-radius:50%;background:${ev.color};margin-top:3px;flex-shrink:0;box-shadow:0 0 0 3px ${ev.ring}"></div>
        <div>
          <div style="font-size:13.5px;font-weight:600;color:#2A2E33">${this.esc(ev.label)}</div>
          <div style="font-size:12.5px;color:#8A929B;margin-top:1px">${this.esc(ev.sub)}</div>
        </div>
      </div>`).join('');

    return `
  <div>
    <div data-action="close" style="position:fixed;inset:0;background:rgba(22,25,30,.30);z-index:40"></div>
    <div style="position:fixed;top:0;right:0;bottom:0;width:560px;max-width:94vw;background:#fff;z-index:41;box-shadow:-18px 0 50px rgba(20,24,30,.16);overflow-y:auto">

      <div style="position:sticky;top:0;background:#fff;border-bottom:1px solid #EEF0F3;padding:20px 26px 18px;z-index:2">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px">
          <div>
            <span style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:7px;background:${sel.tierBg};color:${sel.tierFg};font-size:12px;font-weight:600;white-space:nowrap">
              <span style="width:7px;height:7px;border-radius:50%;background:${sel.tierDot}"></span>${sel.tierLabel}
            </span>
            <div style="font-size:22px;font-weight:700;letter-spacing:-0.02em;margin-top:10px">${this.esc(sel.name)}</div>
            <div style="font-size:13px;color:#727A83;margin-top:3px">${this.esc(sel.vertical)} · ${this.esc(sel.region)} · ${this.esc(sel.owner)} · ${sel.advertisers} advertisers · ${sel.spendText}/mo</div>
          </div>
          <div data-action="close" class="cr-closebtn" style="width:34px;height:34px;border-radius:9px;border:1px solid #E6E8EC;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0">
            <svg width="15" height="15" viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13" stroke="#727A83" stroke-width="1.7" stroke-linecap="round"></path></svg>
          </div>
        </div>
      </div>

      <div style="padding:22px 26px 40px">

        <div style="display:flex;align-items:center;gap:18px;margin-bottom:18px">
          <div style="flex-shrink:0;text-align:center;width:96px">
            <div style="font-family:'IBM Plex Mono',monospace;font-size:46px;font-weight:600;letter-spacing:-0.03em;line-height:1;color:${sel.tierDot}">${sel.score}</div>
            <div style="font-size:11px;color:#9AA1A9;margin-top:4px">risk score</div>
            <div style="font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;color:${sel.scoreArrowColor};margin-top:6px">${sel.scoreArrow}</div>
          </div>
          <div style="flex:1;background:${sel.insightBg};border-radius:12px;padding:15px 17px">
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:${sel.insightFg};margin-bottom:6px">Why this matters now</div>
            <div style="font-size:14px;line-height:1.5;color:#2A2E33">${this.esc(sel.insight)}</div>
          </div>
        </div>

        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#8A929B;margin:26px 0 10px">Where it's slipping — by product</div>
        <div style="font-size:13.5px;line-height:1.5;color:#3A3F45;margin-bottom:12px">${this.esc(sel.productLede)}</div>
        <div style="border:1px solid #E6E8EC;border-radius:12px;overflow:hidden">
          <div style="display:grid;grid-template-columns:1fr 92px 98px;gap:12px;padding:10px 16px;background:#FBFBFC;border-bottom:1px solid #EAECEF;font-size:10.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:#9AA1A9">
            <div>Product</div>
            <div style="text-align:right">Spend MoM</div>
            <div style="text-align:right">ROAS</div>
          </div>
          ${products}
        </div>

        ${extCards ? `
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#8A929B;margin:26px 0 4px">External market context</div>
        <div style="font-size:12.5px;line-height:1.5;color:#9AA1A9;margin-bottom:12px">Live signals from Google Trends & Yahoo Finance, matched to each product. Independent of the churn score — outside context only.</div>
        <div style="display:flex;flex-direction:column;gap:10px">${extCards}</div>` : ''}

        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#8A929B;margin:26px 0 12px">Recommended retention plays</div>
        <div style="display:flex;flex-direction:column;gap:10px">${plays}</div>

        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#8A929B;margin:26px 0 12px">Signal breakdown</div>
        <div style="border:1px solid #E6E8EC;border-radius:12px;overflow:hidden">${sigs}</div>

        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#8A929B;margin:26px 0 12px">Trends — last 16 weeks</div>
        <div style="display:flex;flex-direction:column;gap:14px">
          <div style="border:1px solid #E6E8EC;border-radius:12px;padding:14px 16px 10px">
            <div style="font-size:12.5px;font-weight:600;color:#5A616A;margin-bottom:4px">Weekly spend</div>
            ${sel.spendChart}
          </div>
          <div style="border:1px solid #E6E8EC;border-radius:12px;padding:14px 16px 10px">
            <div style="font-size:12.5px;font-weight:600;color:#5A616A;margin-bottom:4px">Active campaigns</div>
            ${sel.campaignChart}
          </div>
          <div style="border:1px solid #E6E8EC;border-radius:12px;padding:14px 16px 10px">
            <div style="font-size:12.5px;font-weight:600;color:#5A616A;margin-bottom:4px">ROAS</div>
            ${sel.roasChart}
          </div>
        </div>

        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#8A929B;margin:26px 0 12px">Activity timeline</div>
        <div style="position:relative;padding-left:6px">${timeline}</div>

      </div>
    </div>
  </div>`;
  },

  // "Data pipeline" viewer — a modal showing the Python source (lazy-fetched and
  // cached in App.pipelineCode) plus a link to the Jupyter notebook on GitHub.
  renderPipeline() {
    const files = [
      { f: 'generate_data.py', label: 'generate_data.py' },
      { f: 'train.py', label: 'train.py' },
      { f: 'fetch_external.py', label: 'fetch_external.py' },
      { f: 'mappings.py', label: 'mappings.py' }
    ];
    const cur = this.state.pipelineFile;
    const code = this.pipelineCode[cur];
    const tabs = files.map(x => `
      <div data-action="pipeline-file" data-file="${x.f}" style="padding:6px 12px;border-radius:7px;font-size:12.5px;font-weight:600;cursor:pointer;font-family:'IBM Plex Mono',monospace;${x.f === cur ? 'background:#191C20;color:#fff' : 'color:#727A83'}">${x.label}</div>`).join('');
    const nbUrl = 'https://github.com/joonselim/churn_signal/blob/main/data_pipeline/churn_pipeline.ipynb';

    return `
  <div>
    <div data-action="close-pipeline" style="position:fixed;inset:0;background:rgba(22,25,30,.45);z-index:50"></div>
    <div style="position:fixed;top:5vh;left:50%;transform:translateX(-50%);width:980px;max-width:94vw;height:88vh;background:#fff;border-radius:16px;z-index:51;box-shadow:0 24px 70px rgba(20,24,30,.32);display:flex;flex-direction:column;overflow:hidden">

      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:18px 22px 14px;border-bottom:1px solid #EEF0F3">
        <div>
          <div style="font-size:16px;font-weight:700;letter-spacing:-0.01em">Data pipeline</div>
          <div style="font-size:12.5px;color:#9AA1A9;margin-top:2px">CSV → pandas feature engineering → logistic-regression training → dashboard JSON</div>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-shrink:0">
          <a href="${nbUrl}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:5px;text-decoration:none;font-size:12px;font-weight:600;color:#3A3F45;border:1px solid #E0E3E8;border-radius:8px;padding:6px 11px">Notebook on GitHub ↗</a>
          <div data-action="close-pipeline" class="cr-closebtn" style="width:32px;height:32px;border-radius:9px;border:1px solid #E6E8EC;display:flex;align-items:center;justify-content:center;cursor:pointer">
            <svg width="14" height="14" viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13" stroke="#727A83" stroke-width="1.7" stroke-linecap="round"></path></svg>
          </div>
        </div>
      </div>

      <div style="display:flex;align-items:center;gap:4px;padding:10px 18px;background:#FBFBFC;border-bottom:1px solid #EEF0F3;flex-wrap:wrap">${tabs}</div>

      <pre style="margin:0;flex:1;overflow:auto;background:#1E2127;color:#E6E8EC;font-family:'IBM Plex Mono',monospace;font-size:12px;line-height:1.55;padding:18px 22px;white-space:pre">${code != null ? this.esc(code) : 'Loading…'}</pre>
    </div>
  </div>`;
  }
});

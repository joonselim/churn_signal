"use strict";

// ============================================================
//  Churn Radar — conclusion-first agency early-warning dashboard
//  Vanilla-JS port of the Design Components mockup.
//
//  The app is a single `App` namespace built up across files:
//    state.js     — App object + UI state (this file)
//    data.js      — seeded mock-data generator
//    scoring.js   — risk-score model (normalize → weight → tier)
//    format.js    — number/label formatting + SVG chart helpers
//    insights.js  — insight text, retention plays, activity timeline
//    view.js      — view-model builders (rows, detail, renderVals)
//    render.js    — HTML rendering (table, cards, slide-over panel)
//    events.js    — event wiring + init
// ============================================================

const App = {
  state: {
    seasonalOn: false,
    layout: 'table',
    fVertical: 'All', fRegion: 'All', fOwner: 'All', fTier: 'All',
    q: '',
    sortKey: 'score', sortDir: -1,
    selectedId: null,
    agencies: null,
    pipelineOpen: false,
    pipelineFile: 'train.py'
  },
  // External market context (Google Trends + stock), keyed by product name.
  // Loaded async from the data pipeline; stays {} if the cache isn't present.
  external: {},
  // Cache of fetched data-pipeline source files (for the "Data pipeline" viewer).
  pipelineCode: {}
};

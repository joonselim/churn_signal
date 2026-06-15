"use strict";

// ---------- events + bootstrap ----------
// Click handling is delegated from #app via [data-action]; selects/search are
// wired directly. Any state change calls render() to redraw.
Object.assign(App, {
  attach() {
    const app = document.getElementById('app');

    app.onclick = (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const a = el.getAttribute('data-action');
      if (a === 'row') { this.state.selectedId = el.getAttribute('data-id'); this.render(); }
      else if (a === 'close') { this.state.selectedId = null; this.render(); }
      else if (a === 'toggle-seasonal') { this.state.seasonalOn = !this.state.seasonalOn; this.render(); }
      else if (a === 'layout-table') { this.state.layout = 'table'; this.render(); }
      else if (a === 'layout-cards') { this.state.layout = 'cards'; this.render(); }
      else if (a === 'sort-name') { this.setSort('name', 1); }
      else if (a === 'sort-score') { this.setSort('score', -1); }
      else if (a === 'sort-spend') { this.setSort('spend', -1); }
      else if (a === 'open-pipeline') { this.state.pipelineOpen = true; this.render(); this.loadPipelineFile(this.state.pipelineFile); }
      else if (a === 'close-pipeline') { this.state.pipelineOpen = false; this.render(); }
      else if (a === 'pipeline-file') { this.state.pipelineFile = el.getAttribute('data-file'); this.render(); this.loadPipelineFile(this.state.pipelineFile); }
    };

    const search = document.getElementById('cr-search');
    if (search) search.oninput = (e) => { this.state.q = e.target.value; this.render(); };

    app.querySelectorAll('[data-select]').forEach(sel => {
      sel.onchange = (e) => { this.state[sel.getAttribute('data-select')] = e.target.value; this.render(); };
    });
  },

  setSort(key, defDir) {
    const S = this.state;
    if (S.sortKey === key) S.sortDir = -S.sortDir;
    else { S.sortKey = key; S.sortDir = defDir; }
    this.render();
  },

  init() {
    this.state.agencies = this.buildAgencies();
    this.render();
    this.loadExternal();
  },

  // Pull the pre-fetched external market cache (Google Trends + stock) built by
  // data_pipeline/fetch_external.py. Best-effort: if it's missing, the dashboard
  // just renders without the "External market context" section.
  loadExternal() {
    fetch('data_pipeline/output/external.json')
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d && d.products) { this.external = d.products; this.render(); } })
      .catch(() => {});
  },

  // Lazy-load a pipeline source file for the viewer; cache and re-render so the
  // currently-open tab shows it. Best-effort — failures show an error line.
  loadPipelineFile(file) {
    if (this.pipelineCode[file] != null) return;
    fetch('data_pipeline/' + file)
      .then(r => (r.ok ? r.text() : Promise.reject()))
      .then(txt => {
        this.pipelineCode[file] = txt;
        if (this.state.pipelineOpen && this.state.pipelineFile === file) this.render();
      })
      .catch(() => {
        this.pipelineCode[file] = '// Could not load ' + file + ' — open it on GitHub instead.';
        if (this.state.pipelineOpen && this.state.pipelineFile === file) this.render();
      });
  }
});

// Escape key closes the pipeline modal first, otherwise the detail panel
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (App.state.pipelineOpen) { App.state.pipelineOpen = false; App.render(); }
  else if (App.state.selectedId) { App.state.selectedId = null; App.render(); }
});

App.init();

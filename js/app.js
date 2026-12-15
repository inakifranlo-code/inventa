/* Inventa — user interface. Data lives in localStorage only. */
(() => {
  'use strict';
  const R = window.InventaRules;
  const I = window.I18N;
  const STORE = 'inventa.v1';
  const TIERS = ['prohibited', 'high', 'limited', 'minimal', 'unclassified'];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const todayIso = () => new Date().toISOString().slice(0, 10);

  // ---------- state ----------
  let state = load();
  const ui = { q: '', tier: '', status: '', dept: '', tab: 'basics' };

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE));
      if (s && Array.isArray(s.systems)) return s;
    } catch (e) { /* fall through */ }
    return { systems: [], lang: (navigator.language || 'en').toLowerCase().startsWith('es') ? 'es' : 'en' };
  }
  function persist() { localStorage.setItem(STORE, JSON.stringify(state)); }

  // ---------- i18n helpers ----------
  function t(key, vars) {
    let s = (I.ui[state.lang] || I.ui.en)[key];
    if (s === undefined) s = I.ui.en[key] ?? key;
    if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
  }
  const tx = o => (o ? (o[state.lang] || o.en) : '');
  const opt = (group, v) => tx((I.opt[group] || {})[v]) || '—';
  const fmtDateTime = iso => iso ? new Date(iso).toLocaleString(state.lang === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
  const fmtDate = iso => iso ? new Date(iso + 'T00:00:00').toLocaleDateString(state.lang === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

  function blank() {
    return {
      id: uid(), name: '', vendor: '', model: '', type: 'saas', department: '', owner: '', purpose: '', status: 'approved', users: '',
      dataTypes: [], autonomy: 'assistive', oversight: 'always', vendorTrains: 'unknown', dpa: 'na', lastReview: '', notes: '',
      role: 'deployer', publicService: false, screen: [], screened: false, checks: {}, history: [], createdAt: todayIso(), updatedAt: todayIso()
    };
  }
  function normalise(s) {
    const n = Object.assign(blank(), s, { id: s.id || uid() });
    if (!Array.isArray(n.history)) n.history = [];
    return n;
  }

  function enrich(s) {
    return { s, c: R.classify(s), f: R.flags(s), r: R.readiness(s), open: R.openObligations(s) };
  }

  const tierBadge = tier => `<span class="tier tier-${tier}">${esc(t('tier_' + tier))}</span>`;
  const bar = pct => `<span class="bar" role="img" aria-label="${pct}%"><span style="width:${pct}%" class="${pct >= 80 ? 'good' : pct >= 40 ? 'mid' : 'low'}"></span></span><span class="pct">${pct}%</span>`;

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  // ---------- routing ----------
  function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    return { view: parts[0] || 'dashboard', id: parts[1] };
  }

  let lastView = '';
  function render() {
    document.documentElement.lang = state.lang;
    const { view, id } = route();
    renderChrome(view);
    const main = $('#main');
    if (view === 'inventory') main.innerHTML = viewInventory();
    else if (view === 'new') main.innerHTML = viewEditor(null);
    else if (view === 'system') {
      const s = state.systems.find(x => x.id === id);
      if (!s) { location.hash = '#/inventory'; return; }
      main.innerHTML = viewEditor(s);
    }
    else if (view === 'report') main.innerHTML = viewReport();
    else if (view === 'about') main.innerHTML = viewAbout();
    else main.innerHTML = viewDashboard();
    bindView(view, id);
    const key = view + '/' + (id || '');
    if (key !== lastView) { window.scrollTo(0, 0); lastView = key; }
  }

  function renderChrome(view) {
    $('#tagline').textContent = t('tagline');
    $('#nav').innerHTML = [
      ['dashboard', t('nav_dashboard')], ['inventory', t('nav_inventory')], ['report', t('nav_report')], ['about', t('nav_about')]
    ].map(([v, label]) => `<a href="#/${v}" class="${view === v || (v === 'inventory' && view === 'system') ? 'active' : ''}">${esc(label)}</a>`).join('')
      + `<a href="#/new" class="btn btn-primary nav-add">+ ${esc(t('nav_new'))}</a>`;
    $('#lang').textContent = state.lang === 'es' ? 'EN' : 'ES';
    $('#lang').setAttribute('aria-label', state.lang === 'es' ? 'Switch to English' : 'Cambiar a español');
    $('#menu-btn').textContent = t('menu_data');
    $('#menu').innerHTML = `
      <button data-act="export-json">${esc(t('export_json'))}</button>
      <button data-act="export-csv">${esc(t('export_csv'))}</button>
      <button data-act="import">${esc(t('import_json'))}</button>
      <hr>
      <button data-act="sample">${esc(t('load_sample'))}</button>
      <button data-act="reset" class="danger">${esc(t('reset'))}</button>`;
    $('#privacy').textContent = t('privacy');
    $('#disclaimer').textContent = t('disclaimer');
  }

  // ---------- dashboard ----------
  function emptyState() {
    return `<section class="empty">
      <h1>${esc(t('empty_title'))}</h1>
      <p>${esc(t('empty_body'))}</p>
      <div class="row">
        <a class="btn btn-primary" href="#/new">${esc(t('empty_add'))}</a>
        <button class="btn" data-act="sample">${esc(t('empty_sample'))}</button>
      </div>
    </section>`;
  }

  function priorityActions(items) {
    const acts = [];
    for (const x of items) {
      const name = x.s.name;
      if (x.c.tier === 'prohibited') acts.push({ p: 0, id: x.s.id, text: t('act_stop', { name }) });
      for (const f of x.f) {
        if (f === 'f_prohibited') continue;
        acts.push({ p: R.FLAG_SEVERITY[f] + 1, id: x.s.id, text: `${name}: ${tx(I.flag[f])}` });
      }
      if (x.c.tier === 'high') {
        const n = x.open.filter(o => o.kind === 'law').length;
        if (n) acts.push({ p: 1.5, id: x.s.id, text: t('act_open', { name, n }) });
      }
    }
    return acts.sort((a, b) => a.p - b.p).slice(0, 8);
  }

  function viewDashboard() {
    if (!state.systems.length) return emptyState();
    const active = state.systems.filter(s => s.status !== 'retired').map(enrich);
    const n = tier => active.filter(x => x.c.tier === tier).length;
    const avg = active.length ? Math.round(active.reduce((a, x) => a + x.r, 0) / active.length) : 0;
    const flagsTotal = active.reduce((a, x) => a + x.f.length, 0);
    const max = Math.max(1, ...TIERS.map(n));

    const depts = {};
    active.forEach(x => { const d = x.s.department || '—'; depts[d] = (depts[d] || 0) + 1; });
    const deptRows = Object.entries(depts).sort((a, b) => b[1] - a[1]);
    const dmax = Math.max(1, ...deptRows.map(d => d[1]));

    const now = todayIso();
    const deadlines = Object.entries(R.DEADLINES).sort((a, b) => a[1].localeCompare(b[1])).map(([k, date]) => {
      const days = R.daysBetween(now, date);
      const when = days > 0 ? t('days_left', { n: days }) : days === 0 ? t('today') : t('days_ago', { n: -days });
      return `<li class="${days <= 0 ? 'past' : days < 240 ? 'soon' : ''}"><span class="date">${esc(fmtDate(date))}</span><span>${esc(tx(I.dl[k]))}</span><span class="when">${esc(when)}</span></li>`;
    }).join('');

    const acts = priorityActions(active);
    const kpi = (label, value, cls = '') => `<div class="kpi ${cls}"><div class="kpi-v">${value}</div><div class="kpi-l">${esc(label)}</div></div>`;

    return `
      <h1 class="page-title">${esc(t('nav_dashboard'))}</h1>
      <section class="kpis">
        ${kpi(t('kpi_active'), active.length)}
        ${kpi(t('kpi_high'), n('high') + n('prohibited'), n('prohibited') ? 'alert' : '')}
        ${kpi(t('kpi_shadow'), active.filter(x => x.s.status === 'shadow').length)}
        ${kpi(t('kpi_unscreened'), n('unclassified'))}
        ${kpi(t('kpi_ready'), avg + '%')}
        ${kpi(t('kpi_flags'), flagsTotal)}
      </section>
      <div class="grid2">
        <section class="card">
          <h2>${esc(t('h_actions'))}</h2>
          ${acts.length ? `<ol class="actions">${acts.map(a => `<li><a href="#/system/${esc(a.id)}">${esc(a.text)}</a></li>`).join('')}</ol>` : `<p class="muted">${esc(t('no_actions'))}</p>`}
        </section>
        <section class="card">
          <h2>${esc(t('h_tiers'))}</h2>
          <div class="hbars">
            ${TIERS.map(tier => `<a class="hbar" href="#/inventory" data-filter-tier="${tier}">
              <span class="hbar-l">${tierBadge(tier)}</span>
              <span class="hbar-track"><span class="hbar-fill fill-${tier}" style="width:${(n(tier) / max) * 100}%"></span></span>
              <span class="hbar-v">${n(tier)}</span></a>`).join('')}
          </div>
        </section>
        <section class="card">
          <h2>${esc(t('h_deadlines'))}</h2>
          <ul class="deadlines">${deadlines}</ul>
        </section>
        <section class="card">
          <h2>${esc(t('h_depts'))}</h2>
          <div class="hbars">
            ${deptRows.map(([d, c]) => `<div class="hbar"><span class="hbar-l">${esc(d)}</span>
              <span class="hbar-track"><span class="hbar-fill fill-dept" style="width:${(c / dmax) * 100}%"></span></span><span class="hbar-v">${c}</span></div>`).join('')}
          </div>
        </section>
      </div>`;
  }

  // ---------- inventory ----------
  function filtered() {
    const q = ui.q.trim().toLowerCase();
    return state.systems.map(enrich).filter(x => {
      if (ui.tier && x.c.tier !== ui.tier) return false;
      if (ui.status && x.s.status !== ui.status) return false;
      if (ui.dept && (x.s.department || '') !== ui.dept) return false;
      if (q && ![x.s.name, x.s.vendor, x.s.model, x.s.owner, x.s.department, x.s.purpose].join(' ').toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => TIERS.indexOf(a.c.tier) - TIERS.indexOf(b.c.tier) || a.s.name.localeCompare(b.s.name));
  }

  function inventoryRows() {
    const rows = filtered();
    if (!rows.length) return `<tr><td colspan="7" class="muted center">${esc(t('no_results'))}</td></tr>`;
    return rows.map(x => `
      <tr data-id="${esc(x.s.id)}" tabindex="0" class="${x.s.status === 'retired' ? 'retired' : ''}">
        <td><strong>${esc(x.s.name)}</strong><div class="muted small">${esc(x.s.vendor)}</div></td>
        <td>${esc(x.s.department || '—')}</td>
        <td>${x.s.owner ? esc(x.s.owner) : '<span class="warn-text">—</span>'}</td>
        <td><span class="status status-${esc(x.s.status)}">${esc(opt('status', x.s.status))}</span></td>
        <td>${tierBadge(x.c.tier)}</td>
        <td class="nowrap">${bar(x.r)}</td>
        <td>${x.f.length ? `<span class="flagcount" title="${esc(x.f.map(f => tx(I.flag[f])).join('\n'))}">${x.f.length}</span>` : '<span class="ok">✓</span>'}</td>
      </tr>`).join('');
  }

  function viewInventory() {
    if (!state.systems.length) return emptyState();
    const depts = [...new Set(state.systems.map(s => s.department).filter(Boolean))].sort();
    const sel = (name, all, items, cur) => `<select data-filter="${name}"><option value="">${esc(all)}</option>${items.map(([v, l]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    return `
      <div class="page-head">
        <h1 class="page-title">${esc(t('nav_inventory'))} <span class="count">${state.systems.length}</span></h1>
      </div>
      <div class="filters">
        <input type="search" data-filter="q" placeholder="${esc(t('search'))}" value="${esc(ui.q)}" aria-label="${esc(t('search'))}">
        ${sel('tier', t('all_tiers'), TIERS.map(x => [x, t('tier_' + x)]), ui.tier)}
        ${sel('status', t('all_status'), Object.keys(I.opt.status).map(x => [x, opt('status', x)]), ui.status)}
        ${sel('dept', t('all_depts'), depts.map(d => [d, d]), ui.dept)}
      </div>
      <div class="table-wrap">
        <table class="inv">
          <thead><tr><th>${esc(t('col_system'))}</th><th>${esc(t('col_dept'))}</th><th>${esc(t('col_owner'))}</th><th>${esc(t('col_status'))}</th><th>${esc(t('col_tier'))}</th><th>${esc(t('col_ready'))}</th><th>${esc(t('col_flags'))}</th></tr></thead>
          <tbody id="inv-body">${inventoryRows()}</tbody>
        </table>
      </div>`;
  }

  // ---------- editor ----------
  const field = (label, inner, cls = '') => `<label class="field ${cls}"><span>${esc(label)}</span>${inner}</label>`;
  const selectOf = (name, group, cur) => `<select name="${name}">${Object.keys(I.opt[group]).map(v => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(opt(group, v))}</option>`).join('')}</select>`;
  const checks = (name, ids, cur, src) => `<div class="checks">${ids.map(id => `
      <label class="check"><input type="checkbox" name="${name}" value="${id}" ${cur.includes(id) ? 'checked' : ''}><span>${esc(tx(src[id]))}</span></label>`).join('')}</div>`;

  const HIST_GROUP = { status: 'status', role: 'role', autonomy: 'autonomy', oversight: 'oversight' };
  function histValue(field, v) {
    if (v === '' || v === undefined || v === null) return '—';
    if (field === 'tier' || field === 'created') return t('tier_' + v);
    if (HIST_GROUP[field]) return opt(HIST_GROUP[field], v);
    if (field === 'dataTypes') return v.split(',').map(d => opt('data', d)).join(', ');
    if (field === 'lastReview') return fmtDate(v);
    return v;
  }
  function changeText(c) {
    if (c.field === 'created') return `${t('hist_created')} ${histValue('created', c.to)}`;
    return `${t('hf_' + c.field)}: ${histValue(c.field, c.from)} → ${histValue(c.field, c.to)}`;
  }
  function historyList(history) {
    const list = (history || []).slice().reverse();
    if (!list.length) return `<p class="muted">${esc(t('hist_empty'))}</p>`;
    return `<ol class="history">${list.map(h => `<li><span><time datetime="${esc(h.at)}">${esc(fmtDateTime(h.at))}</time>${h.by ? `<span class="by">${esc(h.by)}</span>` : ''}</span>
      <ul>${(h.changes || []).map(c => `<li class="${c.field === 'tier' ? 'tier-change' : ''}">${esc(changeText(c))}</li>`).join('')}</ul></li>`).join('')}</ol>`;
  }

  function viewEditor(existing) {
    const s = existing ? normalise(existing) : blank();
    const isNew = !existing;
    const tabs = ['basics', 'data', 'screen', 'obl', 'hist'];
    if (!tabs.includes(ui.tab)) ui.tab = 'basics';
    const tabLabel = { basics: t('tab_basics'), data: t('tab_data'), screen: t('tab_screen'), obl: t('tab_obl'), hist: t('tab_hist') };

    return `
      <form id="editor" data-id="${esc(s.id)}" data-new="${isNew}" novalidate>
        <div class="page-head">
          <div>
            <a href="#/inventory" class="muted small">← ${esc(t('nav_inventory'))}</a>
            <h1 class="page-title">${esc(isNew ? t('new_title') : s.name)}</h1>
          </div>
          <div class="row">
            <input id="editor-by" class="by-input" value="${esc(state.user || '')}" placeholder="${esc(t('f_user_ph'))}" aria-label="${esc(t('f_user'))}" title="${esc(t('f_user'))}" autocomplete="name">
            ${isNew ? '' : `<button type="button" class="btn btn-ghost danger" data-act="delete">${esc(t('delete'))}</button>`}
            <button type="submit" class="btn btn-primary">${esc(t('save'))}</button>
          </div>
        </div>
        <div id="live-result" class="live"></div>
        <nav class="tabs" role="tablist">
          ${tabs.map(k => `<button type="button" role="tab" data-tab="${k}" aria-selected="${ui.tab === k}">${esc(tabLabel[k])}</button>`).join('')}
        </nav>

        <section class="pane card" data-pane="basics">
          <div class="form-grid">
            ${field(t('f_name') + ' *', `<input name="name" required value="${esc(s.name)}" placeholder="${esc(t('f_name_ph'))}">`)}
            ${field(t('f_vendor'), `<input name="vendor" value="${esc(s.vendor)}" placeholder="${esc(t('f_vendor_ph'))}">`)}
            ${field(t('f_model'), `<input name="model" value="${esc(s.model)}" placeholder="${esc(t('f_model_ph'))}">`)}
            ${field(t('f_type'), selectOf('type', 'type', s.type))}
            ${field(t('f_status'), selectOf('status', 'status', s.status))}
            ${field(t('f_dept'), `<input name="department" value="${esc(s.department)}" placeholder="${esc(t('f_dept_ph'))}" list="dept-list">`)}
            ${field(t('f_owner'), `<input name="owner" value="${esc(s.owner)}" placeholder="${esc(t('f_owner_ph'))}">`)}
            ${field(t('f_users'), `<input name="users" type="number" min="0" value="${esc(s.users)}">`)}
            ${field(t('f_role'), selectOf('role', 'role', s.role))}
            ${field(t('f_purpose'), `<textarea name="purpose" rows="3" placeholder="${esc(t('f_purpose_ph'))}">${esc(s.purpose)}</textarea>`, 'span2')}
          </div>
          <datalist id="dept-list">${[...new Set(state.systems.map(x => x.department).filter(Boolean))].map(d => `<option value="${esc(d)}">`).join('')}</datalist>
          <div class="pane-foot"><button type="button" class="btn" data-goto="data">${esc(t('next'))} →</button></div>
        </section>

        <section class="pane card" data-pane="data">
          <div class="form-grid">
            <div class="field span2"><span>${esc(t('f_data'))}</span>${checks('dataTypes', Object.keys(I.opt.data), s.dataTypes, I.opt.data)}</div>
            ${field(t('f_autonomy'), selectOf('autonomy', 'autonomy', s.autonomy))}
            ${field(t('f_oversight'), selectOf('oversight', 'oversight', s.oversight))}
            ${field(t('f_trains'), selectOf('vendorTrains', 'trains', s.vendorTrains))}
            ${field(t('f_dpa'), selectOf('dpa', 'dpa', s.dpa))}
            <div class="field"><span>${esc(t('f_review'))}</span><div class="inline"><input type="date" name="lastReview" value="${esc(s.lastReview)}" max="${todayIso()}" aria-label="${esc(t('f_review'))}"><button type="button" class="btn" data-reviewed>${esc(t('mark_reviewed'))}</button></div></div>
            <label class="check span2"><input type="checkbox" name="publicService" ${s.publicService ? 'checked' : ''}><span>${esc(t('f_public'))}</span></label>
            ${field(t('f_notes'), `<textarea name="notes" rows="2">${esc(s.notes)}</textarea>`, 'span2')}
          </div>
          <div class="pane-foot"><button type="button" class="btn" data-goto="basics">← ${esc(t('back'))}</button><button type="button" class="btn" data-goto="screen">${esc(t('next'))} →</button></div>
        </section>

        <section class="pane card" data-pane="screen">
          <fieldset><legend>${esc(t('s_prohibited'))}</legend><p class="help">${esc(t('s_prohibited_help'))}</p>${checks('screen', R.PROHIBITED, s.screen, I.q)}</fieldset>
          <fieldset><legend>${esc(t('s_annex1'))}</legend>${checks('screen', R.ANNEX1, s.screen, I.q)}</fieldset>
          <fieldset><legend>${esc(t('s_annex3'))}</legend><p class="help">${esc(t('s_annex3_help'))}</p>${checks('screen', R.ANNEX3, s.screen, I.q)}</fieldset>
          <fieldset><legend>${esc(t('s_exc'))}</legend><p class="help">${esc(t('s_exc_help'))}</p>${checks('screen', R.EXCEPTIONS.concat(R.PROFILING), s.screen, I.q)}</fieldset>
          <fieldset><legend>${esc(t('s_transp'))}</legend>${checks('screen', R.TRANSPARENCY, s.screen, I.q)}</fieldset>
          <label class="check done"><input type="checkbox" name="screened" ${s.screened ? 'checked' : ''}><span><strong>${esc(t('s_done'))}</strong><br><span class="muted small">${esc(t('s_done_help'))}</span></span></label>
          <div class="pane-foot"><button type="button" class="btn" data-goto="data">← ${esc(t('back'))}</button><button type="button" class="btn" data-goto="obl">${esc(t('next'))} →</button></div>
        </section>

        <section class="pane card" data-pane="obl">
          <p class="help">${esc(t('obl_help'))}</p>
          <div id="obl-list"></div>
          <div class="pane-foot"><button type="button" class="btn" data-goto="screen">← ${esc(t('back'))}</button><button type="submit" class="btn btn-primary">${esc(t('save'))}</button></div>
        </section>

        <section class="pane card" data-pane="hist">
          <p class="help">${esc(t('hist_help'))}</p>
          ${historyList(s.history)}
        </section>
      </form>`;
  }

  /** Read the editor form into a system object, keeping ticks that are not on screen. */
  function collect(form, base) {
    const fd = new FormData(form);
    const s = normalise(base || {});
    ['name', 'vendor', 'model', 'type', 'department', 'owner', 'purpose', 'status', 'autonomy', 'oversight', 'vendorTrains', 'dpa', 'lastReview', 'notes', 'role']
      .forEach(k => { s[k] = String(fd.get(k) ?? '').trim(); });
    s.users = fd.get('users') ? Number(fd.get('users')) : '';
    s.dataTypes = fd.getAll('dataTypes');
    s.screen = fd.getAll('screen');
    s.screened = fd.get('screened') === 'on';
    s.publicService = fd.get('publicService') === 'on';
    const checks = Object.assign({}, s.checks);
    $$('#obl-list input[name="check"]', form).forEach(i => { checks[i.value] = i.checked; });
    s.checks = checks;
    return s;
  }

  /** Short legal reference for the screening answers behind a classification. */
  function basisLabel(basis) {
    const groups = [[R.PROHIBITED, 'Art. 5'], [R.ANNEX1, 'Annex I'], [R.ANNEX3, 'Annex III'], [R.EXCEPTIONS, 'Art. 6(3)'], [R.TRANSPARENCY, 'Art. 50']];
    const refs = groups.filter(([ids]) => basis.some(b => ids.includes(b))).map(([, ref]) => ref);
    const l = state.lang === 'es';
    return refs.map(r => l ? r.replace('Annex', 'Anexo').replace('Art.', 'art.') : r).join(' · ');
  }

  function renderLive(form, base) {
    const s = collect(form, base);
    const c = R.classify(s);
    const f = R.flags(s);
    const basis = c.basis.length ? `<span class="muted small" title="${esc(c.basis.map(b => tx(I.q[b])).join('\n'))}">${esc(t('basis'))}: ${esc(basisLabel(c.basis))}</span>` : '';
    $('#live-result').innerHTML = `
      <div class="live-main"><span class="muted small">${esc(t('result'))}</span> ${tierBadge(c.tier)} ${basis}
        <span class="live-ready">${esc(t('col_ready'))} ${bar(R.readiness(s))}</span></div>
      ${c.exception ? `<p class="note">${esc(t('exception_note'))}</p>` : ''}
      ${f.length ? `<div class="flags">${f.map(x => `<span class="flag">⚠ ${esc(tx(I.flag[x]))}</span>`).join('')}</div>` : ''}`;
    return s;
  }

  function renderObligations(form, base) {
    const s = collect(form, base);
    const list = R.obligations(s);
    const now = todayIso();
    $('#obl-list').innerHTML = `<ul class="obl">${list.map(o => {
      const days = o.deadline ? R.daysBetween(now, o.deadline) : null;
      const due = o.deadline ? (days <= 0 ? `<span class="due past">${esc(t('in_force'))}</span>` : `<span class="due">${esc(t('due'))} ${esc(fmtDate(o.deadline))}</span>`) : '';
      return `<li><label class="check"><input type="checkbox" name="check" value="${o.id}" ${s.checks[o.id] ? 'checked' : ''}>
        <span>${esc(tx(I.obl[o.id]))}<span class="meta"><span class="kind kind-${o.kind}">${esc(o.kind === 'law' ? t('obl_law') : t('obl_gov'))}</span><span class="ref">${esc(o.ref)}</span>${due}</span></span></label></li>`;
    }).join('')}</ul>`;
  }

  function showTab(form, tab, base) {
    ui.tab = tab;
    $$('.tabs [data-tab]', form).forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    $$('.pane', form).forEach(p => { p.hidden = p.dataset.pane !== tab; });
    if (tab === 'obl') renderObligations(form, base);
  }

  // ---------- report ----------
  function viewReport() {
    if (!state.systems.length) return emptyState();
    const all = state.systems.map(enrich).sort((a, b) => TIERS.indexOf(a.c.tier) - TIERS.indexOf(b.c.tier));
    const active = all.filter(x => x.s.status !== 'retired');
    const n = tier => active.filter(x => x.c.tier === tier).length;
    const avg = active.length ? Math.round(active.reduce((a, x) => a + x.r, 0) / active.length) : 0;
    return `
      <div class="page-head no-print">
        <h1 class="page-title">${esc(t('nav_report'))}</h1>
        <button class="btn btn-primary" data-act="print">${esc(t('print'))}</button>
      </div>
      <article class="report card">
        <header><h1>${esc(t('report_title'))}</h1><p class="muted">${esc(t('report_generated', { date: fmtDate(todayIso()) }))}</p></header>
        <h2>${esc(t('report_summary'))}</h2>
        <table class="summary"><tbody>
          <tr><th>${esc(t('kpi_active'))}</th><td>${active.length}</td></tr>
          ${TIERS.map(tier => `<tr><th>${tierBadge(tier)}</th><td>${n(tier)}</td></tr>`).join('')}
          <tr><th>${esc(t('kpi_shadow'))}</th><td>${active.filter(x => x.s.status === 'shadow').length}</td></tr>
          <tr><th>${esc(t('kpi_ready'))}</th><td>${avg}%</td></tr>
        </tbody></table>
        <h2>${esc(t('report_inventory'))}</h2>
        <table class="inv print-table"><thead><tr><th>${esc(t('col_system'))}</th><th>${esc(t('col_dept'))}</th><th>${esc(t('col_owner'))}</th><th>${esc(t('col_status'))}</th><th>${esc(t('col_tier'))}</th><th>${esc(t('col_ready'))}</th></tr></thead>
          <tbody>${all.map(x => `<tr><td><strong>${esc(x.s.name)}</strong><div class="muted small">${esc([x.s.vendor, x.s.model].filter(Boolean).join(' · '))}</div></td><td>${esc(x.s.department || '—')}</td><td>${esc(x.s.owner || '—')}</td><td>${esc(opt('status', x.s.status))}</td><td>${tierBadge(x.c.tier)}</td><td>${x.r}%</td></tr>`).join('')}</tbody></table>
        <h2>${esc(t('report_open'))}</h2>
        ${active.filter(x => x.open.length || x.f.length).map(x => `
          <section class="rep-sys">
            <h3>${esc(x.s.name)} ${tierBadge(x.c.tier)}</h3>
            ${x.f.length ? `<p class="small"><strong>${esc(t('warnings'))}:</strong> ${x.f.map(f => esc(tx(I.flag[f]))).join(' · ')}</p>` : ''}
            <ul>${x.open.map(o => `<li>${esc(tx(I.obl[o.id]))} <span class="muted small">(${esc(o.ref)}${o.deadline ? ' · ' + esc(fmtDate(o.deadline)) : ''})</span></li>`).join('')}</ul>
          </section>`).join('')}
        <h2>${esc(t('report_history'))}</h2>
        <p class="muted small">${esc(t('report_history_help'))}</p>
        ${auditRows(all)}
        <p class="muted small">${esc(t('disclaimer'))}</p>
      </article>`;
  }

  function auditRows(items) {
    const rows = [];
    items.forEach(x => (x.s.history || []).forEach(h => rows.push({ at: h.at, by: h.by, name: x.s.name, changes: h.changes || [] })));
    if (!rows.length) return `<p class="muted">${esc(t('hist_empty'))}</p>`;
    rows.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    return `<table class="inv print-table audit"><thead><tr><th>${esc(t('col_date'))}</th><th>${esc(t('col_by'))}</th><th>${esc(t('col_system'))}</th><th>${esc(t('col_change'))}</th></tr></thead>
      <tbody>${rows.map(r => `<tr><td class="nowrap">${esc(fmtDateTime(r.at))}</td><td>${esc(r.by || '—')}</td><td>${esc(r.name)}</td><td>${r.changes.map(c => esc(changeText(c))).join('<br>')}</td></tr>`).join('')}</tbody></table>`;
  }

  // ---------- about ----------
  function viewAbout() {
    const es = state.lang === 'es';
    const src = [
      ['KPMG & University of Melbourne — Trust, attitudes and use of AI: a global study 2025', 'https://kpmg.com/au/en/insights/artificial-intelligence-ai/trust-in-ai-global-insights-2025.html'],
      ['KPMG — Shadow AI is already here (2025)', 'https://kpmg.com/kpmg-us/content/dam/kpmg/pdf/2025/shadow-ai-already-here-take-control-reduce-risk-unleash-innovation.pdf'],
      ['Deloitte — The State of AI in the Enterprise (2026)', 'https://www.deloitte.com/us/en/about/press-room/state-of-ai-report-2026.html'],
      ['EY — AI Governance, Risks and Compliance Survey 2025', 'https://www.ey.com/content/dam/ey-unified-site/ey-com/pt-pt/services/technology-risk/document/ey_ew-tech-risk-ai-grc-survey-2025.pdf'],
      ['PwC Ireland — Responsible AI survey', 'https://www.pwc.ie/reports/responsible-ai-survey.html'],
      ['PwC Luxembourg — (Gen)AI and data use survey 2025', 'https://www.pwc.lu/en/press/press-releases-2025/genai-data-survey-2025.html'],
      ['European Parliament — Legislative train: Digital Omnibus on AI', 'https://www.europarl.europa.eu/legislative-train/package-digital-package/file-digital-omnibus-on-ai']
    ];
    const body = es ? `
      <p>Los informes de las grandes consultoras coinciden en un mismo hueco: las empresas adoptan IA mucho más rápido de lo que la gobiernan.</p>
      <ul>
        <li><strong>KPMG</strong> (48.000 personas, 47 países): casi la mitad de los empleados reconoce usar IA saltándose las políticas de su empresa; solo el 40% dice que su empresa tiene una política sobre IA generativa.</li>
        <li><strong>Deloitte</strong>: solo el 21% de las empresas que planean desplegar agentes de IA tiene un modelo maduro para gobernarlos.</li>
        <li><strong>EY</strong>: el 80% conoce el AI Act, pero solo el 28% dice cumplirlo por completo (muestra pequeña).</li>
        <li><strong>PwC</strong>: recomienda como primer paso «sin arrepentimiento» crear un inventario de sistemas de IA y sus riesgos.</li>
      </ul>
      <p>Las plataformas de gobierno de IA existentes son de pago y están pensadas para grandes corporaciones. Inventa cubre ese primer paso gratis: un inventario, una evaluación guiada del AI Act, una lista de obligaciones y un informe, sin servidor ni registro.</p>
      <h2>Cómo clasifica</h2>
      <ol>
        <li>Cualquier práctica del art. 5 → <strong>Prohibido</strong>.</li>
        <li>Componente de seguridad de un producto del anexo I → <strong>Alto riesgo</strong>.</li>
        <li>Uso del anexo III → <strong>Alto riesgo</strong>, salvo que aplique la excepción del art. 6.3 y el sistema no elabore perfiles.</li>
        <li>Obligaciones del art. 50 → <strong>Transparencia</strong>.</li>
        <li>Resto → <strong>Mínimo</strong> (sigue aplicando la alfabetización en IA del art. 4).</li>
      </ol>
      <p>Las obligaciones dependen de vuestro rol (proveedor o responsable del despliegue). Las fechas de alto riesgo siguen el Digital Omnibus sobre IA; compruébalas en el Diario Oficial.</p>` : `
      <p>The Big Four reports point to the same gap: companies adopt AI much faster than they govern it.</p>
      <ul>
        <li><strong>KPMG</strong> (48,000 people, 47 countries): almost half of employees admit using AI in ways that break company policy; only 40% say their workplace has guidance on generative AI.</li>
        <li><strong>Deloitte</strong>: only 21% of companies planning to deploy AI agents have a mature model to govern them.</li>
        <li><strong>EY</strong>: 80% know the AI Act, but only 28% say they are fully compliant (small sample).</li>
        <li><strong>PwC</strong>: names an inventory of AI systems and their risks as a “no-regret” first step.</li>
      </ul>
      <p>Existing AI governance platforms are paid and built for large enterprises. Inventa covers that first step for free: an inventory, a guided AI Act screening, an obligations checklist and a report, with no server and no sign-up.</p>
      <h2>How classification works</h2>
      <ol>
        <li>Any Art. 5 practice → <strong>Prohibited</strong>.</li>
        <li>Safety component of an Annex I product → <strong>High-risk</strong>.</li>
        <li>Annex III use case → <strong>High-risk</strong>, unless the Art. 6(3) exception applies and the system does not profile people.</li>
        <li>Art. 50 duties → <strong>Transparency</strong>.</li>
        <li>Everything else → <strong>Minimal</strong> (Art. 4 AI literacy still applies).</li>
      </ol>
      <p>Obligations depend on your role (provider or deployer). High-risk dates follow the Digital Omnibus on AI; check them against the Official Journal.</p>`;
    return `<article class="card prose"><h1>${esc(t('about_title'))}</h1>${body}
      <h2>${es ? 'Fuentes' : 'Sources'}</h2>
      <ul class="sources">${src.map(([l, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(l)}</a></li>`).join('')}</ul>
      <p class="muted small">${esc(t('disclaimer'))}</p></article>`;
  }

  // ---------- binding ----------
  function bindView(view) {
    if (view === 'inventory') {
      $$('[data-filter]').forEach(el => el.addEventListener('input', () => {
        ui[el.dataset.filter] = el.value;
        $('#inv-body').innerHTML = inventoryRows();
      }));
      $('#inv-body')?.addEventListener('click', e => { const tr = e.target.closest('tr[data-id]'); if (tr) location.hash = '#/system/' + tr.dataset.id; });
      $('#inv-body')?.addEventListener('keydown', e => { const tr = e.target.closest('tr[data-id]'); if (tr && e.key === 'Enter') location.hash = '#/system/' + tr.dataset.id; });
    }
    if (view === 'dashboard') {
      $$('[data-filter-tier]').forEach(a => a.addEventListener('click', () => { ui.tier = a.dataset.filterTier; ui.status = ''; ui.dept = ''; ui.q = ''; }));
    }
    const form = $('#editor');
    if (form) {
      const base = state.systems.find(x => x.id === form.dataset.id) || null;
      showTab(form, ui.tab, base);
      renderLive(form, base);
      form.addEventListener('change', () => { renderLive(form, base); });
      form.addEventListener('click', e => {
        if (e.target.closest('[data-reviewed]')) { form.elements.lastReview.value = todayIso(); renderLive(form, base); return; }
        const tab = e.target.closest('[data-tab],[data-goto]');
        if (tab) { renderLive(form, base); showTab(form, tab.dataset.tab || tab.dataset.goto, base); form.scrollIntoView({ block: 'start' }); }
      });
      form.addEventListener('submit', e => {
        e.preventDefault();
        const s = collect(form, base);
        if (!s.name) { showTab(form, 'basics', base); form.elements.name.focus(); toast(t('required_name')); return; }
        const by = $('#editor-by').value.trim();
        if (!by) { $('#editor-by').focus(); toast(t('required_user')); return; }
        state.user = by;
        s.updatedAt = todayIso();
        const diff = R.changes(base, s);
        if (diff.length) s.history = (s.history || []).concat([{ at: new Date().toISOString(), by, changes: diff }]);
        const i = state.systems.findIndex(x => x.id === s.id);
        if (i >= 0) state.systems[i] = s; else state.systems.push(s);
        persist();
        toast(t('saved'));
        if (form.dataset.new === 'true') { ui.keepTab = true; location.hash = '#/system/' + s.id; }
        else render();
      });
    }
  }

  // ---------- global actions ----------
  function download(name, text, type) {
    const blob = new Blob([text], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }

  function toCsv() {
    const cols = ['name', 'vendor', 'model', 'type', 'department', 'owner', 'status', 'users', 'role', 'tier', 'readiness', 'warnings', 'dataTypes', 'autonomy', 'oversight', 'lastReview', 'purpose'];
    const cell = v => {
      let s = String(v ?? '');
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // avoid spreadsheet formula injection
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const rows = state.systems.map(enrich).map(x => [
      x.s.name, x.s.vendor, x.s.model, x.s.type, x.s.department, x.s.owner, x.s.status, x.s.users, x.s.role, x.c.tier, x.r,
      x.f.map(f => tx(I.flag[f])).join('; '), (x.s.dataTypes || []).join('; '), x.s.autonomy, x.s.oversight, x.s.lastReview, x.s.purpose
    ].map(cell).join(','));
    return '﻿' + cols.join(',') + '\n' + rows.join('\n');
  }

  function act(name) {
    const stamp = todayIso();
    if (name === 'export-json') download(`inventa-backup-${stamp}.json`, JSON.stringify({ app: 'inventa', version: 1, exportedAt: new Date().toISOString(), systems: state.systems }, null, 2), 'application/json');
    else if (name === 'export-csv') download(`inventa-inventory-${stamp}.csv`, toCsv(), 'text/csv;charset=utf-8');
    else if (name === 'import') $('#import-file').click();
    else if (name === 'sample') {
      if (state.systems.length && !confirm(t('confirm_sample'))) return;
      state.systems = window.INVENTA_SAMPLE(state.lang).map(normalise).map(s => {
        if (!s.history.length) s.history = [{ at: (s.lastReview || todayIso()) + 'T09:00:00.000Z', changes: R.changes(null, s) }];
        return s;
      });
      persist(); location.hash = '#/dashboard'; render();
    }
    else if (name === 'reset') {
      if (!confirm(t('confirm_reset'))) return;
      state.systems = []; persist(); location.hash = '#/dashboard'; render();
    }
    else if (name === 'print') window.print();
    else if (name === 'delete') {
      const form = $('#editor');
      const s = state.systems.find(x => x.id === form.dataset.id);
      if (!s || !confirm(t('confirm_delete', { name: s.name }))) return;
      state.systems = state.systems.filter(x => x.id !== s.id);
      persist(); location.hash = '#/inventory';
    }
  }

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-act]');
    if (btn) { e.preventDefault(); $('#menu').hidden = true; act(btn.dataset.act); return; }
    if (e.target.closest('#menu-btn')) { const m = $('#menu'); m.hidden = !m.hidden; $('#menu-btn').setAttribute('aria-expanded', String(!m.hidden)); return; }
    if (!e.target.closest('#menu')) $('#menu').hidden = true;
  });

  $('#lang').addEventListener('click', () => { state.lang = state.lang === 'es' ? 'en' : 'es'; persist(); render(); });

  $('#import-file').addEventListener('change', async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const list = Array.isArray(data) ? data : data.systems;
      if (!Array.isArray(list)) throw new Error('bad');
      state.systems = list.filter(x => x && typeof x === 'object' && x.name).map(normalise);
      persist(); toast(t('import_ok', { n: state.systems.length })); location.hash = '#/inventory'; render();
    } catch (err) { toast(t('import_bad')); }
  });

  window.addEventListener('hashchange', () => {
    const v = route().view;
    if (ui.keepTab) ui.keepTab = false;
    else if (v === 'new' || v === 'system') ui.tab = 'basics';
    render();
  });
  window.addEventListener('storage', e => { if (e.key === STORE) { state = load(); render(); } });

  render();
})();

/*
 * Inventa — rules engine.
 * Pure functions: classification against the EU AI Act, obligation lists,
 * governance flags and readiness. No DOM access, so it runs in the browser
 * and in Node (see tests/rules.test.cjs).
 *
 * This is a screening aid, not legal advice. Article references follow
 * Regulation (EU) 2024/1689 (AI Act). Dates for high-risk obligations reflect
 * the Digital Omnibus on AI; check the current Official Journal text.
 */
(function (root) {
  'use strict';

  const DEADLINES = {
    prohibited: '2025-02-02',   // Art. 5 prohibitions
    literacy: '2025-02-02',     // Art. 4 AI literacy
    gpai: '2025-08-02',         // General-purpose AI model obligations
    transparency: '2026-08-02', // Art. 50 transparency
    annex3: '2027-12-02',       // Stand-alone high-risk (Annex III), Digital Omnibus long-stop date
    annex1: '2028-08-02'        // High-risk embedded in regulated products (Annex I)
  };

  const PROHIBITED = ['p_manip', 'p_vuln', 'p_social', 'p_crime', 'p_scrape', 'p_emotion', 'p_biocat', 'p_rbi'];
  const ANNEX1 = ['a1'];
  const ANNEX3 = ['h_bio', 'h_infra', 'h_edu', 'h_emp', 'h_serv', 'h_credit', 'h_ins', 'h_law', 'h_mig', 'h_just'];
  const EXCEPTIONS = ['e_narrow', 'e_improve', 'e_pattern', 'e_prep'];
  const PROFILING = ['profiling'];
  const TRANSPARENCY = ['t_chat', 't_synth', 't_deepfake', 't_public', 't_emo'];

  const EXTERNAL_TYPES = ['saas', 'embedded', 'gpai'];
  const PERSONAL = ['personal', 'sensitive'];
  const REVIEW_MAX_DAYS = 365;

  function answers(s) { return new Set(Array.isArray(s.screen) ? s.screen : []); }
  function pick(set, list) { return list.filter(k => set.has(k)); }

  /**
   * Returns { tier, basis[], route?, exception? }
   * tier: 'unclassified' | 'prohibited' | 'high' | 'limited' | 'minimal'
   */
  function classify(s) {
    if (!s || !s.screened) return { tier: 'unclassified', basis: [] };
    const a = answers(s);
    const prohibited = pick(a, PROHIBITED);
    if (prohibited.length) return { tier: 'prohibited', basis: prohibited };

    const transparency = pick(a, TRANSPARENCY);
    if (a.has('a1')) return { tier: 'high', basis: ['a1'].concat(pick(a, ANNEX3)), route: 'annex1' };

    const annex3 = pick(a, ANNEX3);
    if (annex3.length) {
      const exceptions = pick(a, EXCEPTIONS);
      // Art. 6(3): the derogation never applies when the system profiles natural persons.
      if (exceptions.length && !a.has('profiling')) {
        return {
          tier: transparency.length ? 'limited' : 'minimal',
          basis: annex3.concat(exceptions, transparency),
          exception: true
        };
      }
      return { tier: 'high', basis: annex3, route: 'annex3' };
    }
    if (transparency.length) return { tier: 'limited', basis: transparency };
    return { tier: 'minimal', basis: [] };
  }

  function isExternal(s) { return EXTERNAL_TYPES.indexOf(s.type) !== -1; }
  function handlesPersonal(s) { return (s.dataTypes || []).some(d => PERSONAL.indexOf(d) !== -1); }

  /**
   * Returns the checklist for a system: [{ id, ref, deadline, kind }]
   * kind: 'law' (AI Act duty) or 'gov' (good practice).
   */
  function obligations(s) {
    const c = classify(s);
    const a = answers(s);
    const role = s.role || 'deployer';
    const provider = role === 'provider' || role === 'both';
    const deployer = role === 'deployer' || role === 'both';
    const D = DEADLINES;
    const out = [];
    const add = (id, ref, deadline, kind) => out.push({ id, ref, deadline: deadline || null, kind: kind || 'law' });

    if (c.tier === 'unclassified') {
      add('screen', 'Art. 5–6, 50', null, 'gov');
      return out;
    }
    if (c.tier === 'prohibited') {
      add('stop', 'Art. 5', D.prohibited);
      add('stop_record', 'Art. 5', D.prohibited, 'gov');
      return out;
    }

    add('literacy', 'Art. 4', D.literacy);

    if (c.tier === 'high') {
      const dl = c.route === 'annex1' ? D.annex1 : D.annex3;
      if (deployer) {
        add('d_instr', 'Art. 26(1)', dl);
        add('d_oversight', 'Art. 26(2)', dl);
        add('d_input', 'Art. 26(4)', dl);
        add('d_monitor', 'Art. 26(5)', dl);
        add('d_logs', 'Art. 26(6)', dl);
        if (a.has('h_emp')) add('d_workers', 'Art. 26(7)', dl);
        add('d_inform', 'Art. 26(11)', dl);
        if (handlesPersonal(s)) add('d_dpia', 'Art. 26(9) · GDPR Art. 35', dl);
        if (s.publicService || a.has('h_credit') || a.has('h_ins')) add('d_fria', 'Art. 27', dl);
        if (s.publicService) add('d_reg', 'Art. 26(8), 49(3)', dl);
        add('d_explain', 'Art. 86', dl);
      }
      if (provider) {
        add('p_rms', 'Art. 9', dl);
        add('p_data', 'Art. 10', dl);
        add('p_doc', 'Art. 11', dl);
        add('p_logs', 'Art. 12', dl);
        add('p_transp', 'Art. 13', dl);
        add('p_hoversight', 'Art. 14', dl);
        add('p_acc', 'Art. 15', dl);
        add('p_qms', 'Art. 17', dl);
        add('p_ca', 'Art. 43', dl);
        add('p_ce', 'Art. 47–48', dl);
        add('p_reg', 'Art. 49', dl);
        add('p_pmm', 'Art. 72', dl);
        add('p_inc', 'Art. 73', dl);
      }
    }

    if (c.exception) {
      if (provider) {
        add('ex_doc', 'Art. 6(4)', D.annex3);
        add('ex_reg', 'Art. 49(2)', D.annex3);
      }
      if (deployer) add('ex_record', 'Art. 6(3)', D.annex3, 'gov');
    }

    // Art. 50 transparency
    if (a.has('t_chat')) add(provider ? 't_chat_p' : 't_chat_d', 'Art. 50(1)', D.transparency, provider ? 'law' : 'gov');
    if (a.has('t_synth')) add(provider ? 't_synth_p' : 't_synth_d', 'Art. 50(2)', D.transparency, provider ? 'law' : 'gov');
    if (a.has('t_emo') && deployer) add('t_emo', 'Art. 50(3)', D.transparency);
    if (a.has('t_deepfake') && deployer) add('t_deepfake', 'Art. 50(4)', D.transparency);
    if (a.has('t_public') && deployer) add('t_public', 'Art. 50(4)', D.transparency);

    // Good practice for every active system
    add('g_policy', 'Good practice', null, 'gov');
    if (isExternal(s)) add('g_vendor', 'Good practice', null, 'gov');

    return out;
  }

  function daysBetween(fromIso, toIso) {
    const a = Date.parse(fromIso + 'T00:00:00Z');
    const b = Date.parse(toIso + 'T00:00:00Z');
    return Math.round((b - a) / 86400000);
  }

  /** Governance warnings that do not depend on the AI Act tier alone. */
  function flags(s, todayIso) {
    if (!s || s.status === 'retired') return [];
    const now = todayIso || new Date().toISOString().slice(0, 10);
    const f = [];
    const c = classify(s);
    if (c.tier === 'prohibited') f.push('f_prohibited');
    if (s.status === 'shadow') f.push('f_shadow');
    if (!s.screened) f.push('f_unscreened');
    if (!String(s.owner || '').trim()) f.push('f_owner');
    if ((s.autonomy === 'agentic' || s.autonomy === 'automated') && s.oversight === 'none') f.push('f_oversight');
    if (isExternal(s) && handlesPersonal(s) && s.dpa !== 'yes') f.push('f_dpa');
    const sensitiveData = (s.dataTypes || []).some(d => ['personal', 'sensitive', 'confidential', 'customer'].indexOf(d) !== -1);
    if (isExternal(s) && sensitiveData && s.vendorTrains !== 'no') f.push('f_train');
    if (!s.lastReview || daysBetween(s.lastReview, now) > REVIEW_MAX_DAYS) f.push('f_review');
    return f;
  }

  const FLAG_SEVERITY = {
    f_prohibited: 0, f_oversight: 1, f_shadow: 2, f_unscreened: 2,
    f_dpa: 3, f_train: 3, f_owner: 4, f_review: 5
  };

  /** Share of checklist items done, 0–100. */
  function readiness(s) {
    const list = obligations(s);
    if (!list.length) return 100;
    const checks = s.checks || {};
    const done = list.filter(o => checks[o.id]).length;
    return Math.round((done / list.length) * 100);
  }

  function openObligations(s) {
    const checks = s.checks || {};
    return obligations(s).filter(o => !checks[o.id]);
  }

  // ---------- change history (audit trail) ----------
  // Fields whose change can move a system to another risk tier or change who is accountable.
  const TRACKED = ['tier', 'model', 'vendor', 'status', 'role', 'autonomy', 'oversight', 'dataTypes', 'lastReview'];

  function snapshot(s) {
    return {
      tier: classify(s).tier,
      model: String(s.model || '').trim(),
      vendor: String(s.vendor || '').trim(),
      status: s.status || '',
      role: s.role || '',
      autonomy: s.autonomy || '',
      oversight: s.oversight || '',
      dataTypes: (s.dataTypes || []).slice().sort().join(','),
      lastReview: s.lastReview || ''
    };
  }

  /**
   * What changed between the saved version and the new one: [{ field, from, to }].
   * With no previous version it records the creation and the initial tier.
   */
  function changes(prev, next) {
    if (!prev) return [{ field: 'created', from: '', to: classify(next).tier }];
    const a = snapshot(prev);
    const b = snapshot(next);
    return TRACKED.filter(k => a[k] !== b[k]).map(k => ({ field: k, from: a[k], to: b[k] }));
  }

  const api = {
    DEADLINES, PROHIBITED, ANNEX1, ANNEX3, EXCEPTIONS, PROFILING, TRANSPARENCY, FLAG_SEVERITY, TRACKED,
    classify, obligations, openObligations, flags, readiness, daysBetween, changes
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.InventaRules = api;
})(typeof window !== 'undefined' ? window : globalThis);

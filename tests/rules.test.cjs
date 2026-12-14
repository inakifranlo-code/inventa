const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/rules.js');

const sys = over => Object.assign({ screened: true, screen: [], role: 'deployer', type: 'internal', status: 'approved', owner: 'CIO', lastReview: '2026-11-01', dataTypes: [], autonomy: 'assistive', oversight: 'always' }, over);
const ids = s => R.obligations(s).map(o => o.id);

test('unscreened systems are unclassified', () => {
  assert.equal(R.classify(sys({ screened: false, screen: ['h_emp'] })).tier, 'unclassified');
});

test('any Art. 5 practice makes the system prohibited, even with high-risk answers', () => {
  assert.equal(R.classify(sys({ screen: ['p_emotion', 'h_emp'] })).tier, 'prohibited');
  assert.deepEqual(ids(sys({ screen: ['p_emotion'] })), ['stop', 'stop_record']);
});

test('Annex III use case is high-risk', () => {
  const c = R.classify(sys({ screen: ['h_emp'] }));
  assert.equal(c.tier, 'high');
  assert.equal(c.route, 'annex3');
});

test('Art. 6(3) exception lowers the tier unless the system profiles people', () => {
  assert.equal(R.classify(sys({ screen: ['h_edu', 'e_prep'] })).tier, 'minimal');
  assert.equal(R.classify(sys({ screen: ['h_edu', 'e_prep', 't_chat'] })).tier, 'limited');
  assert.equal(R.classify(sys({ screen: ['h_edu', 'e_prep', 'profiling'] })).tier, 'high');
});

test('Annex I product uses the later deadline', () => {
  const s = sys({ screen: ['a1'] });
  assert.equal(R.classify(s).route, 'annex1');
  assert.ok(R.obligations(s).filter(o => o.id.startsWith('d_')).every(o => o.deadline === R.DEADLINES.annex1));
});

test('transparency-only systems are limited risk', () => {
  assert.equal(R.classify(sys({ screen: ['t_chat'] })).tier, 'limited');
  assert.equal(R.classify(sys({ screen: [] })).tier, 'minimal');
});

test('deployer of HR system gets worker information duty, not provider duties', () => {
  const o = ids(sys({ screen: ['h_emp'] }));
  assert.ok(o.includes('d_workers'));
  assert.ok(!o.includes('p_qms'));
  assert.ok(!o.includes('d_fria'));
});

test('credit scoring triggers FRIA; provider role adds provider duties', () => {
  const o = ids(sys({ screen: ['h_credit', 'profiling'], role: 'both', dataTypes: ['personal'] }));
  for (const k of ['d_fria', 'd_dpia', 'p_qms', 'p_ca', 'p_reg']) assert.ok(o.includes(k), k);
});

test('chatbot duties depend on role', () => {
  assert.ok(ids(sys({ screen: ['t_chat'], role: 'provider' })).includes('t_chat_p'));
  assert.ok(ids(sys({ screen: ['t_chat'] })).includes('t_chat_d'));
});

test('governance flags', () => {
  const f = R.flags(sys({ type: 'saas', status: 'shadow', owner: '', dataTypes: ['personal'], dpa: 'no', vendorTrains: 'unknown', autonomy: 'agentic', oversight: 'none', lastReview: '2024-01-01' }), '2026-12-14');
  for (const k of ['f_shadow', 'f_owner', 'f_dpa', 'f_train', 'f_oversight', 'f_review']) assert.ok(f.includes(k), k);
  assert.deepEqual(R.flags(sys({ status: 'retired', owner: '' })), []);
  assert.deepEqual(R.flags(sys({}), '2026-12-14'), []);
});

test('readiness counts ticked obligations', () => {
  const s = sys({ screen: [] });
  assert.equal(R.readiness(s), 0);
  const all = Object.fromEntries(R.obligations(s).map(o => [o.id, true]));
  assert.equal(R.readiness(Object.assign(s, { checks: all })), 100);
});

test('every obligation and question id has a translation', () => {
  global.window = {};
  require('../js/i18n.js');
  const I = global.window.I18N;
  const qs = [...R.PROHIBITED, ...R.ANNEX1, ...R.ANNEX3, ...R.EXCEPTIONS, ...R.PROFILING, ...R.TRANSPARENCY];
  for (const q of qs) assert.ok(I.q[q]?.en && I.q[q]?.es, q);
  const combos = [['h_credit', 'profiling', 't_chat', 't_synth', 't_emo', 't_deepfake', 't_public'], ['h_emp', 'e_prep', 't_chat', 't_synth'], ['p_vuln'], ['a1']];
  for (const role of ['deployer', 'provider', 'both']) for (const screen of combos) {
    for (const o of R.obligations(sys({ screen, role, type: 'saas', dataTypes: ['personal'], publicService: true }))) assert.ok(I.obl[o.id]?.en && I.obl[o.id]?.es, o.id);
  }
  assert.ok(I.obl.screen.es);
  for (const f of Object.keys(R.FLAG_SEVERITY)) assert.ok(I.flag[f]?.es, f);
  assert.deepEqual(Object.keys(I.ui.en).sort(), Object.keys(I.ui.es).sort());
});

test('history: creation entry records the initial tier', () => {
  assert.deepEqual(R.changes(null, sys({ screen: ['h_emp'] })), [{ field: 'created', from: '', to: 'high' }]);
});

test('history: logs tier change, model and autonomy, ignores untracked fields', () => {
  const before = sys({ screen: [], model: 'v1', autonomy: 'assistive', notes: 'a', dataTypes: ['public'] });
  const after = Object.assign({}, before, { screen: ['h_emp'], model: 'v2', autonomy: 'agentic', notes: 'b' });
  const c = R.changes(before, after);
  assert.deepEqual(c.map(x => x.field), ['tier', 'model', 'autonomy']);
  assert.deepEqual(c[0], { field: 'tier', from: 'minimal', to: 'high' });
});

test('history: data types compared regardless of order; nothing logged when unchanged', () => {
  const a = sys({ dataTypes: ['personal', 'customer'] });
  const b = Object.assign({}, a, { dataTypes: ['customer', 'personal'] });
  assert.deepEqual(R.changes(a, b), []);
});

test('history: every tracked field has a label in both languages', () => {
  const I = global.window.I18N;
  for (const f of R.TRACKED) for (const l of ['en', 'es']) assert.ok(I.ui[l]['hf_' + f], l + ' hf_' + f);
});

const test = require('node:test');
const assert = require('node:assert');

globalThis.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
globalThis.fmtDate = d => d;
globalThis.vzSpark = () => '';
const { visIaNomme, visIaSite, visIaTotaux, visIaAjoute, visIaPanel } = require('./panel.js');

const row = (e, extra) => ({ q: 'q1', e, ok: true, nomme: true, site: false, autres: [], sources: [], ...extra });
const Q = [{ id: 'q1', text: 'Qui fait de la vidéo ?' }];

test('nomme', () => {
  assert.equal(visIaNomme('SÉBASTIEN RIOUX offre…'), true);
  assert.equal(visIaNomme('Sebastien Rioux'), true);
  assert.equal(visIaNomme('Voir Sebrioux.'), true);
  assert.equal(visIaNomme('3Skis Productions'), false);
});

test('site', () => {
  assert.equal(visIaSite(['https://www.sebrioux.com/drone/']), true);
  assert.equal(visIaSite(['sebrioux.com']), true);
  assert.equal(visIaSite(['https://pas-sebrioux.com/', 'https://sebrioux.com.exemple.net/']), false);
});

test('panne : non mesurée, jamais non nommé', () => {
  const r = [row('chatgpt'), row('aimode', { ok: false, nomme: false })];
  assert.deepEqual(visIaTotaux(r), { chatgpt: [1, 1], perplexity: [0, 0], aimode: [0, 0] });
  const html = visIaPanel({ questions: Q, runs: visIaAjoute([], { d: '2026-12-28', r }) });
  assert.match(html, /non mesurée/);
  assert.doesNotMatch(html, /0 \/ 0/);
});

test('relance le même jour : remplace', () => {
  const a = visIaAjoute([], { d: '2026-12-28', r: [row('chatgpt')] });
  const b = visIaAjoute(a, { d: '2026-12-28', r: [row('chatgpt', { nomme: false })] });
  assert.equal(b.length, 1);
  assert.deepEqual(b[0].tot.chatgpt, [0, 1]);
});

test('limites : 26 semaines, détail sur 4', () => {
  let runs = [];
  for (let i = 0; i < 30; i++) runs = visIaAjoute(runs, { d: new Date(Date.UTC(2026, 0, 5 + 7 * i)).toISOString().slice(0, 10), r: [row('chatgpt')] });
  assert.equal(runs.length, 26);
  assert.equal(runs.filter(x => x.r).length, 4);
  assert.ok(runs.slice(-4).every(x => x.r));
});

test('vide et mal formé', () => {
  assert.match(visIaPanel({}), /première mesure/);
  for (const d of [undefined, null, { runs: 'x', questions: [null] }, { runs: [null, { d: 5 }, { d: '2026-12-28', tot: 'x', r: [null, {}] }], questions: Q }]) {
    assert.equal(typeof visIaPanel(d), 'string');
  }
});

test('question retirée : ignorée', () => {
  const runs = visIaAjoute([], { d: '2026-12-28', r: [row('chatgpt', { q: 'vieille', autres: ['Ancien Concurrent'] })] });
  assert.doesNotMatch(visIaPanel({ questions: Q, runs }), /Ancien Concurrent/);
});

test('échappement', () => {
  const runs = visIaAjoute([], { d: '2026-12-28', r: [row('chatgpt', { autres: ['<b>x</b>'], sources: ['<i>'] })] });
  const html = visIaPanel({ questions: [{ id: 'q1', text: '<img src=x>' }], runs });
  assert.doesNotMatch(html, /<img|<b>x|<i>/);
  assert.match(html, /&lt;img/);
});

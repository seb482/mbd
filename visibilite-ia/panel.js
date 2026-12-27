/* IA:début — Suivi des réponses d'IA. Données : visibilite/ia, écrites chaque semaine par une tâche Claude. */
const VIS_IA = [['chatgpt', 'ChatGPT'], ['perplexity', 'Perplexity'], ['aimode', 'Mode IA de Google']];
const visIaArr = x => Array.isArray(x) ? x.filter(v => v && typeof v === 'object') : [];
const visIaTxts = x => Array.isArray(x) ? x.filter(v => typeof v === 'string') : [];

function visIaNomme(texte) {
  const t = String(texte || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return /sebrioux|sebastien\s+rioux/.test(t);
}
function visIaSite(sources) {
  return visIaTxts(sources).some(s => /^(https?:\/\/)?([a-z0-9-]+\.)*sebrioux\.com([\/?#:]|$)/i.test(s.trim()));
}
function visIaTotaux(rows) {
  const t = {};
  for (const [e] of VIS_IA) {
    const m = visIaArr(rows).filter(x => x.e === e && x.ok === true);
    t[e] = [m.filter(x => x.nomme === true).length, m.length];
  }
  return t;
}
/* Ajoute une mesure : remplace celle du même jour, garde 26 semaines et le détail des 4 dernières. */
function visIaAjoute(runs, run) {
  const all = visIaArr(runs).filter(x => x.d !== run.d).concat([{ d: run.d, tot: visIaTotaux(run.r), r: run.r }]);
  all.sort((a, b) => String(a.d).localeCompare(String(b.d)));
  return all.slice(-26).map((x, i, a) => i < a.length - 4 ? { d: x.d, tot: x.tot } : x);
}
function visIaPanel(doc) {
  const questions = visIaArr(doc && doc.questions).filter(q => q.id && typeof q.text === 'string');
  const runs = visIaArr(doc && doc.runs).filter(x => typeof x.d === 'string');
  const last = runs[runs.length - 1];
  const tot = (run, e) => { const t = run && run.tot && run.tot[e]; return Array.isArray(t) && t[1] > 0 ? t : null; };

  const tuiles = !last ? '<p class="muted small" style="margin:0 0 10px">La première mesure arrive lundi matin.</p>' :
    '<p class="muted small" style="margin:0 0 10px">Mesure du ' + esc(fmtDate(last.d)) + ' : nombre de questions où tu es nommé.</p><div class="vz-tot">' + VIS_IA.map(([e, nom]) => {
      const t = tot(last, e), serie = runs.map(x => tot(x, e)).filter(Boolean).map(x => Math.round(100 * x[0] / x[1]));
      return '<div><span class="muted small">' + nom + '</span><div class="vz-big">' + (t ? esc(t[0]) + ' / ' + esc(t[1]) : 'non mesurée') + '</div>' + (serie.length > 1 ? vzSpark(serie, 'var(--vz-s1)') : '') + '</div>';
    }).join('') + '</div>';

  const detail = q => {
    const rows = visIaArr(last && last.r).filter(x => x.q === q.id);
    const uniq = k => [...new Set(rows.flatMap(x => visIaTxts(x[k])))];
    const etats = VIS_IA.map(([e, nom]) => {
      const x = rows.find(y => y.e === e);
      return nom + ' : ' + (!x || x.ok !== true ? 'non mesurée' : x.nomme === true ? '<strong>nommé</strong>' + (x.site === true ? ' (site cité)' : '') : 'non nommé');
    }).join(' · ');
    const autres = uniq('autres'), sources = uniq('sources');
    return '<div style="padding:8px 0;border-top:1px solid var(--line)"><div class="spread"><span class="small"><strong>' + esc(q.text) + '</strong></span><button type="button" class="btn" data-action="vis-ia-del" data-id="' + esc(q.id) + '" aria-label="Retirer la question">×</button></div>' +
      (last ? '<div class="small">' + etats + '</div>' : '') +
      (autres.length ? '<div class="muted small">Aussi nommés : ' + esc(autres.join(', ')) + '</div>' : '') +
      (sources.length ? '<div class="muted small">Sources : ' + esc(sources.join(', ')) + '</div>' : '') + '</div>';
  };

  return '<div class="panel panel-pad" style="margin-bottom:16px"><h3 style="margin:0 0 6px">Réponses des IA</h3>' + tuiles +
    '<details' + (!last || (typeof S !== 'undefined' && S.visiaOpen) ? ' open' : '') + ' style="margin-top:10px"><summary class="muted small">Questions de clients (' + questions.length + ')</summary>' + questions.map(detail).join('') +
    '<div style="display:flex;gap:8px;margin-top:10px"><input id="vis_ia_q" type="text" maxlength="300" placeholder="Ajouter une question qu’un client poserait" style="flex:1;min-width:0"><button type="button" class="btn" data-action="vis-ia-add">Ajouter</button></div></details></div>';
}
async function visIaQuestions(a, id) {
  if (!S.visia) return toast('Les données ne sont pas encore chargées. Réessaie dans un instant.');
  let questions = visIaArr(S.visia.questions);
  if (a === 'vis-ia-add') {
    const text = (($('#vis_ia_q') || {}).value || '').trim();
    if (!text) return;
    questions = questions.concat({ id: 'q' + Date.now(), text });
  } else questions = questions.filter(q => q.id !== id);
  S.visiaOpen = true;
  await save('visibilite/ia', { ...S.visia, questions });
}
/* IA:fin */
if (typeof module !== 'undefined') module.exports = { visIaNomme, visIaSite, visIaTotaux, visIaAjoute, visIaPanel };

/* IA:début — Suivi des réponses d'IA. Données : visibilite/ia (questions, réponses collées) et visibilite/ia_claude (tâche hebdomadaire). */
const VIS_IA = [['claude', 'Recherche Claude'], ['chatgpt', 'ChatGPT'], ['perplexity', 'Perplexity'], ['gemini', 'Gemini'], ['aimode', 'Mode IA de Google']];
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
function visIaLundi(jour) {
  const d = new Date(jour + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return d.toISOString().slice(0, 10);
}
function visIaLiens(texte) {
  return [...new Set((String(texte || '').match(/https?:\/\/[^\s/?#)\]<>"'`,]+/gi) || []).map(u => u.replace(/^https?:\/\/(www\.)?/i, '').replace(/[.:;]+$/, '').toLowerCase()))];
}
/* Ajoute des lignes à la semaine run.d (une ligne par question et par IA), garde 26 semaines et le détail des 8 dernières. */
function visIaAjoute(runs, run) {
  const liste = visIaArr(runs), deja = liste.find(x => x.d === run.d), neuves = visIaArr(run.r);
  const r = visIaArr(deja && deja.r).filter(x => !neuves.some(y => y.q === x.q && y.e === x.e)).concat(neuves);
  const all = liste.filter(x => x.d !== run.d).concat([{ d: run.d, tot: visIaTotaux(r), r }]);
  all.sort((a, b) => String(a.d).localeCompare(String(b.d)));
  return all.slice(-26).map((x, i, a) => i < a.length - 8 ? { d: x.d, tot: x.tot } : x);
}
function visIaRunsDe(doc, auto) {
  let runs = visIaArr(doc && doc.runs).filter(x => typeof x.d === 'string');
  for (const a of visIaArr(auto && auto.runs)) if (typeof a.d === 'string') runs = visIaAjoute(runs, a);
  return runs.slice().sort((a, b) => a.d.localeCompare(b.d));
}
function visIaPanel(doc, auto) {
  const questions = visIaArr(doc && doc.questions).filter(q => q.id && typeof q.text === 'string');
  const runs = visIaRunsDe(doc, auto);
  const last = runs[runs.length - 1];
  const tot = (run, e) => { const t = run && run.tot && run.tot[e]; return Array.isArray(t) && t[1] > 0 ? t : null; };

  const tuiles = !last ? '<p class="muted small" style="margin:0 0 10px">Aucune mesure pour l’instant.</p>' :
    '<p class="muted small" style="margin:0 0 10px">Nombre de questions où tu es nommé, à la dernière mesure de chaque IA.</p><div class="vz-tot">' + VIS_IA.map(([e, nom]) => {
      const mes = runs.filter(x => tot(x, e)), x = mes[mes.length - 1], t = tot(x, e), serie = mes.map(y => Math.round(100 * tot(y, e)[0] / tot(y, e)[1]));
      return '<div><span class="muted small">' + nom + '</span><div class="vz-big">' + (t ? esc(t[0]) + ' / ' + esc(t[1]) : 'non mesurée') + '</div>' + (t ? '<span class="muted small">semaine du ' + esc(fmtDate(x.d)) + '</span>' : '') + (serie.length > 1 ? vzSpark(serie, 'var(--vz-s1)') : '') + '</div>';
    }).join('') + '</div>';

  const detail = q => {
    const rows = VIS_IA.map(([e]) => [...runs].reverse().flatMap(x => visIaArr(x.r)).find(y => y.q === q.id && y.e === e)).filter(Boolean);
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

  const choix = (typeof S !== 'undefined' && S.visiaColle) || {};
  const option = (v, nom, sel) => '<option value="' + esc(v) + '"' + (v === sel ? ' selected' : '') + '>' + esc(nom) + '</option>';
  const coller = !questions.length ? '' : '<details open style="margin-top:10px"><summary class="muted small">Coller une réponse de ChatGPT, Perplexity, Gemini ou Google</summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:8px"><p class="muted small" style="margin:0">Pour ne pas fausser la mesure, pose la question dans une fenêtre privée sans te connecter, une nouvelle discussion à chaque fois.</p>' +
    '<select id="vis_ia_e" aria-label="IA">' + VIS_IA.filter(([e]) => e !== 'claude').map(([e, nom]) => option(e, nom, choix.e)).join('') + '</select>' +
    '<select id="vis_ia_sel" aria-label="Question">' + questions.map(q => option(q.id, q.text, choix.q)).join('') + '</select>' +
    '<button type="button" class="btn" data-action="vis-ia-copie">Copier la question</button>' +
    '<textarea id="vis_ia_rep" rows="5" placeholder="Colle ici la réponse complète"></textarea>' +
    '<button type="button" class="btn primary" data-action="vis-ia-colle">Enregistrer la réponse</button></div></details>';

  return '<div class="panel panel-pad" style="margin-bottom:16px"><h3 style="margin:0 0 6px">Réponses des IA</h3>' + tuiles + coller +
    '<details' + (!last || (typeof S !== 'undefined' && S.visiaOpen) ? ' open' : '') + ' style="margin-top:10px"><summary class="muted small">Questions de clients (' + questions.length + ')</summary>' + questions.map(detail).join('') +
    '<div style="display:flex;gap:8px;margin-top:10px"><input id="vis_ia_q" type="text" maxlength="300" placeholder="Ajouter une question qu’un client poserait" style="flex:1;min-width:0"><button type="button" class="btn" data-action="vis-ia-add">Ajouter</button></div></details></div>';
}
async function visIaQuestions(a, id) {
  if (!S.visia) return toast('Les données ne sont pas encore chargées. Réessaie dans un instant.');
  const val = sel => (($(sel) || {}).value || '').trim();
  let questions = visIaArr(S.visia.questions);
  if (a === 'vis-ia-copie') {
    const q = questions.find(x => x.id === val('#vis_ia_sel'));
    if (!q) return;
    try { await navigator.clipboard.writeText(q.text); return toast('Question copiée'); } catch (e) { return toast('Copie impossible : sélectionne la question à la main.'); }
  }
  if (a === 'vis-ia-colle') {
    const q = val('#vis_ia_sel'), e = val('#vis_ia_e'), texte = val('#vis_ia_rep');
    if (!q || !texte) return toast('Colle d’abord la réponse.');
    const sources = visIaLiens(texte), nomme = visIaNomme(texte);
    const runs = visIaAjoute(S.visia.runs, { d: visIaLundi(today()), r: [{ q, e, ok: true, nomme, site: visIaSite(sources), autres: [], sources: sources.slice(0, 8) }] });
    const i = questions.findIndex(x => x.id === q);
    S.visiaColle = { e, q: (questions[i + 1] || questions[i] || {}).id };
    if (await save('visibilite/ia', { ...S.visia, runs })) toast(nomme ? 'Enregistré : tu es nommé' : 'Enregistré : tu n’es pas nommé');
    return;
  }
  if (a === 'vis-ia-add') {
    const text = val('#vis_ia_q');
    if (!text) return;
    questions = questions.concat({ id: 'q' + Date.now(), text });
  } else questions = questions.filter(q => q.id !== id);
  S.visiaOpen = true;
  await save('visibilite/ia', { ...S.visia, questions });
}
/* IA:fin */
if (typeof module !== 'undefined') module.exports = { visIaNomme, visIaSite, visIaTotaux, visIaAjoute, visIaPanel, visIaLundi, visIaLiens, visIaRunsDe };

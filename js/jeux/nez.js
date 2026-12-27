import { NOMBRES } from '../contenu3.js';
import { melanger, esc, pluriel, presence } from '../outils.js';

const nb = n => n.toLocaleString('fr-FR');
function poser(e, { n, now, reglages }) {
  if (!e.pioche.length) e.pioche = melanger(NOMBRES.keys());
  Object.assign(e, { m: e.m + 1, phase: 'estimer', i: e.pioche.pop(), rep: {}, gain: Array(n).fill(0), finA: now + reglages.temps * 1000, total: reglages.temps });
}
function reveler(e) {
  e.phase = 'verdict'; delete e.finA;
  const r = NOMBRES[e.i].r, ecart = p => Math.abs(e.rep[p] - r), l = Object.keys(e.rep);
  for (const p of l) { const devant = l.filter(q => ecart(q) < ecart(p)).length; e.gain[p] = Math.max(0, 3 - devant) + (ecart(p) === 0 ? 2 : 0); e.pts[p] += e.gain[p]; }
}
const classe = (g, x) => `<ul class="t-liste">${Object.keys(g.rep).map(Number).sort((a, b) => Math.abs(g.rep[a] - g.r) - Math.abs(g.rep[b] - g.r)).map((i, k) => `<li class="${k ? '' : 'juste'}">${x.pastille(i)}<span>${x.nom(i)}</span><b>${nb(g.rep[i])}${g.gain[i] ? ` · +${g.gain[i]}` : ''}</b></li>`).join('')}</ul>`;
const reponse = g => `<div class="nombre"><b>${nb(g.r)}</b><span>${esc(g.u)}</span></div>`;
export default {
  nom: 'À vue de nez', min: 2, max: 12, joueurs: '2 à 12 joueurs', genre: 'Estimation',
  resume: 'Une question, un nombre à deviner : le plus proche gagne.',
  regles: ['Une question apparaît, et la réponse est toujours un nombre. Personne n\'est censé la connaître !', 'Tape ton estimation avant la fin du chrono. Tu peux la changer.', 'Le plus proche gagne 3 points, puis 2, puis 1. Le nombre exact rapporte 2 points de plus.'],
  reglages: { questions: { nom: 'Questions', defaut: 6, choix: [[4, '4'], [6, '6'], [10, '10']] }, temps: { nom: 'Temps', defaut: 40, choix: [[25, '25 s'], [40, '40 s'], [60, '60 s']] } },
  debut(ctx) { const e = { m: 0, pioche: [], pts: Array(ctx.n).fill(0) }; poser(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    if (hote && a.a === 'passer' && e.phase === 'estimer') reveler(e);
    else if (hote && a.a === 'suite' && e.phase === 'verdict') { if (e.m >= ctx.reglages.questions) e.fin = { titre: 'Quel flair !' }; else poser(e, ctx); }
    else if (p >= 0 && a.a === 'nombre' && e.phase === 'estimer' && a.m === e.m) {
      const t = String(a.texte ?? '').replace(/[\s\u00a0\u202f.]/g, '');
      if (!/^\d{1,9}$/.test(t)) return false;
      e.rep[p] = +t; if (Object.keys(e.rep).length === ctx.n) reveler(e);
    } else return false;
  },
  tic(e, { now }) { if (!e.finA || now < e.finA) return false; reveler(e); return true; },
  vue(e, p, { reglages }) {
    const { q, r, u } = NOMBRES[e.i], v = { phase: e.phase, m: e.m, sur: reglages.questions, q, u, pts: e.pts, finA: e.finA, total: e.total };
    return e.phase === 'estimer' ? { ...v, faits: Object.keys(e.rep).map(Number), moi: e.rep[p] ?? null } : { ...v, r, rep: e.rep, gain: e.gain };
  },
  cle: g => `${g.phase}-${g.m}`,
  monTour: g => g.phase === 'estimer',
  tele(g, x) {
    const q = `<div class="evenement">${esc(g.q)}</div>`;
    return { haut: `Question ${g.m} sur ${g.sur}`, c: g.phase === 'estimer' ? `${x.chrono(g.finA, g.total)}${q}<p>Réponse en ${esc(g.u)}</p>${presence(x, g.faits)}` : `${q}${reponse(g)}${classe(g, x)}` };
  },
  ecran(g, x) {
    const q = `<div class="evenement">${esc(g.q)}</div>`;
    let c, pied = '';
    if (g.phase === 'estimer') {
      c = `${x.tele ? '' : x.chrono(g.finA, g.total)}${q}${g.moi === null ? `<p>Ton estimation, en ${esc(g.u)} ?</p>` : `<p class="ok">Tu as dit <b>${nb(g.moi)}</b>. Tu peux encore changer.</p>`}`;
      if (x.p >= 0) pied = x.formulaire('nombre', `Un nombre (${g.u})`, g.moi === null ? 'Valider' : 'Changer', 12, { m: g.m }, 'numeric');
    } else {
      const gain = g.gain[x.p];
      c = `<h2 class="${gain ? 'ok' : ''}">${x.p < 0 ? 'La réponse' : gain ? `+${pluriel(gain, 'point')}` : g.rep[x.p] === undefined ? 'Trop tard' : 'Trop loin cette fois'}</h2>${x.tele ? '' : q + reponse(g) + classe(g, x)}`;
      pied = x.suite(g.m >= g.sur ? 'Voir le classement' : 'Question suivante');
    }
    return { haut: `Question ${g.m} sur ${g.sur}`, c, pied, passer: g.phase === 'estimer' };
  },
};

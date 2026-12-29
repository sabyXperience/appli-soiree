import { tr, langueActuelle } from '../langue.js';
import { NOMBRES } from '../contenu3.js';
import { melanger, esc, pluriel, presence, apres } from '../outils.js';

const nb = n => n.toLocaleString(langueActuelle() === 'fr' ? 'fr-FR' : langueActuelle());
function poser(e, { tirer, n, now, reglages }) {
  Object.assign(e, { m: e.m + 1, phase: 'estimer', i: NOMBRES.indexOf(tirer('nez', NOMBRES)[0]), rep: {}, gain: Array(n).fill(0), finA: now + reglages.temps * 1000, total: reglages.temps });
}
function reveler(e) {
  e.phase = 'verdict'; delete e.finA;
  const r = NOMBRES[e.i].r, ecart = p => Math.abs(e.rep[p] - r), l = Object.keys(e.rep);
  for (const p of l) { const devant = l.filter(q => ecart(q) < ecart(p)).length; e.gain[p] = Math.max(0, 3 - devant) + (ecart(p) === 0 ? 2 : 0); e.pts[p] += e.gain[p]; }
}
const classe = (g, x) => `<ul class="t-liste rideau">${Object.keys(g.rep).map(Number).sort((a, b) => Math.abs(g.rep[a] - g.r) - Math.abs(g.rep[b] - g.r)).map((i, k, l) => `<li class="${k ? '' : 'juste'}" ${apres(l.length - k, l.length + 1)}>${x.pastille(i)}<span>${x.nom(i)}</span><b>${nb(g.rep[i])}${g.gain[i] ? ` · +${g.gain[i]}` : ''}</b></li>`).join('')}</ul>`;
const reponse = g => `<div class="nombre rideau"><b ${apres(0, 1)}>${nb(g.r)}</b><span>${esc(tr(g.u))}</span></div>`;
export default {
  nom: 'À vue de nez', min: 2, max: 12, joueurs: '2 à 12 joueurs', genre: 'Estimation',
  resume: 'Une question, un nombre à deviner : le plus proche gagne.',
  regles: ['Une question apparaît, et la réponse est toujours un nombre. Personne n\'est censé la connaître !', 'Tape ton estimation avant la fin du chrono. Tu peux la changer.', 'Le plus proche gagne 3 points, puis 2, puis 1. Le nombre exact rapporte 2 points de plus.'],
  reglages: { questions: { nom: 'Questions', defaut: 6, choix: [[4, '4'], [6, '6'], [10, '10']] }, temps: { nom: 'Temps', defaut: 40, choix: [[25, '25 s'], [40, '40 s'], [60, '60 s']] } },
  reste: (e, r) => r.questions - e.m, // un retardataire entre à la manche suivante
  debut(ctx) { const e = { m: 0, pts: Array(ctx.n).fill(0) }; poser(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    if (hote && a.a === 'passer' && e.phase === 'estimer') reveler(e);
    else if (hote && a.a === 'suite' && e.phase === 'verdict') { if (e.m >= ctx.reglages.questions) e.fin = { titre: 'Quel flair !' }; else poser(e, ctx.accueillir(e)); }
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
  etapes: g => (g.phase === 'estimer' ? 0 : Object.keys(g.rep).length + 1), // lignes dévoilées une à une
  cle: g => `${g.phase}-${g.m}`,
  monTour: g => g.phase === 'estimer',
  tele(g, x) {
    const q = `<div class="evenement">${esc(tr(g.q))}</div>`;
    return { haut: tr`Question ${g.m} sur ${g.sur}`, c: g.phase === 'estimer' ? `${x.chrono(g.finA, g.total)}${q}<p>${tr`Réponse en ${esc(tr(g.u))}`}</p>${presence(x, g.faits)}` : `${q}${reponse(g)}${classe(g, x)}` };
  },
  ecran(g, x) {
    const q = `<div class="evenement">${esc(tr(g.q))}</div>`;
    let c, pied = '';
    if (g.phase === 'estimer') {
      c = `${x.tele ? '' : x.chrono(g.finA, g.total)}${q}${g.moi === null ? `<p>${tr`Ton estimation, en ${esc(tr(g.u))} ?`}</p>` : `<p class="ok">${tr`Tu as dit`} <b>${nb(g.moi)}</b>${tr`. Tu peux encore changer.`}</p>`}`;
      if (x.p >= 0) pied = x.formulaire('nombre', tr`Un nombre (${g.u})`, g.moi === null ? tr`Valider` : tr`Changer`, 12, { m: g.m }, 'numeric');
    } else {
      const gain = g.gain[x.p];
      c = `<h2 class="${gain ? 'ok' : ''}">${x.p < 0 ? tr`La réponse` : gain ? `+${pluriel(gain, 'point')}` : g.rep[x.p] === undefined ? tr`Trop tard` : tr`Trop loin cette fois`}</h2>${x.tele ? '' : q + reponse(g) + classe(g, x)}`;
      pied = x.suite(g.m >= g.sur ? tr`Voir le classement` : tr`Question suivante`);
    }
    return { haut: tr`Question ${g.m} sur ${g.sur}`, c, pied, passer: g.phase === 'estimer' };
  },
};

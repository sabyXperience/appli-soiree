import { DATES } from '../contenu.js';
import { melanger, esc, pluriel } from '../outils.js';

export const juste = (ligne, a, k) => (k === 0 || ligne[k - 1].a <= a) && (k === ligne.length || ligne[k].a >= a);
const annee = a => (a < 0 ? `${-a} av. J.-C.` : String(a));
function poser(e, { now, reglages }) { e.i++; e.carte = e.pioche.pop(); e.choix = {}; e.phase = 'placer'; e.finA = now + reglages.temps * 1000; }
function reveler(e, now) {
  e.phase = 'verdict'; e.finA = now + 12000;
  const bons = Object.entries(e.choix).filter(([, c]) => juste(e.ligne, e.carte.a, c.k)).sort((a, b) => a[1].t - b[1].t);
  e.gain = {};
  bons.forEach(([p], r) => { e.gain[p] = r ? 2 : 3; e.pts[p] += e.gain[p]; });
  let k = e.ligne.findIndex(d => d.a > e.carte.a); if (k < 0) k = e.ligne.length;
  e.ligne.splice(k, 0, e.carte); e.pose = k;
}
function suivre(e, ctx) { if (e.i >= ctx.reglages.cartes) e.fin = { titre: 'L\'histoire est écrite' }; else poser(e, ctx); }

export default {
  nom: 'Avant / Après', min: 1, max: 12, joueurs: '1 à 12 joueurs', genre: 'Quiz',
  resume: 'Une frise, un événement : place-le au bon moment de l\'histoire.',
  regles: ['Un événement apparaît sans sa date, pour tout le monde en même temps.', 'Choisis sa place dans la frise avant la fin du chrono. Tu peux changer d\'avis.', 'Bien placé : 2 points. La première bonne réponse en vaut 3. La frise s\'allonge, et ça se corse.'],
  reglages: {
    cartes: { nom: 'Événements', defaut: 8, choix: [[5, '5'], [8, '8'], [12, '12']] },
    temps: { nom: 'Temps', defaut: 30, choix: [[20, '20 s'], [30, '30 s'], [45, '45 s']] },
  },
  debut(ctx) {
    const pioche = melanger(DATES);
    const e = { pioche, ligne: [pioche.pop()], i: 0, pts: Array(ctx.n).fill(0) };
    poser(e, ctx); return e;
  },
  action(e, p, a, ctx, hote) {
    if (hote && a.a === 'passer' && e.phase === 'placer') reveler(e, ctx.now);
    else if (hote && a.a === 'suite' && e.phase === 'verdict') suivre(e, ctx);
    else if (p >= 0 && a.a === 'place' && e.phase === 'placer' && a.i === e.i && Number.isInteger(a.k) && a.k >= 0 && a.k <= e.ligne.length) {
      e.choix[p] = { k: a.k, t: ctx.now };
      if (ctx.n > 1 && Object.keys(e.choix).length === ctx.n) e.finA = Math.min(e.finA, ctx.now + 3000);
      if (ctx.n === 1) reveler(e, ctx.now);
    } else return false;
  },
  tic(e, ctx) {
    if (ctx.now < e.finA) return false;
    if (e.phase === 'placer') reveler(e, ctx.now); else suivre(e, ctx);
    return true;
  },
  vue(e, p, { reglages, n }) {
    const v = { phase: e.phase, i: e.i, sur: reglages.cartes, ligne: e.ligne, finA: e.finA, pts: e.pts };
    if (e.phase === 'placer') Object.assign(v, { carte: e.carte.t, k: e.choix[p]?.k ?? null, faits: Object.keys(e.choix).length, n, total: reglages.temps });
    else Object.assign(v, { carte: e.carte.t, a: e.carte.a, pose: e.pose, gain: e.gain, total: 12, repondu: p in e.choix });
    return v;
  },
  cle: g => `${g.phase}-${g.i}`,
  monTour: g => g.phase === 'placer',
  tele(g, x) {
    const { J, nom } = x, place = g.phase === 'placer';
    const frise = `<ol class="t-frise">${g.ligne.map((d, k) => `<li class="${!place && k === g.pose ? 'neuve' : ''}"><b>${annee(d.a)}</b><span>${esc(d.t)}</span></li>`).join('')}</ol>`;
    const bons = place ? [] : J.map((_, i) => i).filter(i => g.gain[i]).sort((a, b) => g.gain[b] - g.gain[a]);
    return { haut: `${g.i} sur ${g.sur}${place ? ` · Réponses : ${g.faits} sur ${g.n}` : ''}`, c: place
      ? `${x.chrono(g.finA, g.total)}<div class="evenement">${esc(g.carte)}</div>${frise}`
      : `<h1>${annee(g.a)}</h1><p>${bons.length ? `Bien placé par ${bons.map(i => `${nom(i)} (+${g.gain[i]})`).join(', ')}` : 'Personne ne l\'a bien placé'}</p>${frise}` };
  },
  ecran(g, x) {
    const { p, J, nom, pastille } = x;
    const date = (d, cl = '') => `<li class="date ${cl}"><b>${annee(d.a)}</b><span>${esc(d.t)}</span></li>`;
    let c, pied = '';
    if (g.phase === 'placer') {
      const trou = k => (p < 0 ? '' : `<li><button class="trou ${g.k === k ? 'pris' : ''}" ${x.envoi({ a: 'place', k, i: g.i })}>${g.k === k ? 'Placé ici' : k === 0 ? 'Avant' : k === g.ligne.length ? 'Après' : 'Entre les deux'}</button></li>`);
      c = `<div class="colle">${x.chrono(g.finA, g.total)}<div class="evenement">${esc(g.carte)}</div></div><ol class="frise">${g.ligne.map((d, k) => trou(k) + date(d)).join('')}${trou(g.ligne.length)}</ol>`;
      pied = g.n > 1 ? `<p class="doux centre">${pluriel(g.faits, 'réponse')} sur ${g.n}</p>` : '';
    } else {
      const g0 = g.gain[p];
      c = `<h2 class="${g0 ? 'ok' : ''}">${p < 0 ? 'La réponse' : g0 ? `Bien placé, +${g0}` : g.repondu ? 'Raté' : 'Trop tard'}</h2><ol class="frise">${g.ligne.map((d, k) => date(d, k === g.pose ? 'neuve' : '')).join('')}</ol>
      ${J.length > 1 ? `<ul class="lignes">${J.map((_, i) => i).sort((a, b) => g.pts[b] - g.pts[a]).map(i => `<li>${pastille(i)}<span>${nom(i)}</span><small>${g.gain[i] ? '+' + g.gain[i] : ''}</small><b>${g.pts[i]} pt</b></li>`).join('')}</ul>` : ''}`;
      pied = x.suite(g.i >= g.sur ? 'Voir le classement' : 'Événement suivant');
    }
    return { haut: `Événement ${g.i} sur ${g.sur}`, c, pied, passer: g.phase === 'placer' };
  },
};

import { tr } from '../langue.js';
import { alea, melanger, pluriel, presence, apres } from '../outils.js';
import { COULEURS } from '../couleurs.js';
import { visage } from '../visages.js';

// Chaque téléphone mesure lui-même le temps de réaction : la connexion ne compte pas.
export const EPREUVES = {
  vert: ['Tape dès que ça s\'allume', () => ({ bon: 0 })],
  different: ['Tape la créature différente', () => { const [a, b] = melanger(COULEURS.keys()); return { a, b, bon: alea(16) }; }],
  grand: ['Tape le plus grand nombre', () => { const l = melanger(Array.from({ length: 80 }, (_, i) => i + 15)).slice(0, 9); return { l, bon: l.indexOf(Math.max(...l)) }; }],
  compte: ['Combien de créatures ?', () => { const total = 6 + alea(6), choix = melanger([total - 2, total - 1, total, total + 1]); return { total, choix, bon: choix.indexOf(total), l: Array.from({ length: total }, () => alea(12)) }; }],
};
function poser(e, { n, now }) {
  if (!e.pioche.length) e.pioche = melanger(Object.keys(EPREUVES)).filter((k, i) => i || k !== e.type);
  const type = e.pioche.pop(), depart = now + 4000 + alea(type === 'vert' ? 4000 : 1200);
  Object.assign(e, { m: e.m + 1, phase: 'jouer', type, d: EPREUVES[type][1](), depart, finA: depart + 12000, temps: {}, gain: Array(n).fill(0) });
}
function classer(e, n) {
  e.phase = 'verdict'; delete e.finA;
  const l = Object.keys(e.temps).filter(p => e.temps[p] > 0);
  for (const p of l) { const devant = l.filter(q => e.temps[q] < e.temps[p]).length; if (devant < n - 1) { e.gain[p] = Math.max(0, 3 - devant); e.pts[p] += e.gain[p]; } }
}
const sec = t => `${(t / 1000).toFixed(2).replace('.', ',')} s`;
const tableau = (g, x) => `<ul class="t-liste rideau">${x.J.map((_, i) => i).sort((a, b) => (g.temps[a] || 1e9) - (g.temps[b] || 1e9)).map((i, k, l) => `<li class="${g.gain[i] === 3 ? 'juste' : ''}" ${apres(l.length - 1 - k, l.length)}>${x.pastille(i)}<span>${x.nom(i)}</span><b>${g.temps[i] === undefined ? tr`Trop tard` : g.temps[i] ? sec(g.temps[i]) : tr`Raté`}${g.gain[i] ? ` · +${g.gain[i]}` : ''}</b></li>`).join('')}</ul>`;
const mini = i => `<i class="jeton" style="--c:${COULEURS[i]}">${visage(COULEURS[i])}</i>`;
const touche = (g, k, dedans, cl = '') => `<button class="tuile ${cl}" data-a="reflexe" data-v="${k}">${dedans}</button>`;
const plateau = g => ({
  vert: () => touche(g, 0, tr`TAPE !`, 'allume'),
  different: () => `<div class="r-grille r4">${Array.from({ length: 16 }, (_, k) => touche(g, k, mini(k === g.d.bon ? g.d.b : g.d.a))).join('')}</div>`,
  grand: () => `<div class="r-grille r3">${g.d.l.map((n, k) => touche(g, k, n)).join('')}</div>`,
  compte: () => `<div class="r-foule">${g.d.l.map(mini).join('')}</div><div class="r-grille r4">${g.d.choix.map((n, k) => touche(g, k, n)).join('')}</div>`,
}[g.type]());
export default {
  nom: 'Réflexe', min: 2, max: 12, joueurs: '2 à 12 joueurs', genre: 'Rapidité',
  resume: 'Des mini-épreuves éclair sur ton téléphone : le plus rapide gagne.',
  regles: ['Une consigne s\'affiche, puis l\'épreuve apparaît d\'un coup sur ton téléphone.', 'Tape la bonne réponse le plus vite possible. Une erreur ou un départ trop tôt, et c\'est raté !', 'Le plus rapide gagne 3 points, puis 2, puis 1. Le dernier ne marque rien.'],
  reglages: { epreuves: { nom: 'Épreuves', defaut: 8, choix: [[5, '5'], [8, '8'], [12, '12']] } },
  reste: (e, r) => r.epreuves - e.m, // un retardataire entre à la manche suivante
  debut(ctx) { const e = { m: 0, pioche: [], pts: Array(ctx.n).fill(0) }; poser(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    if (hote && a.a === 'passer' && e.phase === 'jouer') classer(e, ctx.n);
    else if (hote && a.a === 'suite' && e.phase === 'verdict') { if (e.m >= ctx.reglages.epreuves) e.fin = { titre: 'Plus vite que son ombre' }; else poser(e, ctx.accueillir(e)); }
    else if (p >= 0 && a.a === 'tape' && e.phase === 'jouer' && a.m === e.m && !(p in e.temps)) {
      const ms = Math.round(Number(a.ms));
      // 0 = raté. Personne ne réagit en moins d'un dixième de seconde.
      e.temps[p] = a.k === e.d.bon && ms >= 100 && ms < 13000 && ctx.now >= e.depart ? ms : 0;
      if (Object.keys(e.temps).length === ctx.n) classer(e, ctx.n);
    } else return false;
  },
  tic(e, { now, n }) { if (!e.finA || now < e.finA) return false; classer(e, n); return true; },
  vue(e, p, { reglages }) {
    const v = { phase: e.phase, m: e.m, sur: reglages.epreuves, type: e.type, pts: e.pts };
    if (e.phase === 'verdict') return { ...v, temps: e.temps, gain: e.gain };
    return { ...v, depart: e.depart, faits: Object.keys(e.temps).map(Number), moi: e.temps[p] ?? null, ...(p >= 0 && { d: e.d }) };
  },
  etapes: g => (g.phase === 'jouer' ? 0 : Object.keys(g.temps).length || 1), // lignes dévoilées une à une
  cle: g => `${g.phase}-${g.m}`,
  monTour: () => false,
  tele(g, x) {
    return { haut: tr`Épreuve ${g.m} sur ${g.sur}`, c: g.phase === 'jouer' ? `<div class="evenement">${tr(EPREUVES[g.type][0])}</div><h1>${tr`Les yeux sur ton téléphone !`}</h1>${presence(x, g.faits)}` : `<h1>${tr(EPREUVES[g.type][0])}</h1>${tableau(g, x)}` };
  },
  ecran(g, x) {
    let c, pied = '';
    if (g.phase === 'jouer') {
      const t = tr(EPREUVES[g.type][0]), fait = g.moi !== null || x.L.tape;
      if (fait) c = `<h2>${(g.moi ?? x.L.ms) ? `<span class="ok">${sec(g.moi ?? x.L.ms)}</span>` : tr`Raté !`}</h2><p class="doux centre">${tr`On attend les autres…`}</p>`;
      else if (x.p < 0) c = `<h2>${t}</h2>`;
      else if (x.now < g.depart) c = `<h2>${t}</h2>${g.type === 'vert' ? touche(g, -1, tr`Attends…`, 'eteint') : `<p class="pret">${tr`Prêt ?`}</p>`}`;
      else c = `<h2>${t}</h2>${plateau(g)}`;
    } else {
      const gain = g.gain[x.p], ms = g.temps[x.p];
      c = `<h2 class="${gain ? 'ok' : ''}">${x.p < 0 ? tr`Les temps` : gain ? `+${pluriel(gain, 'point')}` : ms ? tr`Trop lent !` : ms === 0 ? tr`Raté !` : tr`Trop tard`}</h2>${ms ? `<p class="centre">${sec(ms)}</p>` : ''}${x.tele ? '' : tableau(g, x)}`;
      pied = x.suite(g.m >= g.sur ? tr`Voir le classement` : tr`Épreuve suivante`);
    }
    return { haut: tr`Épreuve ${g.m} sur ${g.sur}`, c, pied, passer: g.phase === 'jouer' };
  },
};

import { tr } from '../langue.js';
import { alea, pluriel } from '../outils.js';

// Dés menteurs : on annonce combien de dés montrent une face, tous joueurs confondus. Les 1 comptent pour toutes les faces.
const lancer = k => Array.from({ length: k }, () => 1 + alea(6)).sort((a, b) => a - b);
const total = e => e.nb.reduce((a, b) => a + b, 0);
export const compte = (des, f) => des.flat().filter(d => d === f || d === 1).length;
export const monte = (mise, n, f, max) => Number.isInteger(n) && Number.isInteger(f) && f >= 2 && f <= 6 && n >= 1 && n <= max && (!mise || n > mise.n || (n === mise.n && f > mise.f));
// La plus petite annonce possible après celle-ci. null : on ne peut plus que douter.
export const petite = (mise, max) => (!mise ? { n: 1, f: 2 } : mise.f < 6 ? { n: mise.n, f: mise.f + 1 } : mise.n < max ? { n: mise.n + 1, f: 2 } : null);
const suivant = (e, p) => { for (let k = 1; k <= e.nb.length; k++) { const q = (p + k) % e.nb.length; if (e.nb[q]) return q; } return p; };
function chrono(e, { now, reglages }) { e.t++; e.sel = petite(e.mise, total(e)); if (reglages.temps) e.finA = now + reglages.temps * 1000; else delete e.finA; }
function manche(e, ctx) { Object.assign(e, { m: e.m + 1, phase: 'mise', des: e.nb.map(lancer), mise: null, tour: e.nb[e.tour] ? e.tour : suivant(e, e.tour) }); chrono(e, ctx); }
function douter(e) {
  const { p, n, f } = e.mise, vrai = compte(e.des, f), perd = vrai >= n ? e.tour : p;
  delete e.finA; e.phase = 'verdict'; e.nb[perd]--; e.res = { doute: e.tour, vrai, perd, sort: !e.nb[perd] }; e.tour = perd;
  if (e.res.sort) e.sortis.push(perd);
  const reste = e.nb.flatMap((k, i) => (k ? [i] : []));
  if (reste.length === 1) { e.sortis.push(reste[0]); e.gagnant = reste[0]; [...e.sortis].reverse().slice(0, Math.min(3, e.nb.length - 1)).forEach((q, r) => { e.pts[q] += 3 - r; }); }
}
function annoncer(e, n, f, ctx) { e.mise = { p: e.tour, n, f }; e.tour = suivant(e, e.tour); chrono(e, ctx); }
const POINTS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export const de = (f, cl = '') => `<svg class="de ${cl}" viewBox="0 0 40 40" role="img" aria-label="${f}"><rect x="2" y="2" width="36" height="36" rx="9"/>${POINTS[f].map(k => `<circle cx="${10 + (k % 3) * 10}" cy="${10 + Math.floor(k / 3) * 10}" r="3.6"/>`).join('')}</svg>`;
const mise = (g, x) => (g.mise ? `<div class="d-mise"><b>${g.mise.n} ×</b>${de(g.mise.f)}<span>${tr`annoncé par ${x.nom(g.mise.p)}`}</span></div>` : `<div class="d-mise"><span>${tr`Aucune annonce pour l'instant`}</span></div>`);
const tablee = (g, x) => `<div class="tablee">${g.nb.map((k, i) => `<div class="${g.phase === 'mise' && i === g.tour ? 'actif' : ''} ${k ? '' : 'pale'}">${x.pastille(i, 'xl')}<b>${x.nom(i)}</b><small>${k ? pluriel(k, 'dé') : tr`sorti du jeu`}</small></div>`).join('')}</div>`;
const etalage = (g, x) => `<ul class="d-tous">${g.des.map((l, i) => (l.length ? `<li>${x.pastille(i)}<span>${x.nom(i)}</span><p>${l.map(d => de(d, d === 1 || d === g.mise.f ? 'compte' : '')).join('')}</p></li>` : '')).join('')}</ul>`;
const resultat = (g, x) => `<p>${g.res.vrai >= g.mise.n ? tr`L'annonce était vraie : ${x.nom(g.res.perd)} perd un dé.` : tr`C'était un mensonge : ${x.nom(g.res.perd)} perd un dé.`}</p>`;
const titre = g => tr`Il y en avait ${g.res.vrai}`;
export default {
  nom: 'Dés menteurs', min: 2, max: 8, joueurs: '2 à 8 joueurs', genre: 'Dés et bluff',
  resume: 'Tes dés restent cachés. Annonce, surenchéris, et crie au mensonge au bon moment.',
  regles: ['Chacun lance ses dés en secret. À ton tour, annonce combien de dés montrent la même face, en comptant ceux de tout le monde.', 'La personne suivante annonce plus, ou dit « Menteur ! ». Les 1 comptent pour toutes les faces.', 'Si l\'annonce était fausse, son auteur perd un dé. Sinon, c\'est la personne qui a douté.', 'Le dernier qui a encore des dés gagne 3 points, puis 2 et 1 pour les suivants.'],
  reglages: { des: { nom: 'Dés par joueur', defaut: 3, choix: [[2, '2'], [3, '3'], [5, '5']] }, temps: { nom: 'Temps par tour', defaut: 45, choix: [[0, 'Libre'], [30, '30 s'], [45, '45 s'], [60, '60 s']] } },
  ambiance: g => (g.phase === 'verdict' ? g.nb.map((_, i) => (i === g.res.perd ? -1 : i === g.res.doute || i === g.mise.p ? 1 : null)) : null),
  debut(ctx) { const e = { m: 0, t: 0, nb: Array(ctx.n).fill(ctx.reglages.des), tour: alea(ctx.n), sortis: [], pts: Array(ctx.n).fill(0) }; manche(e, ctx); return e; },
  auto(e, ctx) { if (e.mise) douter(e); else annoncer(e, 1, 2, ctx); },
  action(e, p, a, ctx, hote) {
    if (hote && a.a === 'passer' && e.phase === 'mise') this.auto(e, ctx);
    else if (hote && a.a === 'suite' && e.phase === 'verdict') { if (e.gagnant !== undefined) e.fin = { titre: 'Les dés ont parlé' }; else manche(e, ctx); }
    else if (e.phase !== 'mise' || p !== e.tour || a.m !== e.t) return false;
    else if (a.a === 'viser' && monte(e.mise, a.n, a.f, total(e))) e.sel = { n: a.n, f: a.f };
    else if (a.a === 'mise' && monte(e.mise, a.n, a.f, total(e))) annoncer(e, a.n, a.f, ctx);
    else if (a.a === 'doute' && e.mise) douter(e);
    else return false;
  },
  tic(e, ctx) { if (!e.finA || ctx.now < e.finA) return false; this.auto(e, ctx); return true; },
  vue(e, p, { reglages }) {
    const v = { phase: e.phase, m: e.m, t: e.t, tour: e.tour, nb: e.nb, mise: e.mise, max: total(e), pts: e.pts, finA: e.finA, total: reglages.temps };
    if (e.phase === 'verdict') return { ...v, des: e.des, res: e.res, fini: e.gagnant ?? null };
    if (p >= 0) v.mes = e.des[p];
    if (p === e.tour) v.sel = e.sel;
    return v;
  },
  etapes: g => (g.phase === 'verdict' ? g.des.filter(l => l.length).length + 1 : 0),
  cle: g => `${g.phase}-${g.m}-${g.t}`,
  monTour: (g, p) => g.phase === 'mise' && g.tour === p,
  tele(g, x) {
    const haut = tr`Manche ${g.m}`;
    if (g.phase === 'verdict') return { haut, c: `<h1>${x.suspense ? tr`${x.nom(g.res.doute)} crie au mensonge !` : titre(g)}</h1>${mise(g, x)}${etalage(g, x)}${x.suspense ? '' : resultat(g, x)}` };
    return { haut, c: `${g.finA ? x.chrono(g.finA, g.total) : ''}${mise(g, x)}<h1>${tr`C'est à ${x.nom(g.tour)}`}</h1><p>${tr`${pluriel(g.max, 'dé')} sur la table, les 1 comptent partout.`}</p>${tablee(g, x)}` };
  },
  ecran(g, x) {
    const { p, nom } = x, haut = tr`Manche ${g.m}`, mien = g.phase === 'mise' && g.tour === p;
    if (g.phase === 'verdict') return { haut, c: `<h2>${x.suspense ? tr`${nom(g.res.doute)} crie au mensonge !` : titre(g)}</h2>${x.tele ? (g.res.perd === p ? `<p>${tr`Tu perds un dé.`}</p>` : '') : `${mise(g, x)}${etalage(g, x)}${x.suspense ? '' : resultat(g, x)}`}`, pied: x.suite(g.fini !== null ? tr`Voir le classement` : tr`Manche suivante`) };
    const mains = g.mes?.length ? `<div class="d-main">${g.mes.map(d => de(d)).join('')}</div>` : '';
    let c = `${g.finA && (!x.tele || mien) ? x.chrono(g.finA, g.total) : ''}${x.tele ? '' : mise(g, x)}<h2>${mien ? tr`À toi !` : tr`C'est à ${nom(g.tour)}`}</h2>`, pied = '';
    if (mien) {
      c += mains; // tes dés restent sous les yeux pendant que tu choisis
      const s = g.sel, b = (n, f, t, cl = '', dit = '') => `<button class="${cl}" ${monte(g.mise, n, f, g.max) ? '' : 'disabled'} ${dit ? `aria-label="${dit}"` : ''} ${x.envoi({ a: 'viser', n, f, m: g.t })}>${t}</button>`;
      if (s) {
        // Une face trop basse pour ce nombre fait monter le nombre d'un cran.
        const nFor = f => (monte(g.mise, s.n, f, g.max) ? s.n : s.n + 1), fFor = n => (monte(g.mise, n, s.f, g.max) ? s.f : [2, 3, 4, 5, 6].find(f => monte(g.mise, n, f, g.max)) ?? s.f);
        c += `<div class="d-annonce"><div class="d-nombre">${b(s.n - 1, fFor(s.n - 1), '−', 'mini', tr`Moins`)}<b>${s.n}</b>${b(s.n + 1, s.f, '+', 'mini', tr`Plus`)}</div><div class="d-faces">${[2, 3, 4, 5, 6].map(f => b(nFor(f), f, de(f), f === s.f ? 'pris' : '')).join('')}</div></div>`;
        pied = x.bouton(tr`Annoncer ${s.n} × ${s.f}`, { a: 'mise', n: s.n, f: s.f, m: g.t });
      }
      if (g.mise) pied += x.bouton(tr`Menteur !`, { a: 'doute', m: g.t }, s ? 'danger' : '');
    } else pied = x.attente(mains ? tr`Prépare ton coup` : tr`Regarde la suite`);
    return { haut, c: `${c}${mains && !mien ? `<p>${tr`Tes dés, pour toi seul`}</p>${mains}` : ''}${x.tele ? '' : tablee(g, x)}`, pied, passer: true };
  },
};

import { tr, dif, dire, langueActuelle } from '../langue.js';
import { ROBOT } from '../visages.js';
import { esc, melanger, pluriel } from '../outils.js';

// Une carte est un nombre de 0 à 51 : la force (3 le plus faible, 2 le plus fort) puis la couleur.
export const force = c => c >> 2;
const DEUX = 12, SIGNES = ['♣', '♦', '♠', '♥'], FIGURES = { en: 'JQK', es: 'JQK', it: 'JQK', de: 'BDK' };
export const nomForce = f => (f < 8 ? String(f + 3) : f === 11 ? 'A' : f === DEUX ? '2' : (FIGURES[langueActuelle()] || 'VDR')[f - 8]);
const trier = l => [...l].sort((a, b) => a - b);
const annoncer = (e, ton, t) => { e.msg = { k: (e.msg?.k || 0) + 1, ton, t }; };
const combien = (main, f) => main.filter(c => force(c) === f).length;
export const possibles = (main, pli) => [...new Set(main.map(force))].filter(f => !pli || (f >= pli.f && combien(main, f) >= pli.nb));
// 0 président, 1 vice-président, 2 neutre, 3 avant-dernier, 4 dernier
export const role = (place, n) => (place === 0 ? 0 : place === n - 1 ? 4 : n > 3 && place === 1 ? 1 : n > 3 && place === n - 2 ? 3 : 2);
const ROLES = ['Président', 'Vice-président', 'Neutre', 'Avant-dernier', 'Dernier'], POINTS = [3, 2, 1, 1, 0];
const enJeu = (e, p) => !e.finis.includes(p);
// Les joueurs de l'ordi ont les dernières places : de e.h à la fin.
const BOTS = ['Bip', 'Zip', 'Tok', 'Pix'];
const estBot = (e, p) => p >= e.h;
const nomDe = (e, ctx, p) => ({ brut: estBot(e, p) ? BOTS[p - e.h] : ctx.noms[p] });
const table = (g, x) => ({ ...x, brut: i => (i >= g.h ? BOTS[i - g.h] : x.J[i].nom), nom: i => (i >= g.h ? BOTS[i - g.h] : x.nom(i)), pastille: (i, cl = '') => (i >= g.h ? `<i class="jeton robot ${cl}">${ROBOT}</i>` : x.pastille(i, cl)) });
// Ce que l'ordi joue, avec sa seule main et le nombre de cartes des autres. null : il passe.
export function choixOrdi(main, pli, restes) {
  const ok = possibles(main, pli), nb = f => combien(main, f), presse = Math.min(...restes) <= 3;
  if (!ok.length) return null;
  if (!pli) { // il garde les 2 pour la fin et se débarrasse d'abord des petites cartes, par paquets entiers
    const f = ok.find(v => v !== DEUX) ?? DEUX;
    return { f, nb: nb(f) };
  }
  if (pli.nb === main.length) return { f: ok[0], nb: pli.nb };
  const f = ok.find(v => v < 11 && nb(v) === pli.nb) ?? ok.find(v => v < 11 && nb(v) - pli.nb > 0 && (presse || nb(v) < 4)) ?? ok[0];
  // Un as ou un 2 se garde tant que personne n'est près de finir.
  if (f >= 11 && !presse && main.length > 6 && pli.f < 8) return null;
  return { f, nb: pli.nb };
}

function chrono(e, { now, reglages }) {
  e.t++; delete e.a;
  if (estBot(e, e.tour)) { e.a = now + 1300; delete e.finA; } else if (reglages.temps) e.finA = now + reglages.temps * 1000; else delete e.finA;
}
function distribuer(e, ctx) {
  const n = e.pts.length, paquet = melanger(Array(52).keys()), avant = e.finis;
  e.mains = Array.from({ length: n }, () => []);
  paquet.forEach((c, i) => e.mains[(i + e.m) % n].push(c));
  Object.assign(e, { m: e.m + 1, finis: [], passes: [], pli: null, tas: null, suite: 0, sel: null, dons: null, msg: null });
  if (!avant) { e.tour = e.mains.findIndex(l => l.includes(0)); e.phase = 'jeu'; chrono(e, ctx); return; }
  e.mains = e.mains.map(trier); e.dons = [];
  const donner = (haut, bas, k) => {
    const forts = e.mains[bas].slice(-k), faibles = e.mains[haut].slice(0, k);
    e.mains[bas] = e.mains[bas].slice(0, -k).concat(faibles); e.mains[haut] = e.mains[haut].slice(k).concat(forts);
    e.dons.push({ de: bas, a: haut, cartes: forts, retour: faibles });
  };
  donner(avant[0], avant[n - 1], n > 3 ? 2 : 1);
  if (n > 3) donner(avant[1], avant[n - 2], 1);
  e.tour = avant[n - 1]; e.phase = 'echange'; e.t++; e.finA = ctx.now + 15000;
}
const apres = (e, p, ok) => { for (let k = 1; k <= e.mains.length; k++) { const q = (p + k) % e.mains.length; if (ok(q)) return q; } return -1; };
// Le tas est fermé : la dernière personne qui a posé repart, ou la suivante si elle n'a plus de carte.
function fermer(e, p, ctx) { e.pli = null; e.passes = []; e.suite = 0; e.sel = null; e.tour = enJeu(e, p) ? p : apres(e, p, q => enJeu(e, q)); chrono(e, ctx); }
function avancer(e, ctx) {
  e.sel = null;
  const q = apres(e, e.tour, i => enJeu(e, i) && !e.passes.includes(i) && i !== e.pli.p);
  if (q < 0) return fermer(e, e.pli.p, ctx);
  e.tour = q; chrono(e, ctx);
}
function poser(e, f, nb, ctx) {
  const p = e.tour, prises = e.mains[p].filter(c => force(c) === f).slice(0, nb);
  e.mains[p] = e.mains[p].filter(c => !prises.includes(c));
  e.suite = e.pli?.f === f ? e.suite + nb : nb;
  e.pli = { p, f, nb }; e.tas = { p, cartes: prises }; e.msg = null;
  if (!e.mains[p].length) {
    e.finis.push(p); annoncer(e, 'oui', dif`${nomDe(e, ctx, p)} n'a plus de carte !`);
    const l = e.mains.map((_, i) => i).filter(i => enJeu(e, i));
    if (l.length === 1) { e.finis.push(l[0]); e.phase = 'verdict'; delete e.finA; delete e.a; e.sel = null; e.finis.forEach((q, k) => { e.pts[q] += POINTS[role(k, e.finis.length)]; }); return; }
  }
  if (f === DEUX) { annoncer(e, 'oui', dif`Un 2 ferme le tas. ${nomDe(e, ctx, p)} rejoue.`); if (!enJeu(e, p)) annoncer(e, 'oui', dif`${nomDe(e, ctx, p)} n'a plus de carte !`); return fermer(e, p, ctx); }
  if (e.suite === 4) { if (enJeu(e, p)) annoncer(e, 'oui', dif`Les quatre cartes sont sorties. ${nomDe(e, ctx, p)} rejoue.`); return fermer(e, p, ctx); }
  avancer(e, ctx);
}
function jouerOrdi(e, ctx) {
  const p = e.tour, c = choixOrdi(e.mains[p], e.pli, e.mains.filter((l, i) => i !== p && enJeu(e, i)).map(l => l.length));
  if (c) poser(e, c.f, c.nb, ctx); else { e.passes.push(p); avancer(e, ctx); }
}
// Quand il ne reste que l'ordi, la fin de la manche se joue d'un coup.
function abreger(e, ctx) { while (e.phase === 'jeu' && !e.mains.some((_, i) => !estBot(e, i) && enJeu(e, i))) jouerOrdi(e, ctx); }
const carte = (c, cl = '') => `<span class="jc ${c % 2 ? 'rouge' : ''} ${cl}"><b>${nomForce(force(c))}</b><i>${SIGNES[c & 3]}\uFE0E</i></span>`;
const rang = (g, x) => `<ul class="t-liste">${g.finis.map((p, k) => `<li class="${k ? '' : 'juste'}">${x.pastille(p)}<span>${x.nom(p)}</span><b>${tr(ROLES[role(k, g.finis.length)])} · +${POINTS[role(k, g.finis.length)]}</b></li>`).join('')}</ul>`;
const annonce = g => (g.msg ? `<p class="annonce ${g.msg.ton}" data-cle="m${g.msg.k}">${esc(dire(g.msg.t))}</p>` : '');
const etat = (g, p) => (g.finis.includes(p) ? tr(ROLES[role(g.finis.indexOf(p), g.restes.length)]) : g.passes.includes(p) ? tr`Passe` : pluriel(g.restes[p], 'carte'));
const tapis = (g, x) => `<div class="tapis ${g.pli ? '' : 'ferme'}">${g.tas ? `<div class="jeu-pose" data-cle="${g.tas.cartes.join()}">${g.tas.cartes.map(c => carte(c)).join('')}</div><small>${g.pli ? tr`Posé par ${x.nom(g.tas.p)}` : tr`Tas fermé`}</small>` : `<small>${tr`Le tas est vide`}</small>`}</div>`;
export default {
  nom: 'Président', min: 3, max: 8, joueurs: '1 à 8 joueurs', genre: 'Cartes',
  seul: true, minimum: r => (r.ordi ? 1 : 3),
  resume: 'Débarrasse-toi de tes cartes le premier pour devenir président.',
  regles: ['Pose une carte, ou plusieurs de même valeur. Les suivants posent autant de cartes, de valeur égale ou plus forte, ou passent jusqu\'à la fin du tas.', 'Du plus faible au plus fort : 3, 4, 5… jusqu\'au roi, puis l\'as et le 2. Un 2 ferme le tas, quatre cartes identiques à la suite aussi. Qui ferme le tas rejoue.', 'Le premier sans carte est président (3 points). À la manche suivante, le dernier lui donne ses deux meilleures cartes contre ses deux plus faibles. À trois joueurs, une seule.', 'L\'ordi peut compléter la table quand vous êtes peu nombreux. Il ne voit pas vos cartes.'],
  reglages: {
    manches: { nom: 'Manches', defaut: 3, choix: [[1, '1'], [3, '3'], [5, '5']] },
    ordi: { nom: 'L\'ordi complète', defaut: 3, choix: [[0, 'Non'], [3, 'À 3'], [4, 'À 4'], [5, 'À 5']] },
    temps: { nom: 'Temps par tour', defaut: 40, choix: [[0, 'Sans'], [25, '25 s'], [40, '40 s'], [60, '60 s']] },
  },
  debut(ctx) { const e = { m: 0, t: 0, h: ctx.n, finis: null, pts: Array(Math.max(ctx.n, ctx.reglages.ordi || 0)).fill(0) }; distribuer(e, ctx); return e; },
  action(e, p, a, ctx, hote) { const r = this.jouer(e, p, a, ctx, hote); if (r !== false) abreger(e, ctx); return r; },
  jouer(e, p, a, ctx, hote) {
    if (e.phase === 'verdict') {
      if (!hote || a.a !== 'suite') return false;
      if (e.m >= ctx.reglages.manches) e.fin = { titre: 'Les cartes ont parlé !' }; else distribuer(e, ctx);
      return;
    }
    if (e.phase === 'echange') { if (!hote || (a.a !== 'suite' && a.a !== 'passer')) return false; e.phase = 'jeu'; chrono(e, ctx); return; }
    if (hote && a.a === 'passer') return this.auto(e, ctx);
    if (p < 0 || p !== e.tour || a.m !== e.t) return false;
    const ok = possibles(e.mains[p], e.pli);
    if (a.a === 'viser' && ok.includes(a.f)) e.sel = e.sel === a.f ? null : a.f;
    else if (a.a === 'poser' && ok.includes(a.f) && Number.isInteger(a.nb) && a.nb > 0 && a.nb <= combien(e.mains[p], a.f) && (!e.pli || a.nb === e.pli.nb)) poser(e, a.f, a.nb, ctx);
    else if (a.a === 'passe' && e.pli) { e.passes.push(p); avancer(e, ctx); }
    else return false;
  },
  // Temps écoulé ou joueur absent : on passe, ou on pose la plus petite carte si le tas est vide.
  auto(e, ctx) { if (estBot(e, e.tour)) jouerOrdi(e, ctx); else if (e.pli) { e.passes.push(e.tour); avancer(e, ctx); } else poser(e, Math.min(...e.mains[e.tour].map(force)), 1, ctx); },
  tic(e, ctx) {
    const quand = e.a || e.finA;
    if (!quand || ctx.now < quand) return false;
    if (e.phase === 'echange') { e.phase = 'jeu'; chrono(e, ctx); } else this.auto(e, ctx);
    abreger(e, ctx);
    return true;
  },
  vue(e, p, { reglages }) {
    const v = { phase: e.phase, h: e.h, m: e.m, sur: reglages.manches, t: e.t, tour: e.tour, pli: e.pli, tas: e.tas, passes: e.passes, finis: e.finis, restes: e.mains.map(l => l.length), pts: e.pts, msg: e.msg, finA: e.finA, total: e.phase === 'echange' ? 15 : reglages.temps };
    if (e.dons) v.dons = e.dons.map(({ de, a, cartes }) => ({ de, a, nb: cartes.length }));
    if (p < 0) return v;
    v.main = trier(e.mains[p]);
    const don = e.dons?.find(d => d.de === p || d.a === p);
    if (e.phase === 'echange' && don) v.don = don.de === p ? { avec: don.a, donne: don.cartes, recoit: don.retour } : { avec: don.de, donne: don.retour, recoit: don.cartes };
    if (e.phase === 'jeu' && p === e.tour) { v.sel = e.sel; v.ok = possibles(e.mains[p], e.pli); }
    return v;
  },
  cle: g => `${g.phase}-${g.m}-${g.t}`,
  monTour: (g, p) => g.phase === 'jeu' && g.tour === p,
  tele(g, x) {
    x = table(g, x);
    const haut = tr`Manche ${g.m} sur ${g.sur}`;
    if (g.phase === 'verdict') return { haut, c: `<h1>${tr`${x.nom(g.finis[0])} gagne la manche`}</h1>${rang(g, x)}` };
    if (g.phase === 'echange') return { haut, c: `<h1>${tr`Échange de cartes`}</h1>${g.dons.map(d => `<p class="appel">${x.pastille(d.de, 'xl')}<b>${tr`${x.nom(d.de)} donne ${pluriel(d.nb, 'carte')} à ${x.nom(d.a)}`}</b></p>`).join('')}<p>${tr`Les plus fortes contre les plus faibles.`}</p>` };
    return { haut, c: `${g.finA ? x.chrono(g.finA, g.total) : ''}${annonce(g)}${tapis(g, x)}<div class="tablee">${g.restes.map((_, i) => `<div class="${i === g.tour ? 'actif' : ''} ${g.passes.includes(i) || g.finis.includes(i) ? 'pale' : ''}">${x.pastille(i, 'xl')}<b>${x.nom(i)}</b><small>${etat(g, i)}</small></div>`).join('')}</div>` };
  },
  ecran(g, x) {
    x = table(g, x);
    const { p, nom } = x, haut = tr`Manche ${g.m} sur ${g.sur}`;
    if (g.phase === 'verdict') {
      const k = g.finis.indexOf(p);
      return { haut, c: `<h2 class="${k === 0 ? 'ok' : ''}">${k < 0 ? tr`${nom(g.finis[0])} gagne la manche` : tr(ROLES[role(k, g.finis.length)])}</h2>${x.tele ? '' : rang(g, x)}`, pied: x.suite(g.m >= g.sur ? tr`Voir le classement` : tr`Manche suivante`) };
    }
    const mien = g.phase === 'jeu' && g.tour === p, main = g.main || [];
    if (g.phase === 'echange') {
      const c = g.don ? `<h2>${tr`Échange avec ${nom(g.don.avec)}`}</h2><p>${tr`Tu donnes`}</p><div class="jeu-pose">${g.don.donne.map(c => carte(c)).join('')}</div><p>${tr`Tu reçois`}</p><div class="jeu-pose">${g.don.recoit.map(c => carte(c)).join('')}</div>` : `<h2>${tr`Échange de cartes`}</h2><p>${tr`Rien ne change pour toi.`}</p>`;
      return { haut, c: `${c}<div class="main">${main.map(k => carte(k, g.don?.recoit.includes(k) ? 'neuve' : '')).join('')}</div>`, pied: x.hote ? x.bouton(tr`C'est parti`, { a: 'suite' }) : x.attente(tr`La manche va commencer`) };
    }
    const vus = {};
    const cartes = main.map(c => {
      const f = force(c), k = vus[f] = (vus[f] || 0) + 1, pris = mien && g.sel === f && (!g.pli || k <= g.pli.nb);
      return mien && g.ok.includes(f) ? `<button class="porte ${pris ? 'pris' : ''}" ${x.envoi({ a: 'viser', f, m: g.t })} aria-label="${nomForce(f)} ${SIGNES[c & 3]}">${carte(c)}</button>` : carte(c, mien ? 'non' : '');
    }).join('');
    const c = `${g.finA && (!x.tele || mien) ? x.chrono(g.finA, g.total) : ''}${x.tele ? '' : annonce(g) + tapis(g, x) + `<ul class="places">${g.restes.map((_, i) => `<li class="${i === g.tour ? 'actif' : ''}">${x.pastille(i)}<small>${etat(g, i)}</small></li>`).join('')}</ul>`}
      <h2>${mien ? (g.pli ? g.ok.length ? tr`À toi : pose ${pluriel(g.pli.nb, 'carte')}` : tr`Tu n'as rien d'assez fort` : tr`À toi d'ouvrir le tas`) : main.length ? tr`C'est à ${nom(g.tour)}` : p < 0 ? tr`Tu joueras à la prochaine partie` : tr`Tu n'as plus de carte, bravo !`}</h2><div class="main">${cartes}</div>`;
    let pied = '';
    if (mien) {
      const n = g.sel === null ? 0 : combien(main, g.sel), choix = g.pli ? [g.pli.nb] : Array.from({ length: n }, (_, i) => i + 1);
      if (g.sel !== null) pied = `<div class="poses">${choix.map(k => x.bouton(k === 1 ? tr`Poser ${nomForce(g.sel)}` : tr`Poser ${k} × ${nomForce(g.sel)}`, { a: 'poser', f: g.sel, nb: k, m: g.t })).join('')}</div>`;
      else if (g.ok.length) pied = x.attente(tr`Touche une carte`);
      if (g.pli) pied += x.bouton(tr`Je passe`, { a: 'passe', m: g.t }, 'second');
    } else pied = x.attente(!main.length ? tr`C'est à ${x.brut(g.tour)}` : g.passes.includes(p) ? tr`Tu as passé jusqu'à la fin du tas` : tr`Prépare ton coup`);
    return { haut, c, pied, passer: true };
  },
};

// L'aperçu d'un jeu : une vraie partie, jouée toute seule par des joueurs inventés.
// On en garde quelques instants, vus de la télé et d'un téléphone.
import { creerHote, creerSalon } from './hote.js';
import { JEUX } from './jeux/index.js';
import { PAIRES } from './contenu.js';
import { force } from './jeux/president.js';
import { monte } from './jeux/des.js';
import { tr } from './langue.js';
import { LARGE, HAUT, point } from './trait.js';

const GENS = ['Léa', 'Max', 'Zoé', 'Tom', 'Ana', 'Hugo'];
const NOMBRE = { ombres: 6, loups: 6, echecs: 2, crypte: 3 };
const rond = (x, y, r, k = 0) => String(k) + Array.from({ length: 25 }, (_, i) => point(Math.min(LARGE, x + r * Math.cos(i / 3.82)), Math.min(HAUT, y + r * Math.sin(i / 3.82)))).join('');
// Un petit chat, dessiné au doigt.
const CHAT = () => {
  const x = LARGE / 2, y = HAUT / 2 + 25, trait = l => '0' + l.map(([a, b]) => point(x + a, y + b)).join('');
  return [rond(x, y, 95), rond(x - 36, y - 20, 9, 1), rond(x + 36, y - 20, 9, 1), trait([[-86, -42], [-84, -130], [-34, -89]]), trait([[86, -42], [84, -130], [34, -89]]), trait([[-28, 34], [-14, 46], [0, 34], [14, 46], [28, 34]]), trait([[-60, 24], [-140, 12]]), trait([[-60, 38], [-138, 50]]), trait([[60, 24], [140, 12]]), trait([[60, 38], [138, 50]])];
};

// s(q) garde l'instant présent, vu du téléphone de q. j(q, action) joue pour q. e() = l'état de la partie. t = tous les joueurs.
const JOUER = {
  intrus({ s, j, e, t }) {
    e().mots = PAIRES[0]; s(1);
    t.forEach(q => j(q, { a: 'pret' })); s(e().ordre[0]);
    const mots = ['Matin', 'Tasse', 'Chaud', 'Sucre', 'Réveil', 'Pause', 'Boire', 'Noir'];
    for (let k = 0; e().phase === 'indices' && k < 12; k++) j(e().ordre[k % t.length], { a: 'indice', texte: tr(mots[k % 8]) });
    s(0); t.forEach(q => j(q, { a: 'vote', v: q === e().intrus ? (q + 1) % t.length : e().intrus })); s(0);
  },
  quiz({ s, j, e, t }) { s(1); t.forEach(q => j(q, { a: 'rep', m: 1, k: q === 2 ? (e().bon + 1) % 4 : e().bon })); s(1); },
  bande({ s, j, e, t }) {
    s(1); const Q = [['Qui chante le plus faux ?', 'Hugo', 'Léa', 'Max', 'Ana'], ['Qui arrive toujours en retard ?', 'Max', 'Zoé', 'Tom', 'Léa'], ['Qui a peur des pigeons ?', 'Tom', 'Zoé', 'Ana', 'Max'], ['Qui a mangé tout le gâteau ?', 'Zoé', 'Léa', 'Tom', 'Hugo']]; t.forEach(p => [0, 1].forEach(k => j(p, { a: 'question', k, q: tr(Q[p % 4][0]), r: Q[p % 4].slice(1) })));
    const l = t.filter(q => q !== e().auteur), faux = (e().bon + 1) % 4; s(l[0]); l.forEach((q, k) => j(q, { a: 'rep', m: 1, k: k === 2 ? faux : e().bon })); s(l[0]);
  },
  ombres({ s, j, e, t }) {
    t.forEach(q => j(q, { a: 'pret' })); s(e().roles.indexOf('oeil'));
    const vise = q => t.find(v => v !== q && e().roles[v] === 'village');
    t.forEach(q => j(q, { a: 'nuit', m: 1, v: vise(q) })); s(t.find(q => !e().morts.includes(q)));
    t.forEach(q => j(q, { a: 'vote', m: 1, v: e().roles[q] === 'ombre' ? vise(q) : e().roles.indexOf('ombre') })); s(0);
  },
  loups({ s, j, e, t, hote }) {
    t.forEach(q => j(q, { a: 'pret' })); if (e().phase === 'amour') hote('passer');
    s(e().roles.indexOf('voyante'));
    const vise = q => t.find(v => v !== q && e().roles[v] === 'villageois') ?? t.find(v => v !== q && e().roles[v] !== 'loup');
    t.forEach(q => j(q, { a: 'nuit', m: 1, v: vise(q) })); if (e().phase === 'potion') hote('passer');
    s(t.find(q => !e().morts.includes(q)));
    if (e().phase === 'jour') { t.forEach(q => j(q, { a: 'vote', m: 1, v: e().roles[q] === 'loup' ? -1 : e().roles.indexOf('loup') })); s(0); }
  },
  manches({ s, j, e, hote }) {
    hote('suite'); const q = e().eq[e().tour][e().rang[e().tour] % e().eq[e().tour].length]; s(q); j(q, { a: 'go' }); s(q);
    for (let k = 0; k < 3; k++) j(q, { a: 'trouve', mot: e().tas[0] });
    s(e().eq[e().tour].find(i => i !== q));
  },
  avant({ s, j, e, t, attendre }) { s(0); t.forEach(q => j(q, { a: 'place', i: e().i, k: q % (e().ligne.length + 1) })); attendre(4000); s(0); },
  crypte({ s, j, e }) { s(0); j(1, { a: 'code', salle: 0, v: [...e().s.code].reverse() }); s(1); j(0, { a: 'code', salle: 0, v: e().s.code }); s(2); },
  baratin({ s, j, e, t }) {
    s(0); ['Une chaussette', 'Un parapluie', 'Trois pigeons', 'Du fromage'].forEach((x, q) => j(q, { a: 'mentir', texte: tr(x) })); s(0);
    t.forEach(q => j(q, { a: 'vote', m: 1, k: q % 2 ? e().choix.findIndex(c => c.vrai) : e().choix.findIndex(c => !c.q.includes(q) && c.q.length) })); s(1);
  },
  gribouille({ s, j, e, t }) {
    const q = e().qui; s(q); e().mots[0] = 'Chat'; j(q, { a: 'mot', k: 0 });
    CHAT().forEach((d, k) => j(q, { a: 'trait', k, d })); const l = t.filter(i => i !== q);
    j(l[0], { a: 'essai', texte: tr('Lapin') }); s(l[1]); j(l[1], { a: 'essai', texte: tr('Chat') }); s(q); l.forEach(i => j(i, { a: 'essai', texte: tr('Chat') })); s(l[1]);
  },
  fil({ s, j, e, t, hote }) {
    s(0); t.forEach(q => j(q, { a: 'ecrire', m: e().m, texte: tr('Chat') }));
    t.forEach(q => CHAT().forEach((d, k) => j(q, { a: 'trait', m: e().m, k, d }))); s(1);
    for (let k = 0; e().phase !== 'album' && k < 8; k++) { const m = e().m; if (e().phase === 'dessin') t.forEach(q => CHAT().forEach((d, i) => j(q, { a: 'trait', m, k: i, d }))); t.forEach(q => j(q, e().phase === 'dessin' ? { a: 'fini', m } : { a: 'ecrire', m, texte: tr(q % 2 ? 'Lapin' : 'Chat') })); if (e().m === m) hote('passer'); }
    s(2);
  },
  nous({ s, j, t }) { s(1); t.forEach(q => j(q, { a: 'vote', m: 1, v: q === 2 ? 0 : 2 })); s(1); },
  curseur({ s, j, e, t }) { const g = e().guide; s(g); j(g, { a: 'indice', texte: tr('Pizza') }); s((g + 1) % t.length); t.forEach((q, k) => j(q, { a: 'viser', m: 1, texte: String(Math.max(0, Math.min(100, Math.round(e().cible) + [3, -9, 17, -24][k]))) })); s((g + 1) % t.length); },
  nez({ s, j, e, t, vue }) { s(0); const r = t.map((_, k) => [120, 450, 80, 900][k]); t.forEach(q => j(q, { a: 'nombre', m: 1, texte: String(r[q]) })); s(vue(0).g.gain.indexOf(Math.max(...vue(0).g.gain))); },
  idee({ s, j, t }) { s(0); ['Soleil', 'Plage', 'Soleil', 'Soleil'].forEach((x, q) => j(q, { a: 'mot', m: 1, texte: tr(x) })); s(0); },
  reflexe({ s, j, e, t, attendre }) { attendre(6000); s(0); t.forEach(q => j(q, { a: 'tape', m: 1, k: e().d.bon, ms: [430, 610, 385, 720][q] })); s(2); },
  lettre({ s, j, e, t, vue }) {
    s(0); const l = e().lettre, L = l.toLowerCase(); t.forEach(q => j(q, { a: 'fini', m: 1, l: e().liste.map((_, k) => l + ['a', 'o', 'i', 'u'][(q + k) % 4] + '…' + L) })); s(0);
  },
  blague({ s, j, e }) { s(e().rieur); j(e().rieur, { a: 'go', m: 1 }); s(e().rieur); s(e().marbre); j(e().marbre, { a: 'ri', m: 1 }); s(e().marbre); },
  mine({ s, j, e, hote }) {
    hote('suite'); const g = e().guides[e().tour], a = e().eq[e().tour].filter(i => i !== g); s(g);
    j(g, { a: 'indice', m: e().t, texte: tr('Vacances') }); j(g, { a: 'nombre', m: e().t, nb: 2 });
    const i = e().carte.indexOf(e().tour); a.forEach(q => j(q, { a: 'viser', m: e().t, i })); s(a[0]); j(a[0], { a: 'creuser', m: e().t, i }); s(a[0]);
  },
  qui({ s, j, e, t }) { s(1); t.forEach(q => j(q, { a: 'hasard', m: e().t })); s(e().tour); s((e().tour + 1) % t.length); j(e().tour, { a: 'oui', m: e().t }); j(e().tour, { a: 'nom', m: e().t, texte: tr('Chat') }); s(e().tour); },
  president({ s, j, e, t }) {
    s(e().tour);
    for (let k = 0; k < 3; k++) { const q = e().tour, l = e().mains[q].map(force).filter(f => !e().pli || f > e().pli.f).sort((a, b) => a - b); if (!l.length) break; j(q, { a: 'viser', m: e().t, f: l[0] }); if (k === 2) s(q); j(q, { a: 'poser', m: e().t, f: l[0], nb: 1 }); }
    s(e().tour);
  },
  des({ s, j, e }) {
    const max = e().nb.reduce((a, b) => a + b); s(e().tour); j(e().tour, { a: 'mise', m: e().t, n: 3, f: 4 }); s(e().tour);
    if (monte(e().mise, 6, 5, max)) j(e().tour, { a: 'mise', m: e().t, n: 6, f: 5 }); j(e().tour, { a: 'doute', m: e().t }); s(0);
  },
  verres({ s, j, e, t }) { t.forEach(q => j(q, { a: 'verre', v: 0 })); Object.assign(e(), { type: 'nous', q: 'Qui rit le plus fort ?', qui: null, votes: {}, ordre: [] }); s(0); t.forEach(q => j(q, { a: 'vote', m: 1, v: q === 1 ? 3 : 1 })); s(1); },
  echecs({ s, j, e }) {
    const coup = (de, vers) => { const q = e().eq[e().pos.t][0]; j(q, { a: 'coup', de, vers, n: e().n }); };
    s(e().eq[0][0]); [[52, 36], [12, 28], [62, 45], [1, 18], [61, 34]].forEach(c => coup(...c)); s(e().eq[1][0]);
  },
};
export const SCRIPTS = JOUER;

// Rend la liste des instants : { tele, tel } sont deux vues, comme celles que l'hôte envoie.
export function fabriquer(jeu, maintenant) {
  const n = NOMBRE[jeu] || 4, vues = {}, l = [];
  let ecart = 0;
  const salon = creerSalon('SOIR', jeu), h = creerHote(salon, () => maintenant() + ecart, v => Object.assign(vues, JSON.parse(JSON.stringify(v))));
  for (let q = 0; q < n; q++) h.recevoir('j' + q, { t: 'entrer', nom: GENS[q], c: -1 });
  h.recevoir('tele', { t: 'ecran' }); h.recevoir('j0', { t: 'lancer' });
  const T = {
    t: [...Array(n).keys()], e: () => salon.etat, j: (q, a) => { if (salon.etat) h.recevoir('j' + q, { t: 'jeu', ...a }); }, hote: a => h.recevoir('j0', { t: 'jeu', a }), vue: q => vues['j' + q], attendre: ms => { ecart += ms; h.battre(); },
    s(q) { h.diffuser(); if (salon.phase === 'jeu' && vues['j' + q]) l.push(JSON.parse(JSON.stringify({ tele: vues.tele, tel: { ...vues['j' + q], hote: false }, ecart }))); },
  };
  JOUER[jeu](T);
  return l;
}

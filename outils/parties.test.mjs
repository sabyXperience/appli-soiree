// Joue des centaines de parties complètes sans écran. Lancer : npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerHote, creerSalon } from '../js/hote.js';
import { JEUX } from '../js/jeux/index.js';
import { chemin, voisin, salleSceaux, salleChiffres, salleDalles, SCEAUX } from '../js/jeux/crypte.js';
import { juste } from '../js/jeux/avant.js';
import { PAIRES, MOTS, DATES, NOMS_CRYPTE } from '../js/contenu.js';
import { BARATINS, DESSINABLES, NOUS, CURSEURS } from '../js/contenu2.js';
import { NOMBRES, THEMES, CATEGORIES } from '../js/contenu3.js';
import { LANGUES, ajouterLangue, choisirLangue, chargerTout, manques, toutes } from '../js/langue.js';
import { BLAGUES } from '../js/blagues.js';
import { tirer, empreinte } from '../js/memoire.js';
import { sonsDe } from '../js/sons.js';
import { COULEURS, CREATURES } from '../js/couleurs.js';
import * as R from '../js/echecs.js';
import { proche } from '../js/outils.js';
import { point, chemin as trace } from '../js/trait.js';

// LANGUE=de rejoue tout en allemand ; LANGUE=xx remplace chaque texte traduit par des signes, pour repérer le français oublié.
const LANGUE = process.env.LANGUE || 'fr', oublis = new Set();
if (LANGUE === 'xx') ajouterLangue('xx', { pieces: 'RDTFC', crypte: {}, textes: new Proxy({}, { get: (_, k) => String(k).replace(/\{\d\}|\p{L}/gu, m => (m[1] ? m : '¤')) }) });
await choisirLangue(LANGUE);
if (LANGUE === 'fr') await chargerTout();
const enClair = html => { if (LANGUE === 'xx') for (const m of html.replace(/ (?:alt|aria-label|placeholder|title)="([^"]*)"/g, '>$1<').replace(/<[^>]*>/g, '|').replace(/&[#\w]+;/g, ' ').match(/[\p{L}][\p{L}'’ ]{2,}/gu) || []) oublis.add(m.trim()); };

function table(jeu, n, reglages = {}) {
  const T = { t: 1e12, vues: {} };
  let salon = creerSalon('TEST', jeu);
  const publier = v => Object.assign(T.vues, JSON.parse(JSON.stringify(v)));
  T.h = creerHote(salon, () => T.t, publier);
  T.dit = (i, m) => T.h.recevoir('id' + i, m);
  T.joue = (i, a) => T.dit(i, { t: 'jeu', ...a });
  T.passe = ms => { T.t += ms; for (let i = 1; i < n; i++) T.dit(i, { t: 'coucou' }); T.h.battre(); };
  T.vue = i => T.vues['id' + i];
  // L'hôte ferme puis rouvre l'appli : tout doit survivre à une sauvegarde.
  T.recharger = () => { salon = JSON.parse(JSON.stringify(T.h.salon)); T.h = creerHote(salon, () => T.t, publier); };
  for (let i = 0; i < n; i++) T.dit(i, { t: 'entrer', nom: 'J' + i });
  T.h.recevoir('tele', { t: 'ecran' });
  for (const k in reglages) T.dit(0, { t: 'regler', k, v: reglages[k] });
  T.dit(0, { t: 'lancer' });
  return T;
}
const dessiner = v => { // l'écran se construit sans « undefined »
  const J = v.places.map(i => v.joueurs[i]);
  const r = JEUX[v.jeu].ecran(v.g, { p: v.p, J, hote: v.hote, L: {}, envoi: a => JSON.stringify(a), attente: t => t, bouton: t => t, nom: i => J[i].nom, pastille: i => J[i].nom, suite: t => t, chrono: () => '', formulaire: () => '', curseur: () => '', bac: () => '', now: 2e12 });
  const allege = JEUX[v.jeu].ecran(v.g, { p: v.p, tele: true, J, hote: v.hote, L: {}, envoi: a => JSON.stringify(a), attente: t => t, bouton: t => t, nom: i => J[i].nom, pastille: i => J[i].nom, suite: t => t, chrono: () => '', formulaire: () => '', curseur: () => '', bac: () => '', now: 0 });
  assert.ok(!/undefined|NaN|\[object/.test(allege.c + allege.pied), allege.c + allege.pied);
  assert.ok(!/undefined|NaN|\[object/.test(r.c + r.pied + r.haut), r.c);
};
// La télé est vue par tous : elle ne doit contenir aucun secret de la partie en cours.
const texteDe = g => JSON.stringify(g);
function verifierTele(T) {
  const v = T.vues.tele, e = T.h.salon.etat;
  assert.equal(v.p, -1); assert.equal(v.hote, false); assert.equal(v.joueurs.length, T.h.salon.joueurs.length);
  const J = v.places.map(i => v.joueurs[i]), g = v.g;
  const r = JEUX[v.jeu].tele(g, { p: -1, J, nom: i => J[i].nom, pastille: i => J[i].nom, chrono: () => '' });
  assert.ok(!/undefined|NaN|\[object|\{\d\}/.test(r.c + r.haut), r.c); enClair(r.c + '|' + r.haut);
  if (v.jeu === 'blague') { assert.ok(!('blague' in g)); if (e.blague && g.phase !== 'verdict') assert.ok(!texteDe(g).includes(e.blague[0])); }
  const texte = JSON.stringify(g);
  if (v.jeu === 'intrus' && g.phase !== 'verdict') { assert.ok(!g.mot && !g.mots && g.intrus === undefined); assert.ok(!e.mots.some(m => texte.includes(m)), texte); }
  if (v.jeu === 'manches' && g.phase === 'jeu') assert.equal(g.mot, undefined);
  if (v.jeu === 'avant' && g.phase === 'placer') assert.equal(g.a, undefined);
  if (v.jeu === 'baratin' && g.phase !== 'verdict') { assert.ok(!('r' in g) && !texte.includes('"vrai"')); if (g.phase === 'ecrire') assert.ok(!texte.includes(JSON.stringify(e.r))); }
  if (v.jeu === 'gribouille' && g.phase !== 'verdict') { assert.ok(!('mot' in g) && !('mots' in g)); assert.ok(!e.mots.some(m => texte.includes(m)), texte); }
  if (v.jeu === 'nous' && g.phase === 'vote') assert.ok(!('votes' in g) && g.vote === null);
  if (v.jeu === 'curseur' && g.phase !== 'verdict') assert.ok(!('cible' in g) && !('poses' in g));
  if (v.jeu === 'nez' && g.phase === 'estimer') assert.ok(!('r' in g) && !('rep' in g) && g.moi === null);
  if (v.jeu === 'idee' && g.phase === 'ecrire') assert.ok(!('groupes' in g) && g.moi === null);
  if (v.jeu === 'reflexe' && g.phase === 'jouer') assert.ok(!('d' in g));
  if (v.jeu === 'lettre' && g.phase === 'ecrire') assert.equal(g.moi, null);
  if (v.jeu === 'crypte') { assert.deepEqual(g.indices, []); assert.ok(!('code' in g) && !('mot' in g)); if (g.type === 'dalles' && !g.aide) assert.deepEqual(g.pieges, []); }
}
const toutDessiner = (T, n) => {
  if (T.vue(0).phase === 'jeu') verifierTele(T);
 for (let i = 0; i < n; i++) if (T.vue(i).phase === 'jeu') dessiner(T.vue(i)); };

test('contenu propre', () => {
  assert.ok(PAIRES.every(p => p.length === 2 && p[0] !== p[1]));
  assert.equal(new Set(MOTS).size, MOTS.length);
  assert.ok(DATES.every(d => Number.isFinite(d.a) && d.t));
  assert.ok(DATES.every((d, i) => !i || d.a >= DATES[i - 1].a));
  assert.ok(NOMS_CRYPTE.every(([m]) => /^[A-Z]{8,12}$/.test(m)));
  assert.ok(BARATINS.every(b => b.length === 2 && b[0].endsWith('…') && b[1] && b[1].length <= 40));
  assert.ok(CURSEURS.every(c => c.length === 2 && c[0] && c[1])); assert.ok(NOUS.every(t => t.endsWith('?')));
  for (const l of [DESSINABLES, NOUS, BARATINS.map(b => b[0]), CURSEURS.map(String)]) assert.equal(new Set(l).size, l.length);
});

test("L'Intrus, 3 à 12 joueurs", () => {
  for (let n = 3; n <= 12; n++) for (let r = 0; r < 5; r++) {
    const T = table('intrus', n);
    for (let g = 0; T.vue(0).phase === 'jeu'; g++) {
      assert.ok(g < 500); toutDessiner(T, n);
      if (g % 7 === 3) T.recharger();
      const v = T.vue(0).g;
      if (v.phase !== 'verdict') for (let i = 0; i < n; i++) { assert.equal(T.vue(i).g.intrus, undefined); assert.equal(T.vue(i).g.mots, undefined); }
      if (v.phase === 'mot') {
        const mots = Array.from({ length: n }, (_, i) => T.vue(i).g.mot), c = {};
        mots.forEach(m => { c[m] = (c[m] || 0) + 1; });
        assert.deepEqual(Object.values(c).sort((a, b) => a - b), [1, n - 1]);
        for (let i = 0; i < n; i++) T.joue(i, { a: 'pret' });
      } else if (v.phase === 'indices') {
        T.joue((v.tour + 1) % n, { a: 'indice', texte: 'triche' });
        T.joue(v.tour, { a: 'indice', texte: T.vue(v.tour).g.mot });
        assert.equal(T.vue(0).g.indices.length, v.indices.length, 'hors tour ou mot interdit : refusé');
        T.joue(v.tour, { a: 'indice', texte: 'zzz' });
      } else if (v.phase === 'vote') { for (let i = 0; i < n; i++) { T.joue(i, { a: 'vote', v: i }); T.joue(i, { a: 'vote', v: (i + 1 + (r % (n - 1))) % n }); } }
      else T.joue(0, { a: 'suite' });
    }
    assert.equal(T.vue(0).phase, 'fin');
  }
});

test('Trois Manches, 4 à 12 joueurs', () => {
  for (let n = 4; n <= 12; n++) {
    const T = table('manches', n);
    T.joue(0, { a: 'melanger' }); T.joue(0, { a: 'suite' });
    let dernier;
    for (let g = 0; T.vue(0).phase === 'jeu'; g++) {
      assert.ok(g < 5000); toutDessiner(T, n);
      if (g % 9 === 4) T.recharger();
      const v = T.vue(0).g; dernier = v;
      if (v.phase === 'pret') T.joue(v.qui, { a: 'go' });
      else {
        const mot = T.vue(v.qui).g.mot;
        for (let i = 0; i < n; i++) { const w = T.vue(i).g; if (w.mien === w.tour && i !== w.qui) assert.equal(w.mot, undefined, 'un coéquipier ne voit pas le mot'); }
        if (g % 6 === 5) T.passe(41000);
        else if (g % 4 === 1) T.joue(v.qui, { a: 'zap', mot });
        else { T.joue(v.qui, { a: 'trouve', mot }); T.joue(v.qui, { a: 'trouve', mot }); } // double appui
      }
    }
    assert.equal(T.vue(0).phase, 'fin');
    const [a, b] = T.vue(0).fin.texte.v.map(Number);
    assert.equal(a + b, 60, '20 cartes × 3 manches');
  }
});

test('Avant / Après, 1 à 12 joueurs', () => {
  for (let n = 1; n <= 12; n++) {
    const T = table('avant', n);
    for (let g = 0; T.vue(0).phase === 'jeu'; g++) {
      assert.ok(g < 200); toutDessiner(T, n);
      const v = T.vue(0).g;
      if (g % 5 === 2) T.recharger();
      if (v.phase === 'placer') {
        assert.equal(v.a, undefined, 'la date reste secrète');
        const a = T.h.salon.etat.carte.a, k = [...Array(v.ligne.length + 1).keys()].find(k => juste(v.ligne, a, k));
        for (let i = 0; i < n; i++) T.joue(i, { a: 'place', k: i % 2 ? 0 : k, i: v.i });
        if (n > 1) T.passe(3100);
        assert.equal(T.vue(0).g.gain[0], 3);
      } else {
        assert.ok(v.ligne.every((d, i) => !i || d.a >= v.ligne[i - 1].a));
        g % 2 ? T.joue(0, { a: 'suite' }) : T.passe(12100);
      }
    }
    assert.equal(T.vue(0).joueurs[0].score, 24);
  }
});

test('La Crypte : énigmes toujours solubles, un indice pour chacun', () => {
  for (const niv of [0, 1, 2]) for (let n = 2; n <= 8; n++) for (let r = 0; r < 15; r++) {
    assert.ok(salleSceaux(n, niv).indices.length >= n);
    if (niv === 0) assert.equal(salleSceaux(n, 0).indices.filter(t => t.k === 'Sceau n° {0} : {1}.').length, 2);
    assert.ok(salleChiffres(n, niv).indices.length >= n);
    const d = salleDalles(n, niv); assert.ok(chemin(d.pieges, d.depart, d.but));
  }
});
test('La Crypte, 2 à 8 joueurs', () => {
  for (const niveau of [0, 1, 2]) for (let n = 2; n <= 8; n++) for (let r = 0; r < 4; r++) {
    const T = table('crypte', n, { niveau });
    assert.equal(T.h.salon.etat.niv, niveau);
    for (let g = 0; T.vue(0).phase === 'jeu'; g++) {
      assert.ok(g < 300); toutDessiner(T, n);
      if (g % 5 === 2) T.recharger();
      const s = T.h.salon.etat.s, salle = T.vue(0).g.salle, qui = g % n;
      assert.ok(!('code' in T.vue(0).g) && !('mot' in T.vue(0).g));
      if (s.indices) for (let i = 0; i < n; i++) assert.ok(T.vue(i).g.indices.length, 'chacun a un indice');
      if (r === 1) { T.joue(0, { a: 'aide', salle }); toutDessiner(T, n); }
      if (s.type === 'sceaux') T.joue(qui, { a: 'code', v: s.code, salle });
      else if (s.type === 'chiffres') { if (r === 2) { const f = T.vue(0).g.finA; T.joue(qui, { a: 'texte', texte: s.code === '1111' ? '2222' : '1111', salle }); assert.equal(T.vue(0).g.finA, f - [10000, 20000, 30000][niveau]); } T.joue(qui, { a: 'texte', texte: s.code, salle }); }
      else if (s.type === 'nom') T.joue(qui, { a: 'texte', texte: s.mot.toLowerCase(), salle });
      else {
        const c = chemin(s.pieges, s.pion, s.but), d = ['haut', 'droite', 'bas', 'gauche'].find(d => voisin(s.pion, d) === c[1]);
        const p = Array.from({ length: n }, (_, i) => i).find(i => T.vue(i).g.dirs.includes(d));
        assert.notEqual(p, undefined, 'quelqu\'un commande chaque direction');
        T.joue(p, { a: 'pas', d, de: s.pion, salle });
      }
    }
    assert.equal(T.vue(0).fin.titre, 'Vous êtes dehors !'); assert.deepEqual(T.vue(0).fin.pts, Array(n).fill([2, 3, 5][niveau]));
  }
  const T = table('crypte', 2); T.passe(12 * 60000 + 1); assert.ok(T.vue(0).fin.perdu);
});

test('salon : arrivée tardive, départ, exclusion, reprise', () => {
  const T = table('intrus', 3);
  T.dit(9, { t: 'entrer', nom: 'J1' });
  assert.equal(T.vue(9).p, -1); dessiner(T.vue(9));
  assert.equal(T.vue(9).joueurs[3].nom, 'J1 2');
  T.dit(1, { t: 'lancer' }); T.dit(1, { t: 'salon' });
  assert.equal(T.vue(0).phase, 'jeu', 'seul l\'hôte commande');
  for (let k = 0; k < 60 && T.vue(0).phase === 'jeu'; k++) { T.joue(0, { a: 'passer' }); T.joue(0, { a: 'suite' }); }
  assert.equal(T.vue(0).phase, 'fin', 'l\'hôte peut tout débloquer');
  T.dit(2, { t: 'partir' }); toutDessiner(T, 2);
  assert.equal(T.vue(0).fin.pts.length, 2);
  T.dit(0, { t: 'salon' }); T.dit(0, { t: 'exclure', i: 1 });
  assert.ok(T.vue(1).exclu);
  T.dit(0, { t: 'lancer' }); assert.equal(T.vue(0).phase, 'salon', 'pas assez de joueurs');
});

test('télé : départ, limite et rôle', () => {
  const T = table('intrus', 3);
  T.h.recevoir('tele', { t: 'jeu', a: 'passer' }); T.h.recevoir('tele', { t: 'salon' });
  assert.equal(T.vue(0).g.phase, 'mot'); assert.equal(T.vue(0).phase, 'jeu', 'la télé ne commande rien');
  assert.ok(T.vue(0).tele);
  T.h.recevoir('tele', { t: 'partir' }); assert.equal(T.vue(0).tele, false);
  for (let i = 0; i < 5; i++) T.h.recevoir('t' + i, { t: 'ecran' });
  assert.equal(T.h.salon.ecrans.length, 3);
});

test('télé éteinte : les téléphones retrouvent tout l\'affichage', () => {
  const T = table('avant', 2); assert.ok(T.vue(0).tele);
  assert.ok(Array.isArray(T.vues.tele.g.rep)); assert.equal(T.vues.tele.g.choix, undefined, 'réponses cachées tant que tout le monde n\'a pas joué');
  T.passe(30000); T.h.recevoir('tele', { t: 'ecran' }); T.passe(30000); assert.ok(T.vue(0).tele, 'signe de vie');
  T.passe(30000); T.passe(30000); assert.equal(T.vue(0).tele, false);
  T.h.recevoir('tele', { t: 'ecran' }); assert.ok(T.vue(0).tele, 'elle revient');
});

test('fautes de frappe pardonnées, mots différents refusés', () => {
  for (const [a, b] of [['girafe', 'Girafe'], ['une giraffe', 'Girafe'], ['giarfe', 'Girafe'], ['girae', 'Girafe'], ["l'echelle", 'Échelle'], ['cle', 'Clé']]) assert.ok(proche(a, b), a);
  for (const [a, b] of [['lin', 'Lit'], ['pont', 'Pomme'], ['', 'Lit'], ['le', 'Clé'], ['mouton', 'Moulin']]) assert.ok(!proche(a, b), a);
});

test('Le Baratin, 3 à 12 joueurs', () => {
  for (let n = 3; n <= 12; n++) for (let r = 0; r < 4; r++) {
    const T = table('baratin', n);
    for (let g = 0; T.vue(0).phase === 'jeu'; g++) {
      assert.ok(g < 100); toutDessiner(T, n); if (g % 4 === 2) T.recharger();
      const v = T.vue(0).g, e = () => T.h.salon.etat;
      if (v.phase === 'ecrire') {
        T.joue(0, { a: 'mentir', texte: e().r }); assert.ok(T.vue(0).g.refus, 'la vraie réponse est refusée'); assert.ok(!T.vue(1).g.refus); toutDessiner(T, n);
        if (r === 3) { T.joue(1, { a: 'mentir', texte: 'Zut' }); T.passe(61000); } else for (let i = 0; i < n; i++) T.joue(i, { a: 'mentir', texte: i < 2 ? 'Pareil' : 'Mensonge ' + i });
        assert.equal(T.vue(0).g.phase, 'voter');
      } else if (v.phase === 'voter') {
        assert.ok(v.choix.length >= 4); const vrai = e().choix.findIndex(c => c.vrai), m = v.m;
        for (let i = 0; i < n; i++) assert.ok(!('vrai' in T.vue(i).g.choix[0]) && !('q' in T.vue(i).g.choix[0]));
        const mien = e().choix.findIndex(c => c.q.includes(1)); T.joue(1, { a: 'vote', k: mien, m }); assert.equal(T.vue(1).g.vote, null, 'pas de vote pour soi');
        if (r === 3) T.passe(46000);
        else { const men = e().choix.findIndex(c => c.q.includes(2)); for (let i = 0; i < n; i++) T.joue(i, { a: 'vote', k: i === 0 ? men : vrai, m }); assert.deepEqual(T.vue(0).g.gain, Array.from({ length: n }, (_, i) => (i === 0 ? 0 : i === 2 ? 3 : 2))); }
        assert.equal(T.vue(0).g.phase, 'verdict');
      } else T.joue(0, { a: 'suite' });
    }
    assert.equal(T.vue(0).phase, 'fin');
  }
});

test('Qui de nous ?, 3 à 12 joueurs', () => {
  for (let n = 3; n <= 12; n++) {
    const T = table('nous', n);
    for (let g = 0; T.vue(0).phase === 'jeu'; g++) {
      assert.ok(g < 60); toutDessiner(T, n); if (g % 5 === 1) T.recharger();
      const v = T.vue(0).g;
      if (v.phase === 'verdict') { T.joue(0, { a: 'suite' }); continue; }
      T.joue(1, { a: 'vote', v: n, m: v.m }); assert.equal(T.vue(1).g.vote, null);
      if (v.m === 2) { T.passe(41000); assert.deepEqual(T.vue(0).g.elus, []); continue; }
      for (let i = 0; i < n; i++) T.joue(i, { a: 'vote', v: i ? 0 : 1, m: v.m });
      assert.deepEqual(T.vue(0).g.elus, [0]);
    }
    assert.equal(T.vue(0).fin.pts[0], 0); assert.equal(T.vue(0).fin.pts[1], 14);
  }
});

test('Le Curseur, 2 à 12 joueurs', () => {
  for (let n = 2; n <= 12; n++) {
    const T = table('curseur', n);
    for (let g = 0; T.vue(0).phase === 'jeu'; g++) {
      assert.ok(g < 60); toutDessiner(T, n); if (g % 5 === 1) T.recharger();
      const v = T.vue(0).g, cible = T.h.salon.etat.cible;
      if (v.phase === 'verdict') { T.joue(0, { a: 'suite' }); continue; }
      for (let i = 0; i < n; i++) assert.equal('cible' in T.vue(i).g, i === v.guide, 'seul le guide voit la cible');
      if (v.phase === 'indice') { T.joue(v.guide, { a: 'indice', texte: '50 %' }); assert.equal(T.vue(0).g.phase, 'indice'); if (v.m === 2) T.passe(76000); else T.joue(v.guide, { a: 'indice', texte: 'Soupe' }); continue; }
      T.joue(v.guide, { a: 'viser', texte: '50', m: v.m }); assert.equal(T.vue(v.guide).g.moi, null);
      for (const x of ['101', '', 'a']) T.joue((v.guide + 1) % n, { a: 'viser', texte: x, m: v.m });
      assert.equal(T.vue(0).g.faits.length, 0);
      for (let i = 0; i < n; i++) if (i !== v.guide) T.joue(i, { a: 'viser', texte: String(cible), m: v.m });
      assert.deepEqual(T.vue(0).g.gain, Array(n).fill(4));
    }
    assert.equal(T.vue(0).fin.pts[0], 20);
  }
});

test('Gribouille, 3 à 12 joueurs', () => {
  assert.equal(trace('0' + point(10, 20) + point(400, 300)), 'M10,20L400,300');
  for (let n = 3; n <= 12; n++) {
    const T = table('gribouille', n);
    for (let g = 0; T.vue(0).phase === 'jeu'; g++) {
      assert.ok(g < 100); toutDessiner(T, n); if (g % 5 === 1) T.recharger();
      const v = T.vue(0).g, q = v.qui, a = (q + 1) % n;
      if (v.phase === 'verdict') { T.joue(0, { a: 'suite' }); continue; }
      if (v.phase === 'choix') { assert.ok(!T.vue(a).g.mots); T.joue(a, { a: 'mot', k: 0 }); assert.equal(T.vue(0).g.phase, 'choix'); v.m === 2 ? T.passe(21000) : T.joue(q, { a: 'mot', k: 2 }); assert.equal(T.vue(0).g.phase, 'dessin'); continue; }
      const mot = T.h.salon.etat.mot, m = v.m, d = '1' + point(5, 5) + point(50, 60);
      assert.equal(T.vue(q).g.mot, mot); assert.equal(T.vue(a).g.mot, undefined);
      T.joue(a, { a: 'trait', k: 0, d, m }); T.joue(q, { a: 'trait', k: 0, d: '1"/><b>', m }); T.joue(q, { a: 'trait', k: 0, d, m: m - 1 }); assert.equal(T.vue(0).g.traits.length, 0);
      T.joue(q, { a: 'trait', k: 0, d, m }); T.joue(q, { a: 'trait', k: 0, d: point(70, 80), m }); T.joue(q, { a: 'trait', k: 1, d, m }); T.joue(q, { a: 'retirer', m });
      assert.deepEqual(T.vues.tele.g.traits, [d + point(70, 80)]);
      T.joue(q, { a: 'essai', texte: mot, m }); assert.equal(T.vue(0).g.trouve.length, 0);
      T.joue(a, { a: 'essai', texte: 'xyzxyz', m }); toutDessiner(T, n);
      if (m === 3) { T.joue(a, { a: 'essai', texte: mot, m }); toutDessiner(T, n); T.passe(81000); assert.deepEqual(T.vue(0).g.gain, { [a]: 3, [q]: 2 }); continue; }
      for (let i = 1; i < n; i++) T.joue((q + i) % n, { a: 'essai', texte: mot.toLowerCase(), m });
      assert.equal(T.vue(0).g.phase, 'verdict'); assert.equal(T.vue(0).g.gain[q], 3);
    }
    assert.equal(T.vue(0).phase, 'fin');
  }
});

const boucle = (jeu, n, f, reglages) => {
  const T = table(jeu, n, reglages);
  for (let g = 0; T.vue(0).phase === 'jeu'; g++) { assert.ok(g < 200); toutDessiner(T, n); if (g % 5 === 1) T.recharger(); f(T, T.vue(0).g, T.h.salon.etat); }
  return T;
};
test('contenu des quatre derniers jeux', () => {
  assert.ok(NOMBRES.every(x => x.q.endsWith('?') && Number.isInteger(x.r) && x.u));
  for (const l of [NOMBRES.map(x => x.q), THEMES, CATEGORIES]) assert.equal(new Set(l).size, l.length);
});
test('À vue de nez, 2 à 12 joueurs', () => {
  for (let n = 2; n <= 12; n++) {
    const T = boucle('nez', n, (T, v, e) => {
      if (v.phase === 'verdict') return T.joue(0, { a: 'suite' });
      const r = NOMBRES[e.i].r;
      for (const x of ['', 'abc', '-4', '1e5']) T.joue(1, { a: 'nombre', texte: x, m: v.m }); assert.equal(T.vue(1).g.moi, null);
      if (v.m === 2) { T.passe(41000); assert.equal(T.vue(0).g.phase, 'verdict'); return; }
      for (let i = 0; i < n; i++) T.joue(i, { a: 'nombre', texte: i ? String(r + i) : r.toLocaleString('fr-FR'), m: v.m });
      assert.deepEqual(T.vue(0).g.gain, Array.from({ length: n }, (_, i) => [5, 2, 1][i] ?? 0));
    });
    assert.equal(T.vue(0).fin.pts[0], 25);
  }
});
test('Même idée, 3 à 12 joueurs', () => {
  for (let n = 3; n <= 12; n++) {
    const T = boucle('idee', n, (T, v) => {
      if (v.phase === 'verdict') return T.joue(0, { a: 'suite' });
      if (v.m === 2) { T.passe(36000); assert.equal(T.vue(0).g.groupes.length, 0); return; }
      for (let i = 0; i < n; i++) T.joue(i, { a: 'mot', texte: i ? ['une fraise', 'Fraises', 'FRAISE'][i % 3] : 'cerise', m: v.m });
      const g = T.vue(0).g.gain; assert.equal(g[0], 0); assert.ok(g.slice(1).every(x => x === Math.min(4, n - 2)));
    });
    assert.equal(T.vue(0).phase, 'fin');
  }
});
test('Réflexe, 2 à 12 joueurs', () => {
  const vus = new Set();
  for (let n = 2; n <= 12; n++) {
    boucle('reflexe', n, (T, v, e) => {
      if (v.phase === 'verdict') return T.joue(0, { a: 'suite' });
      vus.add(v.type); const m = v.m, k = e.d.bon;
      if (v.type === 'compte') assert.equal(new Set(e.d.choix).size, 4);
      if (m === 2) { T.passe(25000); assert.equal(T.vue(0).g.phase, 'verdict'); return; }
      T.joue(0, { a: 'tape', k, ms: 200, m }); assert.equal(T.vue(0).g.moi, 0, 'parti trop tôt');
      T.passe(9000); if (T.vue(0).g.phase !== 'jouer') return;
      for (let i = 1; i < n; i++) T.joue(i, { a: 'tape', k, ms: 200 + i * 10, m });
      const g = T.vue(0).g; assert.equal(g.phase, 'verdict'); assert.equal(g.gain[0], 0); assert.equal(g.gain[1], 3);
      if (n > 3) assert.deepEqual(g.gain.slice(1, 4), [3, 2, 1]);
    }, { epreuves: 5 });
  }
  assert.equal(vus.size, 4);
});
test('La Bonne Lettre, 2 à 12 joueurs', () => {
  for (let n = 2; n <= 12; n++) {
    const T = boucle('lettre', n, (T, v, e) => {
      const L = v.lettre, m = v.m;
      if (v.phase === 'corriger') {
        if (v.c === 0 && m === 1) {
          assert.deepEqual(v.rep.map(r => r.pts), v.rep.map(r => (r.p === 0 ? 0 : n === 2 ? 2 : n === 3 || r.p > 2 ? (n === 3 ? 1 : 2) : 1)));
          for (let i = 0; i < n; i++) T.joue(i, { a: 'refuser', q: 1, c: 0, m });
          assert.equal(T.vue(0).g.rep.find(r => r.p === 1).pts, 0, 'refusé par la majorité'); toutDessiner(T, n);
          T.joue(0, { a: 'refuser', q: 1, c: 3, m }); assert.equal(T.vue(0).g.rep.find(r => r.p === 1).refus.length, n - 1);
        }
        return T.joue(0, { a: 'suite' });
      }
      T.joue(0, { a: 'fini', m, l: ['x', '', '', '', ''] }); assert.equal(T.vue(0).g.prets.length, 0);
      const mots = i => Array.from({ length: 5 }, (_, c) => (i === 0 ? 'zzz' : i < 3 ? `la ${L}arbre` : L + 'mot' + 'abcdefghijkl'[i].repeat(4)));
      if (m === 2) { for (let i = 0; i < n; i++) T.joue(i, { a: 'remplir', m, l: mots(i) }); T.passe(90500); assert.equal(T.vue(0).g.phase, 'ecrire'); T.passe(1100); assert.equal(T.vue(0).g.rep.length, n, 'les brouillons comptent'); return; }
      for (let i = 0; i < n; i++) { T.joue(i, { a: 'fini', m, l: mots(i) }); if (!i) assert.ok(T.vue(0).g.finA <= T.t + 15000); }
      assert.equal(T.vue(0).g.phase, 'corriger');
    });
    assert.equal(T.vue(0).phase, 'fin'); assert.equal(T.vue(0).fin.pts[0], 0);
  }
});

test('page de démarrage : un but pour chaque jeu', { skip: LANGUE === 'xx' }, async () => {
  const { BUTS, NB_JEUX, presentation } = await import('../js/presentation.js');
  assert.deepEqual(Object.keys(BUTS).sort(), Object.keys(JEUX).sort());
  for (let i = 0; i < NB_JEUX; i++) assert.ok(!/undefined|null|NaN/.test(presentation(i)));
});

const FEN = f => {
  const [b, t, r, ep] = f.split(' ');
  return { b: b.replace(/\//g, '').replace(/\d/g, d => '.'.repeat(d)), t: t === 'w' ? 0 : 1, r: r === '-' ? '' : r, ep: ep === '-' ? -1 : (8 - ep[1]) * 8 + ep.charCodeAt(0) - 97, d: 0 };
};
const compter = (p, n) => n === 0 ? 1 : R.legaux(p).reduce((s, [d, v]) => s + (R.promeut(p.b, d, v) ? [...'qrbn'] : ['q']).reduce((x, c) => x + compter(R.jouer(p, d, v, c), n - 1), 0), 0);
test('échecs : nombre de coups possibles, valeurs de référence', () => {
  assert.equal(compter(R.DEPART, 3), 8902);
  assert.equal(compter(FEN('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -'), 3), 97862); // roques
  assert.equal(compter(FEN('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -'), 4), 43238); // en passant
  assert.equal(compter(FEN('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -'), 3), 9467); // promotions
  assert.equal(compter(FEN('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -'), 3), 62379);
});
const case_ = s => (8 - s[1]) * 8 + s.charCodeAt(0) - 97;
const echiquier = (n, reglages) => {
  const T = table('echecs', n, reglages);
  T.coup = (a, b, p) => { const g = T.vue(0).g; T.joue(g.qui[g.t], { a: 'coup', de: case_(a), vers: case_(b), p, n: g.n }); };
  return T;
};
test('échecs : mats, nulles, temps, abandon', () => {
  let T = echiquier(2); const e = () => T.h.salon.etat;
  T.coup('e2', 'e5'); assert.equal(T.vue(0).g.n, 0, 'coup interdit');
  const noir = e().eq[1][0]; T.joue(noir, { a: 'coup', de: case_('e7'), vers: case_('e5'), n: 0 }); assert.equal(T.vue(0).g.n, 0, 'pas son tour');
  for (const c of ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6', 'h5f7']) { T.coup(c.slice(0, 2), c.slice(2)); toutDessiner(T, 2); T.recharger(); }
  assert.equal(T.vue(0).g.raison, 'Échec et mat.'); assert.equal(T.vue(0).g.gagne, 0); assert.deepEqual(e().notes, ['e4', 'e5', 'Dh5', 'Cc6', 'Fc4', 'Cf6', 'Dxf7#']);
  toutDessiner(T, 2); const blanc = e().eq[0][0]; T.joue(0, { a: 'suite' }); assert.equal(T.vue(0).phase, 'fin'); assert.equal(T.vue(0).fin.pts[blanc], 3); assert.equal(T.vue(0).fin.pts[1 - blanc], 0);
  T = echiquier(2); for (let k = 0; k < 2; k++) for (const c of ['g1f3', 'g8f6', 'f3g1', 'f6g8']) T.coup(c.slice(0, 2), c.slice(2));
  assert.match(T.vue(0).g.raison, /trois fois/); assert.deepEqual(T.vue(0).g.pts, [1, 1]);
  T = echiquier(2); T.coup('e2', 'e4'); T.passe(599000); assert.equal(T.vue(0).g.phase, 'jeu'); T.passe(2000); assert.equal(T.vue(0).g.gagne, 0, 'les Noirs perdent au temps');
  T = echiquier(2, { temps: 0 }); T.passe(9e6); assert.equal(T.vue(0).g.phase, 'jeu'); toutDessiner(T, 2);
  const q = T.vue(0).g.qui; T.joue(q[1], { a: 'abandon', n: 0 }); assert.equal(T.vue(0).g.phase, 'jeu');
  T.joue(q[0], { a: 'nulle', n: 0 }); toutDessiner(T, 2); T.joue(q[0], { a: 'accepter' }); assert.equal(T.vue(0).g.phase, 'jeu', 'on ne peut pas accepter sa propre offre');
  T.joue(q[1], { a: 'refuser' }); assert.equal(T.vue(0).g.offre, null); T.joue(q[0], { a: 'nulle', n: 0 }); T.joue(q[1], { a: 'accepter' }); assert.equal(T.vue(0).g.gagne, null);
  T = echiquier(2); T.joue(T.vue(0).g.qui[0], { a: 'abandon', n: 0 }); assert.equal(T.vue(0).g.gagne, 1);
  const fin = (f, de, vers, p) => { T = echiquier(2); T.h.salon.etat.pos = FEN(f); T.coup(de, vers, p); toutDessiner(T, 2); return T.vue(0).g; };
  assert.match(fin('7k/8/5KQ1/8/8/8/8/8 w - -', 'g6', 'f7').raison.k, /Pat/);
  assert.match(fin('7k/8/8/8/8/8/6p1/7K w - -', 'h1', 'g2').raison, /assez de pièces/);
  assert.equal(fin('8/P6k/8/8/8/8/8/K7 w - -', 'a7', 'a8').n, 0, 'il faut choisir la pièce');
  assert.equal(fin('8/P6k/8/8/8/8/8/K7 w - -', 'a7', 'a8', 'n').b[0], 'N');
});
test('échecs : parties au hasard, 2 à 12 joueurs', () => {
  for (let n = 2; n <= 12; n++) {
    const T = table('echecs', n, { temps: 0 }), vus = new Set();
    for (let k = 0; T.vue(0).phase === 'jeu'; k++) {
      assert.ok(k < 2000); const g = T.vue(0).g;
      if (k < 30 || k % 25 === 0 || g.phase === 'verdict') toutDessiner(T, n);
      if (k % 40 === 1) T.recharger();
      if (g.phase === 'verdict') { T.joue(0, { a: 'suite' }); continue; }
      const qui = g.qui[g.t], leg = T.vue(qui).g.leg; vus.add(qui);
      for (let i = 0; i < n; i++) if (i !== qui) assert.equal(T.vue(i).g.leg, undefined);
      const l = Object.entries(leg).flatMap(([d, z]) => z.map(v => [+d, v])), [de, vers] = l[Math.floor(Math.random() * l.length)];
      T.joue(qui, { a: 'coup', de, vers, p: R.promeut(g.b, de, vers) ? 'q' : undefined, n: g.n });
      if (T.vue(0).g) assert.equal(T.vue(0).g.n, g.n + 1);
    }
    assert.ok(vus.size === n || T.vue(0).fin, 'tout le monde joue');
  }
});

test('échecs contre l\'ordi, 1 à 12 joueurs', () => {
  const seul = table('echecs', 1); assert.equal(seul.vue(0).phase, 'salon', 'seul, il faut choisir l\'ordi');
  for (let n = 1; n <= 12; n++) {
    const T = table('echecs', n, { temps: n % 2 ? 10 : 0, ordi: 'facile' }); assert.equal(T.vue(0).phase, 'jeu');
    for (let k = 0; T.vue(0).phase === 'jeu'; k++) {
      assert.ok(k < 1500); const g = T.vue(0).g; if (k < 30 || g.phase === 'verdict') toutDessiner(T, n); if (k % 20 === 3) T.recharger();
      if (g.phase === 'verdict') { assert.ok(!g.ordi || g.pts.every(x => x === (g.gagne === null ? 1 : g.eq[g.gagne].length ? 3 : 0))); T.joue(0, { a: 'suite' }); continue; }
      const qui = g.qui[g.t];
      if (qui < 0) { T.passe(300); if (k > 1) assert.equal(T.vue(0).g.n, g.n, 'il attend un peu'); T.passe(2000); assert.equal(T.vue(0).g.n, g.n + 1); continue; }
      const l = Object.entries(T.vue(qui).g.leg).flatMap(([d, z]) => z.map(v => [+d, v])), [de, vers] = l[Math.floor(Math.random() * l.length)];
      T.joue(qui, { a: 'nulle', n: g.n }); assert.equal(T.vue(0).g.offre, null);
      T.joue(qui, { a: 'coup', de, vers, p: R.promeut(g.b, de, vers) ? 'q' : undefined, n: g.n });
    }
  }
});

test('musique : choisie par l\'hôte, gardée d\'un jeu à l\'autre', () => {
  const T = table('idee', 3); assert.equal(T.vue(0).musique, 'aucune');
  T.dit(1, { t: 'musique', v: 'fete' }); assert.equal(T.vue(0).musique, 'aucune', 'réservé à l\'hôte');
  T.dit(0, { t: 'musique', v: 'nimporte' }); assert.equal(T.vue(0).musique, 'aucune');
  T.dit(0, { t: 'musique', v: 'fete' }); assert.equal(T.vues.tele.musique, 'fete'); assert.equal(T.vue(0).phase, 'jeu');
  T.dit(0, { t: 'salon' }); T.dit(0, { t: 'choisir', jeu: 'nez' }); T.recharger(); T.h.diffuser(); assert.equal(T.vue(2).musique, 'fete');
});

test('mémoire : tout passe avant de revenir', () => {
  const l = Array.from({ length: 30 }, (_, i) => 'q' + i), vus = {}; let sorties = [];
  for (let k = 0; k < 10; k++) sorties.push(...tirer(vus, 'x', l, 3));
  assert.equal(new Set(sorties).size, 30);
  const recentes = new Set(sorties.slice(15)); // le tour suivant pioche dans les plus anciennes
  assert.ok(tirer(vus, 'x', l, 3).every(q => !recentes.has(q)));
  assert.equal(tirer(vus, 'x', [...l, 'neuve'])[0], 'neuve', 'une question ajoutée passe devant');
  assert.equal(tirer(vus, 'x', l.slice(0, 5), 9).length, 5); assert.equal(new Set(tirer({}, 'x', l, 30)).size, 30);
  for (const c of [PAIRES, MOTS, DATES.map(d => d), NOMS_CRYPTE, BARATINS, DESSINABLES, NOUS, CURSEURS, NOMBRES, THEMES, CATEGORIES]) assert.equal(new Set(c.map(empreinte)).size, c.length);
});
test('mémoire : aucune question en double sur plusieurs parties, même après un nouveau salon', () => {
  const lu = { nous: e => e.q, nez: e => e.i, idee: e => e.q, curseur: e => String(e.bouts), baratin: e => e.q, avant: e => e.carte.t };
  for (const jeu in lu) {
    let vus = {}; const sorties = [];
    for (let soir = 0; soir < 2; soir++) {
      const s = creerSalon('TEST', jeu); s.vus = vus; let t = 1e12;
      const h = creerHote(s, () => t, () => {}); for (let i = 0; i < 3; i++) h.recevoir('id' + i, { t: 'entrer', nom: 'J' + i });
      for (let k = 0; k < 3; k++) {
        h.recevoir('id0', { t: 'lancer' }); let vu = -1;
        for (let g = 0; s.phase === 'jeu'; g++) {
          assert.ok(g < 400, jeu); const e = s.etat, m = e.m ?? e.i;
          if (m !== vu) { vu = m; sorties.push(lu[jeu](e)); }
          for (let i = 1; i < 3; i++) h.recevoir('id' + i, { t: 'coucou' });
          h.recevoir('id0', { t: 'jeu', a: ['verdict'].includes(e.phase) ? 'suite' : 'passer' }); t += 500; h.battre();
        }
      }
      vus = JSON.parse(JSON.stringify(s.vus)); assert.ok(!JSON.stringify(s.vus).includes(' '));
    }
    assert.ok(sorties.length >= 18, jeu); assert.equal(new Set(sorties).size, sorties.length, jeu);
  }
});
test('créatures : chacun la sienne', () => {
  assert.equal(CREATURES.length, COULEURS.length);
  const T = table('idee', 3); T.dit(0, { t: 'creature', c: 8 }); assert.notEqual(T.h.salon.joueurs[0].couleur, COULEURS[8], 'pas en pleine partie');
  T.dit(0, { t: 'salon' });
  T.dit(1, { t: 'creature', c: 8 }); assert.equal(T.vue(0).joueurs[1].c, COULEURS[8]);
  T.dit(2, { t: 'creature', c: 8 }); assert.notEqual(T.vue(0).joueurs[2].c, COULEURS[8], 'déjà prise');
  for (const c of [-1, 12, 'a', null, undefined]) T.dit(2, { t: 'creature', c });
  assert.ok(COULEURS.includes(T.vue(0).joueurs[2].c));
  T.dit(3, { t: 'entrer', nom: 'Zoé', c: 11 }); assert.equal(T.vue(0).joueurs[3].c, COULEURS[11]);
  T.dit(4, { t: 'entrer', nom: 'Léo', c: 11 }); assert.equal(new Set(T.vue(0).joueurs.map(j => j.c)).size, 5);
});
test('échecs : annuler et conseil', () => {
  const T = table('echecs', 2, { ordi: 'facile', temps: 10 }), tour = () => { while (T.vue(0).g.qui[T.vue(0).g.t] < 0) T.passe(1000); return T.vue(0).g; };
  let g = tour(); const debut = g.b, un = g.qui[g.t];
  T.joue(un, { a: 'annuler', n: g.n }); assert.equal(T.vue(0).g.n, g.n, 'rien à annuler');
  T.joue(1 - un, { a: 'conseil', n: g.n }); assert.equal(T.vue(0).g.conseil, null);
  T.joue(un, { a: 'conseil', n: g.n }); const c = T.vue(1 - un).g.conseil; assert.ok(T.vue(un).g.leg[c.de].includes(c.vers)); toutDessiner(T, 2);
  T.joue(un, { a: 'coup', de: c.de, vers: c.vers, n: g.n }); assert.equal(T.vue(0).g.conseil, null);
  const suite = tour(); assert.equal(suite.qui[suite.t], 1 - un); T.recharger(); toutDessiner(T, 2);
  T.joue(1 - un, { a: 'annuler', n: suite.n }); assert.equal(T.vue(0).g.b, debut); assert.equal(T.vue(0).g.qui[g.t], un); assert.equal(T.vue(0).g.n, g.n);
  T.joue(1 - un, { a: 'annuler', n: suite.n }); assert.equal(T.vue(0).g.n, g.n);
  // Après une défaite, l'hôte peut reprendre le dernier coup.
  const [de, vers] = R.legaux(T.h.salon.etat.pos)[0]; T.joue(un, { a: 'coup', de, vers, p: 'q', n: T.vue(0).g.n });
  g = tour(); T.joue(g.qui[g.t], { a: 'abandon', n: g.n }); assert.equal(T.vue(0).g.phase, 'verdict'); toutDessiner(T, 2);
  T.joue(1, { a: 'annuler', n: T.vue(0).g.n }); assert.equal(T.vue(0).g.phase, 'verdict');
  T.joue(0, { a: 'annuler', n: T.vue(0).g.n }); assert.equal(T.vue(0).g.phase, 'jeu'); assert.deepEqual(T.vue(0).g.pts, [0, 0]); assert.ok(T.vue(0).g.finA > T.t); toutDessiner(T, 2);
  const D = table('echecs', 2), q = D.vue(0).g.qui[0]; for (const a of ['conseil', 'annuler']) D.joue(q, { a, n: 0 }); assert.equal(D.vue(0).g.conseil, null);
});
test('bruitages : le bon son au bon endroit', () => {
  const T = table('nez', 2), son = (f, i, haut) => { const av = i < 0 ? T.vues.tele : T.vue(i); f(); return sonsDe(av, i < 0 ? T.vues.tele : T.vue(i), haut, false); };
  T.joue(0, { a: 'nombre', texte: '5', m: 1 });
  assert.equal(son(() => T.joue(0, { a: 'passer' }), -1, true), 'revelation');
  assert.equal(son(() => T.h.diffuser(), -1, true), null, 'un renvoi ne sonne pas');
  T.dit(0, { t: 'bruits', v: false }); assert.equal(son(() => T.joue(0, { a: 'suite' }), -1, true), null);
  T.dit(0, { t: 'bruits', v: true }); T.dit(0, { t: 'salon' });
  assert.equal(son(() => T.dit(0, { t: 'lancer' }), 1, false), null); T.dit(0, { t: 'salon' });
  assert.equal(son(() => T.dit(0, { t: 'lancer' }), 0, true), 'depart');
});

test('Pince-sans-rire, 2 à 12 joueurs', () => {
  for (let n = 2; n <= 12; n++) {
    const T = table('blague', n, { tours: 2 }), role = [Array(n).fill(0), Array(n).fill(0)], vues = new Set();
    for (let g = 0; T.vue(0).phase === 'jeu'; g++) {
      assert.ok(g < 200); toutDessiner(T, n); if (g % 5 === 1) T.recharger();
      const v = T.vue(0).g, { rieur, marbre, m } = v, autres = [...Array(n).keys()].filter(i => i !== rieur && i !== marbre);
      assert.notEqual(rieur, marbre);
      if (v.phase === 'verdict') { T.joue(0, { a: 'suite' }); continue; }
      if (v.phase === 'duel') { role[0][rieur]++; role[1][marbre]++; T.joue(marbre, { a: 'go', m }); assert.equal(T.vue(0).g.phase, 'duel'); T.joue(rieur, { a: 'go', m }); assert.equal(T.vue(0).g.phase, 'jeu'); continue; }
      const lue = T.vue(rieur).g.blague; assert.equal(lue.length, 2); for (const i of [marbre, ...autres]) assert.ok(!T.vue(i).g.blague);
      T.joue(rieur, { a: 'autre', k: 1, m }); T.joue(rieur, { a: 'autre', k: 1, m }); assert.equal(T.vue(rieur).g.k, 2); assert.notDeepEqual(T.vue(rieur).g.blague, lue);
      T.joue(rieur, { a: 'ri', m }); T.joue(marbre, { a: 'vu', m }); T.joue(rieur, { a: 'vu', m }); assert.deepEqual(T.vue(0).g.votes, []);
      const avant = [...T.h.salon.etat.pts];
      if (m % 3 === 0) { T.passe(61000); assert.equal(T.vue(0).g.ri, false); assert.equal(T.h.salon.etat.pts[marbre], avant[marbre] + 2); continue; }
      if (m % 3 === 1 || !autres.length) T.joue(marbre, { a: 'ri', m });
      else { T.joue(autres[0], { a: 'vu', m }); if (v.faut > 1) { T.joue(autres[0], { a: 'vu', m }); assert.deepEqual(T.vue(0).g.votes, []); toutDessiner(T, n); } for (const i of autres.slice(v.faut > 1 ? 0 : 1, v.faut)) T.joue(i, { a: 'vu', m }); }
      assert.equal(T.vue(0).g.ri, true); assert.equal(T.h.salon.etat.pts[rieur], avant[rieur] + 2);
    }
    assert.ok(role.flat().every(x => x === 2)); assert.equal(T.vue(0).fin.pts.reduce((a, b) => a + b), 4 * n);
  }
  assert.ok(BLAGUES.every(b => b.length === 2 && b[0] && b[1]));
});
test('langues : chacun peut répondre dans la sienne', { skip: LANGUE !== 'fr' }, () => {
  assert.deepEqual(Object.keys(LANGUES), ['fr', 'en', 'es', 'it', 'de', 'pt']);
  const T = table('gribouille', 3), q = T.vue(0).g.qui; T.joue(q, { a: 'mot', k: 0 });
  const mot = T.h.salon.etat.mot, a = (q + 1) % 3, b = (q + 2) % 3, m = 1;
  T.joue(a, { a: 'essai', texte: toutes(mot)[1] ?? mot, m }); T.joue(b, { a: 'essai', texte: toutes(mot).at(-1), m });
  assert.equal(T.vue(0).g.phase, 'verdict'); assert.equal(toutes('Chat').length, 6 - 1); // chat, cat, gato (es et pt), gatto, Katze
  T.dit(0, { t: 'langue', v: 'de' }); assert.equal(T.vue(1).langue, 'de'); T.dit(1, { t: 'langue', v: 'es' }); assert.equal(T.vue(1).langue, 'de');
});
test('langues : aucun texte oublié', () => {
  if (LANGUE === 'xx') { 
    // Restent en clair : ce que les joueurs tapent, les coups d'échecs et la définition du mot secret, dans la langue de l'hôte.
    const tape = /^(xyz.*|[Zz]zz|O [a-hRDTFCx]{1,3}|CAT|Soupe|Dessin|Fraises|Cerise|La .arbre|.mot[a-z]{4}|[RDTFC]? ?[a-hRDTFC]?x?[a-h]{1,2}|[RDTFC][a-hx]{1,3})$/, def = NOMS_CRYPTE.join(' ').replace(/['’]/g, ' ');
    assert.deepEqual([...oublis].filter(m => !tape.test(m) && !def.includes(m.replace(/['’]/g, ' '))), []);
  }
  else assert.deepEqual([...manques].filter(m => /\p{L}{2}/u.test(m) && !/^(Mensonge \d+|Pareil|Zut)$/.test(m)), []);
});

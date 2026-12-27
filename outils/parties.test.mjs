// Joue des centaines de parties complètes sans écran. Lancer : npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerHote, creerSalon } from '../js/hote.js';
import { JEUX } from '../js/jeux/index.js';
import { chemin, voisin, salleSceaux, salleChiffres, salleDalles, SCEAUX } from '../js/jeux/crypte.js';
import { juste } from '../js/jeux/avant.js';
import { PAIRES, MOTS, DATES, NOMS_CRYPTE } from '../js/contenu.js';

function table(jeu, n) {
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
  T.dit(0, { t: 'lancer' });
  return T;
}
const dessiner = v => { // l'écran se construit sans « undefined »
  const J = v.places.map(i => v.joueurs[i]);
  const r = JEUX[v.jeu].ecran(v.g, { p: v.p, J, hote: v.hote, L: {}, envoi: a => JSON.stringify(a), attente: t => t, bouton: t => t, nom: i => J[i].nom, pastille: i => J[i].nom, suite: t => t, chrono: () => '', formulaire: () => '' });
  const allege = JEUX[v.jeu].ecran(v.g, { p: v.p, tele: true, J, hote: v.hote, L: {}, envoi: a => JSON.stringify(a), attente: t => t, bouton: t => t, nom: i => J[i].nom, pastille: i => J[i].nom, suite: t => t, chrono: () => '', formulaire: () => '' });
  assert.ok(!/undefined|NaN|\[object/.test(allege.c + allege.pied), allege.c + allege.pied);
  assert.ok(!/undefined|NaN|\[object/.test(r.c + r.pied + r.haut), r.c);
};
// La télé est vue par tous : elle ne doit contenir aucun secret de la partie en cours.
function verifierTele(T) {
  const v = T.vues.tele, e = T.h.salon.etat;
  assert.equal(v.p, -1); assert.equal(v.hote, false); assert.equal(v.joueurs.length, T.h.salon.joueurs.length);
  const J = v.places.map(i => v.joueurs[i]), g = v.g;
  const r = JEUX[v.jeu].tele(g, { p: -1, J, nom: i => J[i].nom, pastille: i => J[i].nom, chrono: () => '' });
  assert.ok(!/undefined|NaN|\[object/.test(r.c + r.haut), r.c);
  const texte = JSON.stringify(g);
  if (v.jeu === 'intrus' && g.phase !== 'verdict') { assert.ok(!g.mot && !g.mots && g.intrus === undefined); assert.ok(!e.mots.some(m => texte.includes(m)), texte); }
  if (v.jeu === 'manches' && g.phase === 'jeu') assert.equal(g.mot, undefined);
  if (v.jeu === 'avant' && g.phase === 'placer') assert.equal(g.a, undefined);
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
    const [a, b] = T.vue(0).fin.texte.match(/\d+/g).map(Number);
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
  for (let n = 2; n <= 8; n++) for (let r = 0; r < 25; r++) {
    assert.ok(salleSceaux(n).indices.length >= n);
    assert.ok(salleChiffres(n).indices.length >= n);
    const d = salleDalles(); assert.ok(chemin(d.pieges, d.depart, d.but));
  }
});

test('La Crypte, 2 à 8 joueurs', () => {
  for (let n = 2; n <= 8; n++) for (let r = 0; r < 5; r++) {
    const T = table('crypte', n);
    for (let g = 0; T.vue(0).phase === 'jeu'; g++) {
      assert.ok(g < 300); toutDessiner(T, n);
      if (g % 5 === 2) T.recharger();
      const s = T.h.salon.etat.s, salle = T.vue(0).g.salle, qui = g % n;
      assert.ok(!('code' in T.vue(0).g) && !('mot' in T.vue(0).g));
      if (s.indices) for (let i = 0; i < n; i++) assert.ok(T.vue(i).g.indices.length, 'chacun a un indice');
      if (r === 1) { T.joue(0, { a: 'aide', salle }); toutDessiner(T, n); }
      if (s.type === 'sceaux') T.joue(qui, { a: 'code', v: s.code, salle });
      else if (s.type === 'chiffres') { if (r === 2) { const f = T.vue(0).g.finA; T.joue(qui, { a: 'texte', texte: s.code === '1111' ? '2222' : '1111', salle }); assert.equal(T.vue(0).g.finA, f - 20000); } T.joue(qui, { a: 'texte', texte: s.code, salle }); }
      else if (s.type === 'nom') T.joue(qui, { a: 'texte', texte: s.mot.toLowerCase(), salle });
      else {
        const c = chemin(s.pieges, s.pion, s.but), d = ['haut', 'droite', 'bas', 'gauche'].find(d => voisin(s.pion, d) === c[1]);
        const p = Array.from({ length: n }, (_, i) => i).find(i => T.vue(i).g.dirs.includes(d));
        assert.notEqual(p, undefined, 'quelqu\'un commande chaque direction');
        T.joue(p, { a: 'pas', d, de: s.pion, salle });
      }
    }
    assert.equal(T.vue(0).fin.titre, 'Vous êtes dehors !');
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

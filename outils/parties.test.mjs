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
import { proche } from '../js/outils.js';
import { point, chemin as trace } from '../js/trait.js';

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
  for (const niv of [0, 1, 2]) for (let n = 2; n <= 8; n++) for (let r = 0; r < 15; r++) {
    assert.ok(salleSceaux(n, niv).indices.length >= n);
    if (niv === 0) assert.equal(salleSceaux(n, 0).indices.filter(t => /^Le (premier|deuxième|troisième|dernier) sceau est [^.]*\.$/.test(t) && !t.includes(' ou ')).length, 2);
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

test('page de démarrage : un but pour chaque jeu', async () => {
  const { BUTS, NB_JEUX, presentation } = await import('../js/presentation.js');
  assert.deepEqual(Object.keys(BUTS).sort(), Object.keys(JEUX).sort());
  for (let i = 0; i < NB_JEUX; i++) assert.ok(!/undefined|null|NaN/.test(presentation(i)));
});

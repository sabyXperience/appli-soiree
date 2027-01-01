// Joue des centaines de parties complètes sans écran. Lancer : npm test
import { CELEBRITES } from '../js/celebrites.js';
import { noter as retenir, propre, vide, enTete, titresGagnes } from '../js/palmares.js';
import { verifier } from '../js/jeux/bande.js';
import { bonNom } from '../js/jeux/qui.js';
import { role, possibles, force, choixOrdi } from '../js/jeux/president.js';
import { TYPES, COURT, bareme, candidats, neuve } from '../js/soiree.js';
import { nomJeu, LONG } from '../js/noms.js';
import { QUIZ, GENRES } from '../js/quiz.js';
import { nbLoups } from '../js/jeux/loups.js';
import { PAUSE_EAU } from '../js/jeux/verres.js';
import { JAMAIS, PREFERES, VERITES } from '../js/contenu4.js';
import { nbOmbres } from '../js/jeux/ombres.js';
import { MAX as MAX_FIL } from '../js/jeux/fil.js';
import { compte, monte, petite } from '../js/jeux/des.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerHote, creerSalon } from '../js/hote.js';
import { JEUX, assez } from '../js/jeux/index.js';
import { chemin, voisin, salleSceaux, salleChiffres, salleDalles, SCEAUX } from '../js/jeux/crypte.js';
import { juste } from '../js/jeux/avant.js';
import { PAIRES, MOTS, DATES, NOMS_CRYPTE } from '../js/contenu.js';
import { BARATINS, DESSINABLES, NOUS, CURSEURS } from '../js/contenu2.js';
import { NOMBRES, THEMES, CATEGORIES } from '../js/contenu3.js';
import { LANGUES, ajouterLangue, choisirLangue, chargerTout, manques, toutes, langueActuelle, tr } from '../js/langue.js';
import { BLAGUES } from '../js/blagues.js';
import { tirer, empreinte } from '../js/memoire.js';
import { compter as noter, titres, TOUS as TITRES_BILAN } from '../js/bilan.js';
import { sauvegarde, delaiRelais, reprendre } from '../js/relais.js';
import { ACCROCHES } from '../js/presentation.js';
import { guide, etats, bandeau } from '../js/guide.js';
import { fabriquer, SCRIPTS } from '../js/apercu.js';
import { ambiance, AMBIANCES } from '../js/musique.js';
import { sonsDe } from '../js/sons.js';
import { COULEURS, CREATURES } from '../js/couleurs.js';
import * as R from '../js/echecs.js';
import { proche, motDe } from '../js/outils.js';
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
  const r = JEUX[v.jeu].ecran(v.g, { p: v.p, J, hote: v.hote, L: {}, envoi: a => JSON.stringify(a), attente: t => t, bouton: t => t, nom: i => J[i].nom, pastille: i => J[i].nom, suite: t => t, chrono: () => '', formulaire: () => '', curseur: () => '', bac: () => '', questionnaire: () => '', now: 2e12 });
  const allege = JEUX[v.jeu].ecran(v.g, { p: v.p, tele: true, J, hote: v.hote, L: {}, envoi: a => JSON.stringify(a), attente: t => t, bouton: t => t, nom: i => J[i].nom, pastille: i => J[i].nom, suite: t => t, chrono: () => '', formulaire: () => '', curseur: () => '', bac: () => '', questionnaire: () => '', now: 0 });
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
  if (v.jeu === 'qui' && g.phase === 'ecrire') assert.ok(!('noms' in g) && !('ecrit' in g) && !/Zzz/.test(texte));
  else if (v.jeu === 'qui' && g.phase !== 'verdict') { assert.ok(!('indice' in g)); e.noms.forEach((c, i) => assert.equal(texte.includes(JSON.stringify(c)), e.sortis.includes(i), 'aucun nom caché sur la télé')); }
  if (v.jeu === 'president') assert.ok(!('main' in g) && !('ok' in g) && !('don' in g) && !texte.includes('retour'));
  if (v.jeu === 'mine' && g.phase !== 'verdict') { assert.ok(!('carte' in g) && !('refus' in g)); if (g.phase === 'indice') assert.ok(!('indice' in g)); }
  if (v.jeu === 'bande' && g.phase === 'ecrire') { assert.ok(!('mes' in g) && !('page' in g)); assert.ok(!e.qs.flat().some(x => texte.includes(JSON.stringify(x.q).slice(1, -1))), 'aucune question avant l\'heure'); }
  if (v.jeu === 'bande' && g.phase === 'jouer') assert.ok(!('bon' in g) && !('rep' in g) && g.moi === null);
  if (v.jeu === 'quiz' && g.phase === 'jouer') assert.ok(!('bon' in g) && !('rep' in g) && g.moi === null);
  if (v.jeu === 'ombres') { assert.ok(!['role', 'allies', 'choix', 'avis', 'garde'].some(k => k in g) && !('vus' in g)); if (g.phase !== 'bilan') assert.deepEqual(Object.keys(g.connus).map(Number).sort(), [...e.morts].sort()); if (g.phase === 'jour') assert.ok(!('votes' in g) && g.vote === null); }
  if (v.jeu === 'loups') {
    assert.ok(!['role', 'meute', 'choix', 'avis', 'vus', 'amour', 'duo', 'cible', 'potions'].some(k => k in g));
    if (g.phase !== 'bilan') { assert.ok(!('couple' in g)); assert.deepEqual(Object.keys(g.connus).map(Number).sort(), [...e.morts].sort()); }
    if (g.phase === 'jour') assert.ok(!('votes' in g) && g.vote === null);
  }
  if (v.jeu === 'verres') { assert.ok(!('alcool' in g) && !('bu' in g && g.phase !== 'bilan')); if (g.phase === 'vote') assert.ok(!('votes' in g) && g.vote === null); if (g.phase === 'verre') assert.equal(g.moi, null); }
  if (v.jeu === 'fil' && !g.album) assert.ok(!('recu' in g) && !('rendu' in g) && !('traits' in g));
  if (v.jeu === 'des' && g.phase === 'mise') assert.ok(!('des' in g) && !('mes' in g) && !('sel' in g));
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
// À chaque étape, chaque écran dit qui joue et où regarder.
function verifierGuide(v) {
  const n = v.places.length, J = v.places.map(i => v.joueurs[i]), h = v.places.indexOf(0), x = { n, h, nom: i => J[i].nom };
  for (const tele of [true, false]) {
    const r = guide(v.jeu, v.g, v.p, { ...x, tele }), html = bandeau(r);
    assert.ok(r || !tele, `${v.jeu} ${v.g.phase} : pas de consigne`);
    assert.ok(!/undefined|\bnull\b|NaN|\[object|\{\d\}/.test(html), html); enClair(html);
    if (r && v.p >= 0 && JEUX[v.jeu].monTour(v.g, v.p)) assert.ok(['toi', 'suis', 'fait'].includes(r.genre) || (v.jeu === 'blague' && v.p === v.g.marbre) || (r.genre === 'tele' && v.p === h), `${v.jeu} ${v.g.phase} : ${r.genre} alors que c'est son tour`);
  }
  assert.equal(etats(v.jeu, v.g, n, h).length, n);
}
const toutDessiner = (T, n) => {
  if (T.vue(0).phase === 'jeu') for (const v of [T.vues.tele, ...Array.from({ length: n }, (_, i) => T.vue(i))]) if (v.phase === 'jeu' && (v.p >= 0 || v === T.vues.tele)) verifierGuide(v);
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
  assert.equal(T.vue(0).fin.pts.length, 3, 'le retardataire est entré à la manche suivante');
  T.dit(0, { t: 'salon' }); T.dit(0, { t: 'exclure', i: 1 });
  assert.ok(T.vue(1).exclu);
  T.dit(0, { t: 'lancer' }); assert.equal(T.vue(0).phase, 'salon', 'pas assez de joueurs');
});

test('retardataires : ils entrent à la manche suivante, sans rien fausser', () => {
  const ACCUEIL = Object.keys(JEUX).filter(k => JEUX[k].reste);
  assert.equal(ACCUEIL.length, 14);
  for (const jeu of ACCUEIL) for (const tours of JEUX[jeu].reglages.tours ? [1, 2, 3] : [0]) for (const apres of [0, 1, 4]) {
    const n = 4, T = table(jeu, n, tours ? { tours } : {}), e = () => T.h.salon.etat, m = () => e()?.m ?? e()?.i, tour = {};
    // Une étape : tout le monde reste muet, l'hôte débloque.
    const pas = () => { T.t += 1000; T.joue(0, { a: 'passer' }); T.joue(0, { a: 'suite' }); T.joue(0, { a: 'suite' }); };
    const noter = () => { const q = e() && (e().qui ?? e().rieur); if (tours && q !== undefined && !tour[m()]) tour[m()] = q + 1; };
    if (jeu === 'bande') for (let q = 0; q < n * 2; q++) T.joue(q % n, { a: 'question', k: q >> 2, q: `¤${q}`, r: ['1', '2', '3'] });
    noter();
    for (let k = 0; k < 40 && m() < 1 + apres && T.vue(0).phase === 'jeu'; k++) { pas(); if (e()) noter(); }
    if (T.vue(0).phase !== 'jeu' || !(JEUX[jeu].reste(e(), T.h.salon.reglages) > 0)) continue;
    T.dit(8, { t: 'entrer', nom: 'J8' }); T.dit(9, { t: 'entrer', nom: 'J9' });
    const avant = m();
    assert.equal(T.vue(8).p, -1); assert.equal(T.vue(8).entre, true, jeu); dessiner(T.vue(8));
    for (let k = 0; k < 40 && T.vue(0).phase === 'jeu' && m() === avant; k++) pas();
    assert.equal(T.vue(0).phase, 'jeu', jeu); noter();
    assert.equal(T.vue(8).p, n, jeu); assert.equal(T.vue(9).p, n + 1); assert.equal(e().pts.length, n + 2);
    for (const i of [0, 1, 2, 3, 8, 9]) dessiner(T.vue(i));
    verifierTele(T); T.recharger();
    for (let k = 0; k < 200 && T.vue(0).phase === 'jeu'; k++) { pas(); if (e()) { noter(); dessiner(T.vue(8)); } }
    assert.equal(T.vue(0).phase, 'fin', jeu); assert.equal(T.vue(8).fin.pts.length, n + 2);
    assert.ok(T.vue(8).fin.pts.every(Number.isFinite), jeu);
    // Dans les jeux où chacun passe à son tour, personne n'est oublié ni ne passe deux fois de trop.
    if (tours) { const c = Object.values(tour), combien = i => c.filter(x => x === i + 1).length; for (let i = 0; i < n; i++) assert.equal(combien(i), tours, jeu); for (const i of [n, n + 1]) assert.ok(combien(i) >= 1 && combien(i) <= tours, jeu); }
  }
});

test('retardataires : le vote compte, et la limite de joueurs est respectée', () => {
  const T = table('nous', 3); T.dit(9, { t: 'entrer', nom: 'J8' });
  T.joue(9, { a: 'vote', v: 0, m: 1 }); assert.deepEqual(T.vue(0).g.faits, []);
  T.joue(0, { a: 'passer' }); T.joue(0, { a: 'suite' });
  for (const i of [0, 1, 2]) T.joue(i, { a: 'vote', v: 3, m: 2 });
  assert.equal(T.vue(0).g.phase, 'vote', 'on attend aussi le retardataire');
  T.joue(9, { a: 'vote', v: 3, m: 2 }); assert.equal(T.vue(0).g.phase, 'verdict'); assert.deepEqual(T.vue(0).g.pts, [2, 2, 2, 2]);
  // Un téléphone endormi n'est pas attendu ; il entre à son réveil.
  T.dit(8, { t: 'entrer', nom: 'Dort' }); T.t += 41000; for (const i of [1, 2, 9]) T.dit(i, { t: 'coucou' });
  T.joue(0, { a: 'suite' }); assert.equal(T.vue(0).places.length, 4);
  T.dit(8, { t: 'coucou' }); T.joue(0, { a: 'passer' }); T.joue(0, { a: 'suite' }); assert.equal(T.vue(8).p, 4);
  const P = table('president', 3); P.dit(9, { t: 'entrer', nom: 'J8' }); assert.equal(P.vue(9).entre, false, 'les jeux de cartes attendent la partie suivante');
});

test('réveil : une réponse en retard renvoie la bonne question, et un téléphone retiré revient', () => {
  const T = table('nous', 3); T.joue(0, { a: 'passer' }); T.joue(0, { a: 'suite' });
  T.vues.id2 = null; T.joue(2, { a: 'vote', v: 0, m: 1 });
  assert.equal(T.vue(2).g.m, 2); assert.equal(T.vue(2).g.vote, null, 'le vote en retard ne compte pas pour la nouvelle question');
  T.vues.id2 = null; T.joue(2, { a: 'vote', v: 0, m: 1 }); assert.equal(T.vue(2), null, 'pas de rafale');
  T.joue(2, { a: 'vote', v: 0, m: 2 }); assert.equal(T.vue(2).g.vote, 0);
  T.dit(0, { t: 'salon' }); T.t += 41000; T.dit(1, { t: 'coucou' }); T.dit(0, { t: 'salon' });
  assert.equal(T.vue(0).joueurs.length, 2);
  T.dit(2, { t: 'coucou' }); assert.equal(T.vue(2).absent, true);
  T.dit(2, { t: 'entrer', retour: true, nom: 'J2' }); assert.equal(T.vue(0).joueurs.length, 3);
  T.dit(0, { t: 'exclure', i: 2 }); T.dit(2, { t: 'coucou' }); assert.equal(T.vue(2).absent, false, 'exclu par l\'hôte : pas de retour automatique');
  T.dit(2, { t: 'entrer', retour: true, nom: 'J2' }); assert.equal(T.vue(0).joueurs.length, 2);
  T.dit(2, { t: 'entrer', nom: 'J2' }); assert.equal(T.vue(0).joueurs.length, 3, 'mais on peut le réinviter');
});

test('coupure : le joueur qui revient retrouve ses points', () => {
  const T = table('nous', 3); T.h.salon.joueurs[2].score = 7;
  T.dit(0, { t: 'salon' }); T.t += 41000; T.dit(1, { t: 'coucou' }); T.dit(0, { t: 'salon' }); assert.equal(T.vue(0).joueurs.length, 2);
  T.dit(2, { t: 'coucou' }); T.dit(2, { t: 'entrer', retour: true, nom: 'J2' }); assert.equal(T.vue(2).joueurs[2].score, 7);
  T.dit(0, { t: 'exclure', i: 2 }); T.dit(2, { t: 'entrer', nom: 'J2' }); assert.equal(T.vue(2).joueurs[2].score, 0);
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

test('Le Quiz de la Bande, 3 à 12 joueurs', () => {
  const Q = (p, k) => ({ q: `¤${p}-${k} ?`, r: [`+${p}${k}`, `-${p}${k}a`, `-${p}${k}b`, k ? '' : `-${p}${k}c`] });
  assert.equal(verifier('', ['a', 'b', 'c']), 'manque'); assert.equal(verifier('a', ['', 'b', 'c']), 'manque'); assert.equal(verifier('a', ['a', 'b', '']), 'faux'); assert.equal(verifier('a', ['Léa', 'b', ' léa ']), 'double');
  assert.deepEqual(verifier(' a  b ', ['1', ' 2', '', '3']), { q: 'a b', r: ['1', '2', '3'] });
  for (let n = 3; n <= 12; n++) for (const par of [1, 2]) {
    const T = table('bande', n, { par }), e = () => T.h.salon.etat, tous = Array.from({ length: n }, (_, i) => i);
    toutDessiner(T, n);
    T.joue(1, { a: 'question', k: 0, q: '¤', r: ['1', '1', '2'] }); assert.equal(e().qs[1].length, 0, 'question refusée');
    T.joue(1, { a: 'question', k: 1, ...Q(1, 1) }); assert.equal(e().qs[1].length, 0, 'la première d\'abord');
    for (let k = 0; k < par; k++) for (const p of tous) {
      assert.equal(T.vue(p).g.page.k, k); T.joue(p, { a: 'question', k, ...Q(p, k) });
      if (!p && !k) { // on reprend sa question pour la corriger
        for (const i of tous.slice(1)) assert.ok(!JSON.stringify(T.vue(i).g).includes('¤0'), 'une question reste secrète');
        T.joue(0, { a: 'reprendre', k: 0 }); assert.equal(T.vue(0).g.page.q, '¤0-0 ?'); toutDessiner(T, n); T.joue(0, { a: 'question', k: 0, ...Q(0, 0) }); toutDessiner(T, n); T.recharger();
      }
    }
    const vues = new Set(); let g = 0;
    for (; T.vue(0).phase === 'jeu'; g++) {
      assert.ok(g < 60); toutDessiner(T, n); const v = T.vue(0).g, a = e().auteur, m = e().m, av = [...e().pts];
      if (v.phase === 'verdict') { T.joue(0, { a: 'suite' }); continue; }
      vues.add(v.q); assert.equal(v.q, `¤${a}-${e().q.split('-')[1]}`); assert.ok(e().choix[e().bon].startsWith('+'));
      for (const p of tous) assert.ok(!('bon' in T.vue(p).g));
      T.joue(a, { a: 'rep', m, k: 0 }); assert.ok(!(a in e().rep), 'on ne répond pas à sa propre question');
      const l = tous.filter(p => p !== a), faux = (e().bon + 1) % e().choix.length, partage = m % 3;
      if (partage === 2) { T.passe(26000); assert.equal(e().phase, 'verdict'); assert.deepEqual(e().pts, av); continue; }
      l.forEach((p, k) => T.joue(p, { a: 'rep', m, k: partage && !k ? faux : e().bon }));
      assert.equal(e().phase, 'verdict'); assert.equal(e().pts[a] - av[a], partage ? 2 : 0);
      assert.deepEqual(l.map(p => e().pts[p] - av[p]), l.map((_, k) => (partage ? [0, 3][k] ?? 2 : k ? 2 : 3)));
    }
    assert.equal(vues.size, n * par, 'chaque question passe une fois');
  }
  // Sans aucune question, le jeu s'arrête proprement ; avec une seule, il se joue. Un retardataire entre à la première question.
  let T = table('bande', 3); T.joue(0, { a: 'passer' }); assert.equal(T.vue(0).phase, 'fin'); assert.deepEqual(T.vue(0).fin.pts, [0, 0, 0]);
  T = table('bande', 3); T.joue(1, { a: 'question', k: 0, ...Q(1, 0) }); T.dit(3, { t: 'entrer', nom: 'J3' }); assert.ok(T.vue(3).entre);
  T.joue(0, { a: 'passer' }); assert.equal(T.vue(3).p, 3); [0, 2, 3].forEach(p => T.joue(p, { a: 'rep', m: 1, k: 0 })); assert.equal(T.vue(0).g.phase, 'verdict');
  T.joue(0, { a: 'suite' }); assert.equal(T.vue(0).phase, 'fin');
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
  const T = table('idee', 3); assert.equal(T.vue(0).musique, 'auto');
  for (const jeu in JEUX) for (const phase of ['salon', 'annonce', 'jeu', 'fin']) assert.ok(AMBIANCES.slice(2).some(a => a[0] === ambiance({ musique: 'auto', phase, jeu })), jeu);
  assert.equal(ambiance({ musique: 'aucune', phase: 'jeu', jeu: 'quiz' }), 'aucune');
  T.dit(1, { t: 'musique', v: 'fete' }); assert.equal(T.vue(0).musique, 'auto', 'réservé à l\'hôte');
  T.dit(0, { t: 'musique', v: 'nimporte' }); assert.equal(T.vue(0).musique, 'auto');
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
test('Terrain miné, 4 à 12 joueurs', () => {
  let mines = 0, pleines = 0;
  for (let n = 4; n <= 12; n++) for (let fois = 0; fois < 3; fois++) {
    const T = table('mine', n, { grilles: 2, temps: 60 }), guides = [];
    T.joue(1, { a: 'suite' }); assert.equal(T.vue(0).g.phase, 'equipes'); T.joue(0, { a: 'melanger' }); T.joue(0, { a: 'suite' });
    for (let k = 0; T.vue(0).phase === 'jeu'; k++) {
      assert.ok(k < 400); toutDessiner(T, n); if (k % 5 === 1) T.recharger();
      const e = T.h.salon.etat, v = T.vue(0).g, t = v.t, guide = v.guides[v.tour], eq = v.eq[v.tour].filter(p => p !== guide);
      if (v.phase === 'verdict') { guides.push(v.guides.join()); assert.equal(e.carte.filter(c => c === 3).length, 1); if (e.msg.t.k.startsWith('Boum')) mines++; else pleines++; T.joue(0, { a: 'suite' }); continue; }
      for (let i = 0; i < n; i++) assert.equal(!!T.vue(i).g.carte, v.guides.includes(i), 'seuls les guides voient le plan');
      if (v.phase === 'indice') {
        T.joue(eq[0], { a: 'indice', texte: 'Zyx', m: t }); assert.equal(e.indice ?? null, null);
        const libre = e.mots.findIndex((_, i) => !e.ouverts[i]);
        T.joue(guide, { a: 'indice', texte: e.mots[libre], m: t }); assert.equal(T.vue(guide).g.refus, true); dessiner(T.vue(guide));
        T.joue(guide, { a: 'indice', texte: 'deux mots', m: t }); assert.equal(T.vue(guide).g.refus, true);
        if (k % 11 === 5) { T.passe(61000); assert.equal(T.vue(0).g.tour, 1 - v.tour); continue; }
        T.joue(guide, { a: 'indice', texte: 'Zyx', m: t }); assert.equal(T.vue(guide).g.indice.mot, 'Zyx'); assert.ok(!T.vue(eq[0]).g.indice); dessiner(T.vue(guide));
        T.joue(guide, { a: 'nombre', nb: 9, m: t }); assert.equal(T.vue(0).g.phase, 'indice');
        T.joue(guide, { a: 'nombre', nb: 1, m: t }); assert.equal(T.vue(eq[0]).g.indice.nb, 1); continue;
      }
      const bons = e.mots.map((_, i) => i).filter(i => !e.ouverts[i] && (Math.random() < .75 ? e.carte[i] === v.tour : true)), i = bons[Math.floor(Math.random() * bons.length)] ?? e.ouverts.indexOf(false);
      T.joue(guide, { a: 'viser', i, m: t }); assert.deepEqual(T.vue(0).g.choix, {}, 'le guide ne montre rien');
      T.joue(eq[0], { a: 'creuser', i, m: t }); assert.equal(T.vue(0).g.ouverts[i], null, 'il faut d\'abord viser');
      for (let q = 0; q < v.faut; q++) { if (q) { T.joue(eq[0], { a: 'creuser', i, m: t }); assert.equal(T.vue(0).g.ouverts[i], null, 'pas encore d\'accord'); } T.joue(eq[q], { a: 'viser', i, m: t }); }
      dessiner(T.vue(eq[0])); T.joue(eq[0], { a: 'creuser', i, m: t }); T.joue(eq[0], { a: 'creuser', i, m: t });
      const w = T.vue(0).g; assert.equal(w.ouverts[i], e.carte[i]);
      if (w.phase === 'creuser' && k % 3 === 0) { T.joue(eq[0], { a: 'stop', m: t }); assert.equal(T.vue(0).g.tour, 1 - v.tour); }
    }
    assert.equal(guides.length, 2); assert.notEqual(guides[0], guides[1], 'le guide change à chaque grille');
    const [a, b] = T.vue(0).fin.texte.v; assert.equal(Number(a) + Number(b), 2);
  }
  assert.ok(mines && pleines);
});
test('Qui suis-je ?, 2 à 12 joueurs', () => {
  const c = n => CELEBRITES.find(x => x[0] === n);
  for (const [t, n, ok] of [['Zidane', 'Zinédine Zidane', 1], ['zinedine zidanne', 'Zinédine Zidane', 1], ['Zinédine', 'Zinédine Zidane', 0], ['de gaulle', 'Charles de Gaulle', 1], ['La Joconde', 'Mona Lisa', 1], ['king', 'King Kong', 0], ['Lionel Messi', 'Cristiano Ronaldo', 0], ['le petit chaperon rouge', 'Le Petit Chaperon rouge', 1], ['rouge', 'Le Petit Chaperon rouge', 0], ['XIV', 'Louis XIV', 0]]) if (c(n)) assert.equal(bonNom(t, c(n)), !!ok, t);
  if (LANGUE === 'fr') assert.ok(bonNom('Snow White', c('Blanche-Neige')) && bonNom('Christopher Columbus', c('Christophe Colomb')));
  assert.equal(new Set(CELEBRITES.map(x => x[0])).size, CELEBRITES.length);
  for (let n = 2; n <= 12; n++) for (const liste of [0, 1, 2]) {
    const T = table('qui', n, { liste, manches: 2, temps: 60 }); let k = 0;
    for (; T.vue(0).phase === 'jeu'; k++) {
      assert.ok(k < 900); toutDessiner(T, n); if (k % 7 === 2) T.recharger();
      const e = T.h.salon.etat, g = T.vue(0).g, p = g.tour, m = g.t;
      if (g.phase === 'verdict') { assert.ok(g.noms.every(Boolean)); T.joue(0, { a: 'suite' }); continue; }
      for (let i = 0; i < n; i++) if (!e.sortis.includes(i)) { const s = JSON.stringify(T.vue(i).g); assert.equal(T.vue(i).g.noms[i], null); assert.ok(!s.includes(JSON.stringify(e.noms[i])), 'on ne voit pas son propre nom'); assert.equal(T.vue(i).g.noms.filter(Boolean).length, n - 1); }
      T.joue((p + 1) % n, { a: 'nom', texte: e.noms[p][0], m }); assert.equal(T.vue(0).g.t, m, 'chacun son tour');
      const r = Math.random();
      if (r < .2) { T.joue(p, { a: 'oui', m }); assert.equal(T.vue(0).g.tour, p); }
      else if (r < .4) { T.joue(p, { a: 'non', m }); T.joue(p, { a: 'non', m }); }
      else if (r < .55) { const av = e.indices[p]; T.joue(p, { a: 'indice', m }); assert.equal(e.indices[p], Math.min(2, av + 1)); assert.ok(T.vue(p).g.indice.domaine); dessiner(T.vue(p)); }
      else if (r < .65) T.passe(61000);
      else if (r < .7) T.joue(p, { a: 'chat', m });
      else if (r < .8) { T.joue(p, { a: 'nom', texte: 'xyzxyz', m }); assert.ok(!e.sortis.includes(p)); }
      else { const pts = T.vue(0).g.pts[p]; T.joue(p, { a: 'nom', texte: e.noms[p][0], m }); assert.ok(T.h.salon.etat.pts[p] > pts); }
    }
  }
});
test('Qui suis-je ? avec des noms écrits par les joueurs', () => {
  for (const [t, ok] of [['tonton michel', 1], ['Michel', 1], ['michell', 1], ['Tonton', 1], ['de', 0], ['Paul', 0]]) assert.equal(bonNom(t, ['Tonton Michel de Lyon', 'X', '']), !!ok, t);
  for (let n = 2; n <= 12; n++) for (const maniere of [0, 1, 2]) {
    const T = table('qui', n, { liste: 3, manches: 2, temps: 60 }), cibles = [];
    for (let k = 0; T.vue(0).phase === 'jeu'; k++) {
      assert.ok(k < 500); toutDessiner(T, n); if (k % 4 === 1) T.recharger();
      const e = T.h.salon.etat, g = T.vue(0).g, p = g.tour, m = g.t;
      if (g.phase === 'verdict') { T.joue(0, { a: 'suite' }); continue; }
      if (g.phase === 'ecrire') {
        const pour = Array.from({ length: n }, (_, i) => T.vue(i).g.pour); cibles.push(pour.join());
        assert.equal(new Set(pour).size, n); assert.ok(pour.every((q, i) => q !== i), 'jamais pour soi');
        T.joue(0, { a: 'ecrire', texte: '  ?! ', m }); assert.equal(T.vue(0).g.ecrit, null);
        T.joue(0, { a: 'ecrire', texte: 'Zzz brouillon', m }); T.joue(0, { a: 'ecrire', texte: ' Zzz  <i>tante</i> ', m }); assert.equal(T.vue(0).g.ecrit[0], 'Zzz <i>tante</i>'); dessiner(T.vue(0));
        assert.ok(!JSON.stringify(T.vue(pour[0]).g).includes('Zzz'), 'secret pour la personne visée'); verifierTele(T);
        if (maniere === 1) T.passe(121000); else if (maniere === 2 && n > 2) T.joue(0, { a: 'passer' });
        else for (let i = 1; i < n; i++) T.joue(i, i % 3 ? { a: 'ecrire', texte: 'Zzz ' + 'abcdefghijkl'[i], m } : { a: 'hasard', m });
        const w = T.h.salon.etat; assert.equal(w.phase, 'jeu'); assert.ok(w.noms.every(Boolean)); assert.equal(w.noms[pour[0]][0], 'Zzz <i>tante</i>'); continue;
      }
      for (let i = 0; i < n; i++) if (!e.sortis.includes(i)) assert.equal(T.vue(i).g.noms[i], null);
      const auteur = e.auteurs[p], libre = e.noms[p][1] === 'X';
      if (k % 3 === 0) { T.joue(p, { a: 'indice', m }); T.joue(p, { a: 'indice', m }); const i = T.vue(p).g.indice; assert.ok(i.init.fr); assert.equal(!!i.lettres, libre); dessiner(T.vue(p)); }
      T.joue(p, { a: 'valide', m }); if (n > 2) T.joue([...Array(n).keys()].find(i => i !== p && i !== auteur), { a: 'valide', m }); assert.ok(!e.sortis.includes(p), 'seule la personne qui a écrit valide');
      if (libre && k % 2) { T.joue(auteur, { a: 'valide', m }); T.joue(auteur, { a: 'valide', m }); } else T.joue(p, { a: 'nom', texte: e.noms[p][0], m });
      assert.ok(T.h.salon.etat.trouves.includes(p));
    }
    assert.equal(cibles.length, 2); if (n > 2) assert.notEqual(cibles[0], cibles[1], 'on écrit pour quelqu\'un d\'autre à la manche 2');
  }
});
test('Président, 3 à 8 joueurs', () => {
  assert.deepEqual([0, 1, 2].map(k => role(k, 3)), [0, 2, 4]); assert.deepEqual([0, 1, 2, 3, 4].map(k => role(k, 5)), [0, 1, 2, 3, 4]);
  let deux = 0, carres = 0;
  for (let n = 3; n <= 8; n++) for (let fois = 0; fois < 4; fois++) {
    const T = table('president', n, { manches: 3, temps: 40 }), rangs = [];
    for (let k = 0; T.vue(0).phase === 'jeu'; k++) {
      assert.ok(k < 3000); if (k % 3 === 0) toutDessiner(T, n); if (k % 17 === 2) T.recharger();
      const e = T.h.salon.etat, g = T.vue(0).g, p = g.tour, m = g.t;
      if (g.phase === 'verdict') { assert.equal(new Set(g.finis).size, n); rangs.push(g.finis); T.joue(0, { a: 'suite' }); continue; }
      if (g.phase === 'echange') {
        const av = rangs.at(-1); assert.equal(e.mains.flat().length, 52); assert.equal(new Set(e.mains.flat()).size, 52);
        const v = T.vue(av[0]).g; assert.equal(v.don.recoit.length, n > 3 ? 2 : 1); assert.ok(v.don.recoit.every(c => v.main.includes(c))); assert.equal(p, av.at(-1));
        if (fois % 2) T.passe(16000); else T.joue(0, { a: 'suite' }); assert.equal(T.vue(0).g.phase, 'jeu'); continue;
      }
      assert.ok(e.mains[p].length, 'le joueur dont c\'est le tour a des cartes'); assert.ok(!e.passes.includes(p));
      for (let i = 0; i < n; i++) { const v = T.vue(i).g; assert.deepEqual(v.main, [...e.mains[i]].sort((a, b) => a - b)); assert.ok(!('mains' in v)); assert.equal('ok' in v, i === p); }
      const ok = possibles(e.mains[p], e.pli), f = ok[Math.floor(Math.random() * Math.min(3, ok.length))];
      T.joue((p + 1) % n, { a: 'poser', f: 0, nb: 1, m }); assert.equal(T.vue(0).g.t, m, 'chacun son tour');
      if (e.pli) { const bas = e.mains[p].map(force).find(x => x < e.pli.f); if (bas !== undefined) { T.joue(p, { a: 'poser', f: bas, nb: e.pli.nb, m }); assert.equal(T.vue(0).g.t, m, 'trop faible : refusé'); } }
      else { T.joue(p, { a: 'passe', m }); assert.equal(T.vue(0).g.t, m, 'on ne passe pas sur un tas vide'); }
      if (k % 23 === 9) { T.passe(41000); continue; }
      if (f === undefined || (e.pli && Math.random() < .15)) { T.joue(p, { a: 'passe', m }); continue; }
      T.joue(p, { a: 'viser', f, m }); assert.equal(T.vue(p).g.sel, f); dessiner(T.vue(p));
      const max = e.mains[p].filter(c => force(c) === f).length, nb = e.pli ? e.pli.nb : 1 + Math.floor(Math.random() * max), avant = e.mains[p].length;
      T.joue(p, { a: 'poser', f, nb, m }); T.joue(p, { a: 'poser', f, nb, m });
      assert.equal(e.mains[p].length, avant - nb);
      const w = T.vue(0).g; if (w.phase === 'jeu' && f === 12) { deux++; assert.equal(w.pli, null); if (e.mains[p].length) assert.equal(w.tour, p); }
      if (w.msg?.t.k.startsWith('Les quatre')) { carres++; assert.equal(w.tour, p); }
    }
    assert.equal(rangs.length, 3);
  }
  assert.ok(deux && carres);
});
test('Président avec l\'ordi, 1 à 5 joueurs', () => {
  assert.equal(choixOrdi([0, 1], { f: 5, nb: 1 }, [4]), null); assert.deepEqual(choixOrdi([0, 1, 20], null, [9]), { f: 0, nb: 2 });
  assert.deepEqual(choixOrdi([48], { f: 3, nb: 1 }, [9]), { f: 12, nb: 1 });
  let seul = 0, manches = 0, points = 0;
  for (let n = 1; n <= 5; n++) for (const ordi of [3, 4, 5]) for (let fois = 0; fois < 4; fois++) {
    const T = table('president', n, { manches: 3, ordi }), N = Math.max(n, ordi); let bots = 0;
    assert.equal(T.vue(0).phase, 'jeu');
    for (let k = 0; T.vue(0).phase === 'jeu'; k++) {
      assert.ok(k < 3000); if (k % 3 === 0) toutDessiner(T, n); if (k % 17 === 2) T.recharger();
      const e = T.h.salon.etat, g = T.vue(0).g, p = g.tour, m = g.t; assert.equal(g.restes.length, N); assert.equal(new Set(e.mains.flat()).size, e.mains.flat().length);
      if (g.phase === 'verdict') { assert.equal(new Set(g.finis).size, N); manches++; points += e.pts[0]; T.joue(0, { a: 'suite' }); continue; }
      if (g.phase === 'echange') { assert.equal(e.mains.flat().length, 52); T.joue(0, { a: 'suite' }); continue; }
      assert.ok(e.mains.some((l, i) => i < n && l.length), 'la manche s\'abrège quand il ne reste que l\'ordi');
      if (p >= n) { // au tour de l'ordi : personne ne joue à sa place, et il répond vite
        bots++; assert.equal(g.finA, undefined); T.joue(0, { a: 'poser', f: possibles(e.mains[p], e.pli)[0], nb: 1, m }); assert.equal(T.vue(0).g.t, m);
        T.passe(1400); assert.ok(T.vue(0).phase === 'fin' || T.vue(0).g.t !== m || T.vue(0).g.phase !== 'jeu', 'l\'ordi a joué'); continue;
      }
      const ok = possibles(e.mains[p], e.pli); if (!ok.length) { T.joue(p, { a: 'passe', m }); continue; }
      T.joue(p, { a: 'poser', f: ok[0], nb: e.pli ? e.pli.nb : 1, m }); assert.ok(T.vue(0).phase === 'fin' || T.vue(0).g.t !== m || T.vue(0).g.phase !== 'jeu');
    }
    assert.equal(T.vue(0).phase, 'fin'); if (N > n) assert.ok(bots); else assert.equal(bots, 0); if (n === 1) seul++;
    T.vue(0).joueurs.forEach(j => assert.ok(Number.isFinite(j.score)));
  }
  assert.ok(seul);
  const T = table('president', 2, { ordi: 0 }); assert.equal(T.vue(0).phase, 'salon', 'sans l\'ordi, il faut être trois');
});
test('Quiz Éclair, 2 à 12 joueurs', () => {
  assert.equal(new Set(QUIZ.map(q => q[0])).size, QUIZ.length); assert.ok(QUIZ.every(q => q.length === 5 && new Set(q).size === 5));
  for (let n = 2; n <= 12; n++) {
    const places = new Set(), T = boucle('quiz', n, (T, v, e) => {
      if (v.phase === 'verdict') return T.joue(0, { a: 'suite' });
      const m = v.m, bon = e.bon, faux = (bon + 1) % 4; places.add(bon); assert.equal(e.choix[bon], QUIZ.find(q => q[0] === v.q)[1]);
      if (m === 2) { T.passe(21000); assert.deepEqual(T.vue(0).g.gain, Array(n).fill(0)); return; }
      T.joue(0, { a: 'rep', k: faux, m }); T.joue(0, { a: 'rep', k: bon, m }); assert.equal(T.vue(0).g.moi ?? T.vue(0).g.rep[0], faux, 'premier choix définitif');
      T.joue(1, { a: 'rep', k: 7, m }); T.joue(1, { a: 'rep', k: bon, m: m - 1 }); assert.equal(T.vue(1).g.moi, null); toutDessiner(T, n);
      for (let i = 1; i < n; i++) { assert.ok(!('bon' in T.vue(i).g)); T.joue(i, { a: 'rep', k: bon, m }); }
      const g = T.vue(0).g; assert.equal(g.phase, 'verdict'); assert.equal(g.gain[0], 0); assert.equal(g.gain[1], 3); assert.ok(g.gain.slice(2).every(x => x === 2));
    });
    assert.equal(T.vue(0).phase, 'fin');
  }
});
test('Quiz Éclair : le thème et le niveau choisis sont respectés', () => {
  assert.equal(GENRES.length, QUIZ.length); const G = new Map(QUIZ.map((q, i) => [q[0], GENRES[i]]));
  const { theme, niveau } = JEUX.quiz.reglages;
  for (const [t] of theme.choix) for (const [n] of niveau.choix) {
    const T = table('quiz', 2, { theme: t, niveau: n, questions: 15 }), vues = new Set(), bon = q => (t === 'tout' || G.get(q)[0] === t) && (n === 'tous' || G.get(q)[1] === n);
    assert.ok([...G.keys()].filter(bon).length >= 15, `${t} ${n}`);
    for (let p = 0; p < 2; p++) { // la deuxième partie repasse les mêmes questions sans se bloquer
      vues.clear();
      while (T.vue(0).phase === 'jeu') { const g = T.vue(0).g; if (g.phase === 'jouer') { assert.ok(bon(g.q), g.q); vues.add(g.q); T.joue(0, { a: 'passer' }); } T.joue(0, { a: 'suite' }); if (vues.size === 4) T.recharger(); }
      if (!p) assert.equal(vues.size, 15, 'aucune répétition dans une partie');
      T.dit(0, { t: 'lancer' });
    }
  }
  // Une question vue dans un thème compte aussi comme vue dans « Un peu de tout ».
  const T = table('quiz', 2, { theme: 'm', questions: 6 }); while (T.vue(0).phase === 'jeu') { T.joue(0, { a: 'passer' }); T.joue(0, { a: 'suite' }); }
  const vu = new Set(T.h.salon.vus.quiz); assert.equal(vu.size, 6);
  T.dit(0, { t: 'salon' }); T.dit(0, { t: 'regler', k: 'theme', v: 'tout' }); T.dit(0, { t: 'regler', k: 'questions', v: 15 }); T.dit(0, { t: 'lancer' });
  while (T.vue(0).phase === 'jeu') { assert.ok(!vu.has(empreinte(QUIZ.find(q => q[0] === T.vue(0).g.q)))); T.joue(0, { a: 'passer' }); T.joue(0, { a: 'suite' }); }
});
test('les réactions ne vont qu\'à la télé, une à la fois', () => {
  const T = table('quiz', 3), avant = JSON.stringify([0, 1, 2].map(T.vue)), r = () => T.vues.tele.reac || [];
  T.dit(1, { t: 'reac', k: 2 }); assert.deepEqual(r().map(x => [x.i, x.k]), [[1, 2]]); assert.equal(JSON.stringify([0, 1, 2].map(T.vue)), avant);
  T.dit(1, { t: 'reac', k: 0 }); assert.equal(r().length, 1, 'trop vite'); T.dit(0, { t: 'reac', k: 4 }); assert.equal(r().length, 2);
  for (const k of [-1, 9, 1.5, 'x', null, 'length']) T.dit(2, { t: 'reac', k }); assert.equal(r().length, 2); T.h.recevoir('inconnu', { t: 'reac', k: 1 }); assert.equal(r().length, 2);
  for (let n = 0; n < 30; n++) { T.t += 710; T.dit(2, { t: 'reac', k: 1 }); } assert.ok(r().length <= 10);
  T.h.diffuser(); assert.ok(r().length, 'gardées dans l\'envoi suivant'); assert.ok(!('reac' in T.vue(1))); assert.ok(!('reac' in T.h.salon), 'rien dans la sauvegarde');
  T.passe(6000); T.h.diffuser(); assert.deepEqual(r(), []);
  T.dit(0, { t: 'salon' }); T.dit(1, { t: 'reac', k: 1 }); assert.deepEqual(r(), []);
});
test('Les Ombres, 5 à 12 joueurs', () => {
  const gagne = {}; let sauves = 0, blancs = 0;
  for (let n = 5; n <= 12; n++) for (let fois = 0; fois < 12; fois++) {
    const T = table('ombres', n), hasard = l => l[Math.floor(Math.random() * l.length)];
    for (let k = 0; T.vue(0).phase === 'jeu'; k++) {
      assert.ok(k < 100); toutDessiner(T, n); if (k % 4 === 1) T.recharger();
      const e = T.h.salon.etat, g = T.vue(0).g, m = g.m, ombres = e.roles.flatMap((r, i) => (r === 'ombre' ? [i] : [])), la = e.roles.map((_, i) => i).filter(i => !e.morts.includes(i)), mort = e.morts[0];
      assert.equal(ombres.length, nbOmbres(n)); assert.ok(ombres.length * 2 < n);
      for (let i = 0; i < n; i++) { const v = T.vue(i).g; assert.equal(v.role, e.roles[i]); assert.equal('allies' in v, v.role === 'ombre'); if (v.role !== 'ombre') assert.ok(!('avis' in v)); if (v.role !== 'oeil') assert.deepEqual(v.vus, {}); }
      if (g.phase === 'role') { for (let i = 0; i < n; i++) T.joue(i, { a: 'pret' }); assert.equal(T.vue(0).g.phase, 'nuit'); continue; }
      if (g.phase === 'nuit') {
        if (mort !== undefined) { T.joue(mort, { a: 'nuit', v: la[0], m }); T.joue(la[0], { a: 'nuit', v: mort, m }); assert.deepEqual(T.vue(0).g.faits, [], 'les absents ne jouent plus'); }
        if (k % 9 === 8) { T.passe(46000); assert.notEqual(T.vue(0).g.phase, 'nuit'); continue; }
        const cible = hasard(la.filter(i => !ombres.includes(i))), oeil = e.roles.indexOf('oeil'), garde = e.roles.indexOf('bouclier'), avant = e.garde;
        if (la.includes(oeil)) { T.joue(oeil, { a: 'nuit', v: oeil, m }); assert.equal(T.vue(oeil).g.choix, null); T.joue(oeil, { a: 'nuit', v: ombres[0] === undefined || !la.includes(ombres[0]) ? la.find(i => i !== oeil) : ombres[0], m }); if (T.vue(oeil).g.phase === 'nuit') { const w = T.vue(oeil).g; assert.equal(w.vus[w.choix], ombres.includes(w.choix)); dessiner(T.vue(oeil)); T.joue(oeil, { a: 'nuit', v: la.find(i => i !== oeil && i !== w.choix), m }); assert.equal(T.vue(oeil).g.choix, w.choix, 'une seule enquête par nuit'); } }
        if (la.includes(garde)) { if (avant !== null) { T.joue(garde, { a: 'nuit', v: avant, m }); assert.equal(T.vue(garde).g.choix, null, 'pas deux fois la même personne'); } T.joue(garde, { a: 'nuit', v: cible !== avant ? cible : la.find(i => i !== avant), m }); }
        for (const i of la.filter(i => e.roles[i] === 'village')) T.joue(i, { a: 'nuit', v: la.find(j => j !== i), m });
        toutDessiner(T, n);
        const o = ombres.filter(i => la.includes(i)); if (o[1] !== undefined) { T.joue(o[0], { a: 'nuit', v: o[1], m }); assert.equal(T.vue(o[0]).g.choix, null, 'pas entre Ombres'); }
        for (const i of o) { T.joue(i, { a: 'nuit', v: cible, m }); }
        const w = T.vue(0).g; assert.notEqual(w.phase, 'nuit'); const sauve = la.includes(garde) && cible !== avant; if (sauve) sauves++;
        assert.equal(e.morts.includes(cible), !sauve); continue;
      }
      if (g.phase === 'jour') {
        if (k % 7 === 5) { T.passe(121000); assert.equal(T.vue(0).g.exclu, null); continue; }
        if (fois % 4 === 3 && k < 4) { la.forEach(i => T.joue(i, { a: 'vote', v: -1, m })); assert.equal(T.vue(0).g.exclu, null); blancs++; continue; }
        const vise = fois % 2 ? hasard(la) : ombres.find(i => la.includes(i));
        T.joue(vise, { a: 'vote', v: vise, m }); assert.equal(T.vue(vise).g.vote, null);
        for (const i of la) T.joue(i, { a: 'vote', v: i === vise ? -1 : vise, m });
        assert.equal(T.vue(0).g.exclu, vise); assert.ok(e.morts.includes(vise)); continue;
      }
      if (g.phase === 'bilan') { gagne[g.gagne] = (gagne[g.gagne] || 0) + 1; e.roles.forEach((r, i) => assert.equal(e.pts[i], (r === 'ombre') === (g.gagne === 'ombre') ? (e.morts.includes(i) ? 3 : 4) : 0)); assert.equal(g.gagne === 'village', ombres.every(i => e.morts.includes(i))); }
      T.joue(1, { a: 'suite' }); assert.equal(T.vue(0).g.phase, g.phase, 'seul l\'hôte continue'); T.joue(0, { a: 'suite' });
    }
  }
  assert.ok(gagne.ombre && gagne.village && sauves && blancs, JSON.stringify([gagne, sauves, blancs]));
});
test('Loups-garous, 5 à 12 joueurs', () => {
  const vu = {}, note = k => { vu[k] = (vu[k] || 0) + 1; }, hasard = l => l[Math.floor(Math.random() * l.length)];
  for (let n = 5; n <= 12; n++) for (let fois = 0; fois < 40; fois++) {
    const T = table('loups', n, { amour: fois % 5 ? 1 : 0 });
    for (let k = 0; T.vue(0).phase === 'jeu'; k++) {
      assert.ok(k < 150); if (fois < 12) toutDessiner(T, n); if (k % 5 === 2) T.recharger();
      const e = T.h.salon.etat, g = T.vue(0).g, m = g.m, tous = e.roles.map((_, i) => i), la = tous.filter(i => !e.morts.includes(i)), loups = tous.filter(i => e.roles[i] === 'loup'), R = r => e.roles.indexOf(r), mort = e.morts[0];
      assert.equal(loups.length, nbLoups(n)); assert.ok(loups.length * 2 < n); assert.equal(e.roles.includes('cupidon'), n > 5 && fois % 5 > 0);
      for (const i of tous) { // personne ne reçoit ce qui ne le regarde pas
        const v = T.vue(i).g, r = e.roles[i]; assert.equal(v.role, r); assert.equal('meute' in v, r === 'loup'); if (r !== 'loup') assert.ok(!('avis' in v)); if (r !== 'voyante') assert.deepEqual(v.vus, {});
        assert.equal('cible' in v, r === 'sorciere' && g.phase === 'potion' && la.includes(i)); assert.equal('amour' in v, !!e.couple?.includes(i)); assert.ok(!('couple' in v) || g.phase === 'bilan');
      }
      if (g.phase === 'role') { for (const i of tous) T.joue(i, { a: 'pret' }); assert.equal(T.vue(0).g.phase, R('cupidon') < 0 ? 'nuit' : 'amour'); continue; }
      if (k % 13 === 12 && g.finA) { note('temps'); T.passe(121000); assert.notEqual(`${T.vue(0).g?.phase}-${T.vue(0).g?.m}`, `${g.phase}-${m}`); continue; }
      if (k % 17 === 16 && g.finA) { note('passer'); T.joue(0, { a: 'passer' }); assert.notEqual(`${T.vue(0).g?.phase}-${T.vue(0).g?.m}`, `${g.phase}-${m}`); continue; }
      if (g.phase === 'amour') {
        const c = R('cupidon'), l = loups[0], a = fois % 3 ? tous.find(i => i !== l && i !== c) : c;
        T.joue(c, { a: 'amour', v: l, m }); T.joue(c, { a: 'amour', v: l, m }); assert.deepEqual(T.vue(c).g.duo, [], 'on peut se raviser'); T.joue(c, { a: 'amour', v: l, m }); T.joue(c, { a: 'amour', v: a, m });
        for (const i of tous) if (i !== c) { T.joue(i, { a: 'amour', v: 0, m }); T.joue(i, { a: 'amour', v: 1, m }); }
        assert.deepEqual(e.couple ?? T.h.salon.etat.couple, [l, a]); assert.equal(T.vue(0).g.phase, 'nuit'); assert.equal(T.vue(l).g.amour, a); continue;
      }
      if (g.phase === 'nuit') {
        if (mort !== undefined) { T.joue(mort, { a: 'nuit', v: la[0], m }); T.joue(la[0], { a: 'nuit', v: mort, m }); assert.deepEqual(T.vue(0).g.faits, []); }
        const meute = loups.filter(i => la.includes(i)), cible = hasard(la.filter(i => !loups.includes(i))), v = R('voyante');
        if (meute[1] !== undefined) { T.joue(meute[0], { a: 'nuit', v: meute[1], m }); assert.equal(T.vue(meute[0]).g.choix, null, 'pas entre loups'); }
        for (const i of la.filter(i => !loups.includes(i))) { const x = hasard(la.filter(j => j !== i)); T.joue(i, { a: 'nuit', v: x, m }); if (i === v) assert.equal(T.vue(v).g.vus[x], e.roles[x]); }
        if (fois < 12) toutDessiner(T, n);
        for (const i of meute) T.joue(i, { a: 'nuit', v: cible, m });
        if (la.includes(R('sorciere'))) { assert.equal(T.vue(0).g.phase, 'potion'); assert.equal(T.vue(R('sorciere')).g.cible, cible); } else assert.notEqual(T.vue(0).g?.phase, 'potion');
        continue;
      }
      if (g.phase === 'potion') {
        const s = R('sorciere'), av = { ...e.potions }, quoi = hasard(['vie', 'mort', 'rien']), v = hasard(la.filter(i => i !== s)), cible = e.cible;
        T.joue(s, { a: 'potion', quoi, v, m }); const ok = quoi === 'rien' || (av[quoi] && (quoi === 'mort' || cible !== null)); assert.equal(T.vue(s).g.choix, ok ? quoi : null);
        if (!ok) T.joue(s, { a: 'potion', quoi: 'rien', v: -1, m }); T.joue(s, { a: 'potion', quoi: 'mort', v, m });
        for (const i of la) if (i !== s) T.joue(i, { a: 'potion', v: s, m });
        assert.notEqual(T.vue(0).g.phase, 'potion'); if (ok && quoi !== 'rien') { note(quoi); assert.equal(e.potions[quoi], false); }
        if (cible !== null) { if (ok && quoi === 'vie') assert.ok(!e.morts.includes(cible)); else assert.ok(e.morts.includes(cible)); }
        if (ok && quoi === 'mort') assert.ok(e.morts.includes(v)); continue;
      }
      if (g.phase === 'tir') {
        const c = R('chasseur'), autre = la[0], v = fois % 4 ? hasard(la) : -1; assert.ok(e.morts.includes(c)); note('tir');
        T.joue(autre, { a: 'tir', v: la.at(-1), m }); assert.equal(T.vue(0).g.phase, 'tir', 'seul le Chasseur tire');
        T.joue(c, { a: 'tir', v, m }); assert.notEqual(T.vue(0).g.phase, 'tir'); if (v >= 0) assert.ok(e.morts.includes(v)); continue;
      }
      if (e.couple && e.morts.length) assert.equal(e.morts.includes(e.couple[0]), e.morts.includes(e.couple[1]), 'les amoureux partent ensemble');
      if (g.phase === 'jour') {
        if (fois % 6 === 5 && k < 6) { la.forEach(i => T.joue(i, { a: 'vote', v: -1, m })); assert.equal(T.vue(0).g.exclu, undefined); assert.deepEqual(T.vue(0).g.partis, []); note('blanc'); continue; }
        const c = e.couple || [], vise = hasard(fois % 2 ? la : la.filter(i => !c.includes(i)).length ? la.filter(i => !c.includes(i)) : la);
        T.joue(vise, { a: 'vote', v: vise, m }); assert.equal(T.vue(vise).g.vote, null);
        for (const i of la) T.joue(i, { a: 'vote', v: i === vise ? -1 : vise, m });
        assert.ok(e.morts.includes(vise)); continue;
      }
      if (g.phase === 'bilan') {
        note(g.gagne); const amants = e.couple && e.roles[e.couple[0]] !== e.roles[e.couple[1]] && loups.includes(e.couple[0]) !== loups.includes(e.couple[1]) ? e.couple : [];
        tous.forEach(i => { const ok = g.gagne === 'amour' ? amants.includes(i) : g.gagne !== 'personne' && !amants.includes(i) && loups.includes(i) === (g.gagne === 'loups'); assert.equal(e.pts[i], ok ? (e.morts.includes(i) ? 3 : 4) : 0); });
        if (g.gagne === 'village') assert.ok(loups.every(i => e.morts.includes(i)));
      }
      T.joue(1, { a: 'suite' }); assert.equal(T.vue(0).g.phase, g.phase); T.joue(0, { a: 'suite' });
    }
  }
  for (const k of ['village', 'loups', 'amour', 'vie', 'mort', 'tir', 'blanc', 'temps', 'passer']) assert.ok(vu[k], k + JSON.stringify(vu));
});
test('À la tienne !, 3 à 12 joueurs', () => {
  for (const l of [JAMAIS, VERITES, PREFERES.map(String)]) assert.equal(new Set(l).size, l.length);
  assert.ok(PREFERES.every(p => p.length === 2) && VERITES.every(q => q.endsWith('?')) && JAMAIS.every(q => q.startsWith('Je n\'ai jamais ')));
  const types = new Set(); let eaux = 0;
  for (let n = 3; n <= 12; n++) for (const cartes of [6, 12, 18]) for (let fois = 0; fois < 3; fois++) {
    const T = table('verres', n, { cartes }), tous = Array.from({ length: n }, (_, i) => i); let faites = 0;
    toutDessiner(T, n); T.joue(0, { a: 'verre', v: 7 }); assert.equal(T.vue(0).g.moi, null);
    tous.forEach(i => T.joue(i, { a: 'verre', v: i ? 1 : 0 }));
    for (let k = 0; T.vue(0).phase === 'jeu'; k++) {
      assert.ok(k < 60); toutDessiner(T, n); if (k % 5 === 2) T.recharger();
      const e = T.h.salon.etat, g = T.vue(0).g, m = g.m;
      if (g.phase === 'verdict' || g.phase === 'bilan') {
        if (g.phase === 'bilan') { assert.equal(faites, cartes); tous.forEach(i => assert.ok(e.pts[i] <= cartes)); }
        T.joue(1, { a: 'suite' }); assert.equal(T.vue(0).g.phase, g.phase); T.joue(0, { a: 'suite' }); continue;
      }
      faites++; types.add(g.type); const bu = [...e.bu], pts = [...e.pts], fin = () => T.vue(0).g, attendu = {};
      if (k % 11 === 10) { T.passe(91000); assert.equal(fin().phase, 'verdict'); assert.deepEqual(fin().boit, {}); continue; }
      if (g.type === 'jamais') { tous.forEach(i => T.joue(i, { a: 'vote', v: i % 2, m })); tous.filter(i => i % 2).forEach(i => { attendu[i] = 1; }); }
      if (g.type === 'camp') { tous.forEach(i => T.joue(i, { a: 'vote', v: fois === 2 || i ? 1 : 0, m })); if (fois !== 2) attendu[0] = 1; }
      if (g.type === 'nous') { T.joue(0, { a: 'vote', v: n, m }); assert.equal(fin().vote, null); tous.forEach(i => T.joue(i, { a: 'vote', v: 1, m })); attendu[1] = 1; }
      if (g.type === 'vite') { tous.slice(0, -1).forEach(i => { T.joue(i, { a: 'vote', v: 0, m }); T.joue(0, { a: 'vote', v: 0, m }); }); attendu[n - 1] = 1; }
      if (g.type === 'donne') { const q = g.qui, c = (q + 1) % n; T.joue(c, { a: 'vote', v: q, m }); T.joue(q, { a: 'vote', v: q, m }); assert.equal(fin().phase, 'vote'); T.joue(q, { a: 'vote', v: c, m }); attendu[c] = 2; }
      if (g.type === 'verite') { T.joue(g.qui, { a: 'vote', v: fois % 2, m }); if (fois % 2) attendu[g.qui] = 1; }
      assert.equal(fin().phase, 'verdict'); assert.deepEqual(fin().boit, attendu, g.type);
      tous.forEach(i => { const b = attendu[i] || 0, s = Math.floor((bu[i] + b) / PAUSE_EAU) > Math.floor(bu[i] / PAUSE_EAU); assert.equal(e.bu[i], bu[i] + b); assert.equal(e.pts[i], pts[i] + (b ? 0 : 1)); assert.equal(T.vue(i).g.eau, i > 0 && s); if (i && s) eaux++; });
      assert.equal(T.vues.tele.g.eau, T.vues.tele.g.eau && false, 'la télé ne dit pas qui a un verre alcoolisé');
    }
  }
  assert.equal(types.size, 6); assert.ok(eaux);
});
test('Dessin baladeur, 3 à 12 joueurs', () => {
  const d = '1' + point(5, 5) + point(50, 60);
  for (let n = 3; n <= 12; n++) for (const pages of [3, 5]) {
    const vus = Array.from({ length: n }, () => new Set()), T = boucle('fil', n, (T, v, e) => {
      const m = v.m; if (v.phase === 'verdict') return T.joue(0, { a: 'suite' });
      if (v.phase === 'album') {
        const N = v.album.length; assert.equal(N, n < 5 ? 3 : pages); assert.equal(new Set(v.album.map(z => z.p)).size, N, 'une page par personne'); assert.ok(JSON.stringify(T.vue(0)).length < 28000, 'l\'envoi reste assez petit');
        v.album.forEach((z, k) => { assert.equal('d' in z, k % 2 === 1); vus[z.p].add(v.c); });
        if (v.c === 2) return T.joue(0, { a: 'passer' });
        const a = v.album[0].p, b = v.album[1].p; T.joue(a, { a: 'aime', k: 0, m }); assert.equal(T.vue(a).g.vote, null, 'pas pour soi');
        for (let i = 0; i < n; i++) T.joue(i, { a: 'aime', k: i === b ? 0 : 1, m });
        const g = T.vue(0).g; assert.equal(g.phase, 'verdict'); assert.equal(g.gain[b], n - 1); assert.equal(g.gain[a], 1); return;
      }
      if (v.phase === 'ecrire') {
        assert.equal(v.recu === null, v.k === 1); if (v.recu) assert.ok('d' in v.recu && !('t' in v.recu));
        if (v.k === 3 && n % 2) { T.passe(61000); return; }
        T.joue(0, { a: 'ecrire', texte: ' ?! ', m }); assert.equal(T.vue(0).g.rendu, null);
        for (let i = 0; i < n; i++) T.joue(i, i === 1 && v.k === 1 ? { a: 'idee', m } : { a: 'ecrire', texte: `Zzz <b>${'abcdefghijkl'[i]}</b>`, m });
      } else {
        assert.ok(v.recu.t && !('d' in v.recu)); assert.equal(v.max, MAX_FIL);
        T.joue(0, { a: 'fini', m }); assert.equal(T.vue(0).g.rendu, null, 'une page blanche ne se rend pas');
        for (let i = 0; i < n; i++) {
          T.joue(i, { a: 'trait', k: 0, d: '1"/><b>', m }); T.joue(i, { a: 'trait', k: 0, d, m: m - 1 }); assert.equal(e.traits[i].length, 0);
          T.joue(i, { a: 'trait', k: 0, d, m }); T.joue(i, { a: 'trait', k: 0, d: point(70, 80), m }); T.joue(i, { a: 'trait', k: 1, d, m }); T.joue(i, { a: 'retirer', m }); assert.deepEqual(e.traits[i], [d + point(70, 80)]);
          if (!i) for (let k = 0; k < 20; k++) T.joue(0, { a: 'trait', k: 0, d: point(1, 1).repeat(170), m }); assert.ok(e.traits[i].join('').length <= MAX_FIL);
        }
        if (v.k === 4) return T.passe(91000);
        for (let i = 0; i < n; i++) T.joue(i, { a: 'fini', m });
      }
      assert.ok(T.vue(0).g.m > m, 'le carnet tourne');
    }, { pages });
    assert.equal(T.vue(0).phase, 'fin'); assert.ok(vus.every(s => s.size === (n < 5 ? 3 : pages)), 'chacun travaille sur des carnets différents');
  }
});
test('Dés menteurs, 2 à 8 joueurs', () => {
  assert.equal(compte([[1, 3], [3, 5]], 3), 3); assert.ok(monte(null, 1, 2, 4)); assert.ok(!monte(null, 1, 1, 4)); assert.ok(monte({ n: 2, f: 5 }, 2, 6, 4)); assert.ok(!monte({ n: 2, f: 5 }, 2, 5, 4)); assert.ok(monte({ n: 2, f: 5 }, 3, 2, 4)); assert.ok(!monte({ n: 2, f: 5 }, 5, 2, 4)); assert.equal(petite({ n: 4, f: 6 }, 4), null);
  let vraies = 0, fausses = 0;
  for (let n = 2; n <= 8; n++) for (const des of [2, 3, 5]) {
    const T = table('des', n, { des });
    for (let k = 0; T.vue(0).phase === 'jeu'; k++) {
      assert.ok(k < 2000); if (k % 3 === 0) toutDessiner(T, n); if (k % 11 === 2) T.recharger();
      const e = T.h.salon.etat, g = T.vue(0).g, p = g.tour, m = g.t;
      if (g.phase === 'verdict') { assert.equal(e.nb.reduce((a, b) => a + b, 0), g.des.flat().length - 1); g.res.vrai >= g.mise.n ? vraies++ : fausses++; assert.equal(g.res.perd, g.res.vrai >= g.mise.n ? g.res.doute : g.mise.p); T.joue(0, { a: 'suite' }); continue; }
      assert.ok(e.nb[p], 'la personne dont c\'est le tour a des dés');
      for (let i = 0; i < n; i++) { const v = T.vue(i).g; assert.deepEqual(v.mes, e.des[i]); assert.equal(v.mes.length, e.nb[i]); assert.ok(!('des' in v)); assert.equal('sel' in v, i === p); }
      T.joue((p + 1) % n, { a: 'mise', n: 1, f: 6, m }); T.joue(p, { a: 'mise', n: g.max + 1, f: 2, m }); T.joue(p, { a: 'mise', n: 1, f: 1, m }); assert.equal(T.vue(0).g.t, m, 'annonces refusées');
      if (!g.mise) { T.joue(p, { a: 'doute', m }); assert.equal(T.vue(0).g.phase, 'mise', 'rien à mettre en doute'); }
      const s = petite(g.mise, g.max); assert.deepEqual(T.vue(p).g.sel, s);
      if (k % 13 === 7) { T.passe(46000); assert.ok(T.vue(0).g.t !== m || T.vue(0).g.phase === 'verdict'); continue; }
      if (g.mise && (!s || Math.random() < .3)) { T.joue(p, { a: 'doute', m }); assert.equal(T.vue(0).g.phase, 'verdict'); continue; }
      const f = Math.min(6, s.f + 1); T.joue(p, { a: 'viser', n: s.n, f, m }); assert.deepEqual(T.vue(p).g.sel, { n: s.n, f }); dessiner(T.vue(p));
      T.joue(p, { a: 'mise', n: s.n, f, m }); T.joue(p, { a: 'mise', n: s.n + 1, f, m }); assert.deepEqual(T.vue(0).g.mise, { p, n: s.n, f });
    }
    const pts = T.vue(0).fin.pts; assert.deepEqual([...pts].sort((a, b) => b - a).slice(0, 3), n === 2 ? [3, 0] : n === 3 ? [3, 2, 0] : [3, 2, 1]);
  }
  assert.ok(vraies && fausses);
});
test('tri : chaque jeu dit à combien il se joue', () => {
  for (const [k, j] of Object.entries(JEUX)) for (let n = 1; n <= 12; n++) {
    const [a, b] = j.joueurs.match(/\d+/g).map(Number); assert.equal(assez(k, n), n >= a && n <= b, `${k} à ${n}`);
  }
});
test('soirée : les types, les points et les réglages courts', () => {
  assert.deepEqual(TYPES.flatMap(t => t[1]).sort(), Object.keys(JEUX).sort());
  for (const [k, r] of Object.entries(COURT)) for (const [c, v] of Object.entries(r)) assert.ok(JEUX[k].reglages[c].choix.some(x => x[0] === v), `${k} ${c}`);
  assert.deepEqual(Object.keys(COURT).sort(), Object.keys(JEUX).sort());
  assert.deepEqual(bareme([10, 40, 10, 0, 3]), [3, 5, 3, 1, 1]); assert.deepEqual(bareme([0, 0]), [1, 1]); assert.deepEqual(bareme([4, 4]), [5, 5]); assert.deepEqual(bareme([4, 4], true), [1, 1]);
});
const soiree = (n, m) => { const T = table('intrus', n); T.dit(0, { t: 'salon' }); T.dit(0, { t: 'soiree', on: true, sans: [], nb: 5, ...m }); return T; };
test('soirée : les jeux s\'enchaînent seuls, sans ceux qu\'on a écartés', () => {
  for (let n = 2; n <= 12; n++) for (const nb of [3, 5, 8, 0]) {
    const T = soiree(n, { nb, sans: ['echecs', ...TYPES[1][1]] }), prevu = T.vue(0).soiree.total, vus = [];
    const possibles_ = candidats(T.h.salon.soiree, n); assert.equal(prevu, nb ? Math.min(nb, possibles_.length) : possibles_.length);
    T.dit(1, { t: 'lancer' }); T.dit(1, { t: 'soiree', nb: 3 }); assert.equal(T.vue(0).phase, 'salon', 'seul l\'hôte décide');
    T.dit(0, { t: 'lancer' });
    for (let k = 0; !T.vue(0).soiree.fini; k++) {
      assert.ok(k < 60); if (k % 4 === 1) T.recharger();
      const v = T.vue(0); assert.equal(v.soiree.total, prevu); assert.ok(!('g' in T.vues.tele) || T.vues.tele.phase === 'jeu');
      if (v.phase === 'annonce') {
        assert.equal(v.soiree.k, vus.length + 1); assert.ok(assez(v.jeu, n) && !T.h.salon.soiree.sans.includes(v.jeu) && !vus.includes(v.jeu)); vus.push(v.jeu);
        T.dit(0, { t: 'choisir', jeu: 'nez' }); T.dit(0, { t: 'soiree', on: false }); T.dit(0, { t: 'lancer' }); assert.equal(T.vue(0).phase, 'annonce', 'rien ne casse la soirée en route');
        if (k % 2) T.dit(0, { t: 'suivant' }); else T.passe(25001);
        assert.equal(T.vue(0).phase, 'jeu'); toutDessiner(T, n);
        for (const [c, x] of Object.entries(COURT[v.jeu])) assert.equal(T.vue(0).reglages[c], x);
      } else if (v.phase === 'jeu') {
        const av = v.joueurs.map(j => j.score); terminerSur(T, Array.from({ length: n }, (_, i) => i * 7));
        const w = T.vue(0); assert.equal(w.phase, 'fin'); assert.equal(w.joueurs[n - 1].score, av[n - 1] + 5); assert.equal(w.joueurs[0].score, av[0] + ([5, 3, 2][n - 1] ?? 1)); assert.equal(w.soiree.dernier, vus.length === prevu);
      } else { if (k % 2) T.dit(0, { t: 'suivant' }); else T.passe(15001); assert.notEqual(T.vue(0).soiree.finA, v.soiree.finA); }
    }
    const f = T.vue(0); assert.equal(f.phase, 'fin'); assert.equal(vus.length, prevu); assert.equal(f.joueurs[n - 1].score, 5 * prevu); assert.equal(f.fin.titre.v[0].brut, 'J' + (n - 1));
    T.passe(60000); assert.ok(T.vue(0).soiree.fini, 'on reste sur le classement final');
    T.dit(0, { t: 'lancer' }); assert.equal(T.vue(0).phase, 'annonce'); assert.ok(T.vue(0).joueurs.every(j => j.score === 0));
    T.dit(0, { t: 'salon' }); assert.equal(T.vue(0).phase, 'salon'); assert.equal(T.vue(0).soiree.en, false);
    T.dit(0, { t: 'choisir', jeu: 'nez' }); assert.equal(T.vue(0).soiree, undefined);
  }
});
function terminerSur(T, pts) { // on pose la fin du jeu, puis le battement suivant la constate
  const S = T.h.salon, J = JEUX[S.jeu], tic = J.tic; Object.assign(S.etat, { fin: { titre: 'Les cartes ont parlé !' }, pts });
  J.tic = () => true; T.h.battre(); if (tic) J.tic = tic; else delete J.tic;
}
test('soirée : pause, jeu sauté, départs et retours', () => {
  const T = soiree(5, { nb: 3 }); T.dit(0, { t: 'lancer' });
  T.dit(0, { t: 'pause' }); assert.equal(T.vue(0).soiree.finA, null); T.passe(39000); T.passe(39000); assert.equal(T.vue(0).phase, 'annonce', 'en pause, rien ne part');
  T.dit(0, { t: 'pause' }); assert.ok(T.vue(0).soiree.finA > T.t);
  const a = T.vue(0).jeu; T.dit(0, { t: 'sauter' }); assert.notEqual(T.vue(0).jeu, a); assert.equal(T.vue(0).soiree.k, 1, 'un jeu sauté ne compte pas');
  T.dit(0, { t: 'suivant' }); const b = T.vue(0).jeu; T.dit(0, { t: 'sauter' }); assert.equal(T.vue(0).phase, 'annonce'); assert.ok(![a, b].includes(T.vue(0).jeu)); assert.equal(T.vue(0).soiree.k, 1);
  T.dit(0, { t: 'suivant' }); terminerSur(T, [0, 1, 2, 3, 9]); assert.equal(T.vue(4).joueurs[4].score, 5);
  T.dit(4, { t: 'partir' }); assert.equal(T.vue(0).joueurs.length, 4); T.h.recevoir('autre', { t: 'entrer', nom: 'j4' });
  assert.equal(T.vue(0).joueurs[4].score, 5, 'de retour, on retrouve ses points');
  // Il ne reste que deux joueurs : les jeux annoncés s'adaptent.
  T.dit(0, { t: 'suivant' }); for (const i of [2, 3]) T.dit(i, { t: 'partir' }); T.h.recevoir('autre', { t: 'partir' }); T.dit(0, { t: 'suivant' });
  assert.ok(assez(T.vue(0).jeu, 2)); assert.equal(T.vue(0).joueurs.length, 2);
  // Relais en pleine annonce : le compte à rebours reprend.
  const U = soiree(4, { nb: 3 }); U.h.salon.cle = 'x'; U.dit(0, { t: 'lancer' }); const c = JSON.parse(JSON.stringify(sauvegarde(U.h.salon, U.t))), R2 = reprendre(c, 'id2', U.t + 60000);
  assert.equal(R2.phase, 'annonce'); assert.equal(R2.finA, c.salon.finA + 60000); assert.equal(R2.soiree.en, true); assert.equal(delaiRelais(U.vue(1)), 45000);
  // Seul, ou sans aucun jeu choisi, on ne peut pas lancer.
  const V = soiree(3, { sans: Object.keys(JEUX) }); V.dit(0, { t: 'lancer' }); assert.equal(V.vue(0).phase, 'salon'); assert.equal(V.vue(0).soiree.total, 0);
  V.dit(0, { t: 'soiree', sans: 'x', nb: 99, court: 1 }); assert.equal(V.vue(0).soiree.nb, 5); assert.deepEqual(neuve().sans, ['echecs', 'verres']);
});
test('renommer : les noms de l\'hôte vont chez tous, et rien d\'autre ne passe', () => {
  const T = table('mine', 4);
  const envoi = (i, noms) => T.h.recevoir(T.h.salon.joueurs[i].id, { t: 'noms', noms });
  envoi(1, { mine: 'Pirate' }); assert.deepEqual(T.vue(0).noms, {}, 'seul l\'hôte renomme');
  envoi(0, { mine: '  Les   <b>Taupes</b> ', nez: '', intrus: 12, faux: 'x', echecs: 'E'.repeat(60) });
  for (let i = 0; i < 4; i++) assert.deepEqual(T.vue(i).noms, { mine: 'Les <b>Taupes</b>', echecs: 'E'.repeat(LONG) });
  assert.equal(nomJeu('mine', T.vue(1).noms), 'Les &lt;b&gt;Taupes&lt;/b&gt;');
  T.recharger(); assert.equal(T.vue(2).noms.mine, 'Les <b>Taupes</b>', 'gardé après une coupure');
  envoi(0, null); assert.deepEqual(T.vue(3).noms, {});
});
test('relais : la partie continue chez un autre joueur, dans chaque jeu', () => {
  for (const jeu of Object.keys(JEUX)) {
    const n = Math.min(5, JEUX[jeu].max), T = table(jeu, n, jeu === 'echecs' ? { temps: 10 } : {});
    T.h.salon.cle = 'secret'; T.h.diffuser();
    assert.equal(T.vues.tele.cle, undefined); assert.equal(T.vue(1).cle, 'secret');
    assert.ok(delaiRelais(T.vue(1)) < delaiRelais(T.vue(2)), 'chacun son tour');
    for (let k = 0; k < 6; k++) T.joue(0, { a: k % 2 ? 'suite' : 'passer' });
    if (T.vue(0).phase !== 'jeu') T.dit(0, { t: 'lancer' });
    const copie = JSON.parse(JSON.stringify(sauvegarde(T.h.salon, T.t))), avant = Array.from({ length: n }, (_, i) => T.vue(i));
    assert.ok(!('vus' in copie.salon));
    T.t += 70000;
    const nouveau = 2 % n, S = reprendre(copie, 'id' + nouveau, T.t); S.vus = {};
    T.h = creerHote(S, () => T.t, v => Object.assign(T.vues, JSON.parse(JSON.stringify(v)))); T.h.diffuser();
    for (let i = 0; i < n; i++) {
      const a = avant[i], b = T.vue(i);
      assert.equal(b.hote, i === nouveau); assert.equal(b.p, a.p, jeu); assert.equal(b.phase, a.phase); assert.equal(b.joueurs[b.moi].nom, 'J' + i);
      if (a.g?.finA) assert.equal(b.g.finA - a.g.finA, 70000, 'le chrono reprend où il en était');
      assert.deepEqual(b.places.map(k => b.joueurs[k].nom), a.places.map(k => a.joueurs[k].nom));
      dessiner(b);
    }
    assert.equal(T.vue(nouveau).joueurs.find(j => j.nom === 'J0').la, false);
    T.h.battre(); verifierTele(T);
    T.dit(0, { t: 'entrer', nom: 'J0' }); assert.equal(T.vue(0).hote, false); assert.equal(T.vue(0).p, avant[0].p);
    T.dit(nouveau, { t: 'salon' }); assert.equal(T.vue(0).phase, 'salon'); T.dit(0, { t: 'lancer' }); assert.equal(T.vue(0).phase, 'salon');
    assert.equal(reprendre(copie, 'inconnu', T.t), null); assert.equal(reprendre(copie, 'id0', T.t), null);
  }
  const gros = creerSalon('TEST', 'gribouille'); gros.phase = 'jeu'; gros.etat = { traits: ['x'.repeat(40000)] };
  assert.equal(sauvegarde(gros, 1).salon.phase, 'salon');
});
test('phrases : chaque jeu a la sienne', () => assert.deepEqual(Object.keys(ACCROCHES).sort(), Object.keys(JEUX).sort()));
test('langues : chacun peut répondre dans la sienne', { skip: LANGUE !== 'fr' }, () => {
  assert.deepEqual(Object.keys(LANGUES), ['fr', 'en', 'es', 'it', 'de', 'pt']);
  const T = table('gribouille', 3), q = T.vue(0).g.qui; T.joue(q, { a: 'mot', k: 0 });
  const mot = T.h.salon.etat.mot, a = (q + 1) % 3, b = (q + 2) % 3, m = 1;
  T.joue(a, { a: 'essai', texte: toutes(mot)[1] ?? mot, m }); T.joue(b, { a: 'essai', texte: toutes(mot).at(-1), m });
  assert.equal(T.vue(0).g.phase, 'verdict'); assert.equal(toutes('Chat').length, 6 - 1); // chat, cat, gato (es et pt), gatto, Katze
  T.dit(0, { t: 'langue', v: 'de' }); assert.equal(T.vue(1).langue, 'de'); T.dit(1, { t: 'langue', v: 'es' }); assert.equal(T.vue(1).langue, 'de');
});
test('aperçus : chaque jeu montre au moins deux instants, sans erreur', () => {
  assert.deepEqual(Object.keys(SCRIPTS).sort(), Object.keys(JEUX).sort());
  for (const k in JEUX) for (let z = 0; z < 12; z++) {
    const l = fabriquer(k, () => 1e12);
    assert.ok(l.length >= 2, `${k} : ${l.length}`);
    for (const { tele, tel } of l) { assert.equal(tele.p, -1); assert.ok(tel.p >= 0, k); verifierGuide(tele); verifierGuide(tel); dessiner(tel); }
  }
});
test('langues : aucun texte oublié', () => {
  // Les prénoms inventés des aperçus, et ce que ces joueurs « tapent » (déjà traduit).
  const inventes = new Set(['Léa', 'Max', 'Zoé', 'Tom', 'Ana', 'Hugo', ...['Une chaussette', 'Un parapluie', 'Trois pigeons', 'Du fromage'].flatMap(toutes)]);
  for (const m of inventes) { oublis.delete(m); manques.delete(m); }
  if (LANGUE === 'xx') { 
    // Restent en clair : ce que les joueurs tapent, les coups d'échecs et la définition du mot secret, dans la langue de l'hôte.
    const tape = /^(xyz.*|Zyx|[Zz]zz|Zzz .*|Bip|Zip|Tok|Pix|O [a-hRDTFCx]{1,3}|CAT|Soupe|Dessin|Fraises|Cerise|La .arbre|.mot[a-z]{4}|[RDTFC]? ?[a-hRDTFC]?x?[a-h]{1,2}|[RDTFC][a-hx]{1,3}|[RDTFC] [RDTFC]x?)$/, def = NOMS_CRYPTE.join(' ').replace(/['’]/g, ' ');
    assert.deepEqual([...oublis].filter(m => !tape.test(m) && !def.includes(m.replace(/['’]/g, ' '))), []);
  }
  else assert.deepEqual([...manques].filter(m => /\p{L}{2}/u.test(m) && !/^(Mensonge \d+|Pareil|Zut)$/.test(m)), []);
});

test('plusieurs langues : chacun joue dans la sienne', async () => {
  await chargerTout();
  const T = table('idee', 3); T.dit(0, { t: 'salon' });
  T.dit(0, { t: 'parle', l: 'fr' }); T.dit(1, { t: 'parle', l: 'es' }); T.dit(2, { t: 'parle', l: 'nimporte' });
  assert.deepEqual(T.vue(0).joueurs.map(j => j.l), ['fr', 'es', '']);
  T.h.recevoir('tele', { t: 'parle', l: 'en' }); assert.equal(T.vue(1).lt, 'en');
  T.recharger(); T.h.diffuser(); assert.equal(T.vue(1).joueurs[1].l, 'es');
  T.dit(0, { t: 'langue', v: 'fr' }); T.dit(0, { t: 'lancer' });
  // La même idée, écrite en deux langues, rapporte des points.
  T.joue(0, { a: 'mot', m: 1, texte: 'une pomme' }); T.joue(1, { a: 'mot', m: 1, texte: 'Manzana' }); T.joue(2, { a: 'mot', m: 1, texte: 'poire' });
  assert.deepEqual(T.vue(0).g.gain, [1, 1, 0]);
  assert.equal(motDe('manzana', 'es'), langueActuelle() === 'es' ? 'manzana' : `manzana <i class="trad" lang="${langueActuelle()}">(${tr('Pomme')})</i>`); assert.equal(motDe('manzana', langueActuelle()), 'manzana'); assert.equal(motDe('<b>', 'es'), '&lt;b&gt;');
  // Au Baratin, on choisit un mensonge que chacun lira dans sa langue.
  T.dit(0, { t: 'salon' }); T.dit(0, { t: 'choisir', jeu: 'baratin' }); T.dit(0, { t: 'lancer' });
  for (let i = 0; i < 3; i++) { const g = T.vue(i).g; assert.equal(g.offres.length, 5); dessiner(T.vue(i)); assert.ok(!g.offres.includes(T.h.salon.etat.r)); }
  assert.equal(new Set([0, 1, 2].flatMap(i => T.vue(i).g.offres)).size, 15); assert.equal(T.vues.tele.g.offres.length, 0);
  T.joue(1, { a: 'mentir', texte: 'Una mentira' }); assert.equal(T.vue(1).g.moi, null);
  for (let i = 0; i < 3; i++) T.joue(i, { a: 'mentir', k: i, m: 1 });
  assert.equal(T.vue(0).g.phase, 'voter'); assert.equal(T.vue(0).g.choix.length, 4);
  for (const c of T.vue(0).g.choix) assert.ok(BARATINS.some(b => b[1] === c.t));
  // Tout le monde dans la même langue : on écrit, comme avant.
  T.dit(1, { t: 'parle', l: 'fr' }); T.dit(0, { t: 'salon' }); T.dit(0, { t: 'lancer' }); assert.equal(T.vue(0).g.offres, undefined);
});

test('bilan : un titre différent pour chacun, et jamais les fiches des joueurs', () => {
  for (let n = 2; n <= 12; n++) for (let f = 0; f < 30; f++) {
    const js = Array.from({ length: n }, () => ({}));
    for (const k of Object.keys(JEUX)) { const pts = js.map(() => Math.floor(Math.random() * 6)); js.forEach((j, p) => { j.st = noter(j.st, k, pts, p, k === 'crypte'); }); }
    const l = titres(js);
    assert.equal(new Set(l).size, n); assert.ok(l.every(t => TITRES_BILAN.includes(t) && tr(t)));
  }
  assert.equal(new Set(titres(Array.from({ length: 12 }, () => ({})))).size, 12); // personne n'a encore joué
});
test('bilan : demandé après deux jeux, il suit les départs et laisse rejouer', () => {
  const T = table('quiz', 4), S = T.h.salon;
  T.dit(0, { t: 'bilan' }); assert.equal(S.phase, 'jeu');
  terminerSur(T, [3, 1, 0, 0]); T.dit(0, { t: 'bilan' }); assert.equal(T.vue(0).fin.bilan, undefined); // un seul jeu : rien à raconter
  T.dit(0, { t: 'lancer' }); terminerSur(T, [3, 1, 0, 0]);
  T.dit(1, { t: 'bilan' }); assert.equal(T.vue(0).fin.bilan, undefined); // réservé à l'hôte
  T.dit(0, { t: 'bilan' });
  const v = T.vue(1);
  assert.equal(v.fin.bilan.length, 4); assert.equal(v.fin.bilan[0], 'Le cerveau de la bande'); assert.ok(!v.soiree); assert.ok(!JSON.stringify(v.joueurs).includes('"st"'));
  T.dit(1, { t: 'partir' }); assert.equal(T.vue(0).fin.bilan.length, 3); assert.equal(T.vue(0).fin.bilan[0], 'Le cerveau de la bande');
  T.dit(0, { t: 'lancer' }); assert.equal(S.phase, 'jeu');
});
test('la télé où l\'on jouait devient l\'écran : la partie passe à un téléphone', () => {
  const T = table('intrus', 4); T.dit(0, { t: 'salon' });
  T.h.salon.joueurs[2].score = 7;
  const { id, vue } = T.h.passer(), S = JSON.parse(JSON.stringify(vue.prendre.salon));
  assert.equal(id, 'id1'); assert.equal(S.joueurs[0].id, 'id1'); assert.deepEqual(S.joueurs.map(j => j.id), ['id1', 'id2', 'id3']); assert.equal(S.joueurs[1].score, 7);
  assert.equal(S.phase, 'salon'); assert.equal(S.etat, null); assert.equal(S.parti, undefined);
  const vues = {}, h = creerHote(S, () => T.t, v => Object.assign(vues, JSON.parse(JSON.stringify(v))));
  h.recevoir('tv', { t: 'ecran' }); assert.ok(vues.id1.hote && vues.id1.tele && !vues.tv.hote);
  h.recevoir('id1', { t: 'lancer' }); assert.equal(vues.tv.phase, 'jeu'); assert.equal(vues.tv.g.mot, null);
  const seul = table('quiz', 2); seul.dit(0, { t: 'salon' }); seul.t += 60000; assert.equal(seul.h.passer(), null);
});
test('voix : l\'hôte ou la télé la coupe', () => {
  const T = table('quiz', 2);
  assert.equal(T.vue(0).voix, true); T.dit(1, { t: 'voix', v: false }); assert.equal(T.vue(0).voix, true);
  T.h.recevoir('tv', { t: 'ecran' }); T.h.recevoir('tv', { t: 'voix', v: false }); assert.equal(T.vue(0).voix, false);
  T.dit(0, { t: 'voix', v: true }); assert.equal(T.vue(0).voix, true);
  const lu = () => { const { voix, voixPeu, debit } = T.vues.tv; return [voix, voixPeu, debit]; };
  assert.deepEqual(lu(), [true, false, 0]); T.dit(0, { t: 'voix', v: true, peu: true }); T.dit(0, { t: 'voix', debit: 1 }); assert.deepEqual(lu(), [true, true, 1]);
  T.h.recevoir('tv', { t: 'voix', v: false }); T.h.recevoir('tv', { t: 'voix', v: true }); assert.deepEqual(lu(), [true, true, 1], 'couper puis remettre garde le réglage'); T.dit(0, { t: 'voix', debit: 9 }); T.dit(1, { t: 'voix', debit: -1 }); assert.equal(lu()[2], 1);
});

test('palmarès : chaque partie compte une fois, et les soirées restent', () => {
  const T = table('quiz', 3, { questions: 6 }); let p = null;
  const lire = i => { const r = retenir(p, JSON.parse(JSON.stringify(T.vue(i))), T.t); if (r) p = r; return !!r; };
  assert.ok(vide(propre(null)) && vide(propre('x')) && vide(propre({ s: [{}], j: 'a' })));
  const partie = () => { for (let k = 0; T.vue(0).phase === 'jeu' && k < 90; k++) { const e = T.h.salon.etat; if (e.phase === 'jouer') [1, 0, 2].forEach(q => T.joue(q, { a: 'rep', m: e.m, k: q === 1 ? e.bon : (e.bon + 1) % 4 })); else T.joue(0, { a: 'suite' }); lire(1); } };
  partie(); assert.deepEqual([p.j, p.g], [1, 1]); assert.equal(lire(1), false, 'le même écran reçu deux fois');
  T.dit(0, { t: 'lancer' }); partie(); assert.deepEqual([p.j, p.g], [2, 2]);
  T.dit(0, { t: 'bilan' }); assert.ok(lire(1)); assert.equal(lire(1), false); assert.equal(p.s.length, 1); assert.deepEqual([p.j, p.g], [2, 2]);
  assert.equal(p.s[0].l.length, 3); assert.ok(enTete(p.s[0])); assert.equal(titresGagnes(p)[0][1], 1); assert.ok(TITRES_BILAN.includes(titresGagnes(p)[0][0]));
  T.dit(2, { t: 'partir' }); lire(1); assert.equal(p.s[0].l.length, 3, 'qui s\'en va reste sur la photo');
  // On rejoue puis on revoit le bilan : la même soirée est mise à jour. Une nouvelle soirée s'ajoute.
  const neuf = propre(p); T.recharger(); T.dit(0, { t: 'lancer' }); partie(); T.dit(0, { t: 'bilan' }); lire(1); assert.equal(p.s.length, 1); assert.equal(p.s[0].n, 3); assert.equal(p.s[0].l.length, 2); assert.equal(p.s[0].t, neuf.s[0].t);
  T.t += 5000; p = retenir(p, { ...T.vue(1), soir: T.t, parties: 3 }, T.t); assert.equal(p.s.length, 2); assert.equal(p.s[0].t, T.t);
  let perdant = null; perdant = retenir(perdant, { phase: 'fin', code: 'A', soir: 1, manche: 1, p: 0, fin: { pts: [1, 1] } }, 1); assert.deepEqual([perdant.j, perdant.g], [1, 0], 'à égalité pour tous, personne ne gagne');
  assert.equal(retenir(null, { phase: 'fin', code: 'A', manche: 1, p: -1, fin: { pts: [1, 2] } }, 1), null, 'on regardait seulement');
  const r = ms => retenir(p, { phase: 'jeu', jeu: 'reflexe', code: 'A', p: 0, g: { phase: 'verdict', temps: { 0: ms } } }, 1);
  p = r(400); assert.equal(p.r, 400); assert.equal(r(500), null); assert.equal(r(-1), null); assert.equal(r(undefined), null); assert.equal(r(312).r, 312);
  let plein = null; for (let k = 0; k < 40; k++) plein = retenir(plein, { phase: 'fin', code: 'A', soir: k, parties: 2, moi: 0, joueurs: [{ nom: 'a', c: '#fff', score: 1 }], fin: { titre: 'x', bilan: ['y'] } }, k); assert.equal(plein.s.length, 30); assert.equal(plein.s[0].t, 39);
});

// Le téléphone de l'hôte fait tourner la partie : il reçoit les actions, calcule,
// et envoie à chaque joueur SA vue (personne ne reçoit les secrets des autres).
import { COULEURS } from './couleurs.js';
import { LANGUES } from './langue.js';
import { tirer } from './memoire.js';
import { AMBIANCES } from './musique.js';
import { JEUX, minimum } from './jeux/index.js';
import { trier } from './noms.js';

export const MAX = 12;
const ABSENT = 40000;

export function creerSalon(code, jeu) {
  return { code, jeu, reglages: defauts(jeu), phase: 'salon', joueurs: [], ecrans: [], places: [], etat: null, fin: null, n: 0 };
}
const defauts = jeu => Object.fromEntries(Object.entries(JEUX[jeu].reglages || {}).map(([k, r]) => [k, r.defaut]));

export function creerHote(salon, maintenant, publier) {
  const S = salon;
  S.reglages = { ...defauts(S.jeu), ...S.reglages }; // un salon ouvert avant une mise à jour
  S.ecrans ||= []; // télés : elles reçoivent la vue d'un spectateur, sans aucun secret
  S.vus ||= {}; // questions déjà passées, jeu par jeu
  const vues = {}; // dernier passage de chaque joueur
  for (const id of S.ecrans) vues[id] = maintenant();
  const J = () => JEUX[S.jeu];
  const ctx = () => ({ n: S.places.length, now: maintenant(), reglages: S.reglages, noms: S.places.map(i => S.joueurs[i].nom), tirer: (nom, liste, k) => tirer(S.vus, nom, liste, k) });
  const actif = j => maintenant() - (vues[j.id] ?? 0) < ABSENT;

  function vue(i) {
    const v = {
      code: S.code, phase: S.phase, jeu: S.jeu, reglages: S.reglages, moi: i, hote: i === 0, musique: S.musique || 'aucune', bruits: S.bruits !== false, langue: S.langue || 'fr', noms: S.noms || {}, tele: S.ecrans.some(id => maintenant() - (vues[id] ?? 0) < ABSENT),
      joueurs: S.joueurs.map(p => ({ nom: p.nom, c: p.couleur, score: p.score, la: actif(p) })),
    };
    if (i > 0) v.cle = S.cle; // pour prendre le relais si l'hôte disparaît (jamais pour la télé)
    if (S.phase !== 'salon') {
      v.places = S.places;
      v.p = i < 0 ? -1 : S.places.indexOf(i);
      v.manche = S.n;
    }
    if (S.phase === 'jeu') v.g = J().vue(S.etat, v.p, ctx());
    if (S.phase === 'fin') v.fin = S.fin;
    return v;
  }
  const diffuser = () => {
    const t = maintenant(), envois = Object.fromEntries(S.joueurs.map((j, i) => [j.id, { ...vue(i), t }]));
    for (const id of S.ecrans) envois[id] = { ...vue(-1), t };
    publier(envois);
  };

  function verifierFin() {
    if (S.phase !== 'jeu' || !S.etat.fin) return;
    const pts = S.etat.pts || S.places.map(() => 0);
    S.places.forEach((i, p) => { S.joueurs[i].score += pts[p]; });
    S.fin = { ...S.etat.fin, pts };
    S.phase = 'fin';
    S.etat = null;
  }

  function recevoir(id, m) {
    if (!m || typeof m !== 'object') return;
    const connu = maintenant() - (vues[id] ?? 0) < ABSENT;
    vues[id] = maintenant();
    const j = S.joueurs.find(x => x.id === id);
    if (m.t === 'entrer') return entrer(id, m, j);
    if (m.t === 'ecran' && connu && S.ecrans.includes(id)) return; // simple signe de vie d'une télé
    if (m.t === 'ecran' && !j) { S.ecrans = [...S.ecrans.filter(x => x !== id), id].slice(-3); return diffuser(); }
    if (S.ecrans.includes(id)) {
      if (m.t === 'partir') { S.ecrans = S.ecrans.filter(x => x !== id); diffuser(); }
      return;
    }
    if (!j) return publier({ [id]: { exclu: true, t: maintenant() } });
    const hote = S.joueurs[0] === j;
    if (m.t === 'coucou') { if (!j.la) { j.la = true; diffuser(); } return; }
    if (m.t === 'partir' && !hote) {
      if (S.phase === 'jeu') { vues[id] = 0; j.la = false; } else retirer(j);
      return diffuser();
    }
    if (m.t === 'jeu' && S.phase === 'jeu') {
      const p = S.places.indexOf(S.joueurs.indexOf(j));
      if (p < 0 && !hote) return;
      if (J().action(S.etat, p, m, ctx(), hote) === false) return;
      verifierFin();
      return diffuser();
    }
    if (m.t === 'creature') { if (S.phase !== 'jeu' && libre(m.c, j)) { j.couleur = COULEURS[m.c]; diffuser(); } return; }
    if (!hote) return;
    if (m.t === 'choisir' && S.phase !== 'jeu' && JEUX[m.jeu]) { S.jeu = m.jeu; S.reglages = defauts(m.jeu); S.phase = 'salon'; }
    else if (m.t === 'langue' && LANGUES[m.v]) S.langue = m.v;
    else if (m.t === 'noms') S.noms = trier(m.noms);
    else if (m.t === 'bruits') S.bruits = !!m.v;
    else if (m.t === 'musique' && AMBIANCES.some(a => a[0] === m.v)) S.musique = m.v;
    else if (m.t === 'regler' && S.phase === 'salon' && J().reglages?.[m.k]?.choix.some(c => c[0] === m.v)) S.reglages[m.k] = m.v;
    else if (m.t === 'exclure' && S.phase === 'salon' && m.i > 0 && S.joueurs[m.i]) { const x = S.joueurs[m.i]; retirer(x); publier({ [x.id]: { exclu: true, t: maintenant() } }); }
    else if (m.t === 'salon') { S.phase = 'salon'; S.etat = null; purger(); }
    else if (m.t === 'lancer' && S.phase !== 'jeu') {
      purger();
      const places = S.joueurs.map((_, i) => i).slice(0, J().max);
      if (places.length < minimum(S.jeu, S.reglages)) { S.phase = 'salon'; return diffuser(); }
      S.places = places; S.n++; S.fin = null; S.phase = 'jeu';
      S.etat = J().debut(ctx());
    } else return;
    diffuser();
  }
  const libre = (c, j) => !!COULEURS[c] && !S.joueurs.some(x => x !== j && x.couleur === COULEURS[c]);
  function entrer(id, m, j) {
    const nom = String(m.nom || '').trim().slice(0, 14) || 'Joueur';
    if (!j) {
      if (S.joueurs.length >= MAX) return publier({ [id]: { plein: true, t: maintenant() } });
      const pris = S.joueurs.map(x => x.couleur);
      j = { id, nom: '', score: 0, couleur: libre(m.c) ? COULEURS[m.c] : COULEURS.find(c => !pris.includes(c)) };
      S.joueurs.push(j);
    }
    let unique = nom;
    for (let k = 2; S.joueurs.some(x => x !== j && x.nom.toLowerCase() === unique.toLowerCase()); k++) unique = `${nom} ${k}`;
    j.nom = unique; j.la = true;
    diffuser();
  }
  function retirer(j) {
    const i = S.joueurs.indexOf(j);
    S.joueurs.splice(i, 1);
    // Écran de fin : les places doivent suivre les joueurs restants.
    if (S.fin) S.fin.pts = S.fin.pts.filter((_, p) => S.places[p] !== i);
    S.places = S.places.filter(x => x !== i).map(x => (x > i ? x - 1 : x));
  }
  const purger = () => { for (const j of S.joueurs.slice(1)) if (!actif(j)) retirer(j); };

  let dernier = 0;
  function battre() {
    vues[S.joueurs[0]?.id] = maintenant();
    let change = false;
    if (S.phase === 'jeu' && J().tic?.(S.etat, ctx())) { verifierFin(); change = true; }
    for (const j of S.joueurs) { const la = actif(j); if (la !== !!j.la) { j.la = la; change = true; } }
    if (change || maintenant() - dernier > 15000) { dernier = maintenant(); diffuser(); }
  }
  S.joueurs.forEach(j => { if (j.id === S.parti) j.la = false; else vues[j.id] = maintenant(); });
  delete S.parti;
  return { recevoir, battre, diffuser, salon: S };
}

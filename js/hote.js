// Le téléphone de l'hôte fait tourner la partie : il reçoit les actions, calcule,
// et envoie à chaque joueur SA vue (personne ne reçoit les secrets des autres).
import { COULEURS } from './couleurs.js';
import { LANGUES } from './langue.js';
import { tirer } from './memoire.js';
import { AMBIANCES } from './musique.js';
import { JEUX, minimum, assez } from './jeux/index.js';
import { trier } from './noms.js';
import { neuve, regler, piocher, total, bareme, COURT, PAUSE_FIN, PAUSE_ANNONCE } from './soiree.js';
import { dif } from './langue.js';
import { sauvegarde, reprendre } from './relais.js';
import { compter, titres } from './bilan.js';
import { REACTIONS, GARDE, REPOS } from './reactions.js';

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
  S.soiree = { ...neuve(), ...S.soiree };
  S.soir ||= maintenant(); // distingue cette soirée des précédentes dans le palmarès de chacun
  S.parle ||= {}; // la langue de chaque télé
  S.vus ||= {}; // questions déjà passées, jeu par jeu
  if (S.etat && S.reglages.tours) S.etat.sur ??= S.places.length * S.reglages.tours; // partie commencée avant une mise à jour
  const vues = {}; // dernier passage de chaque joueur
  let reac = []; // les dernières réactions, pour la télé seulement
  const renvois = {}; // dernière vue renvoyée à un téléphone en retard
  for (const id of S.ecrans) vues[id] = maintenant();
  const J = () => JEUX[S.jeu];
  const ctx = () => ({ n: S.places.length, now: maintenant(), reglages: S.reglages, accueillir, noms: S.places.map(i => S.joueurs[i].nom), langues: S.places.map(i => S.joueurs[i].l || S.langue || 'fr'), tirer: (nom, liste, k, garde) => tirer(S.vus, nom, liste, k, garde) });
  const enRetard = () => (S.places.length < J().max ? S.joueurs.map((_, i) => i).filter(i => !S.places.includes(i) && actif(S.joueurs[i])) : []);
  // Les joueurs arrivés après le lancement entrent au début d'une manche, dans les jeux qui savent les accueillir.
  function accueillir(e) {
    for (const i of enRetard()) { if (S.places.length >= J().max) break; const p = S.places.push(i) - 1; e.pts.push(0); J().entrer?.(e, p); }
    return ctx();
  }
  const actif = j => maintenant() - (vues[j.id] ?? 0) < ABSENT;

  function vue(i) {
    const v = {
      code: S.code, phase: S.phase, jeu: S.jeu, reglages: S.reglages, moi: i, hote: i === 0, musique: S.musique || 'auto', bruits: S.bruits !== false, voix: S.voix !== false, voixPeu: !!S.voixPeu, debit: S.debit || 0, parties: S.parties || 0, soir: S.soir, langue: S.langue || S.joueurs[0]?.l || 'fr', lt: Object.values(S.parle)[0] || '', noms: S.noms || {}, tele: S.ecrans.some(id => maintenant() - (vues[id] ?? 0) < ABSENT),
      joueurs: S.joueurs.map(p => ({ nom: p.nom, c: p.couleur, l: p.l || '', score: p.score, la: actif(p) })),
    };
    if (i > 0) v.cle = S.cle; // pour prendre le relais si l'hôte disparaît (jamais pour la télé)
    if (S.soiree.on) {
      const { sans, nb, court, en, faits, fini } = S.soiree, joue = S.phase === 'jeu' || S.phase === 'annonce';
      v.soiree = { sans, nb, court, en, fini: !!fini, k: faits.length + (en && joue ? 1 : 0), total: total(S.soiree, S.joueurs.length), finA: S.finA ?? null, dernier: en && S.phase === 'fin' && !fini && !piocher(S.soiree, S.joueurs.length) };
    }
    if (S.phase === 'jeu' || S.phase === 'fin') {
      v.places = S.places;
      v.p = i < 0 ? -1 : S.places.indexOf(i);
      v.manche = S.n;
    }
    if (S.phase === 'jeu' && i >= 0 && v.p < 0) v.entre = S.places.length < J().max && J().reste?.(S.etat, S.reglages) > 0;
    if (S.phase === 'jeu') v.g = J().vue(S.etat, v.p, ctx());
    if (S.phase === 'fin') v.fin = S.fin;
    return v;
  }
  const diffuser = () => {
    const t = maintenant(), envois = Object.fromEntries(S.joueurs.map((j, i) => [j.id, { ...vue(i), t }]));
    Object.assign(envois, auxTeles(t));
    publier(envois);
  };
  const auxTeles = t => { reac = reac.filter(x => t - x.t < GARDE); return Object.fromEntries(S.ecrans.map(id => [id, { ...vue(-1), t, ...(reac.length ? { reac } : {}) }])); };

  function verifierFin() {
    if (S.phase !== 'jeu' || !S.etat.fin) return;
    let pts = S.etat.pts || S.places.map(() => 0);
    const brut = S.places.map((_, p) => pts[p] || 0);
    S.parties = (S.parties || 0) + 1;
    S.places.forEach((i, p) => { S.joueurs[i].st = compter(S.joueurs[i].st, S.jeu, brut, p, S.etat.fin.perdu); });
    if (S.soiree.en) { pts = bareme(S.places.map((_, p) => pts[p]), S.etat.fin.perdu); S.soiree.faits.push(S.jeu); S.finA = maintenant() + PAUSE_FIN; }
    S.places.forEach((i, p) => { S.joueurs[i].score += pts[p]; });
    S.fin = { ...S.etat.fin, pts };
    S.phase = 'fin';
    S.etat = null;
  }

  // Lance la partie choisie. Rend false s'il manque des joueurs.
  function commencer() {
    purger();
    const places = S.joueurs.map((_, i) => i).slice(0, J().max);
    if (places.length < minimum(S.jeu, S.reglages)) return false;
    S.places = places; S.n++; S.fin = null; S.finA = null; S.phase = 'jeu';
    S.etat = J().debut(ctx());
    return true;
  }
  // Mode soirée : on présente le jeu suivant, ou on termine s'il n'y en a plus.
  function annoncer() {
    const s = S.soiree, k = piocher(s, S.joueurs.length);
    S.etat = null; S.finA = null;
    if (!k) return s.faits.length ? conclure() : arreter();
    S.jeu = k; S.phase = 'annonce'; S.finA = maintenant() + PAUSE_ANNONCE;
    S.reglages = { ...defauts(k), ...(s.court ? COURT[k] : {}), ...(k === 'echecs' && S.joueurs.length < 2 ? { ordi: 'facile' } : {}) };
  }
  function conclure() {
    const haut = Math.max(...S.joueurs.map(j => j.score)), l = S.joueurs.filter(j => j.score === haut);
    S.soiree.fini = !!S.soiree.en; S.phase = 'fin'; S.places = S.joueurs.map((_, i) => i);
    S.fin = { titre: l.length === 1 ? dif`${{ brut: l[0].nom }} remporte la soirée !` : 'Égalité en tête !', pts: S.joueurs.map(() => 0), bilan: titres(S.joueurs) };
  }
  const aZero = () => { S.parties = 0; S.soir = maintenant(); for (const j of S.joueurs) { j.score = 0; delete j.st; } };
  // Cet appareil devient la télé : la partie passe au premier téléphone présent. Rend ce qu'il faut lui envoyer, ou null s'il n'y en a pas.
  function passer() {
    arreter(); purger();
    const k = S.joueurs.findIndex((j, i) => i > 0 && actif(j));
    if (k < 1) return null;
    const t = maintenant(), { id } = S.joueurs[k], neuf = reprendre(sauvegarde(S, t), id, t);
    neuf.joueurs = neuf.joueurs.filter(j => j.id !== neuf.parti); delete neuf.parti;
    Object.assign(neuf, { places: [], fin: null });
    return { id, vue: { ...vue(k), t, prendre: { t, salon: neuf } } };
  }
  function arreter() { S.phase = 'salon'; S.etat = null; S.finA = null; Object.assign(S.soiree, { en: false, fini: false }); }
  function avancer() {
    if (S.phase === 'fin') { purger(); annoncer(); }
    // Quelqu'un est parti entre-temps et ce jeu ne convient plus : on en prend un autre.
    else if (S.phase === 'annonce') { purger(); if (!assez(S.jeu, S.joueurs.length) || !commencer()) annoncer(); }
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
      if (m.t === 'parle' && LANGUES[m.l]) { S.parle = { [id]: m.l }; diffuser(); }
      if (m.t === 'voix') { S.voix = !!m.v; diffuser(); }
      if (m.t === 'partir') { S.ecrans = S.ecrans.filter(x => x !== id); diffuser(); }
      return;
    }
    // Retiré après une longue veille : son téléphone peut revenir tout seul. Pas s'il a été exclu par l'hôte.
    if (!j) return publier({ [id]: { exclu: true, absent: !S.exclus?.includes(id), t: maintenant() } });
    const hote = S.joueurs[0] === j;
    if (m.t === 'parle') { if (LANGUES[m.l] && j.l !== m.l) { j.l = m.l; if (hote) S.langue = m.l; diffuser(); } return; }
    if (m.t === 'coucou') { if (!j.la) { j.la = true; diffuser(); } return; }
    if (m.t === 'reac') {
      const t = maintenant(), i = S.joueurs.indexOf(j);
      if (S.phase === 'salon' || !S.ecrans.length || !Number.isInteger(m.k) || !REACTIONS[m.k] || reac.some(x => x.i === i && t - x.t < REPOS)) return;
      reac = [...reac, { t, i, k: m.k }].slice(-10);
      return publier(auxTeles(t)); // les téléphones n'ont rien à redessiner
    }
    if (m.t === 'partir' && !hote) {
      if (S.phase === 'jeu') { vues[id] = 0; j.la = false; } else retirer(j);
      return diffuser();
    }
    if (m.t === 'jeu' && S.phase === 'jeu') {
      const p = S.places.indexOf(S.joueurs.indexOf(j));
      if (p < 0 && !hote) return;
      if (J().action(S.etat, p, m, ctx(), hote) === false) {
        // Réponse refusée : ce téléphone montrait peut-être une ancienne question, on lui renvoie la bonne.
        const t = maintenant();
        if (m.a !== 'remplir' && !(t - renvois[id] < 1000)) { renvois[id] = t; publier({ [id]: { ...vue(S.joueurs.indexOf(j)), t } }); }
        return;
      }
      verifierFin();
      return diffuser();
    }
    if (m.t === 'creature') { if (S.phase !== 'jeu' && libre(m.c, j)) { j.couleur = COULEURS[m.c]; diffuser(); } return; }
    if (!hote) return;
    const enSoiree = S.soiree.en && !S.soiree.fini;
    if (m.t === 'choisir' && S.phase !== 'jeu' && !enSoiree && JEUX[m.jeu]) { arreter(); S.soiree.on = false; S.jeu = m.jeu; S.reglages = defauts(m.jeu); S.phase = 'salon'; }
    else if (m.t === 'soiree' && !enSoiree && S.phase !== 'jeu') { if (S.phase !== 'salon') arreter(); regler(S.soiree, m); }
    else if (m.t === 'suivant' && enSoiree && S.phase !== 'jeu') avancer();
    else if (m.t === 'sauter' && enSoiree && S.phase !== 'fin') { S.soiree.passes.push(S.jeu); purger(); annoncer(); }
    else if (m.t === 'pause' && enSoiree && S.phase !== 'jeu') S.finA = S.finA ? null : maintenant() + (S.phase === 'fin' ? PAUSE_FIN : PAUSE_ANNONCE);
    else if (m.t === 'langue' && LANGUES[m.v]) S.langue = m.v;
    else if (m.t === 'noms') S.noms = trier(m.noms);
    else if (m.t === 'bruits') S.bruits = !!m.v;
    else if (m.t === 'voix') {
      if (typeof m.v === 'boolean') S.voix = m.v;
      if (typeof m.peu === 'boolean') S.voixPeu = m.peu; // seulement les questions
      if ([-1, 0, 1].includes(m.debit)) S.debit = m.debit;
    }
    else if (m.t === 'bilan' && !enSoiree && S.phase !== 'jeu' && S.parties > 1) { arreter(); conclure(); }
    else if (m.t === 'musique' && AMBIANCES.some(a => a[0] === m.v)) S.musique = m.v;
    else if (m.t === 'regler' && S.phase === 'salon' && J().reglages?.[m.k]?.choix.some(c => c[0] === m.v)) S.reglages[m.k] = m.v;
    else if (m.t === 'exclure' && S.phase === 'salon' && m.i > 0 && S.joueurs[m.i]) { const x = S.joueurs[m.i]; S.exclus = [...(S.exclus || []), x.id].slice(-20); retirer(x); publier({ [x.id]: { exclu: true, t: maintenant() } }); }
    else if (m.t === 'salon') { arreter(); purger(); }
    else if (m.t === 'lancer' && S.phase !== 'jeu') {
      if (enSoiree) return;
      if (S.soiree.on) {
        purger(); arreter();
        if (!total({ ...S.soiree, faits: [], passes: [] }, S.joueurs.length)) return diffuser();
        // Les points de la soirée ne se mélangent pas avec ceux des parties d'avant.
        aZero();
        Object.assign(S.soiree, { en: true, faits: [], passes: [], gardes: {}, bareme: true });
        annoncer();
      } else {
        if (S.soiree.bareme) { S.soiree.bareme = false; S.soiree.gardes = {}; aZero(); }
        if (!commencer()) S.phase = 'salon';
      }
    } else return;
    diffuser();
  }
  const libre = (c, j) => !!COULEURS[c] && !S.joueurs.some(x => x !== j && x.couleur === COULEURS[c]);
  function entrer(id, m, j) {
    const nom = String(m.nom || '').trim().slice(0, 14) || 'Joueur';
    if (S.exclus?.includes(id)) { if (m.retour) return publier({ [id]: { exclu: true, t: maintenant() } }); S.exclus = S.exclus.filter(x => x !== id); }
    if (!j) {
      if (S.joueurs.length >= MAX) return publier({ [id]: { plein: true, t: maintenant() } });
      const pris = S.joueurs.map(x => x.couleur);
      j = { id, nom: '', score: 0, couleur: libre(m.c) ? COULEURS[m.c] : COULEURS.find(c => !pris.includes(c)) };
      S.joueurs.push(j);
    }
    let unique = nom;
    for (let k = 2; S.joueurs.some(x => x !== j && x.nom.toLowerCase() === unique.toLowerCase()); k++) unique = `${nom} ${k}`;
    j.nom = unique; j.la = true; if (LANGUES[m.l]) j.l = m.l;
    // De retour après une coupure, on retrouve ses points.
    const g = S.soiree.gardes, c = unique.toLowerCase();
    if (!j.score && Object.hasOwn(g, c)) { j.score = g[c]; delete g[c]; }
    diffuser();
  }
  function retirer(j) {
    const i = S.joueurs.indexOf(j);
    if (j.score && !S.exclus?.includes(j.id)) S.soiree.gardes[j.nom.toLowerCase()] = j.score;
    S.joueurs.splice(i, 1);
    // Écran de fin : les places doivent suivre les joueurs restants.
    if (S.fin) S.fin.pts = S.fin.pts.filter((_, p) => S.places[p] !== i);
    S.fin?.bilan?.splice(i, 1);
    S.places = S.places.filter(x => x !== i).map(x => (x > i ? x - 1 : x));
  }
  const purger = () => { for (const j of S.joueurs.slice(1)) if (!actif(j)) retirer(j); };

  let dernier = 0;
  function battre() {
    vues[S.joueurs[0]?.id] = maintenant();
    let change = false;
    if (S.phase === 'jeu' && J().tic?.(S.etat, ctx())) { verifierFin(); change = true; }
    if (S.soiree.en && S.finA && S.phase !== 'jeu' && maintenant() >= S.finA) { avancer(); change = true; }
    for (const j of S.joueurs) { const la = actif(j); if (la !== !!j.la) { j.la = la; change = true; } }
    if (change || maintenant() - dernier > 15000) { dernier = maintenant(); diffuser(); }
  }
  S.joueurs.forEach(j => { if (j.id === S.parti) j.la = false; else vues[j.id] = maintenant(); });
  delete S.parti;
  return { recevoir, battre, diffuser, passer, salon: S };
}

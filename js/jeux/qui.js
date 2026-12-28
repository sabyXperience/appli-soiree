import { tr, dif, dire, toutes, versions, langueActuelle } from '../langue.js';
import { CELEBRITES, DOMAINES, ALIAS } from '../celebrites.js';
import { esc, proche, melanger, pluriel, presence } from '../outils.js';

// Chacun incarne un nom que tous les autres connaissent. Le sien ne part jamais dans sa vue, ni sur la télé.
// Domaine X : un nom écrit par un joueur, donc jamais traduit.
const NOUS = 3, ECRIRE = 120000;
const texte = c => (c[1] === 'X' ? { brut: c[0] } : c[0]);
const affiche = c => esc(dire(texte(c)));
const LISTES = [CELEBRITES, CELEBRITES.filter(c => c[1] !== 'F'), CELEBRITES.filter(c => c[1] === 'F')];
const reste = e => e.noms.map((_, p) => p).filter(p => !e.sortis.includes(p));
const annoncer = (e, ton, t) => { e.msg = { k: (e.msg?.k || 0) + 1, ton, t }; };
const chrono = (e, { now, reglages }) => { if (reglages.temps) e.finA = now + reglages.temps * 1000; else delete e.finA; };
export function bonNom(essai, [nom, domaine]) {
  if (domaine === 'X') { // chaque mot proposé doit être dans le nom, et l'un d'eux compter plus de trois lettres
    const mots = t => t.split(/[\s'’-]+/).filter(Boolean), dits = mots(essai), vrais = mots(nom);
    if (dits.some(d => d.length > 3) && dits.every(d => vrais.some(t => proche(d, t)))) return true;
  }
  return toutes(nom).some(t => proche(essai, t) || (domaine !== 'F' && t.includes(' ') && /\p{Ll}/u.test(t.split(' ').at(-1)) && t.split(' ').at(-1).length > 3 && proche(essai, t.split(' ').at(-1)))) || (ALIAS[nom] || []).some(t => proche(essai, t));
}
function distribuer(e, ctx) {
  const { n, tirer, now, reglages: r } = ctx;
  Object.assign(e, { m: e.m + 1, phase: 'jeu', noms: null, auteurs: null, sortis: [], trouves: [], indices: Array(n).fill(0), gain: Array(n).fill(0), msg: null, t: e.t + 1, tour: e.ordre[e.m % n] });
  if (r.liste !== NOUS) { e.noms = tirer('qui' + r.liste, LISTES[r.liste], n); return chrono(e, ctx); }
  // Chacun écrit pour quelqu'un d'autre, et la personne change à chaque manche.
  e.phase = 'ecrire'; e.noms = Array(n).fill(null); e.auteurs = Array(n).fill(0);
  e.ordre.forEach((p, i) => { e.auteurs[e.ordre[(i + 1 + (e.m - 1) % (n - 1)) % n]] = p; });
  if (r.temps) e.finA = now + ECRIRE; else delete e.finA;
}
// Les noms qui manquent sont tirés au hasard parmi les célébrités.
function commencer(e, ctx) {
  const vides = e.noms.map((_, i) => i).filter(i => !e.noms[i]), l = ctx.tirer('qui1', LISTES[1], vides.length);
  vides.forEach((i, k) => { e.noms[i] = l[k]; });
  e.phase = 'jeu'; e.t++; chrono(e, ctx);
}
function trouver(e, p, ctx) {
  e.gain[p] = Math.max(1, 5 - e.trouves.length - e.indices[p]); e.pts[p] += e.gain[p];
  e.trouves.push(p); e.sortis.push(p);
  annoncer(e, 'oui', dif`${ctx.noms[p]} a trouvé : ${texte(e.noms[p])} !`);
  suivant(e, ctx);
}
function suivant(e, ctx) {
  const l = reste(e);
  if (!l.length || (l.length === 1 && e.trouves.length)) { e.phase = 'verdict'; delete e.finA; return; }
  let k = e.ordre.indexOf(e.tour);
  do k = (k + 1) % e.ordre.length; while (e.sortis.includes(e.ordre[k]));
  e.tour = e.ordre[k]; e.t++; chrono(e, ctx);
}
const initiales = ([nom, d]) => Object.fromEntries(Object.entries(d === 'X' ? { fr: nom } : versions(nom)).map(([l, t]) => [l, t.split(/[\s-]+/).map(m => (/^\p{L}/u.test(m) ? m[0].toUpperCase() + '…' : m)).join(' ')]));

const fiche = (g, x, i, grand) => `<div class="fiche ${grand ? 'grande' : ''} ${g.sortis.includes(i) ? 'sorti' : ''}">${x.pastille(i, grand ? 'xl' : '')}<div><small>${i === x.p ? tr`Toi` : x.nom(i)}</small><b>${g.noms[i] ? affiche(g.noms[i]) : '?'}</b>${!g.noms[i] ? '' : `<span>${g.noms[i][1] === 'X' ? tr`Choisi par ${x.nom(g.auteurs[i])}` : esc(tr(g.noms[i][2]))}</span>`}</div>${g.gain[i] ? `<em>+${g.gain[i]}</em>` : ''}</div>`;
const annonce = g => (g.msg ? `<p class="annonce ${g.msg.ton}" data-cle="m${g.msg.k}">${esc(dire(g.msg.t))}</p>` : '');
export default {
  nom: 'Qui suis-je ?', min: 2, max: 12, joueurs: '2 à 12 joueurs', genre: 'Célébrités',
  resume: 'Tout le monde sait qui tu es, sauf toi : pose les bonnes questions.',
  regles: ['Chacun reçoit une célébrité, ou un nom écrit par un autre joueur si vous le choisissez. Il s\'affiche sur le téléphone de tous les autres, jamais sur le sien ni sur la télé.', 'À ton tour, pose à voix haute une question à laquelle on répond par oui ou par non. Si c\'est oui, tu continues. Si c\'est non, tu passes la main.', 'Quand tu penses savoir, écris le nom. Le premier à se trouver gagne 5 points, puis 4, 3, 2 et 1. Chaque indice coûte 1 point.'],
  reglages: {
    liste: { nom: 'Noms', defaut: 1, choix: [[1, 'Célébrités'], [2, 'Personnages'], [0, 'Les deux'], [3, 'Écrits par nous']] },
    manches: { nom: 'Manches', defaut: 1, choix: [[1, '1'], [2, '2'], [3, '3']] },
    temps: { nom: 'Temps par tour', defaut: 60, choix: [[0, 'Sans'], [60, '60 s'], [90, '90 s']] },
  },
  debut(ctx) { const e = { m: 0, t: 0, ordre: melanger(Array(ctx.n).keys()), pts: Array(ctx.n).fill(0) }; distribuer(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    if (e.phase === 'verdict') {
      if (!hote || a.a !== 'suite') return false;
      if (e.m >= ctx.reglages.manches) e.fin = { titre: 'Bas les masques !' }; else distribuer(e, ctx);
      return;
    }
    if (e.phase === 'ecrire') {
      if (hote && a.a === 'passer') return commencer(e, ctx);
      const pour = p < 0 ? -1 : e.auteurs.indexOf(p), nom = String(a.texte || '').replace(/\s+/g, ' ').trim().slice(0, 30).trim();
      if (pour < 0 || a.m !== e.t) return false;
      if (a.a === 'hasard') e.noms[pour] = ctx.tirer('qui1', LISTES[1])[0];
      else if (a.a === 'ecrire' && /[\p{L}\p{N}]/u.test(nom)) e.noms[pour] = [nom, 'X', ''];
      else return false;
      if (e.noms.every(Boolean)) commencer(e, ctx);
      return;
    }
    if (hote && a.a === 'passer') return suivant(e, ctx);
    // Un nom écrit à la main peut se dire de plusieurs façons : la personne qui l'a écrit peut valider elle-même.
    if (a.a === 'valide' && p >= 0 && a.m === e.t && e.auteurs?.[e.tour] === p && e.noms[e.tour][1] === 'X') return trouver(e, e.tour, ctx);
    if (p < 0 || p !== e.tour || a.m !== e.t) return false;
    const nom = ctx.noms[p];
    if (a.a === 'oui') { e.t++; chrono(e, ctx); }
    else if (a.a === 'non') { e.msg = null; suivant(e, ctx); }
    else if (a.a === 'indice' && e.indices[p] < 2) e.indices[p]++;
    else if (a.a === 'chat') { e.sortis.push(p); annoncer(e, 'non', dif`${nom} donne sa langue au chat : c'était ${texte(e.noms[p])}.`); suivant(e, ctx); }
    else if (a.a === 'nom' && String(a.texte || '').trim()) {
      const essai = String(a.texte).trim().slice(0, 30);
      if (bonNom(essai, e.noms[p])) return trouver(e, p, ctx);
      annoncer(e, 'non', dif`${nom} n'est pas « ${{ brut: essai }} ».`);
      suivant(e, ctx);
    } else return false;
  },
  tic(e, ctx) { if (!e.finA || ctx.now < e.finA) return false; if (e.phase === 'ecrire') { commencer(e, ctx); return true; } annoncer(e, 'non', dif`Temps écoulé pour ${ctx.noms[e.tour]}.`); suivant(e, ctx); return true; },
  vue(e, p, { reglages }) {
    if (e.phase === 'ecrire') {
      const v = { phase: e.phase, m: e.m, sur: reglages.manches, t: e.t, pts: e.pts, finA: e.finA, total: ECRIRE / 1000, faits: e.auteurs.filter((_, i) => e.noms[i]) };
      if (p >= 0) { v.pour = e.auteurs.indexOf(p); v.ecrit = e.noms[v.pour]; }
      return v;
    }
    const visible = i => e.phase === 'verdict' || e.sortis.includes(i) || (p >= 0 && i !== p);
    const v = { phase: e.phase, m: e.m, sur: reglages.manches, t: e.t, tour: e.tour, noms: e.noms.map((c, i) => (visible(i) ? c : null)), sortis: e.sortis, trouves: e.trouves, gain: e.gain, pts: e.pts, msg: e.msg, finA: e.finA, total: reglages.temps, aides: e.indices, auteurs: e.auteurs };
    if (p >= 0 && !e.sortis.includes(p)) v.indice = { domaine: e.indices[p] > 0 ? e.noms[p][1] : null, init: e.indices[p] > 1 ? initiales(e.noms[p]) : null, lettres: e.indices[p] > 0 && e.noms[p][1] === 'X' ? e.noms[p][0].split(/[\s-]+/).map(m => m.length).join(' + ') : null };
    return v;
  },
  cle: g => `${g.phase}-${g.m}-${g.t}`,
  monTour: (g, p) => g.phase === 'ecrire' || g.phase === 'jeu' && g.tour === p,
  tele(g, x) {
    if (g.phase === 'ecrire') return { haut: tr`Manche ${g.m} sur ${g.sur}`, c: `${g.finA ? x.chrono(g.finA, g.total) : ''}<h1>${tr`Chacun écrit un nom en secret`}</h1><p>${tr`Une star, un proche, un personnage : tout est permis.`}</p>${presence(x, g.faits)}` };
    const l = x.J.map((_, i) => i), fiches = `<div class="fiches">${l.map(i => fiche(g, x, i)).join('')}</div>`;
    if (g.phase === 'verdict') return { haut: tr`Manche ${g.m} sur ${g.sur}`, c: `<h1>${tr`Bas les masques !`}</h1>${annonce(g)}${fiches}` };
    return { haut: tr`Manche ${g.m} sur ${g.sur}`, c: `${g.finA ? x.chrono(g.finA, g.total) : ''}${annonce(g)}<p class="appel">${x.pastille(g.tour, 'xl')}<b>${tr`${x.nom(g.tour)} pose une question`}</b></p><p>${tr`Répondez par oui ou par non.`}</p>${fiches}` };
  },
  ecran(g, x) {
    if (g.phase === 'ecrire') {
      const e = g.ecrit, vers = x.nom(Math.max(0, g.pour ?? 0));
      return { haut: tr`Manche ${g.m} sur ${g.sur}`, passer: true, c: `${g.finA && !x.tele ? x.chrono(g.finA, g.total) : ''}${x.p < 0 ? `<h2>${tr`Chacun écrit un nom en secret`}</h2>` : `<h2>${tr`Qui sera ${vers} ?`}</h2><div class="fiches cible">${x.pastille(g.pour, 'xl')}</div><p>${tr`Une star, un proche, un personnage : tout est permis.`} ${tr`${vers} ne verra pas ce nom.`}</p>${e ? `<div class="fiche grande"><div><small>${tr`Ton choix`}</small><b>${affiche(e)}</b></div></div><p class="doux">${tr`On attend les autres. Tu peux encore changer.`}</p>` : ''}`}`,
        pied: x.p < 0 ? x.attente(tr`La manche va commencer`) : x.formulaire('ecrire', tr`Un nom`, e ? tr`Changer` : tr`Valider`, 30, { m: g.t }) + x.bouton(tr`Une célébrité au hasard`, { a: 'hasard', m: g.t }, 'second') };
    }
    const { p, nom } = x, haut = tr`Manche ${g.m} sur ${g.sur}`, dit = x.tele ? '' : annonce(g), l = x.J.map((_, i) => i);
    const autres = `<div class="fiches">${l.filter(i => i !== p && i !== g.tour && g.noms[i]).map(i => fiche(g, x, i)).join('')}</div>`;
    if (g.phase === 'verdict') return { haut, c: `<h2>${g.gain[p] ? `+${pluriel(g.gain[p], 'point')}` : tr`Bas les masques !`}</h2>${dit}${p < 0 ? '' : fiche(g, x, p, true)}${x.tele ? '' : autres}`, pied: x.suite(g.m >= g.sur ? tr`Voir le classement` : tr`Manche suivante`) };
    const temps = g.finA && (!x.tele || g.tour === p) ? x.chrono(g.finA, g.total) : '';
    let c, pied = '';
    if (g.tour === p) {
      const i = g.indice, init = i.init?.[langueActuelle()] ?? i.init?.fr;
      c = `${temps}${dit}<h2>${tr`Qui es-tu ?`}</h2><p>${tr`Pose une question à voix haute. Qu'est-ce qu'on t'a répondu ?`}</p><div class="ouinon">${x.bouton(tr`Oui`, { a: 'oui', m: g.t }, 'vert')}${x.bouton(tr`Non`, { a: 'non', m: g.t }, 'danger')}</div>
        ${i.domaine ? `<p class="aide">${i.lettres ? tr`Nombre de lettres : ${i.lettres}` : tr`Domaine : ${tr(DOMAINES[i.domaine])}`}${init ? `<br>${tr`Initiales : ${esc(init)}`}` : ''}</p>` : ''}
        <div class="deux">${g.aides[p] < 2 ? x.bouton(tr`Un indice (−1 point)`, { a: 'indice', m: g.t }, 'second') : ''}${x.bouton(tr`J'abandonne`, { a: 'chat', m: g.t }, 'second')}</div>`;
      pied = x.formulaire('nom', tr`Je suis…`, tr`C'est moi !`, 30, { m: g.t });
    } else {
      c = `${temps}${dit}${p < 0 ? `<p class="appel">${x.pastille(g.tour, 'xl')}<b>${tr`${nom(g.tour)} pose une question`}</b></p>` : `<p>${tr`${nom(g.tour)} pose une question. Réponds par oui ou par non.`}</p>${fiche(g, x, g.tour, true)}`}${g.sortis.includes(p) ? fiche(g, x, p) : ''}${autres}`;
      pied = (p >= 0 && g.auteurs?.[g.tour] === p && g.noms[g.tour]?.[1] === 'X' ? x.bouton(tr`${x.J[g.tour].nom} a trouvé`, { a: 'valide', m: g.t }, 'vert') : '') + x.attente(g.sortis.includes(p) ? tr`Tu sais qui tu es. Garde les secrets des autres !` : tr`Ne dis pas son nom !`);
    }
    return { haut, c, pied, passer: true };
  },
};

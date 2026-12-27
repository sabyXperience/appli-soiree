import { tr, dif, dire, coupLocal } from '../langue.js';
import { alea, melanger, esc } from '../outils.js';
import { choisir } from '../ordi.js';
import { DEPART, camp, nomCase, roi, enEchec, legaux, jouer, promeut, cle, insuffisant, notation } from '../echecs.js';

const CAMPS = ['Blancs', 'Noirs'];
const NOMS = { k: 'roi', q: 'dame', r: 'tour', b: 'fou', n: 'cavalier', p: 'pion' };
const SOCLE = '<path d="M10 40v-3a3.500 3.500 0 0 1 3.500-3.500h18A3.500 3.500 0 0 1 35 37v3z"/>';
const DESSIN = {
  p: '<path d="M16 34c1-6 3.500-8 4-13h5c.5 5 3 7 4 13z"/><circle cx="22.5" cy="14.500" r="6"/>',
  r: '<path d="M13 8h4.500v4h3V8h4v4h3V8H32v9l-3 3.500V34H16V20.500L13 17z"/>',
  b: '<path d="M17.500 24h10l2.500 10H15z"/><path d="M22.500 9c6 4 8.500 10 5.500 15.500H17C14 19 16.500 13 22.500 9z"/><circle cx="22.5" cy="7" r="2.600"/><path class="trait" d="M22.500 14v7M19 17.500h7"/>',
  n: '<path d="M14 34c0-8 6.500-10 6.500-15.500-3 1.500-5 5-8.500 5-2.700 0-3.700-3-2.200-5.300L15.500 9l.8-5 4.200 3.200C29 7.500 33.500 14 33.500 24v10z"/><circle class="oeil" cx="19" cy="13.500" r="1.700"/>',
  q: '<path d="M9 13l6.500 8L17 9.500l5.500 9.500L28 9.500 29.500 21l6.500-8-4 21H13z"/><circle cx="9" cy="11.500" r="2.300"/><circle cx="17" cy="8" r="2.300"/><circle cx="28" cy="8" r="2.300"/><circle cx="36" cy="11.500" r="2.300"/>',
  k: '<path d="M21 3h3v3h3v3h-3v4h-3V9h-3V6h3z"/><path d="M22.500 12.500c-3 0-4 2-4 5-4-3-10.500-1.500-9.500 4.500.5 4.500 4 7.500 4.500 12h18c.5-4.500 4-7.500 4.500-12 1-6-5.500-7.500-9.500-4.500 0-3-1-5-4-5z"/>',
};
export const piece = c => `<svg class="e-p${camp(c)}" viewBox="0 0 45 45" aria-hidden="true">${DESSIN[c.toLowerCase()]}${SOCLE}</svg>`;

// L'ordi n'a pas de place : son camp est vide, et « qui joue » vaut alors -1.
const parle = (e, s = e.pos.t) => (e.eq[s].length ? e.eq[s][e.rang[s] % e.eq[s].length] : -1);
const ROBOT = '<i class="jeton robot"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 9V4" stroke="#cfd8ea" stroke-width="2.600"/><circle cx="20" cy="4" r="2.600" fill="#ff7d70"/><rect x="2" y="18" width="36" height="9" rx="3" fill="#93a2c4"/><rect x="5" y="9" width="30" height="27" rx="8" fill="#cfd8ea"/><rect x="9" y="14" width="22" height="11" rx="5.500" fill="#1d1038"/><circle cx="15" cy="19.500" r="2.600" fill="#5fe0a0"/><circle cx="25" cy="19.500" r="2.600" fill="#5fe0a0"/><path d="M14 30h12" stroke="#1d1038" stroke-width="2.400" stroke-linecap="round"/></svg></i>';

function finir(e, gagne, titre, raison) {
  Object.assign(e, { phase: 'verdict', gagne, titre, raison }); e.offre = null;
  if (e.finA) { delete e.finA; }
  e.eq.forEach((q, s) => q.forEach(p => { e.pts[p] = gagne === null ? 1 : gagne === s ? 3 : 0; }));
}
const gagner = (e, s, raison) => finir(e, s, !e.ordi ? dif`Les ${CAMPS[s]} gagnent !` : s === e.ordi.s ? 'L\'ordi gagne' : 'L\'ordi est battu !', raison);
const nulle = (e, raison) => finir(e, null, 'Partie nulle', raison);
function tomber(e) {
  const s = e.pos.t; e.temps[s] = 0;
  // Un roi tout seul ne peut pas gagner, même au temps.
  if ([...e.pos.b].filter(c => camp(c) === 1 - s).length === 1) nulle(e, dif`Temps écoulé, mais les ${CAMPS[1 - s]} n'ont plus que leur roi.`);
  else gagner(e, 1 - s, dif`Temps écoulé pour les ${CAMPS[s]}.`);
}
// Contre l'ordi, on garde de quoi reprendre les derniers coups.
const garder = e => { (e.passe ||= []).push(JSON.stringify({ pos: e.pos, rang: e.rang, n: e.n, der: e.der, notes: e.notes, prises: e.prises, vues: e.vues })); e.passe = e.passe.slice(-6); };
function reprendre(e, now) {
  const fini = e.phase === 'verdict';
  Object.assign(e, JSON.parse(e.passe.pop()), { phase: 'jeu', offre: null, conseil: null });
  if (fini) { delete e.gagne; delete e.titre; delete e.raison; e.pts.fill(0); if (e.temps) { const s = 1 - e.ordi.s; e.temps[s] ||= 60000; e.temps[e.ordi.s] ||= 60000; e.finA = now + e.temps[s]; } }
}
function deplacer(e, de, vers, promo, now) {
  e.conseil = null;
  const s = e.pos.t, note = notation(e.pos, de, vers, promo), p = jouer(e.pos, de, vers, promo);
  if (p.prise !== '.') e.prises[s].push(p.prise);
  delete p.prise;
  Object.assign(e, { pos: p, der: [de, vers], n: e.n + 1 });
  e.notes.push(note); e.rang[s]++;
  if (e.offre === 1 - s) e.offre = null; // jouer, c'est refuser la nulle proposée
  if (e.finA) { e.temps[s] = Math.max(0, e.finA - now); e.finA = now + e.temps[p.t]; }
  if (e.ordi?.s === p.t) e.ordi.a = now + 900; // il fait semblant de réfléchir
  if (p.d === 0) e.vues = {};
  const k = cle(p); e.vues[k] = (e.vues[k] || 0) + 1;
  if (!legaux(p).length) { if (enEchec(p)) gagner(e, s, 'Échec et mat.'); else nulle(e, dif`Pat : les ${CAMPS[p.t]} ne peuvent plus bouger.`); }
  else if (insuffisant(p.b)) nulle(e, 'Plus assez de pièces pour mater.');
  else if (e.vues[k] >= 3) nulle(e, 'La même position est revenue trois fois.');
  else if (p.d >= 100) nulle(e, 'Cinquante coups sans prise ni pion bougé.');
}

const heure = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function plateau(g, x, retourne, actif) {
  const L = x.L, vers = actif && L.de != null ? g.leg[L.de] || [] : [];
  return `<div class="e-plateau" role="group" aria-label="${tr`Échiquier`}">${Array.from({ length: 64 }, (_, i) => {
    const k = retourne ? 63 - i : i, c = g.b[k], noire = ((k >> 3) + k) % 2;
    const cl = [noire ? 'n' : 'b', g.der?.includes(k) && 'der', k === g.echec && 'echec', g.phase === 'jeu' && (k === g.conseil?.de || k === g.conseil?.vers) && 'conseil', actif && L.de === k && 'pris', vers.includes(k) && (c === '.' ? 'va' : 'mange')].filter(Boolean).join(' ');
    const reperes = `${i % 8 === 0 ? `<i class="lig">${8 - (k >> 3)}</i>` : ''}${i > 55 ? `<i class="col">${'abcdefgh'[k % 8]}</i>` : ''}`;
    const dedans = `${reperes}${c === '.' ? '' : piece(c)}`;
    return actif ? `<button class="${cl}" data-a="echec" data-v="${k}" aria-label="${nomCase(k)}${c === '.' ? '' : `, ${tr(NOMS[c.toLowerCase()])} ${camp(c) ? tr`noir` : tr`blanc`}`}">${dedans}</button>` : `<div class="${cl}">${dedans}</div>`;
  }).join('')}</div>`;
}
function bandeau(g, x, s, tous = false) {
  const tour = g.phase === 'jeu' && g.t === s, valeur = 'qrbnp';
  const temps = !g.temps ? '' : tour ? x.chrono(g.finA, g.total) : `<b class="e-temps">${heure(g.temps[s])}</b>`;
  const prises = [...g.prises[s]].sort((a, b) => valeur.indexOf(a.toLowerCase()) - valeur.indexOf(b.toLowerCase()));
  return `<div class="e-camp ${tour ? 'actif' : ''} ${g.gagne === s ? 'gagne' : ''}"><div class="e-qui">${g.qui[s] < 0 ? ROBOT : (tous ? g.eq[s] : [g.qui[s]]).map(i => x.pastille(i)).join('')}<span><b>${g.qui[s] < 0 ? tr`Ordi ${tr(g.ordi)}` : x.nom(g.qui[s])}</b><small>${tr(CAMPS[s])}${g.eq[s].length > 1 && !tous ? tr` · ${g.eq[s].length} joueurs` : ''}${prises.length ? `<em class="e-prises">${prises.map(piece).join('')}</em>` : ''}</small></span></div>${temps}</div>`;
}
export default {
  nom: 'Échecs', min: 2, max: 12, joueurs: '1 à 12 joueurs', genre: 'Stratégie',
  resume: 'Le vrai jeu d\'échecs, à deux, en équipes ou contre l\'ordi.',
  minimum: r => (r.ordi === 'non' ? 2 : 1),
  regles: ['À deux, c\'est une partie classique. À plus, deux équipes s\'affrontent et chacun joue un coup à son tour. Contre l\'ordi, vous jouez tous ensemble, ou seul, et vous pouvez annuler un coup ou demander un conseil.', 'Touche une pièce : les cases où elle peut aller s\'allument. Le roque, la prise en passant et la promotion sont possibles.', 'Mets le roi adverse échec et mat pour gagner 3 points. Une partie nulle rapporte 1 point à tout le monde.'],
  reglages: { ordi: { nom: 'Contre l\'ordi', defaut: 'non', choix: [['non', 'Non'], ['facile', 'Facile'], ['moyen', 'Moyen'], ['fort', 'Fort']] }, temps: { nom: 'Temps par camp', defaut: 10, choix: [[0, 'Sans'], [5, '5 min'], [10, '10 min'], [20, '20 min']] } },
  debut({ n, now, reglages }) {
    const o = melanger(Array(n).keys()), ms = reglages.temps * 60000;
    const contre = (reglages.ordi || 'non') !== 'non', s = alea(2);
    return { phase: 'jeu', pos: { ...DEPART }, eq: contre ? (s ? [o, []] : [[], o]) : [o.filter((_, i) => i % 2 === 0), o.filter((_, i) => i % 2)], ordi: contre ? { s, niveau: reglages.ordi, a: now + 1800 } : null, rang: [0, 0], n: 0, der: null, notes: [], prises: [[], []], vues: { [cle(DEPART)]: 1 }, offre: null, temps: ms ? [ms, ms] : null, ...(ms && { finA: now + ms }), pts: Array(n).fill(0) };
  },
  action(e, p, a, { now }, hote) {
    if (a.a === 'annuler' && e.ordi && e.passe?.length && a.n === e.n && (e.phase === 'verdict' ? hote : parle(e) === p)) { reprendre(e, now); return; }
    if (e.phase === 'verdict') { if (!hote || a.a !== 'suite') return false; e.fin = { titre: e.titre, texte: e.raison, perdu: !!e.ordi && e.gagne === e.ordi.s }; return; }
    const s = e.pos.t, moi = parle(e) === p, mien = e.eq[0].includes(p) ? 0 : e.eq[1].includes(p) ? 1 : -1;
    if (e.finA && now >= e.finA) tomber(e);
    else if (hote && a.a === 'passer' && e.eq[s].length > 1) e.rang[s]++;
    else if (moi && a.a === 'coup' && a.n === e.n) {
      if (!legaux(e.pos).some(([d, v]) => d === a.de && v === a.vers)) return false;
      if (promeut(e.pos.b, a.de, a.vers) && !['q', 'r', 'b', 'n'].includes(a.p)) return false;
      if (e.ordi) garder(e);
      deplacer(e, a.de, a.vers, a.p || 'q', now);
    } else if (moi && a.a === 'abandon' && a.n === e.n) gagner(e, 1 - s, dif`Les ${CAMPS[s]} abandonnent.`);
    else if (moi && e.ordi && a.a === 'conseil' && a.n === e.n && !e.conseil) { const c = choisir(e.pos, 'fort', e.vues); e.conseil = { de: c.de, vers: c.vers, t: notation(e.pos, c.de, c.vers, c.p) }; }
    else if (moi && !e.ordi && a.a === 'nulle' && a.n === e.n && e.offre === null) e.offre = s;
    else if (mien >= 0 && e.offre === 1 - mien && a.a === 'accepter') nulle(e, 'Les deux camps sont d\'accord.');
    else if (mien >= 0 && e.offre === 1 - mien && a.a === 'refuser') e.offre = null;
    else return false;
  },
  tic(e, { now }) {
    if (e.phase !== 'jeu') return false;
    if (e.finA && now >= e.finA) { tomber(e); return true; }
    if (!e.ordi || e.pos.t !== e.ordi.s || now < e.ordi.a) return false;
    const c = choisir(e.pos, e.ordi.niveau, e.vues);
    deplacer(e, c.de, c.vers, c.p, now); return true;
  },
  vue(e, p, { reglages }) {
    const { b, t } = e.pos, mien = e.eq[0].includes(p) ? 0 : e.eq[1].includes(p) ? 1 : -1;
    const v = { phase: e.phase, b, t, n: e.n, eq: e.eq, qui: [parle(e, 0), parle(e, 1)], der: e.der, notes: e.notes.slice(-8), prises: e.prises, temps: e.temps, finA: e.finA, total: reglages.temps * 60, echec: enEchec(e.pos) ? roi(b, t) : null, offre: e.offre, ordi: e.ordi?.niveau ?? null, reprise: !!e.passe?.length, conseil: e.conseil ?? null, mien, pts: e.pts };
    if (e.phase === 'verdict') return { ...v, gagne: e.gagne, titre: e.titre, raison: e.raison };
    if (p >= 0 && p === parle(e)) { v.leg = {}; for (const [d, z] of legaux(e.pos)) (v.leg[d] ||= []).push(z); }
    return v;
  },
  cle: g => `${g.phase}-${g.n}-${g.qui[g.t]}`,
  monTour: (g, p) => g.phase === 'jeu' && g.qui[g.t] === p,
  tele(g, x) {
    const debut = g.n - g.notes.length;
    const notes = g.notes.map((t, i) => { const k = debut + i; return `${k % 2 === 0 ? `<i>${k / 2 + 1}.</i> ` : ''}${esc(coupLocal(t))}`; }).join(' ');
    const texte = g.phase === 'verdict' ? `<h1>${esc(dire(g.titre))}</h1><p>${esc(dire(g.raison))}</p>` : `<h1>${g.echec !== null ? tr`Échec !` : tr`Aux ${tr(CAMPS[g.t])}`}</h1>${g.offre !== null ? `<p>${tr`Les ${tr(CAMPS[g.offre])} proposent la nulle.`}</p>` : ''}${g.conseil ? `<p>${tr`Conseil : ${esc(coupLocal(g.conseil.t))}`}</p>` : ''}`;
    return { haut: tr`Coup ${Math.floor(g.n / 2) + 1}`, c: `<div class="t-echecs">${plateau(g, x, false, false)}<div class="t-camps">${bandeau(g, x, 1, true)}<div class="t-dit">${texte}${notes ? `<p class="e-notes">${notes}</p>` : ''}</div>${bandeau(g, x, 0, true)}</div></div>` };
  },
  ecran(g, x) {
    const { p, L } = x, bas = g.mien === 1 ? 1 : 0, actif = !!g.leg, qui = g.qui[g.t];
    let titre, pied = '';
    if (g.phase === 'verdict') { titre = `<h2 class="${g.gagne === g.mien && g.mien >= 0 ? 'ok' : ''}">${esc(dire(g.titre))}</h2><p>${esc(dire(g.raison))}</p>`; pied = x.hote && g.ordi && g.reprise ? `<div class="e-deux">${x.bouton(tr`Reprendre`, { a: 'annuler', n: g.n }, 'second')}${x.suite(tr`Classement`)}</div>` : x.suite(tr`Voir le classement`); }
    else {
      titre = `<h2>${g.echec !== null ? tr`Échec ! ` : ''}${actif ? tr`À toi de jouer` : tr`${qui < 0 ? tr`L'ordi` : x.nom(qui)} réfléchit`}</h2>`;
      if (g.offre !== null && g.mien === 1 - g.offre) pied = `<p class="attente">${tr`Les ${tr(CAMPS[g.offre])} proposent la nulle.`}</p><div class="e-deux">${x.bouton(tr`Accepter`, { a: 'accepter' })}${x.bouton(tr`Refuser`, { a: 'refuser' }, 'second')}</div>`;
      else if (actif && L.promo != null) pied = `<p class="attente">${tr`Ton pion devient :`}</p><div class="e-promo">${[...'qrbn'].map(c => `<button data-a="promo" data-v="${c}" aria-label="${tr(NOMS[c])}">${piece(g.t ? c : c.toUpperCase())}</button>`).join('')}</div>`;
      else if (actif && L.abandon) pied = `<p class="attente">${tr`Abandonner la partie ?`}</p><div class="e-deux">${x.bouton(tr`Oui, j'abandonne`, { a: 'abandon', n: g.n }, 'danger')}<button class="btn second" data-a="abandon">${tr`Non`}</button></div>`;
      else if (actif && g.ordi) pied = `<div class="e-trois"><button class="btn second" ${x.envoi({ a: 'annuler', n: g.n })} ${g.reprise ? '' : 'disabled'}>${tr`Annuler`}</button><button class="btn" ${x.envoi({ a: 'conseil', n: g.n })} ${g.conseil ? 'disabled' : ''}>${g.conseil ? esc(coupLocal(g.conseil.t)) : tr`Conseil`}</button><button class="btn second" data-a="abandon">${tr`Abandon`}</button></div>`;
      else if (actif) pied = `<div class="e-deux">${g.offre === g.mien ? `<p class="attente">${tr`Nulle proposée`}</p>` : x.bouton(tr`Proposer nulle`, { a: 'nulle', n: g.n }, 'second')}<button class="btn second" data-a="abandon">${tr`Abandonner`}</button></div>`;
    }
    return { haut: tr`Coup ${Math.floor(g.n / 2) + 1}`, c: `${titre}${bandeau(g, x, 1 - bas)}${plateau(g, x, bas === 1, actif)}${bandeau(g, x, bas)}`, pied, passer: g.phase === 'jeu' && g.eq[g.t].length > 1 && qui !== p };
  },
};

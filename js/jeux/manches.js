import { tr, dif } from '../langue.js';
import { MOTS } from '../contenu.js';
import { melanger, esc, pluriel } from '../outils.js';

export const ETAPES = [
  ['Décris', 'Parle librement, sans dire le mot ni un mot de la même famille.'],
  ['Un seul mot', 'Un mot unique par carte, et rien d\'autre.'],
  ['Mime', 'Plus un son. Les gestes, c\'est tout.'],
];
const equipes = n => { const o = melanger(Array(n).keys()); return [o.filter((_, i) => i % 2 === 0), o.filter((_, i) => i % 2)]; };
const parle = e => e.eq[e.tour][e.rang[e.tour] % e.eq[e.tour].length];
function finTour(e) {
  e.rang[e.tour]++;
  e.dernier = { eq: e.tour, trouves: e.trouves };
  e.tour = 1 - e.tour; e.trouves = []; e.phase = 'pret'; delete e.finA;
  if (!e.tas.length) {
    e.etape++;
    if (e.etape > 2) {
      const [a, b] = [0, 1].map(t => e.score[t].reduce((x, y) => x + y, 0));
      e.eq.forEach((q, t) => q.forEach(p => { e.pts[p] = a === b ? 2 : (t === 0) === (a > b) ? 3 : 0; }));
      e.fin = { titre: a === b ? 'Égalité parfaite' : dif`L'équipe ${a > b ? 'Or' : 'Violette'} l'emporte`, texte: dif`Or ${a} · Violette ${b}` };
    } else { e.tas = melanger(e.cartes); e.neuf = true; }
  } else { e.neuf = false; e.tas = melanger(e.tas); }
}

export default {
  nom: 'Trois Manches', min: 4, max: 12, joueurs: '4 à 12 joueurs', genre: 'Mots et mime',
  resume: 'Les mêmes cartes, trois fois : on décrit, puis un seul mot, puis on mime.',
  regles: ['Deux équipes jouent avec les mêmes cartes pendant les trois manches.', 'Manche 1 : décris librement. Manche 2 : un seul mot. Manche 3 : mime.', 'Seuls la personne qui fait deviner et ses adversaires voient le mot. Tes coéquipiers crient la réponse.'],
  reglages: {
    cartes: { nom: 'Cartes', defaut: 20, choix: [[12, '12'], [20, '20'], [30, '30']] },
    temps: { nom: 'Temps par tour', defaut: 40, choix: [[30, '30 s'], [40, '40 s'], [60, '60 s']] },
  },
  debut({ n, reglages, tirer }) {
    const cartes = tirer('manches', MOTS, reglages.cartes);
    return { phase: 'equipes', eq: equipes(n), cartes, tas: melanger(cartes), etape: 0, tour: 0, rang: [0, 0], score: [[0, 0, 0], [0, 0, 0]], trouves: [], dernier: null, neuf: true, pts: Array(n).fill(0) };
  },
  action(e, p, a, { n, now, reglages }, hote) {
    const moi = parle(e) === p;
    if (e.phase === 'equipes' && hote && a.a === 'melanger') e.eq = equipes(n);
    else if (e.phase === 'equipes' && hote && a.a === 'suite') e.phase = 'pret';
    else if (e.phase === 'pret' && moi && a.a === 'go') { e.phase = 'jeu'; e.finA = now + reglages.temps * 1000; }
    else if (e.phase === 'pret' && hote && a.a === 'passer') e.rang[e.tour]++;
    else if (e.phase === 'jeu' && hote && a.a === 'passer') finTour(e);
    else if (e.phase === 'jeu' && moi && a.mot === e.tas[0] && a.a === 'trouve') { // a.mot évite les doubles appuis
      e.trouves.push(e.tas.shift()); e.score[e.tour][e.etape]++;
      if (!e.tas.length) finTour(e);
    } else if (e.phase === 'jeu' && moi && a.mot === e.tas[0] && a.a === 'zap') e.tas.push(e.tas.shift());
    else return false;
  },
  tic(e, { now }) { if (e.phase === 'jeu' && now >= e.finA) { finTour(e); return true; } },
  vue(e, p, { reglages }) {
    const mien = e.eq[0].includes(p) ? 0 : e.eq[1].includes(p) ? 1 : -1, qui = parle(e);
    const v = { phase: e.phase, eq: e.eq, etape: e.etape, tour: e.tour, qui, score: e.score, reste: e.tas.length, dernier: e.dernier, neuf: e.neuf, mien, total: reglages.temps, k: e.rang.join('-') };
    if (e.phase === 'jeu') { v.finA = e.finA; v.n = e.trouves.length; v.trouves = e.trouves; if (p === qui || mien === 1 - e.tour) v.mot = e.tas[0]; }
    return v;
  },
  cle: g => `${g.phase}-${g.etape}-${g.k}`,
  monTour: (g, p) => g.phase === 'pret' && g.qui === p,
  tele(g, x) {
    const { nom, pastille } = x, NOMS = [tr`Or`, tr`Violette`];
    const duel = `<div class="duel">${[0, 1].map(t => `<div class="eq${t} ${g.phase !== 'equipes' && g.tour === t ? 'actif' : ''}"><span>${NOMS[t]}</span><b>${g.score[t].reduce((a, b) => a + b, 0)}</b></div>`).join('')}</div>`;
    let c;
    if (g.phase === 'equipes') c = `<h1>${tr`Les équipes`}</h1><div class="colonnes">${[0, 1].map(t => `<div class="eq${t}"><h3>${NOMS[t]}</h3>${g.eq[t].map(i => `<p>${pastille(i)}${nom(i)}</p>`).join('')}</div>`).join('')}</div>`;
    else if (g.phase === 'pret') c = `${duel}<div class="etape ${g.neuf ? 'neuf' : ''}"><h1>${tr(ETAPES[g.etape][0])}</h1><p>${tr(ETAPES[g.etape][1])}</p></div><p class="appel">${pastille(g.qui, 'xl')}<b>${tr`${nom(g.qui)} fait deviner l'équipe ${NOMS[g.tour]}`}</b></p>${g.dernier ? `<p>${tr`Dernier tour : ${g.dernier.trouves.length ? '' : tr`aucune carte`}`}</p>${g.dernier.trouves.length ? `<ul class="t-mots">${g.dernier.trouves.map(t => `<li>${esc(tr(t))}</li>`).join('')}</ul>` : ''}` : ''}`;
    else c = `${duel}<div class="t-chrono">${x.chrono(g.finA, g.total)}</div><p class="appel">${pastille(g.qui, 'xl')}<b>${tr`${nom(g.qui)} fait deviner`}</b></p><p>${tr`${pluriel(g.n, 'trouvée')} ce tour · ${pluriel(g.reste, 'carte')} à trouver`}</p>${g.trouves.length ? `<ul class="t-mots">${g.trouves.map(t => `<li>${esc(tr(t))}</li>`).join('')}</ul>` : ''}`;
    return { haut: tr`Manche ${g.etape + 1} sur 3 · ${tr(ETAPES[g.etape][0])}`, c };
  },
  ecran(g, x) {
    const { p, nom, pastille } = x;
    const NOMS = [tr`Or`, tr`Violette`];
    const s = t => g.score[t].reduce((a, b) => a + b, 0);
    const tableau = `<div class="duel">${[0, 1].map(t => `<div class="eq${t} ${g.phase !== 'equipes' && g.tour === t ? 'actif' : ''}"><small>${NOMS[t]}${g.mien === t ? tr` · toi` : ''}</small><b>${s(t)}</b></div>`).join('')}</div>`;
    let c, pied = '';
    if (g.phase === 'equipes') {
      c = x.tele ? (g.mien < 0 ? '' : `<h2>${tr`Tu es dans l'équipe ${NOMS[g.mien]}`}</h2>`) : `<h2>${tr`Les équipes`}</h2><div class="colonnes">${[0, 1].map(t => `<div class="eq${t}"><h3>${NOMS[t]}</h3>${g.eq[t].map(i => `<p>${pastille(i)}${nom(i)}</p>`).join('')}</div>`).join('')}</div>`;
      pied = x.hote ? x.bouton(tr`C'est parti`, { a: 'suite' }) + x.bouton(tr`Mélanger les équipes`, { a: 'melanger' }, 'second') : x.attente(tr`L'hôte valide les équipes`);
    } else if (g.phase === 'pret') {
      const d = g.dernier;
      c = x.tele ? `<p class="appel">${pastille(g.qui, 'xl')}<b>${g.qui === p ? tr`À toi de faire deviner` : tr`${nom(g.qui)} fait deviner`}</b></p>` : `${tableau}${d ? `<p class="doux">${tr`L'équipe ${NOMS[d.eq]} a trouvé ${d.trouves.length ? d.trouves.map(esc).join(', ') : tr`zéro carte`}.`}</p>` : ''}
      <div class="etape ${g.neuf ? 'neuf' : ''}"><small>${tr`Manche ${g.etape + 1} sur 3`}</small><h2>${tr(ETAPES[g.etape][0])}</h2><p>${tr(ETAPES[g.etape][1])}</p></div>
      <p class="appel">${pastille(g.qui, 'xl')}<b>${g.qui === p ? tr`À toi de faire deviner` : tr`${nom(g.qui)} fait deviner`}</b></p>`;
      pied = g.qui === p ? x.bouton(tr`Lancer le chrono`, { a: 'go' }) : x.attente(g.mien === g.tour ? tr`Prépare-toi à deviner` : tr`Tu surveilles les fautes`);
    } else {
      const chrono = x.tele && g.qui !== p ? '' : x.chrono(g.finA, g.total);
      if (g.mot) {
        c = `${chrono}<p class="doux">${g.qui === p ? tr(ETAPES[g.etape][0]) : tr`Surveille ${nom(g.qui)}`} · ${pluriel(g.reste, 'carte')}</p><div class="mot"><b>${esc(tr(g.mot))}</b></div><p class="doux">${tr`${pluriel(g.n, 'trouvée')} ce tour`}</p>`;
        if (g.qui === p) pied = x.bouton(tr`Trouvé`, { a: 'trouve', mot: g.mot }, 'vert') + x.bouton(tr`Passer ou faute`, { a: 'zap', mot: g.mot }, 'second');
      } else c = `${chrono}<div class="mot devine"><b>${tr`Devine !`}</b><span>${nom(g.qui)} : ${tr(ETAPES[g.etape][0]).toLowerCase()}</span></div><p class="doux">${tr`${pluriel(g.n, 'trouvée')} ce tour · ${pluriel(g.reste, 'carte')}`}</p>`;
    }
    return { haut: tr`Manche ${g.etape + 1} · ${tr(ETAPES[g.etape][0])}`, c, pied, passer: g.phase !== 'equipes' };
  },
};

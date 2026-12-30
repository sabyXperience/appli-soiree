import { tr, toutes } from '../langue.js';
import { PAIRES } from '../contenu.js';
import { alea, melanger, esc, norm, pluriel, apres, motDe } from '../outils.js';

const TOURS = 2;
function nouvelleManche(e, { n, tirer }) {
  const paire = melanger(tirer('intrus', PAIRES)[0]);
  Object.assign(e, { phase: 'mot', mots: paire, intrus: alea(n), ordre: melanger(Array(n).keys()), indices: [], pret: {}, votes: {}, m: e.m + 1 });
}
function depouiller(e, n) {
  const total = Array(n).fill(0);
  for (const v of Object.values(e.votes)) total[v]++;
  const top = Math.max(...total);
  const premiers = total.flatMap((t, i) => (t === top && top > 0 ? [i] : []));
  e.pris = premiers.length === 1 && premiers[0] === e.intrus;
  for (const p in e.votes) if (e.votes[p] === e.intrus) e.pts[p] += 2;
  if (!e.pris) e.pts[e.intrus] += 3;
  e.total = total; e.phase = 'verdict';
}
const suite = (e, n) => { if (e.indices.length >= n * TOURS) e.phase = 'vote'; };

// Tant que les votes s'affichent, l'intrus reste masqué.
const devoile = (g, { nom, pastille, suspense }) => (suspense ? '<div class="revele secret-garde"><b>?</b></div>' : `<div class="revele">${pastille(g.intrus, 'xl')}<b>${nom(g.intrus)}</b><span>${tr`avait « ${esc(tr(g.mots[1]))} », les autres « ${esc(tr(g.mots[0]))} »`}</span></div>`);
export default {
  nom: "L'Intrus", min: 3, max: 12, joueurs: '3 à 12 joueurs', genre: 'Bluff',
  resume: 'Tout le monde a le même mot, sauf une personne. Un indice chacun, puis on vote.',
  regles: ['Chacun découvre son mot en secret. Une personne a un mot un peu différent, et elle ne le sait pas.', 'À tour de rôle, donne un indice : assez clair pour rassurer, assez vague pour ne pas aider l\'intrus.', 'Votez. Démasquer l\'intrus rapporte 2 points, passer inaperçu en rapporte 3.'],
  reglages: { manches: { nom: 'Manches', defaut: 3, choix: [[2, '2'], [3, '3'], [5, '5']] } },
  reste: (e, r) => r.manches - e.m, // un retardataire entre à la manche suivante
  debut(ctx) { const e = { m: 0, pts: Array(ctx.n).fill(0) }; nouvelleManche(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    const { n, reglages } = ctx;
    if (a.a === 'passer' && hote) {
      if (e.phase === 'mot') e.phase = 'indices';
      else if (e.phase === 'indices') { e.indices.push({ p: e.ordre[e.indices.length % n], t: null }); suite(e, n); }
      else if (e.phase === 'vote') depouiller(e, n);
      else return false;
    } else if (a.a === 'suite' && hote && e.phase === 'verdict') {
      if (e.m >= reglages.manches) e.fin = { titre: 'Les masques tombent' }; else nouvelleManche(e, ctx.accueillir(e));
    } else if (p < 0) return false;
    else if (a.a === 'pret' && e.phase === 'mot') { e.pret[p] = 1; if (Object.keys(e.pret).length === n) e.phase = 'indices'; }
    else if (a.a === 'indice' && e.phase === 'indices' && e.ordre[e.indices.length % n] === p) {
      const t = String(a.texte || '').trim().slice(0, 24), mot = e.mots[p === e.intrus ? 1 : 0];
      if (!norm(t) || toutes(mot).some(m => norm(m) && norm(t).includes(norm(m)))) return false;
      e.indices.push({ p, t }); suite(e, n);
    } else if (a.a === 'vote' && e.phase === 'vote' && Number.isInteger(a.v) && a.v >= 0 && a.v < n && a.v !== p) {
      e.votes[p] = a.v; if (Object.keys(e.votes).length === n) depouiller(e, n);
    } else return false;
  },
  vue(e, p, { n, reglages }) {
    const v = { phase: e.phase, m: e.m, sur: reglages.manches, indices: e.indices, mot: p < 0 ? null : e.mots[p === e.intrus ? 1 : 0], pts: e.pts };
    if (e.phase === 'mot') v.prets = Object.keys(e.pret).map(Number);
    if (e.phase === 'indices') { v.tour = e.ordre[e.indices.length % n]; v.passage = Math.floor(e.indices.length / n) + 1; }
    if (e.phase === 'vote') { v.votants = Object.keys(e.votes).map(Number); v.vote = e.votes[p] ?? null; }
    if (e.phase === 'verdict') Object.assign(v, { intrus: e.intrus, mots: e.mots, pris: e.pris, total: e.total, votes: e.votes });
    return v;
  },
  etapes: g => (g.phase === 'verdict' ? g.total.length : 0), // lignes dévoilées une à une
  cle: g => `${g.phase}-${g.m}-${g.phase === 'indices' ? g.indices.length : ''}`,
  monTour: (g, p) => g.phase === 'vote' || (g.phase === 'indices' && g.tour === p),
  tele(g, x) {
    const { J, nom, pastille } = x;
    const liste = `<ul class="t-liste">${J.map((_, i) => { const l = g.indices.filter(d => d.p === i); return `<li class="${g.tour === i ? 'actif' : ''}">${pastille(i)}<span>${nom(i)}</span><b>${l.map(d => (d.t === null ? '—' : motDe(d.t, J[i]?.l))).join(' · ')}</b></li>`; }).join('')}</ul>`;
    const faits = l => `<div class="t-jetons">${J.map((_, i) => `<span class="${l.includes(i) ? '' : 'attend'}">${pastille(i, 'xl', l.includes(i) ? 'content' : 'pense')}</span>`).join('')}</div>`;
    let c;
    if (g.phase === 'mot') c = `<h1>${tr`Regardez votre mot, en secret`}</h1><p>${tr`Une personne a un mot différent. Elle ne le sait pas.`}</p>${faits(g.prets)}`;
    else if (g.phase === 'indices') c = `<h1>${tr`${nom(g.tour)} cherche un indice`}</h1><p>${tr`Passage ${g.passage} sur ${TOURS}`}</p>${liste}`;
    else if (g.phase === 'vote') c = `<h1>${tr`Qui est l'intrus ?`}</h1><p>${tr`${pluriel(g.votants.length, 'vote')} sur ${J.length}`}</p>${liste}${faits(g.votants)}`;
    else c = `<h1>${x.suspense ? tr`Qui est l'intrus ?` : g.pris ? tr`Intrus démasqué` : tr`L'intrus s'en sort`}</h1>${devoile(g, x)}<ul class="t-liste rideau">${J.map((_, i) => `<li class="${!x.suspense && g.votes[i] === g.intrus ? 'juste' : ''}" ${apres(i, J.length)}>${pastille(i)}<span>${nom(i)}</span><b>${g.votes[i] === undefined ? tr`n'a pas voté` : tr`a voté ${nom(g.votes[i])}`}${!x.suspense && g.votes[i] === g.intrus ? ' +2' : ''}</b></li>`).join('')}</ul>`;
    return { haut: tr`Manche ${g.m} sur ${g.sur}`, c };
  },
  ecran(g, x) {
    const { p, J, nom, pastille } = x;
    const carteMot = g.mot === null ? '' : `<button class="secret ${x.L.voir ? 'ouvert' : ''}" data-a="voir"><small>${x.L.voir ? tr`Ton mot` : tr`Ton mot est caché`}</small><b>${x.L.voir ? esc(tr(g.mot)) : tr`Touche pour voir`}</b></button>`;
    const liste = g.indices.length && !x.tele ? `<ul class="indices">${J.map((j, i) => { const l = g.indices.filter(d => d.p === i); return l.length ? `<li>${pastille(i)}<span>${nom(i)}</span><b>${l.map(d => (d.t === null ? '—' : motDe(d.t, J[i]?.l))).join(' · ')}</b></li>` : ''; }).join('')}</ul>` : '';
    let c = '', pied = '';
    if (g.phase === 'mot') {
      c = `<h2>${tr`Mémorise ton mot`}</h2>${carteMot}<p class="doux">${tr`Ne le montre à personne. ${pluriel(g.prets.length, 'prêt')} sur ${J.length}.`}</p>`;
      pied = p < 0 ? '' : g.prets.includes(p) ? x.attente(tr`On attend les autres`) : x.L.vu ? x.bouton(tr`Je l'ai retenu`, { a: 'pret' }) : x.attente(tr`Regarde ton mot pour continuer`);
    } else if (g.phase === 'indices') {
      c = `<h2>${g.tour === p ? tr`À toi : donne un indice` : tr`${nom(g.tour)} cherche un indice`}</h2><p class="doux">${tr`Passage ${g.passage} sur ${TOURS}`}</p>${carteMot}${liste}`;
      if (g.tour === p) pied = x.formulaire('indice', tr`Ton indice, un mot ou deux`, tr`Envoyer`, 24);
    } else if (g.phase === 'vote') {
      c = `<h2>${tr`Qui est l'intrus ?`}</h2><p class="doux">${tr`${pluriel(g.votants.length, 'vote')} sur ${J.length}`}</p>${liste}`;
      pied = p < 0 ? '' : `<div class="grille">${J.map((_, i) => (i === p ? '' : `<button class="choix ${g.vote === i ? 'pris' : ''}" ${x.envoi({ a: 'vote', v: i })}>${pastille(i)}${nom(i)}</button>`)).join('')}</div>`;
    } else {
      c = x.tele ? `<h2>${p === g.intrus ? tr`C'était toi, l'intrus !` : g.votes[p] === g.intrus ? tr`Bien vu, tu as trouvé` : g.pris ? tr`Intrus démasqué` : tr`L'intrus s'en sort`}</h2>` : `<h2>${x.suspense ? tr`Qui est l'intrus ?` : g.pris ? tr`Intrus démasqué` : tr`L'intrus s'en sort`}</h2>${devoile(g, x)}
      <ul class="lignes rideau">${J.map((_, i) => `<li ${apres(i, J.length)}>${pastille(i)}<span>${nom(i)}</span><small>${g.votes[i] === undefined ? tr`n'a pas voté` : tr`a voté ${nom(g.votes[i])}`}</small><b>${x.suspense ? '' : tr`${g.pts[i]} pt`}</b></li>`).join('')}</ul>`;
      pied = x.suite(g.m >= g.sur ? tr`Voir le classement` : tr`Manche suivante`);
    }
    return { haut: tr`Manche ${g.m} sur ${g.sur}`, c, pied, passer: g.phase !== 'verdict' };
  },
};

import { tr } from '../langue.js';
import { NOUS } from '../contenu2.js';
import { JAMAIS, PREFERES, VERITES } from '../contenu4.js';
import { alea, melanger, pluriel, presence } from '../outils.js';

// Un jeu à boire qui ne pousse pas à boire : verre au choix, petites gorgées, pauses d'eau,
// et les points vont à ceux qui boivent le moins.
const TYPES = ['jamais', 'camp', 'nous', 'vite', 'donne', 'verite'];
const DUREE = { jamais: 40, camp: 40, nous: 40, vite: 20, donne: 40, verite: 90 };
export const PAUSE_EAU = 4; // un verre d'eau toutes les quatre gorgées
const seul = t => t === 'donne' || t === 'verite';

function poser(e, { tirer, now, n }) {
  if (!e.sac.length) { e.sac = melanger(TYPES); if (e.sac.at(-1) === e.type) e.sac.reverse(); }
  const type = e.sac.pop();
  const q = type === 'jamais' ? tirer('jamais', JAMAIS)[0] : type === 'camp' ? tirer('preferes', PREFERES)[0] : type === 'nous' ? tirer('nous', NOUS)[0] : type === 'verite' ? tirer('verites', VERITES)[0] : null;
  let qui = null;
  if (seul(type)) { // chacun son tour : on prend parmi les moins souvent choisis
    const bas = Math.min(...e.tours), l = Array.from({ length: n }, (_, i) => i).filter(i => e.tours[i] === bas);
    qui = l[alea(l.length)]; e.tours[qui]++;
  }
  Object.assign(e, { m: e.m + 1, phase: 'vote', type, q, qui, votes: {}, ordre: [], finA: now + DUREE[type] * 1000, total: DUREE[type] });
}
function regler(e, n) {
  const b = {}, tous = Array.from({ length: n }, (_, i) => i), a = v => tous.filter(i => e.votes[i] === v);
  if (e.type === 'jamais') a(1).forEach(i => { b[i] = 1; });
  if (e.type === 'camp') { const [g, d] = [a(0), a(1)]; if (g.length && d.length) (g.length === d.length ? [...g, ...d] : g.length < d.length ? g : d).forEach(i => { b[i] = 1; }); }
  if (e.type === 'nous') { const t = tous.map(i => a(i).length), top = Math.max(...t); if (top) tous.filter(i => t[i] === top).forEach(i => { b[i] = 1; }); }
  if (e.type === 'vite' && e.ordre.length) tous.filter(i => !e.ordre.includes(i)).forEach(i => { b[i] = 1; });
  if (e.type === 'donne' && e.qui in e.votes) b[e.votes[e.qui]] = 2;
  if (e.type === 'verite' && e.votes[e.qui] === 1) b[e.qui] = 1;
  e.boit = b; e.eau = tous.filter(i => b[i] && Math.floor((e.bu[i] + b[i]) / PAUSE_EAU) > Math.floor(e.bu[i] / PAUSE_EAU));
  tous.forEach(i => { if (b[i]) e.bu[i] += b[i]; else e.pts[i]++; });
  e.phase = 'verdict'; delete e.finA;
}
const NOMS = { jamais: 'Passe aux aveux', camp: 'Tu préfères', nous: 'Qui de nous', vite: 'Le plus lent boit', donne: 'À toi de servir', verite: 'Vérité ou gorgée' };
const consigne = (g, x) => ({
  jamais: () => tr`Ceux qui l'ont déjà fait boivent.`, camp: () => tr`Le camp le moins nombreux boit.`, nous: () => tr`La personne la plus désignée boit.`,
  vite: () => tr`Touche ton écran avant les autres !`, donne: () => tr`${x.nom(g.qui)} choisit qui boit deux gorgées.`, verite: () => tr`${x.nom(g.qui)} répond à voix haute, ou boit.`,
})[g.type]();
const enonce = (g, x) => `<div class="v-carte"><small>${tr(NOMS[g.type])}</small>${g.type === 'camp' ? `<b>${tr(g.q[0])}</b><i>${tr`ou`}</i><b>${tr(g.q[1])}</b>` : g.q ? `<b>${tr(g.q)}</b>` : `<b>${consigne(g, x)}</b>`}</div>${g.q ? `<p>${consigne(g, x)}</p>` : ''}`;
const buveurs = g => Object.keys(g.boit).map(Number);
const detail = (g, x) => {
  const l = k => Object.keys(g.votes).map(Number).filter(i => g.votes[i] === k);
  if (g.type === 'camp') return `<ul class="reveles">${[0, 1].map(k => `<li><div><b>${tr(g.q[k])}</b></div><span>${l(k).map(i => x.pastille(i)).join('')}</span></li>`).join('')}</ul>`;
  if (g.type === 'nous') return `<ul class="reveles">${x.J.map((_, i) => i).filter(i => l(i).length).sort((a, b) => l(b).length - l(a).length).slice(0, 4).map(i => `<li><div>${x.pastille(i)}<b>${x.nom(i)}</b></div><span>${l(i).map(q => x.pastille(q)).join('')}</span></li>`).join('')}</ul>`;
  return '';
};
const resultat = (g, x) => {
  const b = buveurs(g);
  return `<h1>${b.length ? tr`À la vôtre !` : tr`Personne ne boit !`}</h1>${typeof g.q === 'string' ? `<p>${tr(g.q)}</p>` : ''}${b.length ? `<div class="v-boit">${b.map(i => `<span>${x.pastille(i, 'xl')}<b>${x.nom(i)}</b><small>${pluriel(g.boit[i], 'gorgée')}</small></span>`).join('')}</div>` : ''}${detail(g, x)}`;
};
const rappel = () => `<div class="annonce v-rappel">${tr`Un verre d'eau avant de repartir, et personne ne conduit après avoir bu.`}</div>`;
const compte = (g, x) => `<ul class="t-liste">${x.J.map((_, i) => `<li>${x.pastille(i)}<span>${x.nom(i)}</span><b>${pluriel(g.bu[i], 'gorgée')}</b></li>`).join('')}</ul>`;
export default {
  nom: 'À la tienne !', min: 3, max: 12, joueurs: '3 à 12 joueurs', genre: 'Adultes, 18 ans et plus',
  resume: 'Aveux, votes et défis : la carte décide qui boit une gorgée. Se joue aussi sans alcool.',
  regles: ['Réservé aux adultes. Chacun remplit son verre comme il veut, avec ou sans alcool.', 'À chaque carte, tout le monde répond sur son téléphone. L\'appli annonce qui boit, et combien de gorgées.', 'On peut toujours passer son tour : une gorgée ne se force jamais.', 'Chaque carte où tu ne bois pas te rapporte 1 point.'],
  reglages: { cartes: { nom: 'Cartes', defaut: 12, choix: [[6, '6'], [12, '12'], [18, '18']] } },
  ambiance: g => (g.phase === 'verdict' ? g.pts.map((_, i) => (g.boit[i] ? 1 : null)) : null),
  reste: (e, r) => r.cartes - e.m, // un retardataire entre à la carte suivante
  entrer(e) { e.tours.push(Math.min(...e.tours)); e.bu.push(0); },
  debut({ n }) { return { m: 0, phase: 'verre', alcool: {}, sac: [], type: null, tours: Array(n).fill(0), bu: Array(n).fill(0), pts: Array(n).fill(0) }; },
  action(e, p, a, ctx, hote) {
    if (hote && a.a === 'passer') { if (e.phase === 'verre') poser(e, ctx); else if (e.phase === 'vote') regler(e, ctx.n); else return false; return; }
    if (hote && a.a === 'suite') {
      if (e.phase === 'verdict') { if (e.m >= ctx.reglages.cartes) e.phase = 'bilan'; else poser(e, ctx.accueillir(e)); }
      else if (e.phase === 'bilan') e.fin = { titre: 'Santé, et rentrez bien !' };
      else return false;
      return;
    }
    if (p < 0) return false;
    if (a.a === 'verre' && e.phase === 'verre' && (a.v === 0 || a.v === 1)) { e.alcool[p] = a.v; if (Object.keys(e.alcool).length === ctx.n) poser(e, ctx); return; }
    if (a.a !== 'vote' || e.phase !== 'vote' || a.m !== e.m || !Number.isInteger(a.v) || a.v < 0) return false;
    if (e.type === 'vite') { if (e.ordre.includes(p)) return false; e.ordre.push(p); if (e.ordre.length >= ctx.n - 1) regler(e, ctx.n); return; }
    if (seul(e.type)) { if (p !== e.qui || (e.type === 'donne' ? a.v >= ctx.n || a.v === p : a.v > 1)) return false; e.votes[p] = a.v; return regler(e, ctx.n); }
    if (a.v >= (e.type === 'nous' ? ctx.n : 2)) return false;
    e.votes[p] = a.v; if (Object.keys(e.votes).length === ctx.n) regler(e, ctx.n);
  },
  tic(e, ctx) { if (!e.finA || ctx.now < e.finA) return false; regler(e, ctx.n); return true; },
  vue(e, p, { reglages }) {
    const v = { phase: e.phase, m: e.m, nb: reglages.cartes, pts: e.pts, finA: e.finA, total: e.total };
    if (e.phase === 'verre') return { ...v, faits: Object.keys(e.alcool).map(Number), moi: e.alcool[p] ?? null };
    if (e.phase === 'bilan') return { ...v, bu: e.bu };
    Object.assign(v, { type: e.type, q: e.q, qui: e.qui });
    if (e.phase === 'vote') Object.assign(v, { faits: e.type === 'vite' ? e.ordre : Object.keys(e.votes).map(Number), vote: e.votes[p] ?? null });
    // La pause d'eau ne s'affiche que sur le téléphone concerné : ce que contient un verre reste privé.
    else Object.assign(v, { votes: e.votes, boit: e.boit, eau: e.alcool[p] !== 0 && e.eau.includes(p) });
    return v;
  },
  cle: g => `${g.phase}-${g.m}`,
  monTour: (g, p) => g.phase === 'verre' || (g.phase === 'vote' && (g.qui === null || g.qui === p)),
  tele(g, x) {
    const haut = g.phase === 'verre' ? tr`Les verres` : g.phase === 'bilan' ? tr`Fin de partie` : tr`Carte ${g.m} sur ${g.nb}`;
    if (g.phase === 'verre') return { haut, c: `<h1>${tr`Remplissez vos verres`}</h1><p>${tr`Avec ou sans alcool : chacun choisit, et personne ne force personne.`}</p>${presence(x, g.faits)}` };
    if (g.phase === 'bilan') return { haut, c: `<h1>${tr`Dernière carte !`}</h1>${rappel()}${compte(g, x)}` };
    if (g.phase === 'verdict') return { haut, c: resultat(g, x) };
    return { haut, c: `${x.chrono(g.finA, g.total)}${enonce(g, x)}${g.qui === null ? presence(x, g.faits) : `<div class="t-jetons"><span>${x.pastille(g.qui, 'xl')}${x.nom(g.qui)}</span></div>`}` };
  },
  ecran(g, x) {
    const { p, nom, pastille, J } = x, haut = g.phase === 'verre' ? tr`Les verres` : g.phase === 'bilan' ? tr`Fin de partie` : tr`Carte ${g.m} sur ${g.nb}`;
    const choix = (v, t, cl = '') => `<button class="choix ${g.vote === v ? 'pris' : ''} ${cl}" ${x.envoi({ a: 'vote', v, m: g.m })}><span>${t}</span></button>`;
    if (g.phase === 'verre') return { haut, c: `<h2>${tr`Qu'y a-t-il dans ton verre ?`}</h2><p>${tr`Ta réponse reste sur ton téléphone. On peut changer de verre à tout moment.`}</p>${p < 0 ? '' : `<div class="pile">${[[0, tr`Sans alcool`], [1, tr`Avec alcool, et j'ai 18 ans ou plus`]].map(([v, t]) => `<button class="choix ${g.moi === v ? 'pris' : ''}" ${x.envoi({ a: 'verre', v })}><span>${t}</span></button>`).join('')}</div>`}`, pied: g.moi === null ? '' : x.attente(tr`En attente des autres`), passer: true };
    if (g.phase === 'bilan') return { haut, c: `<h2>${tr`Dernière carte !`}</h2>${rappel()}${x.tele ? '' : compte(g, x)}`, pied: x.suite(tr`Voir le classement`) };
    if (g.phase === 'verdict') {
      const b = g.boit[p];
      return { haut, c: `${p < 0 ? '' : `<div class="annonce ${b ? 'v-moi' : 'oui'}">${b ? tr`Tu bois ${pluriel(b, 'gorgée')}` : tr`Tu ne bois pas : +1 point`}</div>`}${g.eau ? `<div class="annonce v-eau">${tr`Pause : un grand verre d'eau avant la suite.`}</div>` : ''}${x.tele ? '' : resultat(g, x)}`, pied: x.suite(g.m >= g.nb ? tr`Continuer` : tr`Carte suivante`) };
    }
    const tete = `${x.tele ? '' : x.chrono(g.finA, g.total)}${enonce(g, x)}`;
    if (p < 0 || (g.qui !== null && g.qui !== p)) return { haut, c: tete, pied: g.qui === null ? '' : x.attente(tr`C'est à ${nom(g.qui)}`), passer: true };
    const fait = g.faits.includes(p), gens = l => `<div class="reponses">${l.map(i => `<button class="choix ${g.vote === i ? 'pris' : ''}" ${x.envoi({ a: 'vote', v: i, m: g.m })}>${pastille(i)}<span>${nom(i)}</span></button>`).join('')}</div>`;
    const c = { jamais: () => `<div class="pile">${choix(1, tr`Déjà fait`)}${choix(0, tr`Jamais`)}</div>`, camp: () => `<div class="pile">${choix(0, tr(g.q[0]))}${choix(1, tr(g.q[1]))}</div>`, nous: () => gens(J.map((_, i) => i)), vite: () => (fait ? `<h2>${tr`Ouf, tu es à l'abri.`}</h2>` : `<div class="pile">${choix(0, tr`Touche ici !`, 'v-vite')}</div>`), donne: () => gens(J.map((_, i) => i).filter(i => i !== p)), verite: () => `<div class="pile">${choix(0, tr`J'ai répondu`)}${choix(1, tr`Je préfère boire`)}</div>` }[g.type]();
    return { haut, c: tete + c, pied: fait ? x.attente(g.type === 'vite' ? tr`En attente des autres` : tr`Tu peux encore changer d'avis`) : '', passer: true };
  },
};

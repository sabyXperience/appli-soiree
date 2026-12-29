import { tr } from '../langue.js';
import { alea, melanger, pluriel, presence } from '../outils.js';

// Quatre rôles : les Ombres font disparaître, l'Œil enquête, le Bouclier protège, le Village vote.
export const ROLES = {
  ombre: ['Ombre', 'Chaque nuit, fais disparaître quelqu\'un. Le jour, fais comme si de rien n\'était.'],
  oeil: ['Œil', 'Chaque nuit, découvre si une personne est une Ombre.'],
  bouclier: ['Bouclier', 'Chaque nuit, protège quelqu\'un : toi ou une autre personne.'],
  village: ['Village', 'Observe, discute, et vote pour démasquer les Ombres.'],
};
export const nbOmbres = n => (n < 7 ? 1 : n < 10 ? 2 : 3);
const NUIT = 45;
const vivants = e => e.roles.flatMap((_, i) => (e.morts.includes(i) ? [] : [i]));
const campGagnant = e => { const v = vivants(e), o = v.filter(i => e.roles[i] === 'ombre').length; return !o ? 'village' : o * 2 >= v.length ? 'ombre' : null; };
// Le choix le plus fréquent. À égalité, null, ou un nom au hasard parmi les premiers.
export function tete(voix, hasard) {
  const total = {};
  for (const v of voix) total[v] = (total[v] || 0) + 1;
  const top = Math.max(0, ...Object.values(total)), l = Object.keys(total).filter(k => total[k] === top).map(Number);
  return l.length === 1 ? l[0] : hasard && l.length ? l[alea(l.length)] : null;
}
function nuit(e, { now }) { Object.assign(e, { m: e.m + 1, phase: 'nuit', choix: {}, finA: now + NUIT * 1000, total: NUIT }); }
function finir(e) {
  e.phase = 'bilan'; delete e.finA; e.gagne = campGagnant(e);
  e.roles.forEach((r, i) => { if ((r === 'ombre') === (e.gagne === 'ombre')) e.pts[i] += e.morts.includes(i) ? 3 : 4; });
}
function aube(e, { now, reglages }) {
  const v = vivants(e), de = r => e.choix[v.find(i => e.roles[i] === r)];
  const cible = tete(v.filter(i => e.roles[i] === 'ombre' && i in e.choix).map(i => e.choix[i]), true), garde = de('bouclier') ?? null;
  e.garde = garde;
  e.nuit = { victime: cible !== null && cible !== garde ? cible : null, sauve: cible !== null && cible === garde };
  if (e.nuit.victime !== null) e.morts.push(e.nuit.victime);
  if (campGagnant(e)) return finir(e);
  Object.assign(e, { phase: 'jour', votes: {}, finA: now + reglages.debat * 1000, total: reglages.debat });
}
function juger(e) {
  delete e.finA; e.phase = 'verdict';
  // -1 : vote blanc. S'il arrive en tête, ou à égalité, personne ne part.
  const k = tete(Object.values(e.votes), false);
  e.exclu = k === null || k < 0 ? null : k;
  if (e.exclu !== null) e.morts.push(e.exclu);
}
const nomRole = r => tr(ROLES[r][0]);
const parti = (g, x, i) => `<div class="revele o-${g.connus[i]}">${x.pastille(i, 'xl')}<b>${x.nom(i)}</b><span>${tr`Son rôle : ${nomRole(g.connus[i])}`}</span></div>`;
const matin = (g, x) => (g.nuit.victime !== null ? `<h1>${tr`${x.nom(g.nuit.victime)} a disparu cette nuit`}</h1>${parti(g, x, g.nuit.victime)}` : `<h1>${tr`Tout le monde est là ce matin`}</h1><p>${g.nuit.sauve ? tr`Le Bouclier a protégé la bonne personne.` : tr`La nuit a été calme.`}</p>`);
const jugement = (g, x) => (g.exclu !== null ? `<h1>${tr`Le vote écarte ${x.nom(g.exclu)}`}</h1>${parti(g, x, g.exclu)}` : `<h1>${tr`Personne n'est écarté`}</h1>`);
const bulletins = (g, x) => `<ul class="t-liste">${Object.keys(g.votes).map(Number).map(i => `<li>${x.pastille(i)}<span>${x.nom(i)}</span><b>${g.votes[i] < 0 ? tr`vote blanc` : tr`a voté ${x.nom(g.votes[i])}`}</b></li>`).join('')}</ul>`;
const bilan = (g, x) => `<ul class="t-liste">${x.J.map((_, i) => `<li class="${(g.connus[i] === 'ombre') === (g.gagne === 'ombre') ? 'juste' : ''}">${x.pastille(i)}<span>${x.nom(i)}</span><b>${nomRole(g.connus[i])}</b></li>`).join('')}</ul>`;
const titreBilan = g => (g.gagne === 'ombre' ? tr`Les Ombres ont gagné !` : tr`Le Village a gagné !`);
const place = (g, x) => `<div class="t-jetons">${x.J.map((_, i) => `<span class="${g.morts.includes(i) ? 'attend' : ''}">${x.pastille(i, 'xl', g.morts.includes(i) ? 'triste' : g.faits?.includes(i) ? 'content' : '')}${x.nom(i)}${g.morts.includes(i) ? `<small>${nomRole(g.connus[i])}</small>` : ''}</span>`).join('')}</div>`;
export default {
  nom: 'Les Ombres', min: 5, max: 12, joueurs: '5 à 12 joueurs', genre: 'Rôles secrets',
  resume: 'Des Ombres se cachent dans le village. Démasquez-les avant qu\'il ne soit trop tard.',
  regles: ['Chacun reçoit un rôle secret. La nuit, les Ombres choisissent qui disparaît, l\'Œil enquête et le Bouclier protège.', 'La nuit, tout le monde touche son écran : impossible de savoir qui fait quoi. Garde ton téléphone pour toi !', 'Le jour, discutez puis votez pour écarter quelqu\'un. Les Ombres gagnent dès qu\'elles sont aussi nombreuses que les autres.', 'Le camp gagnant marque 3 points, et 1 de plus pour chaque personne encore en jeu.'],
  reglages: { debat: { nom: 'Débat', defaut: 120, choix: [[60, '1 min'], [120, '2 min'], [180, '3 min']] } },
  // Pendant la partie, une humeur trahirait un camp : seule la personne écartée est triste.
  ambiance: g => (g.phase === 'bilan' ? g.pts : g.phase === 'verdict' ? g.pts.map((_, i) => (i === g.exclu ? -1 : null)) : null),
  debut({ n }) {
    const roles = melanger(Array.from({ length: n }, (_, i) => (i < nbOmbres(n) ? 'ombre' : i === nbOmbres(n) ? 'oeil' : i === nbOmbres(n) + 1 ? 'bouclier' : 'village')));
    return { m: 0, phase: 'role', roles, morts: [], prets: {}, vus: {}, garde: null, pts: Array(n).fill(0) };
  },
  action(e, p, a, ctx, hote) {
    if (hote && a.a === 'passer') { if (e.phase === 'role') nuit(e, ctx); else if (e.phase === 'nuit') aube(e, ctx); else if (e.phase === 'jour') juger(e); else return false; return; }
    if (hote && a.a === 'suite') {
      if (e.phase === 'verdict') { if (campGagnant(e)) finir(e); else nuit(e, ctx); } else if (e.phase === 'bilan') e.fin = { titre: e.gagne === 'ombre' ? 'La nuit est tombée' : 'Le jour s\'est levé' }; else return false;
      return;
    }
    if (p < 0) return false;
    if (a.a === 'pret' && e.phase === 'role') { e.prets[p] = 1; if (Object.keys(e.prets).length === ctx.n) nuit(e, ctx); return; }
    if (a.m !== e.m || e.morts.includes(p) || !Number.isInteger(a.v) || a.v >= ctx.n || e.morts.includes(a.v)) return false;
    if (a.a === 'nuit' && e.phase === 'nuit' && a.v >= 0) {
      const r = e.roles[p];
      // Les Ombres peuvent changer d'avis pour se mettre d'accord ; pour les autres, le choix est définitif.
      if (p in e.choix && r !== 'ombre') return false;
      if (a.v === p && r !== 'bouclier') return false;
      if (r === 'ombre' && e.roles[a.v] === 'ombre') return false;
      if (r === 'bouclier' && a.v === e.garde) return false;
      e.choix[p] = a.v;
      if (r === 'oeil') (e.vus[p] ||= {})[a.v] = e.roles[a.v] === 'ombre';
      if (Object.keys(e.choix).length === vivants(e).length) aube(e, ctx);
    } else if (a.a === 'vote' && e.phase === 'jour' && a.v >= -1 && a.v !== p) {
      e.votes[p] = a.v; if (Object.keys(e.votes).length === vivants(e).length) juger(e);
    } else return false;
  },
  tic(e, ctx) { if (!e.finA || ctx.now < e.finA) return false; e.phase === 'nuit' ? aube(e, ctx) : juger(e); return true; },
  vue(e, p) {
    const v = { phase: e.phase, m: e.m, pts: e.pts, morts: e.morts, finA: e.finA, total: e.total, ombres: nbOmbres(e.roles.length), connus: Object.fromEntries((e.phase === 'bilan' ? e.roles.map((_, i) => i) : e.morts).map(i => [i, e.roles[i]])) };
    if (e.phase === 'role') v.faits = Object.keys(e.prets).map(Number);
    if (e.phase === 'nuit') v.faits = Object.keys(e.choix).map(Number);
    if (e.phase === 'jour') Object.assign(v, { faits: Object.keys(e.votes).map(Number), nuit: e.nuit, vote: e.votes[p] ?? null });
    if (e.phase === 'verdict') Object.assign(v, { exclu: e.exclu, votes: e.votes });
    if (e.phase === 'bilan') Object.assign(v, { gagne: e.gagne });
    if (p < 0) return v;
    v.role = e.roles[p]; v.vus = e.vus[p] || {};
    if (e.phase === 'nuit' && !e.morts.includes(p)) {
      v.choix = e.choix[p] ?? null;
      if (v.role === 'bouclier') v.garde = e.garde;
      if (v.role === 'ombre') v.avis = Object.fromEntries(e.roles.flatMap((r, i) => (r === 'ombre' && i !== p && i in e.choix ? [[i, e.choix[i]]] : [])));
    }
    if (v.role === 'ombre') v.allies = e.roles.flatMap((r, i) => (r === 'ombre' && i !== p ? [i] : []));
    return v;
  },
  cle: g => `${g.phase}-${g.m}`,
  monTour: (g, p) => (g.phase === 'nuit' || g.phase === 'jour') && !g.morts.includes(p),
  tele(g, x) {
    const haut = g.m ? tr`Nuit ${g.m}` : tr`Les rôles`, jour = tr`Jour ${g.m}`;
    if (g.phase === 'role') return { haut, c: `<h1>${tr`Découvre ton rôle en secret`}</h1><p>${g.ombres > 1 ? tr`${g.ombres} Ombres se cachent parmi vous.` : tr`Une Ombre se cache parmi vous.`}</p>${presence(x, g.faits)}` };
    if (g.phase === 'nuit') return { haut, c: `${x.chrono(g.finA, g.total)}<div class="o-nuit"><i></i><h1>${tr`La nuit tombe`}</h1><p>${tr`Tout le monde touche son écran, en silence.`}</p></div>${place(g, x)}` };
    if (g.phase === 'jour') return { haut: jour, c: `${x.chrono(g.finA, g.total)}${matin(g, x)}<p>${tr`Discutez, puis votez sur votre téléphone.`}</p>${place(g, x)}` };
    if (g.phase === 'verdict') return { haut: jour, c: `${jugement(g, x)}${bulletins(g, x)}` };
    return { haut: tr`Fin de partie`, c: `<h1>${titreBilan(g)}</h1>${bilan(g, x)}` };
  },
  ecran(g, x) {
    const { p, nom, pastille, J } = x, mort = g.morts.includes(p), haut = g.phase === 'role' ? tr`Les rôles` : g.phase === 'nuit' ? tr`Nuit ${g.m}` : g.phase === 'bilan' ? tr`Fin de partie` : tr`Jour ${g.m}`;
    const allies = g.allies?.length ? `<p>${tr`Avec toi dans l'ombre : ${g.allies.map(nom).join(', ')}`}</p>` : '';
    const chrono = g.finA && !x.tele ? x.chrono(g.finA, g.total) : '';
    const viser = (a, l, pris, extra = () => '') => `<div class="reponses">${l.map(i => `<button class="choix ${pris === i ? 'pris' : ''}" ${x.envoi({ a, v: i, m: g.m })}>${pastille(i)}<span>${nom(i)}${extra(i)}</span></button>`).join('')}</div>`;
    const autres = J.map((_, i) => i).filter(i => i !== p && !g.morts.includes(i));
    if (g.phase === 'bilan') return { haut, c: `<h2>${titreBilan(g)}</h2>${p >= 0 && g.pts[p] ? `<p class="ok">+${pluriel(g.pts[p], 'point')}</p>` : ''}${x.tele ? '' : bilan(g, x)}`, pied: x.suite(tr`Voir le classement`) };
    if (g.phase === 'verdict') return { haut, c: `${x.tele ? `<h2>${g.exclu === p ? tr`Le vote t'écarte` : tr`Le vote est terminé`}</h2>` : `${jugement(g, x)}${bulletins(g, x)}`}`, pied: x.suite(tr`Continuer`) };
    if (p < 0) return { haut, c: `${chrono}${place(g, x)}`, pied: '', passer: true };
    if (g.phase === 'role') {
      const ouvert = x.L.voir, moi = g.faits.includes(p);
      return { haut, c: `<h2>${tr`Ton rôle secret`}</h2><button class="secret ${ouvert ? 'ouvert' : ''}" data-a="voir">${ouvert ? `<small>${tr`Tu es`}</small><b>${nomRole(g.role)}</b><span>${tr(ROLES[g.role][1])}</span>` : `<b>${tr`Touche pour voir`}</b><small>${tr`Vérifie que personne ne regarde`}</small>`}</button>${ouvert ? allies : ''}`, pied: moi ? x.attente(tr`En attente des autres`) : x.L.vu ? x.bouton(tr`C'est retenu`, { a: 'pret' }) : '', passer: true };
    }
    if (mort) return { haut, c: `${chrono}<h2>${tr`Tu es hors jeu`}</h2><p>${tr`Regarde la suite, mais ne dis rien !`}</p>${x.tele || g.phase !== 'jour' ? '' : matin(g, x)}`, pied: '', passer: true };
    if (g.phase === 'nuit') {
      const fait = g.choix !== null, r = g.role;
      const titre = r === 'ombre' ? tr`Qui doit disparaître ?` : r === 'oeil' ? tr`Sur qui enquêtes-tu ?` : r === 'bouclier' ? tr`Qui protèges-tu ?` : tr`Qui soupçonnes-tu ?`;
      const l = r === 'bouclier' ? [p, ...autres].filter(i => i !== g.garde) : r === 'ombre' ? autres.filter(i => !g.allies.includes(i)) : autres;
      const note = i => (i in g.vus ? ` <small>${g.vus[i] ? tr`Ombre` : tr`innocent`}</small>` : '');
      let c = `${chrono}<h2>${titre}</h2>`;
      if (r === 'ombre') c += `${allies}${Object.entries(g.avis).map(([i, v]) => `<p>${tr`${nom(i)} propose ${nom(v)}`}</p>`).join('')}`;
      if (r === 'village') c += `<p class="doux">${tr`Ta réponse reste secrète et ne change rien : elle te rend discret.`}</p>`;
      if (r === 'bouclier' && g.garde !== null) c += `<p class="doux">${tr`Pas deux fois de suite la même personne.`}</p>`;
      if (r === 'oeil' && fait) c += `<div class="annonce ${g.vus[g.choix] ? 'non' : 'oui'}">${g.vus[g.choix] ? tr`${nom(g.choix)} est une Ombre !` : tr`${nom(g.choix)} n'est pas une Ombre.`}</div>`;
      else if (!fait || r === 'ombre') c += viser('nuit', l, g.choix, r === 'oeil' ? note : undefined);
      else c += `<p>${tr`Ton choix : ${nom(g.choix)}`}</p>`;
      return { haut, c, pied: fait ? x.attente(tr`La nuit continue…`) : '', passer: true };
    }
    const note = i => (i in g.vus ? ` <small>${g.vus[i] ? tr`Ombre` : tr`innocent`}</small>` : g.allies?.includes(i) ? ` <small>${tr`Ombre`}</small>` : '');
    return { haut, c: `${chrono}${x.tele ? '' : matin(g, x)}<h2>${tr`Qui veux-tu écarter ?`}</h2>${viser('vote', autres, g.vote, note)}<button class="choix ${g.vote === -1 ? 'pris' : ''}" ${x.envoi({ a: 'vote', v: -1, m: g.m })}><span>${tr`Personne`}</span></button>`, pied: x.attente(g.vote === null ? tr`Discutez, puis votez` : tr`Tu peux encore changer d'avis`), passer: true };
  },
};

import { tr } from '../langue.js';
import { melanger, pluriel, presence } from '../outils.js';
import { tete } from './ombres.js';

// Le grand jeu de rôles : pouvoirs, potions, flèche et amoureux. (Les Ombres en est la version rapide.)
export const ROLES = {
  loup: ['Loup-garou', 'Chaque nuit, choisis une proie avec ta meute. Le jour, fais l\'innocent.'],
  voyante: ['Voyante', 'Chaque nuit, découvre le rôle exact d\'une personne.'],
  sorciere: ['Sorcière', 'Deux potions pour toute la partie : une pour sauver la proie des loups, une pour éliminer quelqu\'un.'],
  chasseur: ['Chasseur', 'Si tu es éliminé, tu emportes quelqu\'un avec toi.'],
  cupidon: ['Cupidon', 'La première nuit, rends deux personnes amoureuses. Si l\'une part, l\'autre aussi.'],
  villageois: ['Villageois', 'Pas de pouvoir, mais une voix : observe, discute, et vote juste.'],
};
export const nbLoups = n => (n < 7 ? 1 : n < 10 ? 2 : 3);
export const distribution = (n, amour) => { const l = [...Array(nbLoups(n)).fill('loup'), 'voyante', 'sorciere', 'chasseur', ...(amour && n > 5 ? ['cupidon'] : [])]; return [...l, ...Array(n - l.length).fill('villageois')]; };
const DUREE = { amour: 40, nuit: 45, potion: 30, tir: 30 };
const vivants = e => e.roles.flatMap((_, i) => (e.morts.includes(i) ? [] : [i]));
const loup = (e, i) => e.roles[i] === 'loup';
// Un loup et quelqu'un du village : leur seul but est de survivre à deux.
const mixte = e => !!e.couple && loup(e, e.couple[0]) !== loup(e, e.couple[1]);
export function campGagnant(e) {
  const v = vivants(e), l = v.filter(i => loup(e, i)).length;
  if (!v.length) return 'personne';
  if (mixte(e) && v.length === 2 && e.couple.every(i => v.includes(i))) return 'amour';
  return !l ? 'village' : l * 2 >= v.length ? 'loups' : null;
}
const gagnants = e => e.roles.flatMap((_, i) => {
  const amant = mixte(e) && e.couple.includes(i);
  return (e.gagne === 'amour' ? amant : !amant && ((e.gagne === 'loups' && loup(e, i)) || (e.gagne === 'village' && !loup(e, i)))) ? [i] : [];
});
function phase(e, nom, { now }, s = DUREE[nom]) { Object.assign(e, { phase: nom, choix: {}, finA: now + s * 1000, total: s }); }
function nuit(e, ctx) { e.m++; e.partis = []; e.cible = null; e.sauve = false; phase(e, 'nuit', ctx); }
function partir(e, i, cause) {
  if (e.morts.includes(i)) return;
  e.morts.push(i); e.partis.push([i, cause]);
  if (e.couple?.includes(i)) partir(e, e.couple.find(x => x !== i), 'chagrin');
}
function finir(e) { e.phase = 'bilan'; delete e.finA; e.gagne = campGagnant(e); e.gagnants = gagnants(e); for (const i of e.gagnants) e.pts[i] += e.morts.includes(i) ? 3 : 4; }
// Après chaque départ : le Chasseur tire d'abord, puis on regarde si un camp a gagné.
function ensuite(e, ctx, apres) {
  const c = e.roles.indexOf('chasseur');
  if (!e.tire && e.morts.includes(c) && vivants(e).length) { e.apres = apres; return phase(e, 'tir', ctx); }
  if (apres === 'verdict') { e.phase = 'verdict'; delete e.finA; return; }
  if (campGagnant(e)) return finir(e);
  phase(e, 'jour', ctx, ctx.reglages.debat); e.votes = {};
}
function proie(e, ctx) {
  e.cible = tete(vivants(e).filter(i => loup(e, i) && i in e.choix).map(i => e.choix[i]), true);
  // Sans Sorcière, l'aube arrive tout de suite. Potions vides : la phase reste, pour ne rien trahir.
  if (e.morts.includes(e.roles.indexOf('sorciere'))) return aube(e, ctx);
  phase(e, 'potion', ctx);
}
function aube(e, ctx) {
  if (e.cible !== null && !e.sauve) partir(e, e.cible, 'nuit');
  if (e.poison != null) { partir(e, e.poison, 'nuit'); e.poison = null; }
  ensuite(e, ctx, 'jour');
}
function juger(e, ctx) {
  const k = tete(Object.values(e.votes), false); // -1 : vote blanc
  e.partis = []; e.exclu = k === null || k < 0 ? null : k;
  if (e.exclu !== null) partir(e, e.exclu, 'vote');
  ensuite(e, ctx, 'verdict');
}
function tirer(e, ctx, v) { e.tire = true; if (v !== null) partir(e, v, 'tir'); ensuite(e, ctx, e.apres); }
function unir(e, ctx) { const d = e.duo[e.roles.indexOf('cupidon')]; if (d?.length === 2) e.couple = d; nuit(e, ctx); }
const ouvrir = (e, ctx) => { if (e.roles.includes('cupidon')) phase(e, 'amour', ctx); else nuit(e, ctx); };
const FORCER = { role: ouvrir, amour: unir, nuit: proie, potion: aube, jour: juger, tir: (e, ctx) => tirer(e, ctx, null) };
const tous = e => Object.keys(e.choix).length === vivants(e).length;

const nomRole = r => tr(ROLES[r][0]);
const CAUSES = { nuit: (x, i) => tr`${x.nom(i)} n'a pas survécu à la nuit`, vote: (x, i) => tr`Le village élimine ${x.nom(i)}`, chagrin: (x, i) => tr`${x.nom(i)} part aussi, le cœur brisé`, tir: (x, i) => tr`Le Chasseur emporte ${x.nom(i)}` };
const partis = (g, x) => `<div class="l-partis">${g.partis.map(([i, c]) => `<div class="revele l-${g.connus[i]}">${x.pastille(i, 'xl', 'triste')}<b>${nomRole(g.connus[i])}</b><span>${CAUSES[c](x, i)}</span></div>`).join('')}</div>`;
const matin = (g, x) => (g.partis.length ? `<h1>${tr`Le village se réveille…`}</h1>${partis(g, x)}` : `<h1>${tr`Personne n'est parti cette nuit !`}</h1>`);
const jugement = (g, x) => (g.partis.length ? partis(g, x) : `<h1>${tr`Personne n'est éliminé`}</h1>`);
const bulletins = (g, x) => `<ul class="t-liste">${Object.keys(g.votes).map(Number).map(i => `<li>${x.pastille(i)}<span>${x.nom(i)}</span><b>${g.votes[i] < 0 ? tr`vote blanc` : tr`a voté ${x.nom(g.votes[i])}`}</b></li>`).join('')}</ul>`;
const TITRES = { village: 'Le village a gagné !', loups: 'Les loups-garous ont gagné !', amour: 'Les amoureux ont gagné !', personne: 'Il ne reste personne…' };
const bilan = (g, x) => `<ul class="t-liste">${x.J.map((_, i) => `<li class="${g.gagnants.includes(i) ? 'juste' : ''}">${x.pastille(i)}<span>${x.nom(i)}</span><b>${nomRole(g.connus[i])}${g.couple?.includes(i) ? ` <small>${tr`amoureux`}</small>` : ''}</b></li>`).join('')}</ul>`;
const place = (g, x) => `<div class="t-jetons">${x.J.map((_, i) => { const m = g.morts.includes(i); return `<span class="${m ? 'attend' : ''}">${x.pastille(i, 'xl', m ? 'triste' : g.faits?.includes(i) ? 'content' : '')}${x.nom(i)}${m ? `<small>${nomRole(g.connus[i])}</small>` : ''}</span>`; }).join('')}</div>`;
const lune = (titre, texte) => `<div class="o-nuit"><i></i><h1>${titre}</h1><p>${texte}</p></div>`;
const PUBLIC = g => ({
  amour: [tr`Cupidon prend son arc`, tr`Tout le monde choisit un duo. Seul celui de Cupidon compte.`],
  nuit: [tr`Le village s'endort`, tr`Les loups-garous rôdent, la Voyante scrute les étoiles.`],
  potion: [tr`La Sorcière ouvre ses fioles`, tr`Sauver quelqu'un, éliminer quelqu'un, ou ne rien faire ?`],
})[g.phase];
export default {
  nom: 'Loups-garous', min: 5, max: 12, joueurs: '5 à 12 joueurs', genre: 'Rôles secrets',
  resume: 'Des loups-garous se cachent au village. Voyante, Sorcière, Chasseur et Cupidon ont chacun leur pouvoir.',
  regles: ['Chacun reçoit un rôle secret. Personne n\'a besoin de fermer les yeux ni de mener le jeu : l\'appli s\'en charge.', 'La nuit, tout le monde touche son écran, même sans pouvoir. Garde ton téléphone pour toi !', 'Le jour, discutez puis votez pour éliminer quelqu\'un. Son rôle est alors révélé.', 'Le village gagne s\'il élimine tous les loups. Les loups gagnent dès qu\'ils sont aussi nombreux que les autres.', 'Un loup amoureux de quelqu\'un du village ? Ces deux-là ne gagnent que s\'ils restent les deux derniers.', 'Le camp gagnant marque 3 points, et 1 de plus pour chaque personne encore en jeu.'],
  reglages: { debat: { nom: 'Débat', defaut: 120, choix: [[60, '1 min'], [120, '2 min'], [180, '3 min'], [300, '5 min']] }, amour: { nom: 'Cupidon (dès 6 joueurs)', defaut: 1, choix: [[1, 'Avec'], [0, 'Sans']] } },
  // Pendant la partie, une humeur trahirait un camp : seules les personnes éliminées sont tristes.
  ambiance: g => (g.phase === 'bilan' ? g.pts : g.phase === 'verdict' ? g.pts.map((_, i) => (g.partis.some(x => x[0] === i) ? -1 : null)) : null),
  debut({ n, reglages }) { return { m: 0, phase: 'role', roles: melanger(distribution(n, reglages.amour)), morts: [], partis: [], prets: {}, choix: {}, duo: {}, couple: null, vus: {}, potions: { vie: true, mort: true }, cible: null, sauve: false, poison: null, tire: false, pts: Array(n).fill(0) }; },
  action(e, p, a, ctx, hote) {
    if (hote && a.a === 'passer') { if (!FORCER[e.phase]) return false; FORCER[e.phase](e, ctx); return; }
    if (hote && a.a === 'suite') {
      if (e.phase === 'verdict') { if (campGagnant(e)) finir(e); else nuit(e, ctx); }
      else if (e.phase === 'bilan') e.fin = { titre: TITRES[e.gagne] };
      else return false;
      return;
    }
    if (p < 0) return false;
    if (a.a === 'pret' && e.phase === 'role') { e.prets[p] = 1; if (Object.keys(e.prets).length === ctx.n) ouvrir(e, ctx); return; }
    if (a.m !== e.m || !Number.isInteger(a.v) || a.v < -1 || a.v >= ctx.n || e.morts.includes(a.v)) return false;
    const r = e.roles[p];
    if (e.phase === 'tir') { if (a.a !== 'tir' || r !== 'chasseur') return false; return tirer(e, ctx, a.v < 0 ? null : a.v); }
    if (e.morts.includes(p)) return false;
    if (a.a === 'amour' && e.phase === 'amour' && a.v >= 0) {
      const d = (e.duo[p] ||= []);
      if (d.length === 2) return false;
      if (d.includes(a.v)) d.length = 0; else d.push(a.v);
      if (d.length === 2) { e.choix[p] = 1; if (tous(e)) unir(e, ctx); }
    } else if (a.a === 'nuit' && e.phase === 'nuit' && a.v >= 0 && a.v !== p) {
      // La meute peut changer d'avis pour se mettre d'accord ; pour les autres, le choix est définitif.
      if (p in e.choix && r !== 'loup') return false;
      if (r === 'loup' && loup(e, a.v)) return false;
      e.choix[p] = a.v;
      if (r === 'voyante') (e.vus[p] ||= {})[a.v] = e.roles[a.v];
      if (tous(e)) proie(e, ctx);
    } else if (a.a === 'potion' && e.phase === 'potion' && !(p in e.choix)) {
      if (r === 'sorciere') {
        if (a.quoi === 'vie') { if (!e.potions.vie || e.cible === null) return false; e.potions.vie = false; e.sauve = true; }
        else if (a.quoi === 'mort') { if (!e.potions.mort || a.v < 0 || a.v === p) return false; e.potions.mort = false; e.poison = a.v; }
        else if (a.quoi !== 'rien') return false;
        e.choix[p] = a.quoi;
      } else { if (a.v < 0 || a.v === p) return false; e.choix[p] = a.v; }
      if (tous(e)) aube(e, ctx);
    } else if (a.a === 'vote' && e.phase === 'jour' && a.v !== p) {
      e.votes[p] = a.v; if (Object.keys(e.votes).length === vivants(e).length) juger(e, ctx);
    } else return false;
  },
  tic(e, ctx) { if (!e.finA || ctx.now < e.finA) return false; FORCER[e.phase](e, ctx); return true; },
  vue(e, p) {
    const tout = e.phase === 'bilan', v = { phase: e.phase, m: e.m, pts: e.pts, morts: e.morts, finA: e.finA, total: e.total, loups: e.roles.filter(r => r === 'loup').length, jeu: [...new Set(e.roles)].sort(), connus: Object.fromEntries((tout ? e.roles.map((_, i) => i) : e.morts).map(i => [i, e.roles[i]])) };
    if (e.phase === 'role') v.faits = Object.keys(e.prets).map(Number);
    if (['amour', 'nuit', 'potion'].includes(e.phase)) v.faits = Object.keys(e.choix).map(Number);
    if (['jour', 'tir', 'verdict'].includes(e.phase)) v.partis = e.partis;
    if (e.phase === 'jour') Object.assign(v, { faits: Object.keys(e.votes).map(Number), vote: e.votes[p] ?? null });
    if (e.phase === 'verdict') v.votes = e.votes;
    if (tout) Object.assign(v, { gagne: e.gagne, gagnants: e.gagnants, couple: e.couple });
    if (p < 0) return v;
    const r = v.role = e.roles[p]; v.vus = e.vus[p] || {};
    if (r === 'loup') v.meute = e.roles.flatMap((x, i) => (x === 'loup' && i !== p ? [i] : []));
    if (e.couple?.includes(p)) v.amour = e.couple.find(i => i !== p);
    if (e.morts.includes(p)) return v;
    if (e.phase === 'amour') v.duo = e.duo[p] || [];
    if (e.phase === 'nuit' || e.phase === 'potion') v.choix = e.choix[p] ?? null;
    if (e.phase === 'nuit' && r === 'loup') v.avis = Object.fromEntries(v.meute.flatMap(i => (i in e.choix ? [[i, e.choix[i]]] : [])));
    if (e.phase === 'potion' && r === 'sorciere') Object.assign(v, { cible: e.cible, potions: e.potions });
    return v;
  },
  cle: g => `${g.phase}-${g.m}`,
  monTour: (g, p) => (g.phase === 'tir' ? g.role === 'chasseur' : ['amour', 'nuit', 'potion', 'jour'].includes(g.phase) && !g.morts.includes(p)),
  tele(g, x) {
    const haut = g.m ? tr`Nuit ${g.m}` : tr`Les rôles`, jour = tr`Jour ${g.m}`, chrono = g.finA ? x.chrono(g.finA, g.total) : '';
    if (g.phase === 'role') return { haut, c: `<h1>${tr`Découvre ton rôle en secret`}</h1><p>${g.loups > 1 ? tr`${g.loups} loups-garous se cachent parmi vous.` : tr`Un loup-garou se cache parmi vous.`}</p><ul class="t-liste l-roles">${g.jeu.filter(r => r !== 'villageois').map(r => `<li><div><b>${nomRole(r)}</b><small>${tr(ROLES[r][1])}</small></div></li>`).join('')}</ul>${presence(x, g.faits)}` };
    if (PUBLIC(g)) return { haut, c: `${chrono}${lune(...PUBLIC(g))}${place(g, x)}` };
    if (g.phase === 'tir') return { haut: jour, c: `${chrono}<h1>${tr`Le Chasseur a une dernière flèche`}</h1>${partis(g, x)}` };
    if (g.phase === 'jour') return { haut: jour, c: `${chrono}${matin(g, x)}<p>${tr`Discutez, puis votez sur votre téléphone.`}</p>${place(g, x)}` };
    if (g.phase === 'verdict') return { haut: jour, c: `${jugement(g, x)}${bulletins(g, x)}` };
    return { haut: tr`Fin de partie`, c: `<h1>${tr(TITRES[g.gagne])}</h1>${bilan(g, x)}` };
  },
  ecran(g, x) {
    const { p, nom, pastille, J } = x, mort = g.morts.includes(p), haut = !g.m ? tr`Les rôles` : g.phase === 'bilan' ? tr`Fin de partie` : g.phase === 'nuit' || g.phase === 'potion' ? tr`Nuit ${g.m}` : tr`Jour ${g.m}`;
    const chrono = g.finA && !x.tele ? x.chrono(g.finA, g.total) : '', moi = g.role ? `<p class="l-moi"><b>${nomRole(g.role)}</b>${g.amour !== undefined ? `<span>${tr`En couple avec ${nom(g.amour)}`}</span>` : ''}</p>` : '';
    const meute = g.meute?.length ? `<p>${tr`Ta meute : ${g.meute.map(nom).join(', ')}`}</p>` : '';
    // Le jour, rien sur l'écran ne doit trahir un rôle si quelqu'un regarde par-dessus l'épaule.
    const note = i => (g.phase === 'jour' ? '' : i in g.vus ? ` <small>${nomRole(g.vus[i])}</small>` : g.meute?.includes(i) ? ` <small>${nomRole('loup')}</small>` : '');
    const viser = (a, l, pris = [], plus = {}) => `<div class="reponses">${l.map(i => `<button class="choix ${pris.includes(i) ? 'pris' : ''}" ${x.envoi({ a, v: i, m: g.m, ...plus })}>${pastille(i)}<span>${nom(i)}${note(i)}</span></button>`).join('')}</div>`;
    const autres = J.map((_, i) => i).filter(i => i !== p && !g.morts.includes(i));
    if (g.phase === 'bilan') return { haut, c: `<h2>${tr(TITRES[g.gagne])}</h2>${p >= 0 && g.pts[p] ? `<p class="ok">+${pluriel(g.pts[p], 'point')}</p>` : ''}${x.tele ? '' : bilan(g, x)}`, pied: x.suite(tr`Voir le classement`) };
    if (g.phase === 'verdict') return { haut, c: x.tele ? `<h2>${g.partis.some(z => z[0] === p) ? tr`Tu es hors jeu` : tr`Le vote est terminé`}</h2>` : `${jugement(g, x)}${bulletins(g, x)}`, pied: x.suite(tr`Continuer`) };
    if (g.phase === 'tir') return { haut, c: `${chrono}${x.tele ? '' : partis(g, x)}${g.role === 'chasseur' ? `<h2>${tr`Qui emportes-tu avec toi ?`}</h2>${viser('tir', autres)}<button class="choix" ${x.envoi({ a: 'tir', v: -1, m: g.m })}><span>${tr`Personne`}</span></button>` : `<h2>${tr`Le Chasseur a une dernière flèche`}</h2>`}`, pied: g.role === 'chasseur' ? '' : x.attente(tr`Retenez votre souffle…`), passer: true };
    if (p < 0) return { haut, c: `${chrono}${place(g, x)}`, pied: '', passer: true };
    if (g.phase === 'role') {
      const ouvert = x.L.voir;
      return { haut, c: `<h2>${tr`Ton rôle secret`}</h2><button class="secret ${ouvert ? 'ouvert' : ''}" data-a="voir">${ouvert ? `<small>${tr`Tu es`}</small><b>${nomRole(g.role)}</b><span>${tr(ROLES[g.role][1])}</span>` : `<b>${tr`Touche pour voir`}</b><small>${tr`Vérifie que personne ne regarde`}</small>`}</button>${ouvert ? meute : ''}`, pied: g.faits.includes(p) ? x.attente(tr`En attente des autres`) : x.L.vu ? x.bouton(tr`C'est retenu`, { a: 'pret' }) : '', passer: true };
    }
    if (mort) return { haut, c: `${chrono}<h2>${tr`Tu es hors jeu`}</h2><p>${tr`Regarde la suite, mais ne dis rien !`}</p>${x.tele || g.phase !== 'jour' ? '' : matin(g, x)}`, pied: '', passer: true };
    const leurre = `<p class="doux">${tr`Ta réponse reste secrète et ne change rien : elle te rend discret.`}</p>`, dort = x.attente(tr`La nuit continue…`);
    if (g.phase === 'amour') {
      const fait = g.duo.length === 2, c = g.role === 'cupidon';
      return { haut, c: `${chrono}${moi}<h2>${c ? tr`Qui rends-tu amoureux ?` : tr`Quel duo irait bien ensemble ?`}</h2>${c ? `<p class="doux">${tr`Choisis deux personnes. Tu peux te choisir.`}</p>` : leurre}${fait ? `<p>${tr`Ton duo : ${g.duo.map(nom).join(' + ')}`}</p>` : viser('amour', J.map((_, i) => i), g.duo)}`, pied: fait ? dort : '', passer: true };
    }
    if (g.phase === 'nuit') {
      const fait = g.choix !== null, r = g.role;
      let c = `${chrono}${moi}<h2>${r === 'loup' ? tr`Qui sera votre proie ?` : r === 'voyante' ? tr`De qui veux-tu voir le rôle ?` : tr`Qui soupçonnes-tu ?`}</h2>`;
      if (r === 'loup') c += `${meute}${Object.entries(g.avis).map(([i, v]) => `<p>${tr`${nom(i)} propose ${nom(v)}`}</p>`).join('')}`;
      else if (r !== 'voyante') c += leurre;
      if (r === 'voyante' && fait) c += `<div class="annonce ${g.vus[g.choix] === 'loup' ? 'non' : 'oui'}">${tr`${nom(g.choix)} : ${nomRole(g.vus[g.choix])}`}</div>`;
      else if (!fait || r === 'loup') c += viser('nuit', autres.filter(i => !g.meute?.includes(i)), [g.choix]);
      else c += `<p>${tr`Ton choix : ${nom(g.choix)}`}</p>`;
      return { haut, c, pied: fait ? dort : '', passer: true };
    }
    if (g.phase === 'potion') {
      const fait = g.choix !== null;
      if (g.role !== 'sorciere') return { haut, c: `${chrono}${moi}<h2>${tr`À qui fais-tu confiance ?`}</h2>${leurre}${fait ? `<p>${tr`Ton choix : ${nom(g.choix)}`}</p>` : viser('potion', autres)}`, pied: fait ? dort : '', passer: true };
      const vie = g.potions.vie && g.cible !== null;
      return { haut, c: `${chrono}${moi}<h2>${g.cible === null ? tr`Les loups n'ont attaqué personne` : g.cible === p ? tr`Les loups t'ont attaqué !` : tr`Les loups ont attaqué ${nom(g.cible)}`}</h2>${fait ? `<p>${tr`C'est noté.`}</p>` : `<div class="pile">${vie ? `<button class="choix" ${x.envoi({ a: 'potion', quoi: 'vie', v: -1, m: g.m })}><span>${tr`Utiliser la potion de vie`}</span></button>` : ''}<button class="choix" ${x.envoi({ a: 'potion', quoi: 'rien', v: -1, m: g.m })}><span>${tr`Ne rien faire`}</span></button></div>${g.potions.mort ? `<h3>${tr`Ou verser le poison à…`}</h3>${viser('potion', autres, [], { quoi: 'mort' })}` : ''}`}`, pied: fait ? dort : '', passer: true };
    }
    return { haut, c: `${chrono}${x.tele ? '' : matin(g, x)}<h2>${tr`Qui veux-tu éliminer ?`}</h2>${viser('vote', autres, [g.vote])}<button class="choix ${g.vote === -1 ? 'pris' : ''}" ${x.envoi({ a: 'vote', v: -1, m: g.m })}><span>${tr`Personne`}</span></button>`, pied: x.attente(g.vote === null ? tr`Discutez, puis votez` : tr`Tu peux encore changer d'avis`), passer: true };
  },
};

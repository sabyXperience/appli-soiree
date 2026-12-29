import { tr } from '../langue.js';
import { BLAGUES } from '../blagues.js';
import { melanger, esc, pluriel, glisser } from '../outils.js';

// À chaque manche, un joueur raconte et un autre doit rester de marbre. En un tour, chacun fait les deux.
function poser(e, { n }) {
  const k = e.m % n, tour = Math.floor(e.m / n);
  Object.assign(e, { m: e.m + 1, phase: 'duel', rieur: e.ordre[k], marbre: e.ordre[(k + 1 + tour % (n - 1)) % n], votes: [], blague: null, passees: 0, ri: null });
}
function finir(e, ri) { e.phase = 'verdict'; delete e.finA; e.ri = ri; e.pts[ri ? e.rieur : e.marbre] += 2; }
const majorite = n => Math.floor((n - 2) / 2) + 1;
export default {
  nom: 'Pince-sans-rire', min: 2, max: 12, joueurs: '2 à 12 joueurs', genre: 'Fou rire',
  resume: 'Raconte des blagues à la personne en face. Si elle rit, elle a perdu.',
  regles: ['Face à face : une personne raconte des blagues, l\'autre n\'a pas le droit de rire, ni même de sourire.', 'Les blagues s\'affichent sur le téléphone de celui qui raconte. Il peut aussi inventer les siennes et faire des grimaces.', 'Les autres surveillent : si la majorité signale un rire, 2 points pour le comique. Sinon, 2 points pour le visage de marbre.'],
  reglages: { tours: { nom: 'Tours', defaut: 1, choix: [[1, '1'], [2, '2'], [3, '3']] }, temps: { nom: 'Temps', defaut: 60, choix: [[30, '30 s'], [60, '60 s'], [90, '90 s']] } },
  // Un retardataire entre à la manche suivante : il passe à la fin du tour, et chacun garde le sien.
  reste: e => e.sur - e.m,
  entrer(e, p) { const n = e.ordre.length, reste = e.sur - e.m; e.ordre = glisser(e.ordre, e.m, p, (reste - 1) % n + 1); e.sur += Math.ceil(reste / n); },
  debut(ctx) { const e = { m: 0, sur: ctx.n * ctx.reglages.tours, ordre: melanger(Array(ctx.n).keys()), pts: Array(ctx.n).fill(0) }; poser(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    const { n, now, reglages, tirer } = ctx;
    if (hote && a.a === 'suite' && e.phase === 'verdict') { if (e.m >= e.sur) e.fin = { titre: 'Fini de rire' }; else poser(e, ctx.accueillir(e)); return; }
    if (hote && a.a === 'passer' && e.phase === 'duel') { if (e.m >= e.sur) e.fin = { titre: 'Fini de rire' }; else poser(e, ctx.accueillir(e)); return; }
    if (hote && a.a === 'passer' && e.phase === 'jeu') return finir(e, false);
    if (p < 0 || a.m !== e.m) return false;
    if (a.a === 'go' && e.phase === 'duel' && p === e.rieur) { e.phase = 'jeu'; [e.blague] = tirer('blagues', BLAGUES); e.passees = 1; e.finA = now + reglages.temps * 1000; }
    else if (e.phase !== 'jeu') return false;
    else if (a.a === 'autre' && p === e.rieur && a.k === e.passees) { [e.blague] = tirer('blagues', BLAGUES); e.passees++; }
    else if (a.a === 'ri' && p === e.marbre) finir(e, true);
    else if (a.a === 'vu' && p !== e.marbre && p !== e.rieur) {
      e.votes = e.votes.includes(p) ? e.votes.filter(q => q !== p) : [...e.votes, p];
      if (e.votes.length >= majorite(n)) finir(e, true);
    } else return false;
  },
  tic(e, { now }) { if (!e.finA || now < e.finA) return false; finir(e, false); return true; },
  vue(e, p, { reglages, n }) {
    const v = { phase: e.phase, m: e.m, sur: e.sur, rieur: e.rieur, marbre: e.marbre, pts: e.pts, finA: e.finA, total: reglages.temps, votes: e.votes, faut: majorite(n) };
    if (e.phase === 'verdict') v.ri = e.ri;
    if (e.phase === 'jeu' && p === e.rieur) { v.blague = e.blague; v.k = e.passees; }
    return v;
  },
  cle: g => `${g.phase}-${g.m}`,
  monTour: (g, p) => g.phase === 'duel' && (p === g.rieur || p === g.marbre),
  tele(g, x) {
    const { nom, pastille } = x, cote = (i, r, gagne) => `<div class="${gagne ? 'gagne' : ''}">${pastille(i, 'geant')}<b>${nom(i)}</b><small>${r}</small></div>`;
    const duel = `<div class="t-duel">${cote(g.rieur, tr`raconte`, g.ri === true)}<span>${tr`VS`}</span>${cote(g.marbre, tr`reste de marbre`, g.ri === false)}</div>`;
    const c = g.phase === 'duel' ? `<h1>${tr`Face à face !`}</h1>${duel}<p>${tr`Installez-vous l'un en face de l'autre.`}</p>`
      : g.phase === 'jeu' ? `${x.chrono(g.finA, g.total)}${duel}<h1>${tr`Interdit de rire !`}</h1>${g.votes.length ? `<p>${tr`${pluriel(g.votes.length, 'rire')} signalé sur ${g.faut}`}</p>` : ''}`
      : `<h1>${g.ri ? tr`${nom(g.marbre)} a craqué !` : tr`${nom(g.marbre)} n'a pas ri !`}</h1>${duel}<p>${tr`+2 pour ${nom(g.ri ? g.rieur : g.marbre)}`}</p>`;
    return { haut: tr`Duel ${g.m} sur ${g.sur}`, c };
  },
  ecran(g, x) {
    const { p, nom, pastille } = x, rieur = p === g.rieur, marbre = p === g.marbre, duel = `<div class="duel">${pastille(g.rieur, 'xl')}<span>${tr`VS`}</span>${pastille(g.marbre, 'xl')}</div>`;
    let c, pied = '';
    if (g.phase === 'duel') {
      c = `${x.tele ? '' : duel}<h2>${rieur ? tr`Fais rire ${nom(g.marbre)}` : marbre ? tr`Ne ris surtout pas face à ${nom(g.rieur)}` : tr`${nom(g.rieur)} doit faire rire ${nom(g.marbre)}`}</h2><p class="doux">${rieur ? tr`Tes blagues s'afficheront ici.` : marbre ? tr`Pas de sourire, et on regarde l'autre dans les yeux.` : tr`Surveille bien le visage de marbre.`}</p>`;
      pied = rieur ? x.bouton(tr`C'est parti`, { a: 'go', m: g.m }) : x.attente(tr`${nom(g.rieur)} lance le chrono`);
    } else if (g.phase === 'jeu') {
      c = `${x.tele ? '' : x.chrono(g.finA, g.total)}`;
      if (rieur) { c += `<div class="papier blague"><small>${tr`Visible sur ton écran seulement`}</small><p>${esc(tr(g.blague[0]))}</p><b>${esc(tr(g.blague[1]))}</b></div>`; pied = x.bouton(tr`Une autre blague`, { a: 'autre', k: g.k, m: g.m }); }
      else if (marbre) { c += `<h2>${tr`Ne ris pas !`}</h2>`; pied = x.bouton(tr`J'ai craqué`, { a: 'ri', m: g.m }, 'danger'); }
      else if (p >= 0) { const vu = g.votes.includes(p); c += `<h2>${tr`Est-ce que ${nom(g.marbre)} a ri ?`}</h2><p class="doux">${tr`${pluriel(g.votes.length, 'rire')} signalé sur ${g.faut}`}</p>`; pied = x.bouton(vu ? tr`Annuler mon signalement` : tr`Rire repéré !`, { a: 'vu', m: g.m }, vu ? 'second' : 'danger'); }
      else c += `<h2>${tr`Interdit de rire !`}</h2>`;
    } else {
      c = `${x.tele ? '' : duel}<h2 class="${(g.ri ? rieur : marbre) ? 'ok' : ''}">${g.ri ? tr`${nom(g.marbre)} a craqué !` : tr`${nom(g.marbre)} n'a pas ri !`}</h2><p>${tr`+2 pour ${nom(g.ri ? g.rieur : g.marbre)}`}</p>`;
      pied = x.suite(g.m >= g.sur ? tr`Voir le classement` : tr`Duel suivant`);
    }
    return { haut: tr`Duel ${g.m} sur ${g.sur}`, c, pied, passer: g.phase !== 'verdict' };
  },
};

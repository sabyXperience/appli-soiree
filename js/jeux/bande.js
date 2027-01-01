import { tr } from '../langue.js';
import { melanger, esc, pluriel, presence } from '../outils.js';
import { cases, boutons } from './quiz.js';

// Le quiz que le groupe écrit lui-même. Les textes des joueurs s'affichent tels quels, jamais traduits.
const TEMPS = 25;
export const LONG_Q = 90, LONG_R = 30;
const net = (t, max) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const meme = (a, b) => a.toLocaleLowerCase() === b.toLocaleLowerCase();
// Rend { q, r } (la bonne réponse d'abord), ou la raison du refus.
export function verifier(q, r) {
  q = net(q, LONG_Q); r = (Array.isArray(r) ? r : []).slice(0, 4).map(t => net(t, LONG_R));
  if (!q || !r[0]) return 'manque';
  const faux = r.slice(1).filter(Boolean);
  if (faux.length < 2) return 'faux';
  const l = [r[0], ...faux];
  return l.some((t, i) => l.some((z, k) => k < i && meme(t, z))) ? 'double' : { q, r: l };
}
const envoyees = (e, p) => (e.qs[p] || []).filter(x => x && !x.ote).length;
const faits = (e, par) => e.qs.map((_, p) => p).filter(p => envoyees(e, p) >= par);
function poser(e, { n, now }) {
  const [p, k] = e.ordre[e.m], { q, r } = e.qs[p][k], choix = melanger(r);
  Object.assign(e, { m: e.m + 1, phase: 'jouer', auteur: p, q, choix, bon: choix.indexOf(r[0]), rep: {}, file: [], gain: Array(n).fill(0), finA: now + TEMPS * 1000 });
}
// Une question de chacun, puis la deuxième : la même personne ne passe pas deux fois de suite si on peut l'éviter.
function ouvrir(e, ctx) {
  const tours = [0, 1].map(k => melanger(e.qs.map((l, p) => [p, k]).filter(([p]) => e.qs[p][k] && !e.qs[p][k].ote)));
  if (tours[1].length > 1 && tours[0].at(-1)?.[0] === tours[1][0][0]) tours[1].push(tours[1].shift());
  e.ordre = tours.flat();
  if (!e.ordre.length) e.fin = { titre: 'Aucune question cette fois' }; else poser(e, ctx.accueillir(e));
}
function corriger(e) {
  e.phase = 'verdict'; delete e.finA;
  const justes = e.file.filter(p => e.rep[p] === e.bon);
  justes.forEach((p, k) => { e.gain[p] = k ? 2 : 3; });
  // Une bonne question partage la table : ni trop facile, ni introuvable.
  if (justes.length && justes.length < e.gain.length - 1) e.gain[e.auteur] = 2;
  e.gain.forEach((g, p) => { e.pts[p] += g; });
}
const de = (g, x) => `<p class="q-de">${x.pastille(g.auteur)}<span>${tr`Une question de ${x.nom(g.auteur)}`}</span></p>`;
const bilan = (g, x) => { const p = g.gain.findIndex((v, i) => v === 3 && i !== g.auteur); return `<p>${p < 0 ? tr`Personne n'a trouvé` : tr`${x.nom(p)} a été plus rapide que tout le monde`}${g.gain[g.auteur] ? `<br>${tr`Bien vu : la question de ${x.nom(g.auteur)} a partagé la table, +2`}` : ''}</p>`; };
export default {
  nom: 'Le Quiz de la Bande', min: 3, max: 12, joueurs: '3 à 12 joueurs', genre: 'Vos questions',
  resume: 'Chacun écrit une question sur le groupe, l\'appli en fait un quiz.',
  regles: ['Écris en secret une question sur le groupe, avec la bonne réponse et des fausses.', 'Les questions sont mélangées. Tout le monde répond, sauf la personne qui l\'a écrite.', 'Une bonne réponse rapporte 2 points, 3 à la plus rapide. Ta question te rapporte 2 points si certains trouvent et d\'autres non.'],
  reglages: { par: { nom: 'Questions par personne', defaut: 2, choix: [[1, '1'], [2, '2']] } },
  reste: e => (e.phase === 'ecrire' ? 1 : e.ordre.length - e.m), // un retardataire entre à la question suivante
  entrer(e) { e.qs.push([]); },
  debut: ({ n }) => ({ m: 0, phase: 'ecrire', pts: Array(n).fill(0), qs: Array.from({ length: n }, () => []), ordre: [] }),
  action(e, p, a, ctx, hote) {
    const { par } = ctx.reglages;
    if (hote && a.a === 'passer' && e.phase !== 'verdict') e.phase === 'ecrire' ? ouvrir(e, ctx) : corriger(e);
    else if (hote && a.a === 'suite' && e.phase === 'verdict') { if (e.m >= e.ordre.length) e.fin = { titre: 'Vous n\'avez plus de secrets' }; else poser(e, ctx.accueillir(e)); }
    else if (p < 0) return false;
    else if (a.a === 'question' && e.phase === 'ecrire' && Number.isInteger(a.k) && a.k >= 0 && a.k < par && a.k <= e.qs[p].length) {
      const x = verifier(a.q, a.r);
      if (typeof x === 'string') return false;
      e.qs[p][a.k] = x;
      if (faits(e, par).length === ctx.n) ouvrir(e, ctx);
    } else if (a.a === 'reprendre' && e.phase === 'ecrire' && e.qs[p][a.k]) e.qs[p][a.k].ote = true;
    else if (a.a === 'rep' && e.phase === 'jouer' && a.m === e.m && p !== e.auteur && !(p in e.rep) && Number.isInteger(a.k) && e.choix[a.k] !== undefined) {
      e.rep[p] = a.k; e.file.push(p); if (e.file.length === ctx.n - 1) corriger(e);
    } else return false;
  },
  tic(e, { now }) { if (!e.finA || now < e.finA) return false; corriger(e); return true; },
  vue(e, p, { reglages: { par } }) {
    if (e.phase === 'ecrire') {
      const v = { phase: 'ecrire', m: 0, pts: e.pts, par, faits: faits(e, par) };
      if (p < 0) return v;
      // La question à écrire : une question reprise pour la corriger, sinon la prochaine.
      const l = e.qs[p], k = Array.from({ length: par }, (_, i) => i).find(i => !l[i] || l[i].ote);
      return { ...v, mes: l.slice(0, par).map(({ q, r, ote }) => ({ q, r: r[0], ote: !!ote })), ...(k !== undefined && { page: { k, q: l[k]?.q || '', r: l[k]?.r || [] } }) };
    }
    const v = { phase: e.phase, m: e.m, sur: e.ordre.length, q: e.q, choix: e.choix, auteur: e.auteur, libre: true, pts: e.pts, finA: e.finA, total: TEMPS };
    return e.phase === 'jouer' ? { ...v, faits: e.file, moi: e.rep[p] ?? null } : { ...v, bon: e.bon, rep: e.rep, gain: e.gain };
  },
  etapes: g => (g.phase === 'verdict' ? 1 : 0),
  cle: g => `${g.phase}-${g.m}`,
  monTour: (g, p) => (g.phase === 'ecrire' ? !g.faits.includes(p) : g.phase === 'jouer' && p !== g.auteur),
  tele(g, x) {
    if (g.phase === 'ecrire') return { haut: tr`Vos questions`, c: `<h1>${tr`Écrivez vos questions sur le groupe`}</h1><p>${tr`Un souvenir, une manie, un petit secret que tout le monde peut entendre.`}</p>${presence(x, g.faits)}` };
    const q = `${de(g, x)}<div class="evenement">${esc(g.q)}</div>`;
    return { haut: tr`Question ${g.m} sur ${g.sur}`, c: g.phase === 'jouer' ? `${x.chrono(g.finA, g.total)}${q}${cases(g, x)}${presence({ ...x, J: x.J.filter((_, i) => i !== g.auteur), pastille: (i, ...r) => x.pastille(i < g.auteur ? i : i + 1, ...r) }, g.faits.map(i => (i < g.auteur ? i : i - 1)))}` : `${q}${cases(g, x)}${bilan(g, x)}` };
  },
  ecran(g, x) {
    const { p } = x;
    if (g.phase === 'ecrire') {
      const l = (g.mes || []).map((z, k) => (z.ote ? '' : `<div class="fiche"><div><b>${esc(z.q)}</b><span>${tr`Réponse : ${esc(z.r)}`}</span></div><button class="mini" ${x.envoi({ a: 'reprendre', k })}>${tr`Corriger`}</button></div>`)).join('');
      return { haut: tr`Vos questions`, c: p < 0 ? '' : `${g.page ? x.questionnaire(g.page, g.par) : ''}${l ? `<div class="fiches">${l}</div>` : ''}`, pied: p >= 0 && !g.page ? x.attente(tr`Tes questions sont prêtes`) : '', passer: true };
    }
    const q = x.tele ? '' : `${de(g, x)}<div class="evenement">${esc(g.q)}</div>`;
    let c, pied = '';
    if (g.phase === 'jouer') {
      c = `${x.tele ? '' : x.chrono(g.finA, g.total)}${q}${p === g.auteur ? `<p>${tr`C'est ta question : garde la réponse pour toi.`}</p>${x.tele ? '' : cases(g, x)}` : boutons(g, x)}`;
      if (g.moi !== null) pied = x.attente(tr`Réponse envoyée`);
    } else {
      const gain = g.gain[p];
      c = `<h2 class="${gain ? 'ok' : ''}">${p < 0 ? tr`La réponse` : gain ? `+${pluriel(gain, 'point')}` : p === g.auteur ? tr`Ta question n'a pas partagé la table` : g.rep[p] === undefined ? tr`Trop tard` : tr`Raté`}</h2>${x.tele ? '' : `${q}${cases(g, x)}${bilan(g, x)}`}`;
      pied = x.suite(g.m >= g.sur ? tr`Voir le classement` : tr`Question suivante`);
    }
    return { haut: tr`Question ${g.m} sur ${g.sur}`, c, pied, passer: g.phase === 'jouer' };
  },
};

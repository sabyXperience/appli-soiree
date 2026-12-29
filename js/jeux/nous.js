import { tr } from '../langue.js';
import { NOUS } from '../contenu2.js';
import { melanger, esc, pluriel, presence, apres } from '../outils.js';

function poser(e, { tirer, now }) {
  Object.assign(e, { m: e.m + 1, phase: 'vote', q: tirer('nous', NOUS)[0], votes: {}, finA: now + 40000 });
}
function depouiller(e, n) {
  const total = Array(n).fill(0);
  for (const v of Object.values(e.votes)) total[v]++;
  const top = Math.max(...total);
  e.elus = top ? total.flatMap((t, i) => (t === top ? [i] : [])) : [];
  for (const p in e.votes) if (e.elus.includes(e.votes[p])) e.pts[p] += e.elus.length === 1 ? 2 : 1;
  e.phase = 'verdict'; delete e.finA;
}
const gainDe = (g, p) => (g.votes[p] !== undefined && g.elus.includes(g.votes[p]) ? (g.elus.length === 1 ? 2 : 1) : 0);
function urne(g, { J, nom, pastille }) {
  const pour = J.map((_, i) => Object.keys(g.votes).filter(q => g.votes[q] === i).map(Number));
  return `<ul class="reveles rideau">${J.map((_, i) => i).filter(i => pour[i].length).sort((a, b) => pour[a].length - pour[b].length).map((i, k, l) => `<li class="${g.elus.includes(i) ? 'juste' : ''}" ${apres(k, l.length)}><div>${pastille(i)}<b>${nom(i)}</b><small>${pluriel(pour[i].length, 'vote')}</small></div><span>${pour[i].map(q => pastille(q)).join('')}</span></li>`).join('')}</ul>`;
}
const titre = (g, nom) => (!g.elus.length ? tr`Personne n'a voté` : g.elus.length === 1 ? tr`C'est ${nom(g.elus[0])} !` : tr`Égalité : ${g.elus.map(nom).join(', ')}`);
export default {
  nom: 'Qui de nous\u00a0?', min: 3, max: 12, joueurs: '3 à 12 joueurs', genre: 'Entre amis',
  resume: 'Une question sur le groupe, un vote secret : pensez-vous tous à la même personne ?',
  regles: ['Une question apparaît. Vote en secret pour la personne du groupe qui y correspond le mieux.', 'Tu peux voter pour toi. Quand tout le monde a voté, les votes sont révélés.', 'Voter comme la majorité rapporte 2 points, ou 1 point en cas d\'égalité.'],
  reglages: { questions: { nom: 'Questions', defaut: 8, choix: [[5, '5'], [8, '8'], [12, '12']] } },
  reste: (e, r) => r.questions - e.m, // un retardataire entre à la manche suivante
  debut(ctx) { const e = { m: 0, pts: Array(ctx.n).fill(0) }; poser(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    if (hote && a.a === 'passer' && e.phase === 'vote') depouiller(e, ctx.n);
    else if (hote && a.a === 'suite' && e.phase === 'verdict') { if (e.m >= ctx.reglages.questions) e.fin = { titre: 'Vous vous connaissez bien' }; else poser(e, ctx.accueillir(e)); }
    else if (p >= 0 && a.a === 'vote' && e.phase === 'vote' && a.m === e.m && Number.isInteger(a.v) && a.v >= 0 && a.v < ctx.n) {
      e.votes[p] = a.v; if (Object.keys(e.votes).length === ctx.n) depouiller(e, ctx.n);
    } else return false;
  },
  tic(e, { now, n }) { if (!e.finA || now < e.finA) return false; depouiller(e, n); return true; },
  vue(e, p, { reglages }) {
    const v = { phase: e.phase, m: e.m, sur: reglages.questions, q: e.q, pts: e.pts, finA: e.finA, total: 40 };
    if (e.phase === 'vote') Object.assign(v, { faits: Object.keys(e.votes).map(Number), vote: e.votes[p] ?? null }); else Object.assign(v, { votes: e.votes, elus: e.elus });
    return v;
  },
  etapes: g => (g.phase === 'vote' ? 0 : new Set(Object.values(g.votes)).size), // lignes dévoilées une à une
  cle: g => `${g.phase}-${g.m}`,
  monTour: g => g.phase === 'vote',
  tele(g, x) {
    const q = `<div class="evenement">${esc(tr(g.q))}</div>`;
    return { haut: tr`Question ${g.m} sur ${g.sur}`, c: g.phase === 'vote' ? `${x.chrono(g.finA, g.total)}${q}<p>${tr`Votez en secret sur votre téléphone.`}</p>${presence(x, g.faits)}` : `${q}<h1>${x.suspense ? '…' : titre(g, x.nom)}</h1>${urne(g, x)}` };
  },
  ecran(g, x) {
    const { p, J, nom, pastille } = x;
    let c = x.tele && g.phase !== 'vote' ? '' : `<div class="evenement">${esc(tr(g.q))}</div>`, pied = '';
    if (g.phase === 'vote') {
      c = `${x.tele ? '' : x.chrono(g.finA, g.total)}${c}<div class="reponses">${J.map((_, i) => `<button class="choix ${g.vote === i ? 'pris' : ''}" ${p < 0 ? 'disabled' : ''} ${x.envoi({ a: 'vote', v: i, m: g.m })}>${pastille(i)}<span>${nom(i)}</span></button>`).join('')}</div>`;
    } else {
      const gain = gainDe(g, p);
      c += `<h2>${titre(g, nom)}</h2>${p < 0 ? '' : `<p class="${gain ? 'ok' : 'doux'}">${gain ? tr`Comme la majorité, +${gain}` : tr`Tu n'as pas voté comme la majorité.`}</p>`}${x.tele ? '' : urne(g, x)}`;
      pied = x.suite(g.m >= g.sur ? tr`Voir le classement` : tr`Question suivante`);
    }
    return { haut: tr`Question ${g.m} sur ${g.sur}`, c, pied, passer: g.phase === 'vote' };
  },
};

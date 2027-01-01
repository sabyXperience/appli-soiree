import { tr } from '../langue.js';
import { QUIZ, GENRES } from '../quiz.js';
import { melanger, esc, pluriel, presence } from '../outils.js';

const TEMPS = 20, GENRE = new Map(QUIZ.map((q, i) => [q, GENRES[i]]));
// La question est-elle du thème et du niveau demandés ?
const convient = ({ theme, niveau }) => q => { const [t, n] = GENRE.get(q); return (theme === 'tout' || t === theme) && (niveau === 'tous' || n === niveau); };
function poser(e, { n, now, tirer, reglages }) {
  const [q, bonne, ...autres] = tirer('quiz', QUIZ, 1, convient(reglages))[0], choix = melanger([bonne, ...autres]);
  Object.assign(e, { m: e.m + 1, phase: 'jouer', q, choix, bon: choix.indexOf(bonne), rep: {}, ordre: [], gain: Array(n).fill(0), finA: now + TEMPS * 1000 });
}
function corriger(e) {
  e.phase = 'verdict'; delete e.finA;
  const justes = e.ordre.filter(p => e.rep[p] === e.bon);
  justes.forEach((p, k) => { e.gain[p] = k ? 2 : 3; e.pts[p] += e.gain[p]; });
}
const LETTRES = 'ABCD';
// Les textes écrits par les joueurs (libre) ne passent pas par la traduction.
const mot = (g, t) => esc(g.libre ? t : tr(t));
export const cases = (g, x) => `<ul class="q-choix">${g.choix.map((t, k) => `<li class="q-${k} ${g.phase === 'verdict' ? (k === g.bon ? 'juste' : 'pale') : ''}"><i>${LETTRES[k]}</i><b>${mot(g, t)}</b>${g.phase === 'verdict' ? `<span>${x.J.map((_, i) => i).filter(i => g.rep[i] === k).map(i => x.pastille(i)).join('')}</span>` : ''}</li>`).join('')}</ul>`;
export const boutons = (g, x) => `<div class="q-choix">${g.choix.map((t, k) => `<button class="choix q-${k} ${g.moi === k ? 'pris' : g.moi !== null ? 'pale' : ''}" ${x.p < 0 || g.moi !== null ? 'disabled' : ''} ${x.envoi({ a: 'rep', k, m: g.m })}><i>${LETTRES[k]}</i><b>${mot(g, t)}</b></button>`).join('')}</div>`;
const eclair = (g, x) => { const p = g.gain.indexOf(3); return p < 0 ? tr`Personne n'a trouvé` : tr`${x.nom(p)} a été plus rapide que tout le monde`; };
export default {
  nom: 'Quiz Éclair', min: 2, max: 12, joueurs: '2 à 12 joueurs', genre: 'Culture',
  resume: 'Quatre réponses, une seule est bonne : la vitesse compte.',
  regles: ['Une question s\'affiche avec quatre réponses. Une seule est bonne.', 'Tu as 20 secondes, et ton premier choix est définitif.', 'Une bonne réponse rapporte 2 points, et 3 à la personne la plus rapide.'],
  reglages: {
    theme: { nom: 'Thème', defaut: 'tout', choix: [['tout', 'Un peu de tout'], ['g', 'Géographie'], ['h', 'Histoire et arts'], ['s', 'Sciences et nature'], ['c', 'Cinéma et livres'], ['m', 'Musique'], ['p', 'Sport']] },
    niveau: { nom: 'Difficulté', defaut: 'tous', choix: [['tous', 'Mélangée'], ['1', 'Facile'], ['2', 'Difficile']] },
    questions: { nom: 'Questions', defaut: 10, choix: [[6, '6'], [10, '10'], [15, '15']] },
  },
  reste: (e, r) => r.questions - e.m, // un retardataire entre à la manche suivante
  debut(ctx) { const e = { m: 0, pts: Array(ctx.n).fill(0) }; poser(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    if (hote && a.a === 'passer' && e.phase === 'jouer') corriger(e);
    else if (hote && a.a === 'suite' && e.phase === 'verdict') { if (e.m >= ctx.reglages.questions) e.fin = { titre: 'Les cerveaux fument' }; else poser(e, ctx.accueillir(e)); }
    else if (p >= 0 && a.a === 'rep' && e.phase === 'jouer' && a.m === e.m && !(p in e.rep) && Number.isInteger(a.k) && a.k >= 0 && a.k < 4) {
      e.rep[p] = a.k; e.ordre.push(p); if (e.ordre.length === ctx.n) corriger(e);
    } else return false;
  },
  tic(e, { now }) { if (!e.finA || now < e.finA) return false; corriger(e); return true; },
  vue(e, p, { reglages }) {
    const v = { phase: e.phase, m: e.m, sur: reglages.questions, q: e.q, choix: e.choix, pts: e.pts, finA: e.finA, total: TEMPS };
    return e.phase === 'jouer' ? { ...v, faits: e.ordre, moi: e.rep[p] ?? null } : { ...v, bon: e.bon, rep: e.rep, gain: e.gain };
  },
  etapes: g => (g.phase === 'verdict' ? 1 : 0),
  cle: g => `${g.phase}-${g.m}`,
  monTour: g => g.phase === 'jouer',
  tele(g, x) {
    const q = `<div class="evenement">${esc(tr(g.q))}</div>`;
    return { haut: tr`Question ${g.m} sur ${g.sur}`, c: g.phase === 'jouer' ? `${x.chrono(g.finA, g.total)}${q}${cases(g, x)}${presence(x, g.faits)}` : `${q}${cases(g, x)}<p>${eclair(g, x)}</p>` };
  },
  ecran(g, x) {
    const { p } = x, q = x.tele ? '' : `<div class="evenement">${esc(tr(g.q))}</div>`;
    let c, pied = '';
    if (g.phase === 'jouer') {
      c = `${x.tele ? '' : x.chrono(g.finA, g.total)}${q}${boutons(g, x)}`;
      if (g.moi !== null) pied = x.attente(tr`Réponse envoyée`);
    } else {
      const gain = g.gain[p];
      c = `<h2 class="${gain ? 'ok' : ''}">${p < 0 ? tr`La réponse` : gain ? `+${pluriel(gain, 'point')}` : g.rep[p] === undefined ? tr`Trop tard` : tr`Raté`}</h2>${x.tele ? '' : `${q}${cases(g, x)}<p>${eclair(g, x)}</p>`}`;
      pied = x.suite(g.m >= g.sur ? tr`Voir le classement` : tr`Question suivante`);
    }
    return { haut: tr`Question ${g.m} sur ${g.sur}`, c, pied, passer: g.phase === 'jouer' };
  },
};

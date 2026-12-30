import { tr } from '../langue.js';
import { THEMES } from '../contenu3.js';
import { melanger, esc, norm, maj, pluriel, proche, presence, apres, memeSens, motDe } from '../outils.js';

// Ce thème n'a de sens que dans une seule langue.
const RIME = 'Un mot qui rime avec chat';
function poser(e, { tirer, n, now, langues = [] }) {
  Object.assign(e, { m: e.m + 1, phase: 'ecrire', q: tirer('idee', new Set(langues).size > 1 ? THEMES.filter(t => t !== RIME) : THEMES)[0], textes: {}, groupes: [], gain: Array(n).fill(0), finA: now + 35000 });
}
function comparer(e, { langues = [] }) {
  e.phase = 'verdict'; delete e.finA;
  for (const [p, t] of Object.entries(e.textes)) { const g = e.groupes.find(x => proche(t, x.t) || proche(x.t, t) || x.q.some(q => memeSens(t, langues[p], e.textes[q], langues[q]))); if (g) g.q.push(+p); else e.groupes.push({ t, q: [+p] }); }
  e.groupes.sort((a, b) => b.q.length - a.q.length);
  for (const g of e.groupes) for (const p of g.q) { e.gain[p] = Math.min(4, g.q.length - 1); e.pts[p] += e.gain[p]; }
}
const groupes = (g, x) => `<ul class="reveles rideau">${g.groupes.map((z, k, l) => `<li class="${z.q.length > 1 ? 'juste' : ''}" ${apres(l.length - 1 - k, l.length)}><div><b>${motDe(z.t, x.J[z.q[0]]?.l)}</b><small>${z.q.length > 1 ? tr`+${Math.min(4, z.q.length - 1)} chacun` : tr`réponse unique`}</small></div><span>${z.q.map(i => x.pastille(i)).join('')}</span></li>`).join('')}</ul>`;
export default {
  nom: 'Même idée', min: 3, max: 12, joueurs: '3 à 12 joueurs', genre: 'Télépathie',
  resume: 'Un thème, un mot : écris la même chose que les autres.',
  regles: ['Un thème apparaît. Écris le premier mot qui te vient, sans parler.', 'Le but n\'est pas d\'être original, mais de penser comme les autres !', 'Tu gagnes 1 point par personne qui a écrit la même chose que toi, jusqu\'à 4.'],
  reglages: { themes: { nom: 'Thèmes', defaut: 8, choix: [[5, '5'], [8, '8'], [12, '12']] } },
  reste: (e, r) => r.themes - e.m, // un retardataire entre à la manche suivante
  debut(ctx) { const e = { m: 0, pts: Array(ctx.n).fill(0) }; poser(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    if (hote && a.a === 'passer' && e.phase === 'ecrire') comparer(e, ctx);
    else if (hote && a.a === 'suite' && e.phase === 'verdict') { if (e.m >= ctx.reglages.themes) e.fin = { titre: 'Les grands esprits se rencontrent' }; else poser(e, ctx.accueillir(e)); }
    else if (p >= 0 && a.a === 'mot' && e.phase === 'ecrire' && a.m === e.m) {
      const t = String(a.texte || '').trim().slice(0, 24);
      if (!norm(t)) return false;
      e.textes[p] = maj(t); if (Object.keys(e.textes).length === ctx.n) comparer(e, ctx);
    } else return false;
  },
  tic(e, ctx) { if (!e.finA || ctx.now < e.finA) return false; comparer(e, ctx); return true; },
  vue(e, p, { reglages }) {
    const v = { phase: e.phase, m: e.m, sur: reglages.themes, q: e.q, pts: e.pts, finA: e.finA, total: 35 };
    return e.phase === 'ecrire' ? { ...v, faits: Object.keys(e.textes).map(Number), moi: e.textes[p] ?? null } : { ...v, groupes: e.groupes, gain: e.gain };
  },
  etapes: g => (g.phase === 'ecrire' ? 0 : g.groupes.length), // lignes dévoilées une à une
  cle: g => `${g.phase}-${g.m}`,
  monTour: g => g.phase === 'ecrire',
  tele(g, x) {
    const q = `<div class="evenement">${esc(tr(g.q))}</div>`;
    return { haut: tr`Thème ${g.m} sur ${g.sur}`, c: g.phase === 'ecrire' ? `${x.chrono(g.finA, g.total)}${q}<h1>${tr`Pensez comme les autres !`}</h1>${presence(x, g.faits)}` : `${q}${g.groupes.length ? groupes(g, x) : `<h1>${tr`Personne n'a répondu`}</h1>`}` };
  },
  ecran(g, x) {
    const q = `<div class="evenement">${esc(tr(g.q))}</div>`;
    let c, pied = '';
    if (g.phase === 'ecrire') {
      c = `${x.tele ? '' : x.chrono(g.finA, g.total)}${q}${g.moi ? `<p>${tr`Ton mot :`} <b>${esc(g.moi)}</b></p>` : `<p>${tr`Écris ce que les autres vont écrire.`}</p>`}`;
      if (x.p >= 0) pied = x.formulaire('mot', g.moi ? tr`Changer mon mot` : tr`Ton mot`, g.moi ? tr`Changer` : tr`Envoyer`, 24, { m: g.m });
    } else {
      const gain = g.gain[x.p];
      c = `<h2 class="${gain ? 'ok' : ''}">${x.p < 0 ? tr`Les réponses` : gain ? `+${pluriel(gain, 'point')}` : tr`Personne d'autre n'y a pensé`}</h2>${x.tele ? '' : q + groupes(g, x)}`;
      pied = x.suite(g.m >= g.sur ? tr`Voir le classement` : tr`Thème suivant`);
    }
    return { haut: tr`Thème ${g.m} sur ${g.sur}`, c, pied, passer: g.phase === 'ecrire' };
  },
};

import { tr, toutes } from '../langue.js';
import { BARATINS } from '../contenu2.js';
import { alea, melanger, esc, norm, maj, pluriel, proche, presence, apres } from '../outils.js';

function poser(e, { n, now, reglages, tirer, langues = [] }) {
  const [[q, r]] = tirer('baratin', BARATINS);
  // À plusieurs langues, un mensonge écrit se repérerait tout de suite : on en choisit un, affiché dans la langue de chacun.
  delete e.offres;
  if (new Set(langues).size > 1) { const l = melanger([...new Set(BARATINS.map(b => b[1]))].filter(t => norm(t) !== norm(r))); e.offres = Array.from({ length: n }, (_, p) => Array.from({ length: 5 }, (_, k) => l[(p * 5 + k) % l.length])); }
  Object.assign(e, { m: e.m + 1, phase: 'ecrire', q, r, textes: {}, refus: {}, choix: [], votes: {}, gain: Array(n).fill(0), finA: now + reglages.temps * 1000, total: reglages.temps });
}
function ouvrirVote(e, now) {
  const choix = [{ t: e.r, q: [], vrai: true }];
  for (const [p, t] of Object.entries(e.textes)) { const d = choix.find(c => norm(c.t) === norm(t)); if (d) d.q.push(+p); else choix.push({ t, q: [+p] }); }
  // S'il manque des mensonges, on complète avec les réponses d'autres questions.
  while (choix.length < 4) { const t = BARATINS[alea(BARATINS.length)][1]; if (!choix.some(c => norm(c.t) === norm(t))) choix.push({ t, q: [] }); }
  Object.assign(e, { choix: melanger(choix), phase: 'voter', finA: now + 45000, total: 45 });
}
function reveler(e) {
  e.phase = 'verdict'; delete e.finA;
  for (const [p, k] of Object.entries(e.votes)) {
    const c = e.choix[k];
    if (c.vrai) e.gain[p] += 2; else for (const q of c.q) e.gain[q]++;
  }
  e.gain.forEach((g, p) => { e.pts[p] += g; });
}
export default {
  nom: 'Le Baratin', min: 3, max: 12, joueurs: '3 à 12 joueurs', genre: 'Bluff',
  resume: 'Une question insolite : invente un mensonge crédible, puis trouve la vraie réponse.',
  regles: ['Une phrase vraie, mais incroyable, apparaît sans sa fin. Invente une fin qui a l\'air vraie.', 'Toutes les réponses s\'affichent, avec la vraie cachée au milieu. Vote pour celle que tu crois vraie.', 'Trouver la vraie rapporte 2 points. Chaque personne qui croit ton mensonge t\'en rapporte 1.'],
  reglages: { questions: { nom: 'Questions', defaut: 5, choix: [[3, '3'], [5, '5'], [8, '8']] }, temps: { nom: 'Écriture', defaut: 60, choix: [[45, '45 s'], [60, '60 s'], [90, '90 s']] } },
  reste: (e, r) => r.questions - e.m, // un retardataire entre à la manche suivante
  debut(ctx) { const e = { m: 0, pts: Array(ctx.n).fill(0) }; poser(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    const { n, now, reglages } = ctx;
    if (hote && a.a === 'passer' && e.phase !== 'verdict') e.phase === 'ecrire' ? ouvrirVote(e, now) : reveler(e);
    else if (hote && a.a === 'suite' && e.phase === 'verdict') { if (e.m >= reglages.questions) e.fin = { titre: 'Fini de baratiner' }; else poser(e, ctx.accueillir(e)); }
    else if (p < 0) return false;
    else if (a.a === 'mentir' && e.phase === 'ecrire' && e.offres) {
      const t = a.m === e.m && e.offres[p]?.[a.k];
      if (!t) return false;
      e.textes[p] = t; if (Object.keys(e.textes).length === n) ouvrirVote(e, now);
    } else if (a.a === 'mentir' && e.phase === 'ecrire') {
      const t = String(a.texte || '').trim().replace(/[.…]+$/, '').slice(0, 40);
      if (!norm(t)) return false;
      if (toutes(e.r).some(r => proche(t, r))) { e.refus[p] = 1; return; }
      delete e.refus[p]; e.textes[p] = maj(t);
      if (Object.keys(e.textes).length === n) ouvrirVote(e, now);
    } else if (a.a === 'vote' && e.phase === 'voter' && a.m === e.m && e.choix[a.k] && !e.choix[a.k].q.includes(p)) {
      e.votes[p] = a.k; if (Object.keys(e.votes).length === n) reveler(e);
    } else return false;
  },
  tic(e, { now }) { if (!e.finA || now < e.finA) return false; e.phase === 'ecrire' ? ouvrirVote(e, now) : reveler(e); return true; },
  vue(e, p, { reglages }) {
    const v = { phase: e.phase, m: e.m, sur: reglages.questions, q: e.q, pts: e.pts, finA: e.finA, total: e.total };
    if (e.phase === 'ecrire') Object.assign(v, { faits: Object.keys(e.textes).map(Number), moi: e.textes[p] ?? null, refus: !!e.refus[p], ...(e.offres && { offres: e.offres[p] || [] }) });
    else if (e.phase === 'voter') Object.assign(v, { faits: Object.keys(e.votes).map(Number), choix: e.choix.map(c => ({ t: c.t, mien: c.q.includes(p) })), vote: e.votes[p] ?? null });
    else Object.assign(v, { gain: e.gain, choix: e.choix.map((c, k) => ({ ...c, v: Object.keys(e.votes).filter(q => e.votes[q] === k).map(Number) })) });
    return v;
  },
  etapes: g => (g.phase === 'verdict' ? lignes(g).length : 0), // lignes dévoilées une à une
  cle: g => `${g.phase}-${g.m}`,
  monTour: g => g.phase !== 'verdict',
  tele(g, x) {
    const { nom, pastille } = x, q = `<div class="evenement">${esc(tr(g.q))}</div>`;
    let c;
    if (g.phase === 'ecrire') c = `${x.chrono(g.finA, g.total)}${q}<h1>${g.offres ? tr`Choisissez une réponse crédible` : tr`Inventez une réponse crédible`}</h1>${presence(x, g.faits)}`;
    else if (g.phase === 'voter') c = `${x.chrono(g.finA, g.total)}${q}<ul class="t-choix">${g.choix.map(z => `<li>${esc(tr(z.t))}</li>`).join('')}</ul>${presence(x, g.faits)}`;
    else c = `${q}${revele(g, nom, pastille)}`;
    return { haut: tr`Question ${g.m} sur ${g.sur}`, c };
  },
  ecran(g, x) {
    const { p, nom, pastille } = x;
    const q = `<div class="evenement">${esc(tr(g.q))}</div>`, chrono = x.tele ? '' : x.chrono(g.finA, g.total);
    let c, pied = '';
    if (g.phase === 'ecrire' && g.offres) {
      c = `${chrono}${q}<p>${tr`Choisis ton mensonge. Chacun le lira dans sa langue.`}</p><div class="pile">${g.offres.map((t, k) => `<button class="choix ${g.moi === t ? 'pris' : ''}" ${x.envoi({ a: 'mentir', k, m: g.m })}><span>${esc(tr(t))}</span></button>`).join('')}</div>`;
    } else if (g.phase === 'ecrire') {
      c = `${chrono}${q}${g.refus ? `<p class="annonce non">${tr`C'est la vraie réponse ! Invente autre chose.`}</p>` : ''}${g.moi ? `<p>${tr`Ton mensonge :`} <b>${esc(g.moi)}</b></p>` : `<p>${tr`Invente une fin qui a l'air vraie.`}</p>`}`;
      if (p >= 0) pied = x.formulaire('mentir', g.moi ? tr`Changer ma réponse` : tr`Ton mensonge`, g.moi ? tr`Changer` : tr`Envoyer`, 40);
    } else if (g.phase === 'voter') {
      c = `${chrono}${x.tele ? '' : q}<h2>${tr`Laquelle est vraie ?`}</h2><div class="pile">${g.choix.map((z, k) => `<button class="choix ${g.vote === k ? 'pris' : ''}" ${z.mien || p < 0 ? 'disabled' : ''} ${x.envoi({ a: 'vote', k, m: g.m })}><span>${esc(tr(z.t))}</span>${z.mien ? `<small>${tr`ton mensonge`}</small>` : ''}</button>`).join('')}</div>`;
    } else {
      const gain = g.gain[p];
      c = `<h2 class="${gain ? 'ok' : ''}">${p < 0 ? tr`La réponse` : gain ? `+${pluriel(gain, 'point')}` : tr`Aucun point cette fois`}</h2>${x.tele ? '' : q + revele(g, nom, pastille)}`;
      pied = x.suite(g.m >= g.sur ? tr`Voir le classement` : tr`Question suivante`);
    }
    return { haut: tr`Question ${g.m} sur ${g.sur}`, c, pied, passer: g.phase !== 'verdict' };
  },
};
// Les mensonges d'abord, du moins cru au plus cru, puis la vérité.
const lignes = g => g.choix.filter(z => z.vrai || z.q.length || z.v.length).sort((a, b) => !!a.vrai - !!b.vrai || a.v.length - b.v.length);
const revele = (g, nom, pastille) => `<ul class="reveles rideau">${lignes(g).map((z, k, l) => `<li class="${z.vrai ? 'juste' : ''}" ${apres(k, l.length)}><div><b>${esc(tr(z.t))}</b><small>${z.vrai ? tr`La vraie réponse` : z.q.length ? tr`Mensonge de ${z.q.map(nom).join(tr` et `)}` : tr`Réponse ajoutée par le jeu`}</small></div><span>${z.v.map(i => pastille(i)).join('')}</span></li>`).join('')}</ul>`;

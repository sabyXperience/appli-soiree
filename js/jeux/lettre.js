import { tr } from '../langue.js';
import { CATEGORIES, LETTRES } from '../contenu3.js';
import { ARTICLE, esc, norm, maj, pluriel, proche, presence } from '../outils.js';

const NB = 5;
const sansArticle = t => t.trim().replace(ARTICLE, '');
function poser(e, { n, now, reglages, tirer }) {
  Object.assign(e, { m: e.m + 1, phase: 'ecrire', lettre: tirer('lettres', LETTRES)[0], liste: tirer('categories', CATEGORIES, NB), textes: Array.from({ length: n }, () => Array(NB).fill('')), prets: [], c: 0, refus: {}, bilan: Array(n).fill(0), finA: now + reglages.temps * 1000, total: reglages.temps });
}
const lire = (e, p, l) => { if (Array.isArray(l)) e.textes[p] = Array.from({ length: NB }, (_, i) => String(l[i] ?? '').trim().slice(0, 26)); };
// Refusé par plus de la moitié des autres : la réponse ne compte plus.
function reponses(e, n) {
  const l = e.textes.map((t, p) => ({ p, t: t[e.c] && maj(t[e.c]), refus: e.refus[p] || [] })).filter(r => r.t);
  for (const r of l) { r.lettre = norm(sansArticle(r.t))[0] === e.lettre.toLowerCase(); r.ok = r.lettre && r.refus.length <= (n - 1) / 2; }
  for (const r of l) r.pts = !r.ok ? 0 : l.some(q => q !== r && q.ok && proche(q.t, r.t)) ? 1 : 2;
  return l;
}
const corriger = e => { e.phase = 'corriger'; delete e.finA; e.c = 0; e.refus = {}; };
const lettre = l => `<span class="grande-lettre">${l}</span>`;
export default {
  nom: 'La Bonne Lettre', min: 2, max: 12, joueurs: '2 à 12 joueurs', genre: 'Vocabulaire',
  resume: 'Une lettre, cinq catégories : remplis tout avant les autres.',
  regles: ['Une lettre et cinq catégories s\'affichent. Trouve un mot qui commence par cette lettre pour chacune.', 'Dès que quelqu\'un a tout rempli et tape « Terminé », les autres n\'ont plus que 15 secondes.', 'On corrige ensemble : touche une réponse pour la refuser. Un mot unique vaut 2 points, un mot en double 1.'],
  reglages: { manches: { nom: 'Lettres', defaut: 2, choix: [[1, '1'], [2, '2'], [4, '4']] }, temps: { nom: 'Temps', defaut: 90, choix: [[60, '60 s'], [90, '90 s'], [120, '2 min']] } },
  reste: (e, r) => r.manches - e.m, // un retardataire entre à la manche suivante
  debut(ctx) { const e = { m: 0, pts: Array(ctx.n).fill(0) }; poser(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    const { n, now, reglages } = ctx;
    if (hote && a.a === 'passer' && e.phase === 'ecrire') corriger(e);
    else if (hote && a.a === 'suite' && e.phase === 'corriger' && a.c === undefined) {
      for (const r of reponses(e, n)) { e.pts[r.p] += r.pts; e.bilan[r.p] += r.pts; }
      e.refus = {};
      if (++e.c >= NB) { if (e.m >= reglages.manches) e.fin = { titre: 'Le dernier mot' }; else poser(e, ctx.accueillir(e)); }
    } else if (p < 0 || a.m !== e.m) return false;
    else if (a.a === 'remplir' && e.phase === 'ecrire') { lire(e, p, a.l); return false; } // gardé, sans rien renvoyer aux autres
    else if (a.a === 'fini' && e.phase === 'ecrire') {
      lire(e, p, a.l);
      if (e.textes[p].some(t => !norm(t))) return false;
      if (!e.prets.includes(p)) e.prets.push(p);
      if (e.prets.length === n) corriger(e);
      else if (e.finA > now + 15000) { e.finA = now + 15000; e.presse = p; }
    } else if (a.a === 'refuser' && e.phase === 'corriger' && a.c === e.c && a.q !== p && e.textes[a.q]?.[e.c]) {
      const l = e.refus[a.q] ||= [], i = l.indexOf(p); i < 0 ? l.push(p) : l.splice(i, 1);
    } else return false;
  },
  // Un petit délai laisse arriver les derniers mots tapés.
  tic(e, { now }) { if (!e.finA || now < e.finA + 1500) return false; corriger(e); return true; },
  vue(e, p, { reglages, n }) {
    const v = { phase: e.phase, m: e.m, sur: reglages.manches, lettre: e.lettre, liste: e.liste, pts: e.pts, finA: e.finA, total: e.total };
    if (e.phase === 'ecrire') return { ...v, prets: e.prets, moi: p >= 0 ? e.textes[p] : null };
    return { ...v, c: e.c, n, rep: reponses(e, n) };
  },
  cle: g => `${g.phase}-${g.m}-${g.phase === 'corriger' ? g.c : ''}`,
  monTour: g => g.phase === 'ecrire',
  tele(g, x) {
    const { nom, pastille } = x;
    let c;
    if (g.phase === 'ecrire') c = `${x.chrono(g.finA, g.total)}<div class="t-lettre">${lettre(g.lettre)}<ol>${g.liste.map(t => `<li>${esc(tr(t))}</li>`).join('')}</ol></div>${g.prets.length ? `<p><b>${tr`${nom(g.prets[0])} a tout trouvé, vite !`}</b></p>` : ''}${presence(x, g.prets)}`;
    else c = `<div class="t-titre">${lettre(g.lettre)}<h1>${esc(tr(g.liste[g.c]))}</h1></div>${g.rep.length ? `<ul class="t-liste">${g.rep.map(r => `<li class="${r.pts ? 'juste' : 'barre-non'}">${pastille(r.p)}<span>${esc(r.t)}</span><b>${r.pts ? `+${r.pts}` : r.lettre ? tr`refusé` : tr`mauvaise lettre`}</b></li>`).join('')}</ul><p>${tr`Une réponse ne va pas ? Refusez-la sur votre téléphone.`}</p>` : `<p>${tr`Personne n'a rien trouvé !`}</p>`}`;
    return { haut: tr`Lettre ${g.m} sur ${g.sur}${g.phase === 'corriger' ? tr` · Correction ${g.c + 1} sur ${g.liste.length}` : ''}`, c };
  },
  ecran(g, x) {
    const { p, nom, pastille } = x;
    let c, pied = '';
    if (g.phase === 'ecrire') {
      c = `${x.tele ? '' : x.chrono(g.finA, g.total)}<div class="t-titre">${lettre(g.lettre)}<h2>${g.prets.includes(p) ? tr`Bien joué, on attend les autres` : g.prets.length ? tr`${nom(g.prets[0])} a fini, vite !` : tr`Que des mots en ${g.lettre}`}</h2></div>`;
      if (p >= 0) c += x.bac(g.liste, g.moi, g.m, g.prets.includes(p));
    } else {
      c = `<div class="t-titre">${lettre(g.lettre)}<h2>${esc(tr(g.liste[g.c]))}</h2></div>${g.rep.length ? `<p class="doux">${tr`Touche une réponse pour la refuser.`}</p><div class="pile">${g.rep.map(r => `<button class="choix ${r.refus.includes(p) ? 'refuse' : ''}" ${r.p === p || p < 0 ? 'disabled' : ''} ${x.envoi({ a: 'refuser', q: r.p, c: g.c, m: g.m })}><span>${pastille(r.p)} ${esc(r.t)}</span><small>${r.pts ? `+${r.pts}` : r.lettre ? tr`refusé` : tr`mauvaise lettre`}${r.refus.length && r.pts ? ` · ${pluriel(r.refus.length, 'refus').replace('refuss', 'refus')}` : ''}</small></button>`).join('')}</div>` : `<p>${tr`Personne n'a rien trouvé !`}</p>`}`;
      pied = x.suite(g.c + 1 < g.liste.length ? tr`Catégorie suivante` : g.m >= g.sur ? tr`Voir le classement` : tr`Lettre suivante`);
    }
    return { haut: tr`Lettre ${g.m} sur ${g.sur}`, c, pied, passer: g.phase === 'ecrire' };
  },
};

import { tr, toutes, versions, langueActuelle } from '../langue.js';
import { DESSINABLES } from '../contenu2.js';
import { melanger, esc, norm, pluriel, proche, glisser } from '../outils.js';
import { toile, valide, ENCRES, MAX_DESSIN } from '../trait.js';

function poser(e, { n, now, tirer }) {
  Object.assign(e, { qui: e.ordre[e.m % n], m: e.m + 1, phase: 'choix', mots: tirer('gribouille', DESSINABLES, 3), mot: null, traits: [], essais: [], trouve: [], finA: now + 20000, total: 20 });
}
function dessiner(e, mot, { now, reglages }) { Object.assign(e, { mot, phase: 'dessin', finA: now + reglages.temps * 1000, total: reglages.temps }); }
function finir(e) {
  e.phase = 'verdict'; delete e.finA; e.mot ??= e.mots[0];
  e.gain = Object.fromEntries(e.trouve.map((p, r) => [p, r ? 2 : 3]));
  if (e.trouve.length) e.gain[e.qui] = Math.min(3, e.trouve.length + 1);
  for (const p in e.gain) e.pts[p] += e.gain[p];
}
const cases = m => [...m].map(l => (l === ' ' ? '<i></i>' : /[-']/.test(l) ? `<span class="nu">${l}</span>` : `<span>${l === '_' ? '' : esc(l)}</span>`)).join('');
const essais = (g, x) => `<ul class="essais">${g.essais.map(z => `<li class="${z.ok ? 'juste' : ''}">${x.pastille(z.p)}<span>${z.ok ? tr`${x.nom(z.p)} a trouvé !` : esc(z.t)}</span></li>`).join('')}</ul>`;
export default {
  nom: 'Gribouille', min: 3, max: 12, joueurs: '3 à 12 joueurs', genre: 'Dessin',
  resume: 'Dessine avec le doigt, les autres devinent en direct.',
  regles: ['À tour de rôle, choisis un mot et dessine-le avec le doigt. Ni lettres, ni chiffres !', 'Les autres tapent leurs réponses, autant qu\'ils veulent. Une petite faute de frappe est pardonnée.', 'Trouver en premier rapporte 3 points, ensuite 2. Le dessinateur en gagne jusqu\'à 3.'],
  reglages: { tours: { nom: 'Tours', defaut: 1, choix: [[1, '1'], [2, '2'], [3, '3']] }, temps: { nom: 'Temps', defaut: 80, choix: [[60, '60 s'], [80, '80 s'], [120, '2 min']] } },
  // Un retardataire entre à la manche suivante : il passe à la fin du tour, et chacun garde le sien.
  reste: e => e.sur - e.m,
  entrer(e, p) { const n = e.ordre.length, reste = e.sur - e.m; e.ordre = glisser(e.ordre, e.m, p, (reste - 1) % n + 1); e.sur += Math.ceil(reste / n); },
  debut(ctx) { const e = { m: 0, sur: ctx.n * ctx.reglages.tours, ordre: melanger(Array(ctx.n).keys()), pts: Array(ctx.n).fill(0) }; poser(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    const { n, reglages } = ctx;
    if (hote && a.a === 'passer' && e.phase !== 'verdict') finir(e);
    else if (hote && a.a === 'suite' && e.phase === 'verdict') { if (e.m >= e.sur) e.fin = { titre: 'Les crayons sont usés' }; else poser(e, ctx.accueillir(e)); }
    else if (p < 0) return false;
    else if (a.a === 'mot' && e.phase === 'choix' && p === e.qui && e.mots[a.k]) dessiner(e, e.mots[a.k], ctx);
    else if (e.phase !== 'dessin' || (a.m !== undefined && a.m !== e.m)) return false;
    else if (p === e.qui) {
      if (a.a === 'trait' && valide(a.d) && e.traits.join('').length + a.d.length <= MAX_DESSIN) {
        if (a.k === e.traits.length && /^[0-4]([0-9a-z]{4})+$/.test(a.d)) e.traits.push(a.d);
        else if (a.k === e.traits.length - 1 && a.d.length % 4 === 0) e.traits[a.k] += a.d;
        else return false;
      } else if (a.a === 'retirer' && e.traits.length) e.traits.pop();
      else return false;
    } else if (a.a === 'essai' && !e.trouve.includes(p)) {
      const t = String(a.texte || '').trim().slice(0, 30);
      if (!norm(t)) return false;
      const ok = toutes(e.mot).some(m => proche(t, m));
      e.essais = [...e.essais, ok ? { p, ok } : { p, t }].slice(-8);
      if (ok) { e.trouve.push(p); if (e.trouve.length === n - 1) finir(e); }
    } else return false;
  },
  tic(e, ctx) { if (!e.finA || ctx.now < e.finA) return false; e.phase === 'choix' ? dessiner(e, e.mots[0], ctx) : finir(e); return true; },
  vue(e, p, { n, reglages }) {
    const v = { phase: e.phase, m: e.m, sur: e.sur, qui: e.qui, pts: e.pts, finA: e.finA, total: e.total, traits: e.traits, essais: e.essais, trouve: e.trouve };
    if (e.phase === 'choix' && p === e.qui) v.mots = e.mots;
    if (e.phase === 'dessin') { v.masques = Object.fromEntries(Object.entries(versions(e.mot)).map(([l, m]) => [l, m.replace(/[^\s'’-]/g, '_')])); if (p === e.qui || e.trouve.includes(p)) v.mot = e.mot; }
    if (e.phase === 'verdict') Object.assign(v, { mot: e.mot, gain: e.gain });
    return v;
  },
  cle: g => `${g.phase}-${g.m}`,
  monTour: (g, p) => (g.phase === 'choix' ? g.qui === p : g.phase === 'dessin' && g.qui !== p),
  tele(g, x) {
    const { nom, pastille } = x;
    let c;
    if (g.phase === 'choix') c = `<p class="appel">${pastille(g.qui, 'xl')}<b>${tr`${nom(g.qui)} choisit son mot`}</b></p>${x.chrono(g.finA, g.total)}`;
    else c = `<div class="t-dessin"><div>${toile(g.traits)}</div><div>${g.phase === 'dessin' ? `${x.chrono(g.finA, g.total)}<div class="cases">${cases(g.masques[langueActuelle()] ?? g.masques.fr)}</div><p>${tr`${nom(g.qui)} dessine`}</p>` : `<h1>${esc(tr(g.mot))}</h1><p>${g.trouve.length ? tr`Trouvé par ${g.trouve.map(i => `${nom(i)} (+${g.gain[i]})`).join(', ')}` : tr`Personne n'a trouvé`}</p>`}${essais(g, x)}</div></div>`;
    return { haut: tr`Dessin ${g.m} sur ${g.sur}`, c };
  },
  ecran(g, x) {
    const { p, nom, L } = x, moi = p === g.qui, chrono = x.tele && !moi ? '' : x.chrono(g.finA, g.total);
    let c, pied = '';
    if (g.phase === 'choix') {
      c = moi ? `${chrono}<h2>${tr`Que veux-tu dessiner ?`}</h2><div class="pile">${g.mots.map((m, k) => `<button class="choix" ${x.envoi({ a: 'mot', k })}><span>${esc(tr(m))}</span></button>`).join('')}</div>` : `${chrono}<h2>${tr`${nom(g.qui)} choisit son mot`}</h2>`;
    } else if (g.phase === 'dessin' && moi) {
      c = `${chrono}<h2>${tr`Dessine : ${esc(tr(g.mot))}`}</h2>${toile(L.traits || g.traits, true)}
      <div class="encres">${ENCRES.map((e, i) => `<button data-a="encre" data-v="${i}" class="${(L.encre || 0) === i ? 'pris' : ''}" style="--e:${e}" aria-label="${tr`Couleur ${i + 1}`}"></button>`).join('')}<button class="mini" data-a="retirer">${tr`Retirer`}</button></div>
      <p class="doux">${g.trouve.length > 1 ? tr`${pluriel(g.trouve.length, 'personne')} ont trouvé` : tr`${pluriel(g.trouve.length, 'personne')} a trouvé`}</p>`;
    } else if (g.phase === 'dessin') {
      const ok = g.trouve.includes(p);
      c = `${chrono}${x.tele ? '' : toile(g.traits)}<div class="cases">${cases(ok ? tr(g.mot) : g.masques[langueActuelle()] ?? g.masques.fr)}</div>${ok ? `<h2 class="ok">${tr`Trouvé !`}</h2>` : x.tele ? `<h2>${tr`Que dessine-t-on ?`}</h2>` : ''}${x.tele ? '' : essais(g, x)}`;
      if (p >= 0 && !ok) pied = x.formulaire('essai', tr`Ta réponse`, tr`Proposer`, 30, { m: g.m });
    } else {
      c = `<h2>${tr`C'était : ${esc(tr(g.mot))}`}</h2>${p >= 0 && g.gain[p] ? `<p class="ok">+${pluriel(g.gain[p], 'point')}</p>` : ''}${x.tele ? '' : `${toile(g.traits)}<p>${g.trouve.length ? tr`Trouvé par ${g.trouve.map(nom).join(', ')}` : tr`Personne n'a trouvé`}</p>`}`;
      pied = x.suite(g.m >= g.sur ? tr`Voir le classement` : tr`Dessin suivant`);
    }
    return { haut: tr`Dessin ${g.m} sur ${g.sur}`, c, pied, passer: g.phase !== 'verdict' };
  },
};

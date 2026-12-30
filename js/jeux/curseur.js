import { tr } from '../langue.js';
import { CURSEURS } from '../contenu2.js';
import { alea, melanger, esc, norm, pluriel, presence, apres, glisser, motDe } from '../outils.js';

const bareme = d => (d <= 4 ? 4 : d <= 9 ? 3 : d <= 16 ? 2 : d <= 24 ? 1 : 0);
function poser(e, { n, now, tirer }) {
  Object.assign(e, { m: e.m + 1, phase: 'indice', guide: e.ordre[e.m % n], bouts: tirer('curseur', CURSEURS)[0], cible: 4 + alea(93), indice: null, poses: {}, gain: Array(n).fill(0), finA: now + 75000, total: 75 });
}
function reveler(e) {
  e.phase = 'verdict'; delete e.finA;
  const g = Object.entries(e.poses).map(([p, v]) => (e.gain[p] = bareme(Math.abs(v - e.cible))));
  if (g.length) e.gain[e.guide] = Math.round(g.reduce((a, b) => a + b, 0) / g.length);
  e.gain.forEach((v, p) => { e.pts[p] += v; });
}
const echelle = (g, dedans = '') => `<div class="echelle"><div class="rail">${dedans}</div><p><b>${esc(tr(g.bouts[0]))}</b><b>${esc(tr(g.bouts[1]))}</b></p></div>`;
const zone = c => [[24, .16], [16, .3], [9, .55], [4, 1]].map(([d, o]) => { const a = Math.max(0, c - d), b = Math.min(100, c + d); return `<i class="zone" style="left:${a}%;width:${b - a}%;opacity:${o};border-radius:${a ? 0 : '1.3rem'} ${b < 100 ? 0 : '1.3rem'} ${b < 100 ? 0 : '1.3rem'} ${a ? 0 : '1.3rem'}"></i>`; }).join('');
const resultat = (g, pastille) => echelle(g, `<span class="cible rideau"><i ${apres(1, 2)}>${zone(g.cible)}</i></span>` + Object.entries(g.poses).map(([p, v], k) => `<span class="pose ${k % 2 ? 'bas' : ''}" style="left:${v}%">${pastille(+p)}</span>`).join(''));
export default {
  nom: 'Le Curseur', min: 2, max: 12, joueurs: '2 à 12 joueurs', genre: 'Même longueur d\'onde',
  resume: 'Entre glacial et brûlant, un seul joueur voit la cible. Son indice te suffira-t-il ?',
  regles: ['Une ligne relie deux idées opposées. Le guide voit où se trouve la cible, et personne d\'autre.', 'Le guide donne un indice qui correspond à cet endroit. Les autres placent leur curseur.', 'Plus tu es près, plus tu marques, jusqu\'à 4 points. Le guide gagne la moyenne des autres.'],
  reglages: { manches: { nom: 'Manches', defaut: 6, choix: [[4, '4'], [6, '6'], [12, '12']] } },
  reste: (e, r) => r.manches - e.m, // un retardataire entre à la manche suivante
  entrer(e, p) { e.ordre = glisser(e.ordre, e.m, p); },
  debut(ctx) { const e = { m: 0, ordre: melanger(Array(ctx.n).keys()), pts: Array(ctx.n).fill(0) }; poser(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    const { n, now, reglages } = ctx;
    if (hote && a.a === 'passer' && e.phase !== 'verdict') reveler(e);
    else if (hote && a.a === 'suite' && e.phase === 'verdict') { if (e.m >= reglages.manches) e.fin = { titre: 'Sur la même longueur d\'onde' }; else poser(e, ctx.accueillir(e)); }
    else if (p < 0) return false;
    else if (a.a === 'indice' && e.phase === 'indice' && p === e.guide) {
      const t = String(a.texte || '').trim().slice(0, 40);
      if (!norm(t) || /^\d+\s*%?$/.test(t)) return false;
      Object.assign(e, { indice: t, phase: 'viser', finA: now + 45000, total: 45 });
    } else if (a.a === 'viser' && e.phase === 'viser' && p !== e.guide && a.m === e.m) {
      const v = Number(a.texte);
      if (a.texte === '' || !Number.isInteger(v) || v < 0 || v > 100) return false;
      e.poses[p] = v; if (Object.keys(e.poses).length === n - 1) reveler(e);
    } else return false;
  },
  tic(e, { now }) { if (!e.finA || now < e.finA) return false; reveler(e); return true; },
  vue(e, p, { reglages }) {
    const v = { phase: e.phase, m: e.m, sur: reglages.manches, guide: e.guide, bouts: e.bouts, indice: e.indice, pts: e.pts, finA: e.finA, total: e.total };
    if (e.phase === 'verdict') Object.assign(v, { cible: e.cible, poses: e.poses, gain: e.gain });
    else { v.faits = Object.keys(e.poses).map(Number); v.moi = e.poses[p] ?? null; if (p === e.guide) v.cible = e.cible; }
    return v;
  },
  etapes: g => (g.phase === 'verdict' ? 3 : 0), // lignes dévoilées une à une
  cle: g => `${g.phase}-${g.m}`,
  monTour: (g, p) => (g.phase === 'indice' ? g.guide === p : g.phase === 'viser' && g.guide !== p),
  tele(g, x) {
    const { nom, pastille, J } = x, bulle = `<div class="evenement">${motDe(g.indice || '', J[g.guide]?.l)}</div>`;
    let c;
    if (g.phase === 'indice') c = `${x.chrono(g.finA, g.total)}<h1>${tr`${nom(g.guide)} cherche un indice`}</h1><p>${tr`Il doit correspondre à un endroit précis de la ligne.`}</p>${echelle(g)}`;
    else if (g.phase === 'viser') c = `${x.chrono(g.finA, g.total)}<p>${tr`L'indice de ${nom(g.guide)}`}</p>${bulle}${echelle(g)}${presence(x, [...g.faits, g.guide])}`;
    else c = `${g.indice ? bulle : `<h1>${tr`Pas d'indice cette fois`}</h1>`}${resultat(g, pastille)}<ul class="t-liste rideau">${J.map((_, i) => i).filter(i => i === g.guide || g.poses[i] !== undefined).sort((a, b) => g.gain[b] - g.gain[a]).map(i => `<li class="${g.gain[i] >= 3 ? 'juste' : ''}" ${apres(2, 2)}>${pastille(i)}<span>${nom(i)}${i === g.guide ? tr` (guide)` : ''}</span><b>+${g.gain[i]}</b></li>`).join('')}</ul>`;
    return { haut: tr`Manche ${g.m} sur ${g.sur}`, c };
  },
  ecran(g, x) {
    const { p, nom, pastille } = x, moi = p === g.guide, chrono = x.tele ? '' : x.chrono(g.finA, g.total);
    let c, pied = '';
    if (g.phase === 'indice') {
      c = moi ? `${chrono}<h2>${tr`Trouve un indice pour la cible`}</h2>${echelle(g, zone(g.cible))}<p class="doux">${tr`Donne un mot ou une chose qui se place juste là. Pas de chiffre !`}</p>` : `${chrono}<h2>${tr`${nom(g.guide)} cherche un indice`}</h2>${x.tele ? '' : echelle(g)}`;
      if (moi) pied = x.formulaire('indice', tr`Ton indice`, tr`Envoyer`, 40);
    } else if (g.phase === 'viser') {
      c = `${chrono}<p class="doux">${tr`L'indice de ${nom(g.guide)}`}</p><div class="evenement">${motDe(g.indice, x.J[g.guide]?.l)}</div>`;
      if (moi) c += `${echelle(g, zone(g.cible))}<p class="doux">${tr`Ne dis rien, laisse-les chercher !`}</p>`;
      else if (p >= 0) pied = x.curseur('viser', g.bouts, g.moi, { m: g.m });
      if (g.moi !== null) c += `<p class="ok">${tr`C'est placé. Tu peux encore changer.`}</p>`;
    } else {
      c = `<h2 class="${g.gain[p] ? 'ok' : ''}">${p < 0 ? tr`La cible` : g.gain[p] ? `+${pluriel(g.gain[p], 'point')}` : tr`Aucun point cette fois`}</h2>${x.tele ? '' : `${g.indice ? `<div class="evenement">${motDe(g.indice, x.J[g.guide]?.l)}</div>` : ''}${resultat(g, pastille)}`}`;
      pied = x.suite(g.m >= g.sur ? tr`Voir le classement` : tr`Manche suivante`);
    }
    return { haut: tr`Manche ${g.m} sur ${g.sur}`, c, pied, passer: g.phase !== 'verdict' };
  },
};

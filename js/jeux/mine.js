import { tr, dif, dire, toutes } from '../langue.js';
import { DESSINABLES } from '../contenu2.js';
import { melanger, esc, norm, alea, pluriel, motDe } from '../outils.js';

// Une grille de 20 mots : 7 pour l'équipe qui commence, 6 pour l'autre, 6 vides et une mine.
export const CASES = 20;
const VIDE = 2, MINE = 3, EQ = ['Or', 'Violette'];
const equipes = n => { const o = melanger(Array(n).keys()); return [o.filter((_, i) => i % 2 === 0), o.filter((_, i) => i % 2)]; };
const reste = (e, t) => e.carte.filter((c, i) => c === t && !e.ouverts[i]).length;
const dire1 = (e, ton, t) => { e.msg = { k: (e.msg?.k || 0) + 1, ton, t }; };
const chercheurs = e => e.eq[e.tour].filter(p => p !== e.guides[e.tour]);
export const accord = n => Math.floor(n / 2) + 1;

function preparer(e, { tirer }) {
  const debut = e.grille ? 1 - e.debut : alea(2);
  const carte = melanger([...Array(7).fill(debut), ...Array(6).fill(1 - debut), ...Array(6).fill(VIDE), MINE]);
  Object.assign(e, { grille: e.grille + 1, debut, tour: debut, carte, mots: tirer('mine', DESSINABLES, CASES), ouverts: Array(CASES).fill(false), histo: [], msg: null, gagnant: null });
  e.guides = e.eq.map(q => q[(e.grille - 1) % q.length]);
}
function tourDe(e, t, { now, reglages }) {
  Object.assign(e, { phase: 'indice', tour: t, t: e.t + 1, indice: null, refus: false, essais: 0, choix: {} });
  if (reglages.temps) e.finA = now + reglages.temps * 1000; else delete e.finA;
}
function gagner(e, t, texte, ton) {
  e.phase = 'verdict'; delete e.finA; e.gagnant = t; e.gagne[t]++; e.choix = {};
  for (const p of e.eq[t]) e.pts[p] += 3;
  dire1(e, ton, texte);
}
// Un indice trop proche d'un mot encore visible est refusé, dans toutes les langues.
function permis(e, texte) {
  const m = norm(texte);
  if (!m || /\s/.test(texte.trim())) return false;
  return !e.mots.some((mot, i) => !e.ouverts[i] && toutes(mot).some(x => { const y = norm(x); return y === m || (y.length > 3 && m.includes(y)) || (m.length > 3 && y.includes(m)); }));
}
function creuser(e, i, ctx) {
  const c = e.carte[i], t = e.tour, mot = e.mots[i];
  e.ouverts[i] = true; e.choix = {}; e.essais++;
  if (c === MINE) return gagner(e, 1 - t, dif`Boum ! L'équipe ${EQ[t]} a touché la mine.`, 'non');
  for (const q of [t, 1 - t]) if (c === q && !reste(e, q)) return gagner(e, q, dif`L'équipe ${EQ[q]} a trouvé tous ses mots !`, q === t ? 'oui' : 'non');
  if (c === t) {
    dire1(e, 'oui', dif`« ${mot} » : bien joué !`);
    if (e.essais > e.indice.nb) tourDe(e, 1 - t, ctx);
  } else { dire1(e, 'non', c === VIDE ? dif`« ${mot} » : il n'y a rien ici.` : dif`« ${mot} » était à l'autre équipe.`); tourDe(e, 1 - t, ctx); }
}

const signe = c => ['●', '◆', '·', '✸'][c];
// La grille : ce qui est creusé est plein ; le guide voit en plus la couleur de chaque mot.
function grille(g, x, jouable) {
  const montre = i => g.ouverts[i] ?? g.carte?.[i] ?? null;
  return `<div class="mines ${g.phase === 'verdict' ? 'fini' : g.carte ? 'plan' : ''}">${g.mots.map((mot, i) => {
    const c = montre(i), ouvert = g.ouverts[i] !== null, qui = Object.keys(g.choix).filter(p => g.choix[p] === i);
    const texte = `${c === null ? '' : `<i class="signe" aria-hidden="true">${signe(c)}</i>`}<span>${esc(tr(mot))}</span>${qui.length ? `<em>${qui.map(p => x.pastille(+p)).join('')}</em>` : ''}`;
    const cl = `case ${c === null ? '' : 'c' + c} ${ouvert ? 'ouvert' : ''} ${g.choix[x.p] === i ? 'pris' : ''}`;
    return jouable && !ouvert ? `<button class="${cl}" ${x.envoi({ a: 'viser', i, m: g.t })}>${texte}</button>` : `<div class="${cl}">${texte}</div>`;
  }).join('')}</div>`;
}
const score = g => `<div class="duel">${[0, 1].map(t => `<div class="eq${t} ${g.phase !== 'verdict' && g.tour === t ? 'actif' : ''}"><span>${signe(t)} ${tr(EQ[t])}</span><b>${g.reste[t]}</b></div>`).join('')}</div>`;
const consigne = (g, x) => `<p class="indice"><b>${motDe(g.indice.mot, x.J.map(j => j.l))}</b><i>${g.indice.nb}</i></p>`;
const annonce = g => (g.msg ? `<p class="annonce ${g.msg.ton}" data-cle="m${g.msg.k}">${esc(dire(g.msg.t))}</p>` : '');
const colonnes = (g, x) => `<div class="colonnes">${[0, 1].map(t => `<div class="eq${t}"><h3>${tr(EQ[t])}</h3>${g.eq[t].map(i => `<p>${x.pastille(i)}${x.nom(i)}</p>`).join('')}</div>`).join('')}</div>`;

export default {
  nom: 'Terrain miné', min: 4, max: 12, joueurs: '4 à 12 joueurs', genre: 'Mots en équipes',
  resume: 'Un mot et un nombre pour guider ton équipe, sans la mener sur la mine.',
  regles: ['Deux équipes, une grille de mots. Dans chaque équipe, seul le guide voit où sont ses mots et où est la mine.', 'Le guide donne un seul mot et un nombre : « Mer, 2 » veut dire que deux mots de la grille ont un lien avec la mer.', 'Son équipe creuse. Un mot vide ou adverse arrête le tour, la mine fait perdre. La première équipe qui trouve tous ses mots gagne 3 points par personne.'],
  reglages: {
    grilles: { nom: 'Grilles', defaut: 2, choix: [[1, '1'], [2, '2'], [3, '3']] },
    temps: { nom: 'Temps par tour', defaut: 90, choix: [[0, 'Sans'], [60, '60 s'], [90, '90 s'], [120, '2 min']] },
  },
  debut({ n }) { return { phase: 'equipes', eq: equipes(n), grille: 0, t: 0, gagne: [0, 0], pts: Array(n).fill(0) }; },
  action(e, p, a, ctx, hote) {
    if (e.phase === 'equipes') {
      if (hote && a.a === 'melanger') e.eq = equipes(ctx.n);
      else if (hote && a.a === 'suite') { preparer(e, ctx); tourDe(e, e.debut, ctx); }
      else return false;
      return;
    }
    if (e.phase === 'verdict') {
      if (!hote || a.a !== 'suite') return false;
      if (e.grille < ctx.reglages.grilles) { preparer(e, ctx); tourDe(e, e.debut, ctx); return; }
      const [o, v] = e.gagne;
      e.fin = { titre: o === v ? 'Égalité parfaite' : dif`L'équipe ${o > v ? 'Or' : 'Violette'} l'emporte`, texte: dif`Or ${o} · Violette ${v}` };
      return;
    }
    if (hote && a.a === 'passer') return tourDe(e, 1 - e.tour, ctx);
    if (p < 0 || a.m !== e.t) return false;
    const guide = p === e.guides[e.tour];
    if (e.phase === 'indice') {
      if (!guide) return false;
      if (a.a === 'indice') {
        const mot = String(a.texte || '').trim().slice(0, 20);
        e.refus = !permis(e, mot); e.indice = e.refus ? null : { mot, nb: 0 };
      } else if (a.a === 'autre' && e.indice) e.indice = null;
      else if (a.a === 'nombre' && e.indice && Number.isInteger(a.nb) && a.nb > 0 && a.nb <= reste(e, e.tour)) {
        e.indice.nb = a.nb; e.phase = 'creuser'; e.msg = null; e.histo = [...e.histo, { ...e.indice, eq: e.tour }].slice(-6);
        if (ctx.reglages.temps) e.finA = ctx.now + ctx.reglages.temps * 1000;
      } else return false;
      return;
    }
    if (!chercheurs(e).includes(p)) return false;
    if (a.a === 'viser' && e.ouverts[a.i] === false) { if (e.choix[p] === a.i) delete e.choix[p]; else e.choix[p] = a.i; }
    else if (a.a === 'creuser' && e.ouverts[a.i] === false && Object.values(e.choix).filter(i => i === a.i).length >= accord(chercheurs(e).length)) creuser(e, a.i, ctx);
    else if (a.a === 'stop' && e.essais) tourDe(e, 1 - e.tour, ctx);
    else return false;
  },
  tic(e, ctx) {
    if (!e.finA || ctx.now < e.finA) return false;
    dire1(e, 'non', dif`Temps écoulé pour l'équipe ${EQ[e.tour]}.`);
    tourDe(e, 1 - e.tour, ctx); return true;
  },
  vue(e, p, { reglages }) {
    const mien = e.eq[0].includes(p) ? 0 : e.eq[1].includes(p) ? 1 : -1;
    if (e.phase === 'equipes') return { phase: e.phase, eq: e.eq, mien, t: e.t, sur: reglages.grilles };
    const guide = p >= 0 && e.guides.includes(p), sien = p === e.guides[e.tour];
    const v = { phase: e.phase, eq: e.eq, mien, t: e.t, grille: e.grille, sur: reglages.grilles, guides: e.guides, tour: e.tour, mots: e.mots, ouverts: e.ouverts.map((o, i) => (o ? e.carte[i] : null)), choix: e.choix, reste: [reste(e, 0), reste(e, 1)], histo: e.histo, msg: e.msg, essais: e.essais, faut: accord(chercheurs(e).length), pts: e.pts, gagnant: e.gagnant, total: reglages.temps, finA: e.finA };
    if (guide || e.phase === 'verdict') v.carte = e.carte;
    if (e.phase === 'creuser' || sien) v.indice = e.indice; // l'indice se dévoile une fois le nombre choisi
    if (sien) v.refus = e.refus;
    return v;
  },
  cle: g => `${g.phase}-${g.t}`,
  monTour: (g, p) => (g.phase === 'indice' ? p === g.guides[g.tour] : g.phase === 'creuser' && g.mien === g.tour && p !== g.guides[g.tour]),
  tele(g, x) {
    const { nom, pastille } = x;
    if (g.phase === 'equipes') return { haut: tr`Les équipes`, c: `<h1>${tr`Les équipes`}</h1>${colonnes(g, x)}` };
    const chrono = g.finA ? x.chrono(g.finA, g.total) : '';
    const tete = g.phase === 'verdict' ? annonce(g)
      : g.phase === 'indice' ? `${annonce(g)}<p class="appel">${pastille(g.guides[g.tour])}<b>${tr`${nom(g.guides[g.tour])} cherche un indice pour l'équipe ${tr(EQ[g.tour])}`}</b></p>`
      : `${annonce(g)}<div class="t-indice eq${g.tour}">${consigne(g, x)}<span>${tr`${pluriel(Math.max(0, g.indice.nb + 1 - g.essais), 'essai')} pour l'équipe ${tr(EQ[g.tour])}`}</span></div>`;
    return { haut: tr`Grille ${g.grille} sur ${g.sur}`, c: `${chrono}${score(g)}${tete}${grille(g, x, false)}` };
  },
  ecran(g, x) {
    const { p, nom } = x;
    if (g.phase === 'equipes') {
      return { haut: tr`Les équipes`, c: x.tele ? (g.mien < 0 ? '' : `<h2>${tr`Tu es dans l'équipe ${tr(EQ[g.mien])}`}</h2>`) : `<h2>${tr`Les équipes`}</h2>${colonnes(g, x)}`, pied: x.hote ? x.bouton(tr`C'est parti`, { a: 'suite' }) + x.bouton(tr`Mélanger les équipes`, { a: 'melanger' }, 'second') : x.attente(tr`L'hôte valide les équipes`) };
    }
    const g1 = g.guides[g.tour], sien = p === g1, monEquipe = g.mien === g.tour, cherche = g.phase === 'creuser' && monEquipe && !sien;
    const chrono = g.finA && (!x.tele || sien || cherche) ? x.chrono(g.finA, g.total) : '', tableau = x.tele ? '' : score(g), dit = x.tele ? '' : annonce(g);
    const plan = g.carte ? `<p class="doux">${tr`Tes mots : ${signe(g.mien)} · Mine : ${signe(MINE)}`}</p>` : '';
    let c, pied = '';
    if (g.phase === 'verdict') {
      c = `${tableau}<h2 class="${g.mien === g.gagnant ? 'ok' : ''}">${g.mien < 0 ? tr`L'équipe ${tr(EQ[g.gagnant])} gagne la grille` : g.mien === g.gagnant ? tr`Ton équipe gagne la grille !` : tr`L'autre équipe gagne la grille`}</h2>${dit}${x.tele ? '' : grille(g, x, false)}`;
      pied = x.suite(g.grille >= g.sur ? tr`Voir le classement` : tr`Grille suivante`);
    } else if (g.phase === 'indice') {
      if (sien) {
        c = `${chrono}${tableau}${dit}<h2>${g.indice ? tr`Combien de mots avec « ${motDe(g.indice.mot, x.J.map(j => j.l))} » ?` : tr`Trouve un indice pour ton équipe`}</h2>${plan}${grille(g, x, false)}`;
        pied = g.indice ? `<div class="nombres">${Array.from({ length: Math.min(6, g.reste[g.tour]) }, (_, i) => x.bouton(String(i + 1), { a: 'nombre', nb: i + 1, m: g.t })).join('')}</div>${x.bouton(tr`Changer de mot`, { a: 'autre', m: g.t }, 'second')}`
          : `${g.refus ? `<p class="erreur" role="alert">${tr`Un seul mot, et rien qui ressemble à un mot de la grille.`}</p>` : ''}${x.formulaire('indice', tr`Un seul mot`, tr`Valider`, 20, { m: g.t })}`;
      } else {
        c = `${tableau}${dit}<h2>${monEquipe ? tr`${nom(g1)} te prépare un indice` : tr`Au tour de l'équipe ${tr(EQ[g.tour])}`}</h2>${plan}${x.tele && !g.carte ? '' : grille(g, x, false)}`;
        pied = x.attente(tr`${nom(g1)} cherche un indice`);
      }
    } else {
      const vise = g.choix[p], total = Object.values(g.choix).filter(i => i === vise).length;
      c = `${chrono}${tableau}${dit}${consigne(g, x)}${plan}${x.tele && !cherche && !g.carte ? `<h2>${tr`Au tour de l'équipe ${tr(EQ[g.tour])}`}</h2>` : grille(g, x, cherche)}`;
      if (cherche) {
        pied = vise === undefined ? x.attente(tr`Touche un mot de la grille`) : total >= g.faut ? x.bouton(tr`Creuser « ${tr(g.mots[vise])} »`, { a: 'creuser', i: vise, m: g.t }) : x.attente(tr`Encore ${pluriel(g.faut - total, 'accord')} pour creuser ici`);
        if (g.essais) pied += x.bouton(tr`On s'arrête là`, { a: 'stop', m: g.t }, 'second');
      } else pied = x.attente(sien ? tr`Pas un geste, pas un regard !` : tr`L'équipe ${tr(EQ[g.tour])} creuse`);
    }
    return { haut: tr`Grille ${g.grille} sur ${g.sur}`, c, pied, passer: g.phase !== 'verdict' };
  },
};

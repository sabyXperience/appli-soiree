import { tr, dif, dire, motCrypte } from '../langue.js';
import { NOMS_CRYPTE } from '../contenu.js';
import { alea, melanger, esc, norm, maj } from '../outils.js';

export const SCEAUX = [
  ['la Lune', '<path d="M30 8a17 17 0 1 0 10 27A14 14 0 0 1 30 8z"/>'],
  ['le Soleil', '<circle cx="24" cy="24" r="8"/><path d="M24 5v7M24 36v7M5 24h7M36 24h7M10.500 10.500l5 5M32.500 32.500l5 5M37.500 10.500l-5 5M15.500 32.500l-5 5"/>'],
  ["l'Œil", '<path d="M4 24q20-24 40 0q-20 24-40 0z"/><circle cx="24" cy="24" r="6"/>'],
  ['la Clé', '<circle cx="15" cy="15" r="8"/><path d="M21 21l19 19M34 34l5-5M28 28l5-5"/>'],
  ['la Flamme', '<path d="M25 5q3 9 9 15t3 15q-4 8-13 8t-13-8q-3-9 5-15q1 5 4 6q-1-12 5-21z"/>'],
  ['la Couronne', '<path d="M7 38V15l9 9 8-14 8 14 9-9v23z"/>'],
  ['le Serpent', '<path d="M12 41h16q10 0 10-8t-10-8h-8q-9 0-9-8t9-8h12M32 9l5-3M32 9l5 3"/>'],
  ["l'Étoile", '<path d="M24 5l5.500 13 14 1-11 9 4 14-12.500-8-12.500 8 4-14-11-9 14-1z"/>'],
];
const signe = i => `<svg class="sceau" viewBox="0 0 48 48" role="img" aria-label="${tr(SCEAUX[i][0])}">${SCEAUX[i][1]}</svg>`;
const nomS = i => SCEAUX[i][0], NomS = i => ({ maj: SCEAUX[i][0] });
const COURT = ['Lune', 'Soleil', 'Œil', 'Clé', 'Flamme', 'Couronne', 'Serpent', 'Étoile'];

// Trois niveaux : facile, normal, difficile. Chaque valeur est rangée dans cet ordre.
const NIVEAUX = ['Facile', 'Normal', 'Difficile'];
const COUT = { erreur: [10, 20, 30], pas: [5, 15, 20], aide: [20, 45, 60] }; // secondes perdues
const PIEGES = [[8, 11], [14, 13], [16, 15]]; // nombre de dalles piégées, longueur minimale du chemin
const POINTS = [2, 3, 5];

// Ajoute des indices vrais jusqu'à ce qu'une seule solution reste, retire les inutiles, puis en garde assez pour tout le monde.
// Les indices marqués « sur » (donnés tels quels en facile) passent en premier.
function deduire(mondes, candidats, n) {
  let reste = mondes, choisis = [];
  const file = melanger(candidats).sort((a, b) => !!b.sur - !!a.sur);
  for (const c of file) {
    if (reste.length === 1) break;
    const r = reste.filter(c.f);
    if (r.length < reste.length) { choisis.push(c); reste = r; }
  }
  if (reste.length !== 1) return null;
  for (const c of choisis.filter(x => !x.sur)) {
    const sans = choisis.filter(x => x !== c);
    if (mondes.filter(m => sans.every(x => x.f(m))).length === 1) choisis = sans;
  }
  for (const c of file) if (choisis.length < n && !choisis.includes(c)) choisis.push(c);
  return choisis.length >= n ? melanger(choisis).map(c => c.t) : null;
}
const dalles = g => `<div class="dalles">${Array.from({ length: COTE * COTE }, (_, i) => `<i class="${i === g.but ? 'but' : ''} ${g.pieges.includes(i) || g.connus.includes(i) ? 'piege' : ''} ${i === g.pion ? 'pion' : ''}"></i>`).join('')}</div>`;
export function salleSceaux(n, niv = 1) {
  const mondes = [];
  for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let c = 0; c < 8; c++) for (let d = 0; d < 8; d++) if (new Set([a, b, c, d]).size === 4) mondes.push([a, b, c, d]);
  for (;;) {
    const code = melanger(Array(8).keys()).slice(0, 4), hors = [...Array(8).keys()].filter(i => !code.includes(i)), cand = [];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const [x, y] = [code[i], code[j]];
      if (niv === 2) cand.push({ t: dif`${NomS(x)} se touche avant ${nomS(y)}.`, f: m => m.includes(x) && m.indexOf(x) < m.indexOf(y) });
      else if (j === i + 1) cand.push({ t: dif`Juste après ${nomS(x)}, touche ${nomS(y)}.`, f: m => m.includes(x) && m.indexOf(y) === m.indexOf(x) + 1 });
      else cand.push({ t: dif`${NomS(x)} et ${nomS(y)} servent, mais ne se suivent pas.`, f: m => m.includes(x) && m.includes(y) && Math.abs(m.indexOf(x) - m.indexOf(y)) > 1 });
    }
    if (!niv) for (const i of melanger([0, 1, 2, 3]).slice(0, 2)) cand.push({ sur: true, t: dif`Sceau n° ${i + 1} : ${nomS(code[i])}.`, f: m => m[i] === code[i] });
    code.forEach((x, i) => {
      const faux = melanger(hors.concat(code.filter(c => c !== x)))[0], paire = melanger([x, faux]);
      cand.push({ t: dif`Sceau n° ${i + 1} : ${nomS(paire[0])} ou ${nomS(paire[1])}.`, f: m => paire.includes(m[i]) });
      if (i === 1 || i === 2) cand.push({ t: dif`${NomS(x)} sert, mais ni en premier ni en dernier.`, f: m => [1, 2].includes(m.indexOf(x)) });
    });
    for (let i = 0; i < 2; i++) { const [x, y] = [hors[2 * i], hors[2 * i + 1]]; cand.push({ t: dif`Ni ${nomS(x)} ni ${nomS(y)} ne servent.`, f: m => !m.includes(x) && !m.includes(y) }); }
    const indices = deduire(mondes, cand, n);
    if (indices) return { type: 'sceaux', code, indices };
  }
}
export function salleChiffres(n, niv = 1) {
  const mondes = [];
  for (let a = 1; a < 10; a++) for (let b = 1; b < 10; b++) for (let c = 1; c < 10; c++) for (let d = 1; d < 10; d++) mondes.push([a, b, c, d]);
  for (;;) {
    const s = melanger(Array(8).keys()).slice(0, 4), v = [0, 0, 0, 0].map(() => 1 + alea(9)), cand = [];
    if (!niv) for (const i of melanger([0, 1, 2, 3]).slice(0, 2)) cand.push({ sur: true, t: [s[i], dif`pèse ${v[i]}`], f: m => m[i] === v[i] });
    for (let i = 0; i < 4; i++) {
      if (niv === 2) { const [a, b, c] = [0, 1, 2, 3].filter(k => k !== i); cand.push({ t: [s[a], '+', s[b], '+', s[c], `= ${v[a] + v[b] + v[c]}`], f: m => m[a] + m[b] + m[c] === v[a] + v[b] + v[c] }); }
      cand.push({ t: [s[i], v[i] % 2 ? 'est impair' : 'est pair'], f: m => m[i] % 2 === v[i] % 2 });
      for (let j = 0; j < 4; j++) if (i !== j) {
        if (i < j && niv < 2) cand.push({ t: [s[i], '+', s[j], `= ${v[i] + v[j]}`], f: m => m[i] + m[j] === v[i] + v[j] });
        if (v[i] > v[j] && niv) cand.push({ t: [s[i], '−', s[j], `= ${v[i] - v[j]}`], f: m => m[i] - m[j] === v[i] - v[j] });
        if (v[i] === 2 * v[j]) cand.push({ t: [s[i], '= 2 ×', s[j]], f: m => m[i] === 2 * m[j] });
      }
    }
    const indices = deduire(mondes, cand, n);
    if (indices) return { type: 'chiffres', porte: s, code: v.join(''), indices };
  }
}
export const COTE = 6;
const DEP = { haut: -COTE, bas: COTE, gauche: -1, droite: 1 };
export const DIRS = ['haut', 'droite', 'bas', 'gauche'];
export function voisin(c, d) {
  if ((d === 'gauche' && c % COTE === 0) || (d === 'droite' && c % COTE === COTE - 1)) return -1;
  const r = c + DEP[d]; return r < 0 || r >= COTE * COTE ? -1 : r;
}
export function chemin(pieges, depart, but) {
  const vu = { [depart]: -1 }, f = [depart];
  for (const c of f) { if (c === but) { const r = []; for (let x = c; x !== -1; x = vu[x]) r.unshift(x); return r; } for (const d of DIRS) { const x = voisin(c, d); if (x >= 0 && !(x in vu) && !pieges.includes(x)) { vu[x] = c; f.push(x); } } }
  return null;
}
export function salleDalles(n, niv = 1) {
  const depart = COTE * (COTE - 1), but = COTE - 1;
  for (;;) {
    const pieges = melanger(Array(COTE * COTE).keys()).filter(c => c !== depart && c !== but).slice(0, PIEGES[niv][0]);
    const r = chemin(pieges, depart, but);
    if (r && r.length >= PIEGES[niv][1]) return { type: 'dalles', pieges, depart, but, pion: depart, connus: [] };
  }
}
export function salleNom(n, niv = 1, tirer) {
  const [mot, def] = motCrypte(...tirer('crypte', NOMS_CRYPTE)[0]);
  const L = mot.length, rang = k => (k === 1 ? '1re lettre' : dif`${k}e lettre`);
  const indices = melanger([...mot].map((l, i) => ({ l, t: Math.random() < .5 ? rang(i + 1) : i === L - 1 ? 'dernière lettre' : dif`${L - i}e lettre en partant de la fin` })));
  if (niv === 2) for (const i of indices.slice(0, 2)) i.l = '?'; // deux lettres effacées : il faut deviner
  return { type: 'nom', mot, def, indices };
}
const FABRIQUE = [salleSceaux, salleChiffres, salleDalles, salleNom];
const TITRES = ['La porte aux sceaux', 'Les quatre poids', 'Les dalles qui tombent', 'Le nom oublié'];
const annonce = (e, t, ton) => { e.msg = { k: (e.msg?.k || 0) + 1, t, ton }; };
function ouvrir(e, { n, tirer }) { e.salle++; e.indice = false; if (e.salle < 4) e.s = FABRIQUE[e.salle](n, e.niv, tirer); }

export default {
  nom: 'La Crypte', min: 2, max: 8, joueurs: '2 à 8 joueurs', genre: 'Mini escape game',
  resume: 'Quatre salles, un chrono. Chaque téléphone a un indice différent : parlez-vous !',
  regles: ['Vous jouez tous ensemble contre le temps. Quatre salles à ouvrir.', 'Chaque téléphone montre des indices que les autres n\'ont pas. Lis les tiens à voix haute, ne montre pas ton écran.', 'Chaque erreur et chaque coup de pouce font perdre du temps, plus ou moins selon la difficulté. Les énigmes changent à chaque partie.'],
  reglages: { niveau: { nom: 'Difficulté', defaut: 1, choix: NIVEAUX.map((t, i) => [i, t]) }, minutes: { nom: 'Temps', defaut: 12, choix: [[8, '8 min'], [12, '12 min'], [18, '18 min']] } },
  debut(ctx) { const { n, now, reglages } = ctx; const e = { niv: reglages.niveau ?? 1, salle: -1, msg: null, erreurs: 0, aides: 0, debut: now, finA: now + reglages.minutes * 60000, pts: Array(n).fill(0) }; ouvrir(e, ctx); return e; },
  action(e, p, a, ctx, hote) {
    const { n, now, noms, reglages } = ctx;
    const s = e.s, niv = e.niv ?? 1;
    const erreur = (t, sec = COUT.erreur[niv]) => { e.erreurs++; e.finA -= sec * 1000; annonce(e, [t, ` −${sec} s`], 'non'); };
    const gagner = () => {
      if (e.salle === 3) {
        const r = Math.max(0, Math.round((e.finA - now) / 1000));
        e.pts.fill(POINTS[niv]);
        e.fin = { titre: 'Vous êtes dehors !', texte: dif`Il restait ${Math.floor(r / 60)} min ${String(r % 60).padStart(2, '0')} s. Erreurs : ${e.erreurs}. Coups de pouce : ${e.aides}.`, equipe: true };
      } else { annonce(e, dif`Salle ${e.salle + 1} ouverte !`, 'oui'); ouvrir(e, ctx); }
    };
    if (a.salle !== e.salle) return false; // action partie avant l'ouverture de la salle
    if (a.a === 'aide' && hote) { if (e.indice) return false; e.indice = true; e.aides++; e.finA -= COUT.aide[niv] * 1000; annonce(e, dif`Coup de pouce demandé. −${COUT.aide[niv]} s`, 'non'); return; }
    if (p < 0) return false;
    const qui = { brut: noms[p] };
    const noter = t => { s.essais = [...(s.essais || []), { p, t }].slice(-6); }; // essais ratés, visibles de tous
    if (a.a === 'code' && s.type === 'sceaux' && Array.isArray(a.v) && a.v.length === 4 && a.v.every(z => Number.isInteger(z) && z >= 0 && z < SCEAUX.length)) a.v.every((x, i) => x === s.code[i]) ? gagner() : (noter(a.v), erreur(dif`${qui} a touché les mauvais sceaux.`));
    else if (a.a === 'texte' && s.type === 'chiffres' && /^\d{4}$/.test(String(a.texte ?? '').trim())) String(a.texte ?? '').trim() === s.code ? gagner() : (noter(String(a.texte).trim()), erreur(dif`${qui} a essayé ${{ brut: String(a.texte ?? '').trim() }}.`));
    else if (a.a === 'texte' && s.type === 'nom' && norm(a.texte)) norm(a.texte) === norm(s.mot) ? gagner() : (noter(String(a.texte).trim().slice(0, 16)), erreur(dif`${qui} a dit « ${{ brut: String(a.texte ?? '').trim().slice(0, 16) }} ».`));
    else if (a.a === 'pas' && s.type === 'dalles' && a.de === s.pion && dirs(p, n).includes(a.d)) {
      const c = voisin(s.pion, a.d);
      if (c < 0) return false;
      if (s.pieges.includes(c)) { if (!s.connus.includes(c)) s.connus.push(c); if (niv) s.pion = s.depart; /* en facile, on ne repart pas du début */ erreur(dif`La dalle s'effondre sous les pas de ${qui}.`, COUT.pas[niv]); }
      else { s.pion = c; if (c === s.but) gagner(); }
    } else return false;
  },
  tic(e, { now }) { if (now >= e.finA) { e.fin = { titre: 'La crypte se referme', texte: dif`Vous étiez dans la salle ${e.salle + 1} sur 4.`, equipe: true, perdu: true }; return true; } },
  vue(e, p, { n, reglages }) {
    const s = e.s, miens = s.indices?.filter((_, i) => i % n === p) ?? [];
    const v = { salle: e.salle, type: s.type, finA: e.finA, total: reglages.minutes * 60, msg: e.msg, indices: miens, aide: null, essais: s.essais || [], niv: e.niv ?? 1, cout: COUT.aide[e.niv ?? 1] };
    if (s.type === 'nom' && e.niv === 0) v.def = { brut: s.def };
    if (s.type === 'chiffres') v.porte = s.porte;
    if (s.type === 'dalles') Object.assign(v, { pion: s.pion, but: s.but, connus: s.connus, pieges: e.indice ? s.pieges : s.pieges.filter((_, i) => i % n === p), dirs: p < 0 ? [] : dirs(p, n) });
    if (s.type === 'nom') v.L = s.mot.length;
    if (e.indice) v.aide = { sceaux: () => dif`Sceau n° 1 : ${nomS(s.code[0])}. Sceau n° 4 : ${nomS(s.code[3])}.`, chiffres: () => dif`Le code commence par ${{ brut: s.code.slice(0, 2) }}.`, dalles: () => 'Tout le monde voit maintenant toutes les dalles piégées.', nom: () => (e.niv === 0 ? dif`Le nom commence par ${{ brut: s.mot.slice(0, 3) }}.` : { brut: s.def }) }[s.type]();
    return v;
  },
  cle: g => `s${g.salle}`,
  monTour: () => false,
  tele(g, x) {
    const salle = {
      sceaux: () => `<p>${tr`Quatre sceaux, dans le bon ordre. Lisez vos indices à voix haute.`}</p><div class="fentes"><span>?</span><span>?</span><span>?</span><span>?</span></div>`,
      chiffres: () => `<p>${tr`Trouvez le poids de chaque sceau, de 1 à 9.`}</p><div class="fentes">${g.porte.map(i => `<span>${signe(i)}<small>${tr(COURT[i])}</small></span>`).join('')}</div>`,
      dalles: () => dalles(g),
      nom: () => `<p>${tr`Un nom de ${g.L} lettres. Chacun en lit une partie.${g.niv === 2 ? tr` Deux lettres sont effacées.` : ''}`}</p>${g.def ? `<p class="aide">${esc(dire(g.def))}</p>` : ''}<div class="t-lettres">${'<span></span>'.repeat(g.L)}</div>`,
    }[g.type]();
    const msg = g.msg ? `<p class="annonce ${g.msg.ton}" data-cle="m${g.msg.k}">${esc(dire(g.msg.t))}</p>` : '';
    const essais = g.essais.length ? `<h3>${tr`Déjà essayé`}</h3><ul class="t-liste">${g.essais.map(z => `<li>${x.pastille(z.p)}<span>${x.nom(z.p)}</span><b>${Array.isArray(z.t) ? z.t.map(signe).join('') : esc(z.t)}</b></li>`).join('')}</ul>` : '';
    return { haut: tr`Salle ${g.salle + 1} sur 4 · ${tr(NIVEAUX[g.niv ?? 1])}`, c: `<div class="${g.type === 'dalles' ? 't-deux' : 't-un'}"><div>${x.chrono(g.finA, g.total)}<h1>${tr(TITRES[g.salle])}</h1>${msg}${g.aide ? `<p class="aide">${esc(g.type === 'dalles' ? tr`Toutes les dalles piégées sont visibles.` : dire(g.aide))}</p>` : ''}</div><div>${salle}${essais}</div></div>` };
  },
  ecran(g, x) {
    const { p, L } = x;
    const papier = h => `<div class="papier"><small>${tr`Visible sur ton écran seulement`}</small>${h}</div>`;
    let c, pied = '';
    const env = a => x.envoi({ ...a, salle: g.salle });
    if (g.type === 'sceaux') {
      const v = L.sceaux || [];
      c = `<p>${tr`Quatre sceaux ouvrent la porte, dans le bon ordre. Croisez vos indices.`}</p>${papier(`<ul>${g.indices.map(t => `<li>${esc(dire(t))}</li>`).join('')}</ul>`)}
      <div class="fentes">${[0, 1, 2, 3].map(i => `<span>${v[i] === undefined ? '' : signe(v[i])}</span>`).join('')}</div>
      <div class="clavier">${SCEAUX.map((_, i) => `<button data-a="sceau" data-v="${i}" ${v.includes(i) || p < 0 ? 'disabled' : ''}>${signe(i)}<small>${tr(COURT[i])}</small></button>`).join('')}</div>`;
      pied = p < 0 ? '' : `<div class="deux"><button class="btn second" data-a="effacer">${tr`Effacer`}</button><button class="btn" ${v.length < 4 ? 'disabled' : ''} ${env({ a: 'code', v })}>${tr`Presser`}</button></div>`;
    } else if (g.type === 'chiffres') {
      c = `<p>${tr`Chaque sceau pèse de 1 à 9. Composez le code de la porte, de gauche à droite.`}</p><div class="fentes">${g.porte.map(i => `<span>${signe(i)}<small>${tr(COURT[i])}</small></span>`).join('')}</div>
      ${papier(g.indices.map(t => `<p class="equation">${t.map(z => (typeof z === 'number' ? signe(z) : `<b>${esc(dire(z))}</b>`)).join('')}</p>`).join(''))}`;
      if (p >= 0) pied = x.formulaire('texte', tr`Code à 4 chiffres`, tr`Essayer`, 4, { salle: g.salle }, 'numeric');
    } else if (g.type === 'dalles') {
      const F = { haut: 'M12 19V5M6 11l6-6 6 6', bas: 'M12 5v14M6 13l6 6 6-6', gauche: 'M19 12H5M11 6l-6 6 6 6', droite: 'M5 12h14M13 6l6 6-6 6' };
      c = `<p>${tr`Menez le pion à la sortie. Tu vois certaines dalles piégées, les autres voient le reste.${g.dirs.length ? tr` Tu commandes : ${g.dirs.map(d => tr(d)).join(tr` et `)}.` : ''}`}</p>
      ${dalles(g)}`;
      pied = `<div class="deux">${g.dirs.map(d => `<button class="btn" aria-label="${tr(d)}" ${env({ a: 'pas', d, de: g.pion })}><svg viewBox="0 0 24 24"><path d="${F[d]}"/></svg>${maj(tr(d))}</button>`).join('')}</div>`;
    } else {
      c = `<p>${tr`Un nom de ${g.L} lettres est gravé dans la pierre, mais chacun n'en lit qu'une partie.${g.niv === 2 ? tr` Deux lettres sont effacées.` : ''}`}</p>${g.def && !x.tele ? `<p class="aide">${esc(dire(g.def))}</p>` : ''}${papier(`<div class="lettres">${g.indices.map(i => `<span><b>${i.l}</b><small>${esc(dire(i.t))}</small></span>`).join('')}</div>`)}`;
      if (p >= 0) pied = x.formulaire('texte', tr`Le nom, ${g.L} lettres`, tr`Prononcer`, 16, { salle: g.salle });
    }
    if (x.tele) c = c.replace(/^<p>.*?<\/p>/, g.type === 'dalles' && g.dirs.length ? `<p>${tr`Tu commandes : ${g.dirs.map(d => tr(d)).join(tr` et `)}.`}</p>` : ''); // la consigne est sur la télé
    else c = `<div class="colle">${x.chrono(g.finA, g.total)}</div><h2>${tr(TITRES[g.salle])}</h2>${g.msg ? `<p class="annonce ${g.msg.ton}" data-cle="m${g.msg.k}">${esc(dire(g.msg.t))}</p>` : ''}${g.aide ? `<p class="aide">${esc(dire(g.aide))}</p>` : ''}${c}`;
    if (x.hote && !g.aide) pied += `<button class="lien" ${env({ a: 'aide' })}>${tr`Coup de pouce (−${g.cout ?? 45} s)`}</button>`;
    return { haut: tr`Salle ${g.salle + 1} sur 4`, c, pied };
  },
};
// Chaque joueur commande une ou deux directions ; au-delà de 4 joueurs, elles sont partagées.
export function dirs(p, n) { return n >= 4 ? [DIRS[p % 4]] : DIRS.filter((_, i) => i % n === p); }

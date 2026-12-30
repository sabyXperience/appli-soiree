// Une petite créature par couleur de joueur, dans l'esprit d'un film d'animation. Dessins originaux.
import { COULEURS } from './couleurs.js';
const N = '#1d1038';
const hex = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16));
const mel = (a, b, t) => { const B = hex(b); return '#' + hex(a).map((v, k) => Math.round(v + (B[k] - v) * t).toString(16).padStart(2, '0')).join(''); };
// Pour chaque créature : la couleur des yeux. Le reste découle de sa couleur.
const IRIS = ['#e0a100', '#8a5a2b', '#2f9e6e', '#b9722c', '#35b56a', '#2f86d6', '#7a55d8', '#e0597f', '#8a4fd0', '#e08a2a', '#4f8f3a', '#4a8fe0'];
const TONS = COULEURS.map(c => ({ clair: mel(c, '#fff3d0', .38), doux: mel(c, '#fff6e6', .68), fonce: mel(c, '#4a10a0', .3), trait: mel(c, '#1d1038', .66) }));
// Les dégradés sont posés une seule fois dans la page : chaque visage reste ainsi très léger.
const arret = (o, c, a = 1) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`;
export const DEGRADES = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${COULEURS.map((c, i) => {
  const t = TONS[i];
  return `<radialGradient id="vp${i}" cx=".4" cy=".26" r=".82">${arret(0, t.clair)}${arret(.45, c)}${arret(1, t.fonce)}</radialGradient><linearGradient id="vo${i}" x1="0" y1="0" x2="0" y2="1">${arret(0, t.clair)}${arret(.4, c)}${arret(1, t.fonce)}</linearGradient><radialGradient id="vi${i}" cx=".5" cy=".78" r=".75">${arret(0, mel(IRIS[i], '#ffffff', .5))}${arret(.5, IRIS[i])}${arret(1, mel(IRIS[i], N, .6))}</radialGradient>`;
}).join('')}<linearGradient id="vblanc" x1="0" y1="0" x2="0" y2="1">${arret(0, '#c9c3e6')}${arret(.38, '#ffffff')}</linearGradient><linearGradient id="vcorne" x1="0" y1="0" x2="0" y2="1">${arret(0, '#fffaf0')}${arret(1, '#e2b477')}</linearGradient><linearGradient id="vbouche" x1="0" y1="0" x2="0" y2="1">${arret(0, '#4a0f33')}${arret(1, '#7d1f45')}</linearGradient><radialGradient id="vrose">${arret(0, '#ff5f8a', .55)}${arret(1, '#ff5f8a', 0)}</radialGradient><radialGradient id="vlueur">${arret(0, '#fffbe0')}${arret(.4, '#ffe680')}${arret(1, '#ffb52e')}</radialGradient></defs></svg>`;
if (typeof document !== 'undefined') document.body.insertAdjacentHTML('beforeend', DEGRADES);

const ligne = (d, c = N, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rond = (x, y, r, c, plus = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${plus}/>`;
const forme = (d, c, plus = '') => `<path d="${d}" fill="${c}" ${plus}/>`;
const miroir = s => `${s}<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;
const TETE = 'M50 19C72 19 87 34 89 56 91 79 74 94 50 94S9 79 11 56C13 34 28 19 50 19Z';
const JOUES = 'M50 17C70 17 83 30 85 49L95 57 87 62 93 72 82 75C75 88 64 94 50 94S25 88 18 75L7 72 13 62 5 57 15 49C17 30 30 17 50 17Z'; // poils sur les joues

// Bouches
const dentsHaut = 'M35 71.500q15 3.500 30 0l-1.500 5q-13.500 3-27 0z';
const rire = forme('M33 70q17 5 34 0-1 22-17 22T33 70z', 'url(#vbouche)') + forme(dentsHaut, '#fff') + forme('M40 87q10-9 20 0-4 5-10 5t-10-5z', '#ff7f96') + ligne('M31 69.500l3 1.500M69 69.500l-3 1.500', N, 2.4);
const petitRire = forme('M39 73q11 4 22 0-1 14-11 14T39 73z', 'url(#vbouche)') + forme('M43 84q7-6 14 0-3 3-7 3t-7-3z', '#ff7f96');
const sourire = ligne('M36 74q14 12 28 0', N, 3) + ligne('M34 73l3.500 1.500M66 73l-3.500 1.500', N, 2.4);
const babines = ligne('M36 74q7 9 14 0 7 9 14 0', N, 2.8);
const BOUCHES = {
  content: rire,
  triste: ligne('M39 82q11-10 22 0', N, 3) + ligne('M46 87q4-2 8 0', N, 1.8),
  pense: ligne('M44 78q8 2 13-3', N, 3),
};
const museau = (i, w = 17, h = 12.5) => `<ellipse cx="50" cy="76" rx="${w}" ry="${h}" fill="${TONS[i].doux}" opacity=".85"/>`;
const nez = (c = N, y = 66) => forme(`M43 ${y - 2}q7-4 14 0-1 6-7 7.500-6-1.500-7-7.500z`, c) + `<ellipse cx="47.500" cy="${y - 1.4}" rx="2.200" ry="1.100" fill="#fff" opacity=".65"/>`;
const taches = (l, c, o = .35) => l.map(([x, y, r]) => rond(x, y, r, c, `opacity="${o}"`)).join('');

// Chaque créature : derrière la tête, forme de la tête, devant, yeux [x, y, taille], bouche habituelle, cils, sans sourcils.
const O = i => `url(#vo${i})`;
const TETES = [
  { // Diablotin
    dos: miroir(forme('M17 47Q3 44-1 32 12 31 22 38z', O(0)) + forme('M15 43Q7 41 4 35q8 0 14 5z', TONS[0].trait, 'opacity=".45"') + forme('M20 33Q9 19 18 1 23 13 39 21z', 'url(#vcorne)') + ligne('M16.500 16l6-1.500M18 24l9-4', '#c98f4f', 1.6)),
    face: forme('M36 22Q42 6 58 5 53 11 56 15 64 11 70 14 60 18 58 27 46 19 36 22z', TONS[0].trait) + taches([[24, 70, 1.5], [29, 73, 1.5], [71, 73, 1.5], [76, 70, 1.5]], TONS[0].trait, .6),
    bouche: ligne('M35 73q15 13 31-1', N, 3) + forme('M57 77.500l6.500-3-.5 8z', '#fff'),
  },
  { // Ourson
    dos: miroir(rond(20, 25, 15, O(1)) + rond(20, 26, 8, TONS[1].doux, 'opacity=".75"')),
    face: forme('M41 22Q43 12 50 11 48 16 51 18 55 13 60 14 56 18 58 23z', O(1)) + museau(1, 19, 14) + nez(), bouche: ligne('M50 71v4') + babines,
  },
  { // Antennes
    dos: miroir(ligne('M37 24Q34 7 20 7', TONS[2].trait, 3.4) + rond(18, 7, 7.5, 'url(#vlueur)') + rond(15.500, 4.500, 2, '#fff', 'opacity=".9"') + forme('M14 52Q-4 38-3 58-2 72 13 67z', '#fff', 'opacity=".5"')),
    face: taches([[50, 26, 4], [41, 28, 2.6], [59, 28, 2.6]], TONS[2].fonce, .6), bouche: rire,
  },
  { // Jeune pousse
    dos: ligne('M50 24Q49 14 50 8', '#2c7a4b', 3.6) + forme('M50 13Q28 16 24-3 46-6 50 13z', '#b9f08a') + forme('M50 11Q54-8 76-5 74 13 50 11z', '#8fdc6a') + ligne('M46 9Q38 4 31 1M54 8Q62 2 69-1', '#4b9e4c', 1.6),
    tete: 'M50 20C68 20 80 32 86 52 93 76 76 94 50 94S7 76 14 52C20 32 32 20 50 20Z', face: taches([[27, 71, 1.4], [31, 74, 1.4], [23, 75, 1.4], [73, 71, 1.4], [69, 74, 1.4], [77, 75, 1.4]], TONS[3].trait, .5), bouche: sourire,
  },
  { // Chat
    dos: miroir(forme('M12 46Q8 18 14 2 30 9 42 24z', O(4)) + forme('M17 36Q14 20 17 10 27 16 34 25z', '#ffb3d1', 'opacity=".75"')),
    tete: JOUES, face: ligne('M50 20v9M41 22l2 7M59 22l-2 7', TONS[4].fonce, 3.4) + museau(4, 16, 10) + nez('#ff7fa8') + miroir(ligne('M27 74L9 71M27 78L11 81', '#fff', 1.4)), bouche: ligne('M50 71v3', N, 2.4) + babines, cils: 1,
  },
  { // Flammèche
    tete: 'M50 94C24 94 8 78 11 56 13 44 21 38 20 22 30 25 35 31 36 36 36 20 42 8 55-3 53 12 63 18 66 32 70 28 71 22 70 16 82 28 90 42 89 58 89 80 74 94 50 94Z',
    face: forme('M50 92C30 92 19 80 21 63 23 53 30 48 31 38 38 42 42 46 44 51 45 38 49 28 55 21 56 32 62 40 64 48 67 46 69 42 70 38 77 46 80 54 79 63 79 81 67 92 50 92Z', '#ffe08a', 'opacity=".5"'), bouche: rire,
  },
  { // Lapin
    dos: forme('M25 30Q8 8 17-6 32-10 43 21z', O(6)) + forme('M27 23Q18 5 21-1 30 0 38 20z', '#fff', 'opacity=".5"') + forme('M58 21Q62-6 80-4 90 2 88 21 80 25 77 17 72 15 72 28z', O(6)) + forme('M88 21Q80 25 77 17 81 9 87 11z', TONS[6].fonce, 'opacity=".7"'),
    face: forme('M42 21Q45 12 52 12 50 17 57 16 54 20 58 23z', TONS[6].clair) + museau(6, 17, 12) + nez('#e0487f'), bouche: forme('M45 77h4.600v7.500q-4.600 1-4.600-2zM50.400 77H55v5.500q0 3-4.600 2z', '#fff', `stroke="${N}" stroke-width=".8"`) + ligne('M50 71v3', N, 2.4) + babines, cils: 1,
  },
  { // Poisson
    dos: forme('M30 26Q34 6 50-3 52 3 60 2 60 9 69 11 68 18 73 27z', O(7)) + ligne('M44 20Q46 10 50 4M54 20Q56 13 59 9M63 22l4-6', TONS[7].fonce, 2) + miroir(forme('M14 50Q-4 42-4 56 2 58-2 66 4 68 4 76 14 74 18 66z', O(7)) + ligne('M12 56L1 53M12 63L3 65M14 69l-6 4', TONS[7].fonce, 1.8)),
    face: ligne('M40 27q5 5 10 0 5 5 10 0M45 34q5 5 10 0', TONS[7].doux, 1.8) + rond(92, 24, 4, '#fff', 'opacity=".35"') + rond(97, 14, 2.4, '#fff', 'opacity=".45"'), bouche: `<ellipse cx="50" cy="79" rx="8" ry="7" fill="#ff8fa6"/><ellipse cx="50" cy="79.500" rx="4.500" ry="4" fill="url(#vbouche)"/>`, cils: 1,
  },
  { // Cyclope
    dos: miroir(forme('M22 34Q13 26 17 14 26 17 34 24z', 'url(#vcorne)')) + ligne('M50 22Q51 12 46 7', TONS[8].trait, 3.4) + rond(45, 5, 5.500, 'url(#vlueur)'),
    face: taches([[20, 66, 3.4], [25, 76, 2.4], [80, 66, 3.4], [75, 76, 2.4], [16, 56, 2]], TONS[8].fonce, .55), yeux: [[50, 47, 1.65]], bouche: ligne('M33 75q17 14 34 0', N, 3) + forme('M40 79.200l5.500 1.800-3.500 5zM60 79.200L54.500 81l3.500 5z', '#fff'),
  },
  { // Trois-yeux
    dos: miroir(forme('M25 33Q8 27 5 8 20 8 38 23z', O(9)) + forme('M23 27Q14 21 12 13q9 2 17 11z', '#ffc2e6', 'opacity=".7"')),
    face: taches([[17, 66, 3], [22, 74, 2], [83, 66, 3], [78, 74, 2]], '#fff', .4), yeux: [[27, 57, .88], [73, 57, .88], [50, 43, 1]], bouche: petitRire,
  },
  { // Marmotte
    dos: miroir(rond(19, 29, 11, O(10)) + rond(19, 30, 5.500, TONS[10].fonce)),
    face: forme('M28 27Q30 9 50 8 72 9 72 27 64 20 58 24 52 16 45 24 38 19 28 27z', '#7a4630') + miroir(`<ellipse cx="34" cy="55" rx="15" ry="16" fill="${TONS[10].doux}" opacity=".45"/>`) + museau(10, 19, 14) + nez('#4b2417'), bouche: forme('M45.500 78h9v7q-4.500 2-9 0z', '#fff', `stroke="${N}" stroke-width=".8"`) + ligne('M50 78v7', N, .8) + ligne('M50 71v3') + babines,
  },
  { // Nuage
    tete: 'M50 94H26C10 95 3 82 9 71-1 60 6 45 18 44 16 27 33 18 43 26 50 11 74 14 75 32 91 30 99 47 91 59 102 72 93 94 75 94Z',
    face: ligne('M27 38Q29 31 36 32M59 25Q66 23 69 30', '#fff', 3) + forme('M83 9l2.600 5.800 6.200.700-4.600 4.200 1.300 6.200L83 22.800l-5.500 3.100 1.300-6.200-4.600-4.200 6.200-.700z', 'url(#vlueur)'), bouche: sourire, cils: 1, rose: 1,
  },
];
// Les yeux : grands, brillants, avec une paupière et parfois des cils.
function oeil(x, y, k, i, h, cils) {
  const s = Math.sign(x - 50), rx = 10.5 * k, ry = 12.5 * k;
  const longs = cils ? ligne(`M${x + s * rx * .9} ${y - ry * .45}l${s * 5} -3.500M${x + s * rx * .62} ${y - ry * .8}l${s * 3.500} -4.500`, N, 2) : '';
  if (h === 'content') return ligne(`M${x - rx} ${y + 3 * k}Q${x} ${y - 15 * k} ${x + rx} ${y + 3 * k}`, N, 3.8) + (cils ? ligne(`M${x + s * rx} ${y + 2}l${s * 4.500} -1.500`, N, 2.2) : '');
  const [dx, dy] = h === 'pense' ? [3 * k, -3.6 * k] : h === 'triste' ? [-s * 1.2, 2.4 * k] : [-s * 1.4 * k, .8 * k], X = x + dx, Y = y + dy, r = (h === 'triste' ? 8 : 7.5) * k;
  return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#vblanc)"/>${rond(X, Y, r, `url(#vi${i})`)}${rond(X, Y, r * .56, '#140a28')}${rond(X - r * .34, Y - r * .42, r * .34, '#fff')}${rond(X + r * .36, Y + r * .42, r * .17, '#fff', 'opacity=".85"')}`
    + ligne(`M${x - rx} ${y - ry * .12}A${rx} ${ry} 0 0 1 ${x + rx} ${y - ry * .12}`, N, 2.6) + longs;
}
const sourcil = (x, y, k, h, c) => {
  const s = Math.sign(x - 50) || 1, w = 8 * k, Y = y - 17.5 * k - (h === 'content' ? 3 : 0);
  const [dedans, dehors] = h === 'triste' ? [-3.5, 4] : h === 'pense' ? (s > 0 ? [-3, -1] : [3, 1]) : [1, 2];
  return ligne(`M${x - s * w} ${Y + dedans}Q${x} ${Y - 3} ${x + s * w} ${Y + dehors}`, c, 3.2);
};
export function visage(c, humeur) {
  const i = COULEURS.includes(c) ? COULEURS.indexOf(c) : [...String(c)].reduce((a, l) => a + l.charCodeAt(0), 0) % 12;
  const z = TETES[i], h = ['content', 'triste', 'pense'].includes(humeur) ? humeur : '', y = z.yeux || [[33, 53, 1], [67, 53, 1]];
  const tete = z.tete || TETE;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${z.dos || ''}${forme(tete, `url(#vp${i})`)}${z.face}${miroir(`<ellipse cx="22" cy="70" rx="11" ry="8" fill="url(#vrose)" ${h === 'content' || z.rose ? '' : 'opacity=".45"'}/>`)}`
    + `<ellipse cx="35" cy="28" rx="11" ry="4.500" fill="#fff" opacity=".22" transform="rotate(-24 35 28)"/><g class="yeux">${y.map(([a, b, k]) => oeil(a, b, k, i, h, z.cils)).join('')}</g>${(y.length > 1 ? y : []).map(([a, b, k]) => sourcil(a, b, k, h, TONS[i].trait)).join('')}${(h && BOUCHES[h]) || z.bouche}`
    + `${h === 'triste' ? forme('M80 63q7 10 0 14-7-4 0-14z', '#8fdcff', 'stroke="#fff" stroke-width="1"') : ''}</svg>`;
}
// L'ordi, quand il joue.
export const ROBOT = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 9V4" stroke="#cfd8ea" stroke-width="2.600"/><circle cx="20" cy="4" r="2.600" fill="#ff7d70"/><rect x="2" y="18" width="36" height="9" rx="3" fill="#93a2c4"/><rect x="5" y="9" width="30" height="27" rx="8" fill="#cfd8ea"/><rect x="9" y="14" width="22" height="11" rx="5.500" fill="#1d1038"/><circle cx="15" cy="19.500" r="2.600" fill="#5fe0a0"/><circle cx="25" cy="19.500" r="2.600" fill="#5fe0a0"/><path d="M14 30h12" stroke="#1d1038" stroke-width="2.400" stroke-linecap="round"/></svg>';

// Une petite créature par couleur de joueur. Dessins originaux.
import { COULEURS } from './couleurs.js';
const N = '#1d1038';
const oeil = (x, y, r = 4.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + .7}" cy="${y + .6}" r="${r * .52}" fill="${N}"/>`;
const deux = [[14.5, 21], [25.5, 21]];
const trait = (d, w = 2.2) => `<path d="${d}" fill="none" stroke="${N}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const sourire = trait('M14.5 29q5.500 5 11 0'), rire = `<path d="M13.500 27.500h13q-1 7.500-6.500 7.500t-6.500-7.500z" fill="${N}"/><path d="M17 33q3-2.500 6 0-3 3-6 0z" fill="#ff7d8a"/>`;
const dents = rire + '<path d="M16 27.500h3.500v2.800H16zM20.500 27.500H24v2.800h-3.500z" fill="#fff"/>', oh = `<ellipse cx="20" cy="31" rx="2.800" ry="3.400" fill="${N}"/>`;
const joues = '<g fill="#fff" opacity=".35"><circle cx="9.500" cy="27" r="2.400"/><circle cx="30.500" cy="27" r="2.400"/></g>';
const C = 'fill="var(--c)"', L = 'stroke="var(--c)" stroke-width="2.600" stroke-linecap="round" fill="none"';
const oreilles = (y, r) => `<circle cx="8" cy="${y}" r="${r}" ${C}/><circle cx="32" cy="${y}" r="${r}" ${C}/><g fill="${N}" opacity=".3"><circle cx="8" cy="${y}" r="${r / 2}"/><circle cx="32" cy="${y}" r="${r / 2}"/></g>`;
// [ce qui dépasse de la tête, les yeux, la bouche, ce qui reste sur le visage quelle que soit l'humeur]
const TETES = [
  ['<path d="M8 16Q3 8 6 2q3 6 10 8zM32 16q5-8 2-14-3 6-10 8z" fill="#ffe9c2"/>', deux, dents],
  [oreilles(10, 5.5), deux, sourire, joues],
  [`<path d="M14 11Q12 5 8 4M26 11q2-6 6-7" ${L}/><circle cx="8" cy="4" r="2.600" ${C}/><circle cx="32" cy="4" r="2.600" ${C}/>`, deux, rire],
  ['<path d="M20 10V6" stroke="#2c7a4b" stroke-width="2.400"/><path d="M20 7Q12 7 11 1q8-1 9 6zM20 7q1-6 9-6-1 7-9 6z" fill="#c9f29b"/>', deux, sourire, joues],
  [`<path d="M6 20V4l10 7zM34 20V4l-10 7z" ${C}/>`, deux, trait('M15 28.500q2.500 3 5 0 2.500 3 5 0'), trait('M4 26l5 1M4 30l5-1M36 26l-5 1M36 30l-5-1', 1.4)],
  [`<path d="M10 14L9 5l5 4 2-7 4 6 4-6 2 7 5-4-1 9z" ${C}/>`, [[14.5, 21, 4.8], [25.5, 21, 3.6]], dents],
  [`<rect x="9.500" y="-1" width="7" height="18" rx="3.500" ${C}/><rect x="23.500" y="-1" width="7" height="18" rx="3.500" ${C}/><g fill="#fff" opacity=".4"><rect x="11.700" y="2" width="2.600" height="10" rx="1.300"/><rect x="25.700" y="2" width="2.600" height="10" rx="1.300"/></g>`, deux, sourire, joues],
  [`<path d="M20 1q9 4 7 13H13Q15 7 20 1z" ${C}/><path d="M3 21l6 2-5 6zM37 21l-6 2 5 6z" ${C}/>`, deux, oh],
  [`<path d="M20 10V4" ${L}/><circle cx="20" cy="3.500" r="3" ${C}/>`, [[20, 20, 6.4]], trait('M14.500 30.500q5.500 4 11 0')],
  [`<path d="M9 13q-6-2-6-8 5 0 9 4zM31 13q6-2 6-8-5 0-9 4z" ${C}/>`, [[12.5, 21.5, 3.4], [27.5, 21.5, 3.4], [20, 17, 3.8]], rire],
  [oreilles(12, 4.4) + '<path d="M12 11q8-9 16 0z" fill="#7a4d33"/>', deux, trait('M16 30.500q4 3 8 0'), `<ellipse cx="20" cy="27" rx="2.600" ry="1.800" fill="${N}"/>`],
  [`<circle cx="11" cy="13" r="6" ${C}/><circle cx="20" cy="9" r="7" ${C}/><circle cx="29" cy="13" r="6" ${C}/>`, [[14, 21, 0], [26, 21, 0]], sourire, joues],
];
// Les humeurs : contente, déçue, qui réfléchit. Sans humeur, chaque créature garde sa tête habituelle.
const joie = l => trait(l.map(([x, y, r]) => { const w = Math.max(3, (r || 4.2) * .85); return `M${x - w} ${y + 1.2}q${w}-${w * 1.5} ${w * 2} 0`; }).join(''), 2.4);
const yeux = (l, h) => (h === 'content' ? joie(l) : l.map(([x, y, r = 4.2]) => (r ? h === 'pense' ? `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + r * .34}" cy="${y - r * .4}" r="${r * .5}" fill="${N}"/>` : h === 'triste' ? `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x}" cy="${y + r * .4}" r="${r * .5}" fill="${N}"/>` : oeil(x, y, r) : trait(`M${x - 3} ${y + .5}q3-3 6 0`))).join('')
  + (h === 'triste' ? trait('M9.500 17.500l6-3M30.500 17.500l-6-3', 2) : ''));
const BOUCHES = { content: rire, triste: trait('M15 32.500q5-4.500 10 0') + '<path d="M29.500 25q3 4 0 5.500-3-1.500 0-5.500z" fill="#9fe0ff"/>', pense: trait('M17.500 31h5') };
export function visage(c, humeur) {
  const [haut, y, bouche, reste = ''] = TETES[COULEURS.includes(c) ? COULEURS.indexOf(c) : [...String(c)].reduce((a, l) => a + l.charCodeAt(0), 0) % 12];
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${haut}<circle cx="20" cy="24" r="15" ${C}/><path d="M7.500 32a15 15 0 0 0 25 0q-12 6-25 0z" fill="${N}" opacity=".16"/><g class="yeux">${yeux(y, humeur)}</g>${reste}${BOUCHES[humeur] || bouche}</svg>`;
}
// L'ordi, quand il joue.
export const ROBOT = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 9V4" stroke="#cfd8ea" stroke-width="2.600"/><circle cx="20" cy="4" r="2.600" fill="#ff7d70"/><rect x="2" y="18" width="36" height="9" rx="3" fill="#93a2c4"/><rect x="5" y="9" width="30" height="27" rx="8" fill="#cfd8ea"/><rect x="9" y="14" width="22" height="11" rx="5.500" fill="#1d1038"/><circle cx="15" cy="19.500" r="2.600" fill="#5fe0a0"/><circle cx="25" cy="19.500" r="2.600" fill="#5fe0a0"/><path d="M14 30h12" stroke="#1d1038" stroke-width="2.400" stroke-linecap="round"/></svg>';

// Les tuiles de langue, avec les mêmes petits drapeaux que dans les escape games.
import { LANGUES, langueActuelle } from './langue.js';
const bandes = (c, debout) => c.map((f, i) => (debout ? `<rect width="1" height="2" x="${i}" fill="${f}"/>` : `<rect width="3" height=".67" y="${i * .667}" fill="${f}"/>`)).join('');
const DRAPEAUX = {
  fr: ['0 0 3 2', bandes(['#0055A4', '#FFF', '#EF4135'], true)],
  it: ['0 0 3 2', bandes(['#009246', '#FFF', '#CE2B37'], true)],
  de: ['0 0 3 2', bandes(['#000', '#D00', '#FFCE00'])],
  es: ['0 0 3 2', '<rect width="3" height="2" fill="#AA151B"/><rect width="3" height="1" y=".5" fill="#F1BF00"/>'],
  en: ['0 0 60 30', '<rect width="60" height="30" fill="#012169"/><path d="M0 0l60 30M60 0L0 30" stroke="#FFF" stroke-width="6"/><path d="M0 0l60 30M60 0L0 30" stroke="#C8102E" stroke-width="2.500"/><path d="M30 0v30M0 15h60" stroke="#FFF" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/>'],
  pt: ['0 0 3 2', '<rect width="3" height="2" fill="#DA291C"/><rect width="1.200" height="2" fill="#046A38"/><circle cx="1.200" cy="1" r=".42" fill="#FFE900"/><path d="M1 .78h.4v.27a.2.2 0 0 1-.4 0z" fill="#FFF" stroke="#DA291C" stroke-width=".1"/>'],
};
export const tuilesLangue = () => `<div class="langues" role="group" aria-label="Langue / Language">${Object.entries(LANGUES).map(([l, nom]) => `<button class="${l === langueActuelle() ? 'pris' : ''}" data-a="langue" data-v="${l}" lang="${l}" title="${nom}" aria-label="${nom}" aria-pressed="${l === langueActuelle()}"><svg viewBox="${DRAPEAUX[l][0]}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${DRAPEAUX[l][1]}</svg></button>`).join('')}</div>`;

// Sur téléphone, un seul drapeau : il ouvre le choix des six langues.
export const rond = l => `<svg viewBox="${DRAPEAUX[l][0]}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${DRAPEAUX[l][1]}</svg>`;
export const boutonLangue = () => { const l = langueActuelle(); return `<button class="langue-seule" data-a="feuille" data-v="langue" aria-label="Langue / Language : ${LANGUES[l]}">${rond(l)}</button>`; };
export const feuilleLangue = (fermer, titre = '') => `<div class="voile" data-a="fermer"><section class="feuille" role="dialog" aria-label="Langue / Language">${titre}<div class="liste-langues">${Object.entries(LANGUES).map(([l, nom]) => `<button class="${l === langueActuelle() ? 'pris' : ''}" data-a="langue" data-v="${l}" lang="${l}" aria-pressed="${l === langueActuelle()}">${rond(l)}<b>${nom}</b></button>`).join('')}</div><button class="btn second" data-a="fermer">${fermer}</button></section></div>`;

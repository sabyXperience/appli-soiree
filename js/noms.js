// Les noms que l'on donne soi-même aux jeux. Chaque téléphone garde les siens ;
// dans une partie, ceux de l'hôte s'affichent chez tout le monde.
import { tr } from './langue.js';
import { esc } from './outils.js';
import { JEUX } from './jeux/index.js';

export const LONG = 22;
export function trier(noms) {
  const r = {};
  for (const k of Object.keys(JEUX)) {
    const t = typeof noms?.[k] === 'string' ? noms[k].replace(/\s+/g, ' ').trim().slice(0, LONG).trim() : '';
    if (t) r[k] = t;
  }
  return r;
}
export const nomJeu = (k, noms) => esc(noms?.[k] || tr(JEUX[k].nom).replace('-je ?', '\u2011je\u00a0?')); // « suis-je ? » ne se coupe pas
// Un champ vide garde le nom d'origine, affiché en gris dans la langue de l'appareil.
export const feuilleNoms = (noms, enPartie) => `<div class="voile" data-a="fermer"><section class="feuille noms" data-cle="noms" role="dialog" aria-label="${tr`Renommer les jeux`}"><h2>${tr`Renommer les jeux`}</h2>
  <p class="doux">${enPartie ? tr`Tous les joueurs et la télé verront ces noms. Laisse vide pour garder le nom d'origine.` : tr`Laisse vide pour garder le nom d'origine.`}</p>
  <form data-form="noms">${Object.keys(JEUX).map(k => `<label class="j-${k}"><span>${esc(tr(JEUX[k].nom))}</span><input name="${k}" value="${esc(noms?.[k] || '')}" maxlength="${LONG}" placeholder="${esc(tr(JEUX[k].nom))}" autocomplete="off" enterkeyhint="done"></label>`).join('')}
  <div class="noms-pied"><button class="btn">${tr`Enregistrer`}</button><button type="button" class="btn second" data-a="noms-origine">${tr`Remettre les noms d'origine`}</button></div></form></section></div>`;

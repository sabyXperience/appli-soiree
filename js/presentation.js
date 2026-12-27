import { JEUX } from './jeux/index.js';
import { DESSINS } from './dessins.js';
import { esc } from './outils.js';

// Le but de chaque jeu, en une phrase, pour la page de démarrage.
export const BUTS = {
  intrus: 'Démasquer la personne qui n\'a pas le même mot que les autres.',
  manches: 'Faire deviner un maximum de cartes à ton équipe : en décrivant, en un seul mot, puis en mimant.',
  avant: 'Placer chaque événement au bon endroit dans l\'histoire.',
  crypte: 'Vous échapper ensemble des quatre salles avant la fin du chrono.',
  baratin: 'Inventer un mensonge crédible, et trouver la vraie réponse parmi ceux des autres.',
  gribouille: 'Faire deviner ton mot en le dessinant avec le doigt.',
  nous: 'Voter pour la même personne que le reste du groupe.',
  curseur: 'Trouver où se cache la cible grâce à l\'indice d\'un seul joueur.',
  nez: 'Donner le nombre le plus proche de la bonne réponse.',
  idee: 'Écrire le même mot que les autres, sans se parler.',
  reflexe: 'Taper la bonne réponse sur ton téléphone avant tout le monde.',
  lettre: 'Trouver un mot par catégorie, tous avec la même première lettre.',
  echecs: 'Mettre le roi adverse échec et mat, à deux, en équipes ou contre l\'ordi.',
};
export const NB_JEUX = Object.keys(JEUX).length;
export function presentation(i) {
  const cles = Object.keys(JEUX), k = cles[i], j = JEUX[k], fin = i === cles.length - 1;
  return `<main class="presente j-${k}">
    <header class="p-haut"><div class="marque"><img src="icone.png" alt="" width="52" height="52"><div><h1>Échappatoire</h1><p>${cles.length} jeux pour la soirée</p></div></div><button class="mini" data-a="passer-intro">Passer</button></header>
    <section class="p-jeu" data-cle="${k}" aria-live="polite"><div class="p-dessin">${DESSINS[k]}</div>
      <div class="p-texte"><h2>${esc(j.nom)}</h2><p class="p-but"><b>Le but</b>${esc(BUTS[k])}</p><p class="p-infos"><span>${esc(j.joueurs)}</span><span>${esc(j.genre)}</span></p></div></section>
    <nav class="p-choix" aria-label="Tous les jeux">${cles.map((c, n) => `<button class="j-${c}" data-a="intro" data-v="${n}" aria-label="${esc(JEUX[c].nom)}" ${n === i ? 'aria-current="true"' : ''}>${DESSINS[c]}</button>`).join('')}</nav>
    <div class="p-pied"><button class="btn second" data-a="intro" data-v="${i - 1}" ${i ? '' : 'disabled'}>Précédent</button><button class="btn p-suivant" data-a="${fin ? 'passer-intro' : 'intro'}" data-v="${i + 1}">${fin ? 'On joue !' : 'Jeu suivant'}</button></div>
  </main>`;
}

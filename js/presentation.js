import { tr } from './langue.js';
import { JEUX } from './jeux/index.js';
import { DESSINS } from './dessins.js';
import { tuilesLangue } from './drapeaux.js';
import { esc } from './outils.js';
import { nomJeu } from './noms.js';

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
  blague: 'Faire rire la personne en face, ou rester de marbre quand c\'est ton tour.',
  mine: 'Trouver tous les mots de ton équipe grâce aux indices du guide, sans toucher la mine.',
  qui: 'Découvrir quelle célébrité tu es, en posant des questions aux autres.',
  president: 'Te débarrasser de toutes tes cartes avant les autres.',
  bande: 'Écrire une question sur le groupe, et deviner celles des autres.',
  quiz: 'Trouver la bonne réponse parmi quatre, plus vite que les autres.',
  ombres: 'Démasquer les Ombres avant qu\'elles ne prennent le village… ou gagner avec elles.',
  loups: 'Survivre aux nuits du village et démasquer les loups-garous… ou dévorer tout le monde.',
  verres: 'Répondre, voter, avouer : la carte décide qui boit une gorgée. Pour adultes, avec ou sans alcool.',
  fil: 'Faire voyager une phrase de dessin en dessin, et rire du résultat.',
  des: 'Garder tes dés plus longtemps que les autres, en bluffant sans te faire prendre.',
  echecs: 'Mettre le roi adverse échec et mat, à deux, en équipes ou contre l\'ordi.',
};
// Une phrase courte pour reconnaître le jeu d'un coup d'œil.
export const ACCROCHES = {
  intrus: 'Un mot différent à démasquer', manches: 'Décrire, dire un mot, puis mimer', avant: 'Remettre l\'histoire dans l\'ordre', crypte: 'Un escape game à plusieurs',
  baratin: 'Inventer un mensonge crédible', gribouille: 'Dessiner et faire deviner', nous: 'Voter pour quelqu\'un du groupe', curseur: 'Situer un mot entre deux extrêmes',
  nez: 'Deviner le bon nombre', idee: 'Écrire le même mot que les autres', reflexe: 'Être le plus rapide', lettre: 'Un petit bac contre la montre',
  blague: 'Le premier qui rit a perdu', mine: 'Guider son équipe sans toucher la mine', qui: 'Une célébrité à retrouver', president: 'Le jeu de cartes, chacun sa main',
  quiz: 'Quatre réponses, une seule est bonne', bande: 'Vos questions, sur vous', ombres: 'Un village, des rôles secrets, un vote', fil: 'Une phrase, un dessin, une phrase…', des: 'Bluffer avec des dés cachés',
  loups: 'Voyante, Sorcière, Chasseur, Cupidon', verres: 'Le jeu à boire, réservé aux adultes',
  echecs: 'Contre un ami ou contre l\'ordi',
};
export const NB_JEUX = Object.keys(JEUX).length;
export function presentation(i, noms, apercu = '') {
  const cles = Object.keys(JEUX), k = cles[i], j = JEUX[k], fin = i === cles.length - 1;
  return `<main class="presente j-${k}">
    <header class="p-haut"><div class="marque"><img src="icone.png" alt="" width="52" height="52"><div><h1>${tr`Échappatoire`}</h1><p>${tr`${cles.length} jeux pour la soirée`}</p></div></div>${tuilesLangue()}<button class="mini" data-a="passer-intro">${tr`Passer`}</button></header>
    <section class="p-jeu" data-cle="${k}" aria-live="polite"><div class="p-scene">${apercu}</div>
      <div class="p-texte"><header><div class="p-dessin">${DESSINS[k]}</div><h2>${nomJeu(k, noms)}</h2></header><p class="p-but"><b>${tr`Le but`}</b>${esc(tr(BUTS[k]))}</p><p class="p-infos"><span>${esc(tr(j.joueurs))}</span><span>${esc(tr(j.genre))}</span></p></div></section>
    <nav class="p-choix" style="--n:${cles.length};--moitie:${Math.ceil(cles.length / 2)}" aria-label="${tr`Tous les jeux`}">${cles.map((c, n) => `<button class="j-${c}" data-a="intro" data-v="${n}" aria-label="${nomJeu(c, noms)}" ${n === i ? 'aria-current="true"' : ''}>${DESSINS[c]}</button>`).join('')}</nav>
    <div class="p-pied"><button class="btn second" data-a="intro" data-v="${i - 1}" ${i ? '' : 'disabled'}>${tr`Précédent`}</button><button class="btn p-suivant" data-a="${fin ? 'passer-intro' : 'intro'}" data-v="${i + 1}">${fin ? tr`On joue !` : tr`Jeu suivant`}</button></div>
  </main>`;
}

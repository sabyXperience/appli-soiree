import intrus from './intrus.js';
import manches from './manches.js';
import avant from './avant.js';
import crypte from './crypte.js';
import baratin from './baratin.js';
import gribouille from './gribouille.js';
import nous from './nous.js';
import curseur from './curseur.js';
import nez from './nez.js';
import idee from './idee.js';
import reflexe from './reflexe.js';
import lettre from './lettre.js';
import echecs from './echecs.js';
import blague from './blague.js';
import mine from './mine.js';
import qui from './qui.js';
import president from './president.js';
import quiz from './quiz.js';
import bande from './bande.js';
import ombres from './ombres.js';
import fil from './fil.js';
import loups from './loups.js';
import verres from './verres.js';
import des from './des.js';
export const JEUX = { intrus, quiz, bande, ombres, loups, manches, avant, crypte, baratin, gribouille, fil, nous, curseur, nez, idee, reflexe, lettre, blague, mine, qui, president, des, verres, echecs };
// Le nombre de joueurs qu'il faut peut dépendre des réglages (échecs contre l'ordi).
// Ce jeu convient-il à n joueurs, sans laisser personne de côté ? « seul » : l'ordi peut compléter.
export const assez = (jeu, n) => n >= (JEUX[jeu].seul ? 1 : JEUX[jeu].min) && n <= JEUX[jeu].max;
export const minimum = (jeu, reglages) => JEUX[jeu].minimum?.(reglages) ?? JEUX[jeu].min;

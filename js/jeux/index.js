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
export const JEUX = { intrus, manches, avant, crypte, baratin, gribouille, nous, curseur, nez, idee, reflexe, lettre, blague, echecs };
// Le nombre de joueurs qu'il faut peut dépendre des réglages (échecs contre l'ordi).
export const minimum = (jeu, reglages) => JEUX[jeu].minimum?.(reglages) ?? JEUX[jeu].min;

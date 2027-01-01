// Le mode soirée : plusieurs jeux à la suite, avec un seul classement à la fin.
import { JEUX, assez } from './jeux/index.js';
import { melanger } from './outils.js';

// Chaque jeu est dans un seul type, pour pouvoir écarter un type entier.
export const TYPES = [
  ['Bluff et votes', ['intrus', 'baratin', 'nous', 'ombres', 'loups', 'des']],
  ['Mots et devinettes', ['qui', 'mine', 'idee', 'lettre', 'curseur']],
  ['Mime, dessin et rire', ['manches', 'gribouille', 'fil', 'blague', 'verres']],
  ['Quiz et rapidité', ['quiz', 'bande', 'avant', 'nez', 'reflexe']],
  ['Cartes et énigmes', ['president', 'crypte', 'echecs']],
];
// Les réglages des parties courtes ; le reste garde sa valeur habituelle.
export const COURT = {
  intrus: { manches: 2 }, manches: { cartes: 12, temps: 30 }, avant: { cartes: 5 }, crypte: { minutes: 8, niveau: 0 }, baratin: { questions: 3 }, gribouille: { tours: 1 }, nous: { questions: 5 },
  curseur: { manches: 4 }, nez: { questions: 4 }, idee: { themes: 5 }, reflexe: { epreuves: 5 }, lettre: { manches: 1 }, blague: { tours: 1 }, mine: { grilles: 1 }, qui: { manches: 1 }, president: { manches: 1 }, echecs: { temps: 5 }, quiz: { questions: 6 }, bande: { par: 1 }, ombres: { debat: 60 }, fil: { pages: 3, temps: 60 }, des: { des: 2 }, loups: { debat: 60 }, verres: { cartes: 6 },
};
export const NOMBRES = [3, 5, 8, 0]; // 0 : tous
export const PAUSE_FIN = 15000, PAUSE_ANNONCE = 25000;
// Écartés au départ : les échecs, trop longs, et le jeu à boire, réservé aux adultes.
export const ECARTES = ['echecs', 'verres'];
export const neuve = () => ({ on: false, sans: [...ECARTES], nb: 5, court: true, en: false, faits: [], passes: [], gardes: {} });
const typeDe = k => TYPES.findIndex(t => t[1].includes(k));

// Une soirée se joue au moins à deux, même si certains jeux se jouent seul.
export const candidats = (s, n) => (n < 2 ? [] : Object.keys(JEUX).filter(k => assez(k, n) && !s.sans.includes(k) && !s.faits.includes(k) && !s.passes.includes(k)));
export const total = (s, n) => { const t = s.faits.length + candidats(s, n).length; return s.nb ? Math.min(s.nb, Math.max(t, s.faits.length)) : t; };
// Le jeu suivant change de type si possible.
export function piocher(s, n) {
  if (s.nb && s.faits.length >= s.nb) return null;
  const l = candidats(s, n), der = typeDe(s.faits.at(-1)), autres = l.filter(k => typeDe(k) !== der);
  return melanger(autres.length ? autres : l)[0] ?? null;
}
// Chaque jeu compte autant : 5 points au premier, puis 3, 2 et 1. À égalité, on gagne pareil.
export function bareme(pts, perdu) {
  if (perdu || !pts.some(x => x > 0)) return pts.map(() => 1);
  return pts.map(x => [5, 3, 2][pts.filter(y => y > x).length] ?? 1);
}
export function regler(s, m) {
  if (typeof m.on === 'boolean') s.on = m.on;
  if (Array.isArray(m.sans)) s.sans = Object.keys(JEUX).filter(k => m.sans.includes(k));
  if (NOMBRES.includes(m.nb)) s.nb = m.nb;
  if (typeof m.court === 'boolean') s.court = m.court;
}

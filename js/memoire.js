// Ce que l'hôte a déjà joué. Une question ne revient que lorsque toutes les autres sont passées,
// et on reprend alors parmi les plus anciennes. Seule une empreinte du texte est gardée.
import { melanger } from './outils.js';

export function empreinte(x) {
  const t = typeof x === 'string' ? x : JSON.stringify(x);
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
// Tire k entrées différentes d'une liste et les note comme vues.
export function tirer(vus, nom, liste, k = 1) {
  const par = new Map(liste.map(x => [empreinte(x), x]));
  const passes = (Array.isArray(vus[nom]) ? vus[nom] : []).filter(c => par.has(c)); // une question retirée du jeu est oubliée
  const deja = new Set(passes);
  let pris = melanger([...par.keys()].filter(c => !deja.has(c))).slice(0, k);
  const manque = Math.min(k, par.size) - pris.length;
  if (manque > 0) pris = pris.concat(melanger(passes.slice(0, Math.max(manque, passes.length >> 1))).slice(0, manque));
  vus[nom] = passes.filter(c => !pris.includes(c)).concat(pris);
  return melanger(pris).map(c => par.get(c));
}

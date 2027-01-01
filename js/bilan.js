// Le bilan de la soirée : un titre pour chacun, d'après ce qui s'est vraiment passé.
const TALENTS = [
  ['bluff', ['baratin', 'intrus', 'des', 'ombres', 'loups'], 'L\'as du bluff'],
  ['vite', ['reflexe'], 'Plus vite que l\'éclair'],
  ['tete', ['quiz', 'avant', 'nez'], 'Le cerveau de la bande'],
  ['mots', ['mine', 'lettre', 'qui', 'manches'], 'Jamais à court de mots'],
  ['dessin', ['gribouille', 'fil'], 'L\'artiste de la soirée'],
  ['rire', ['blague'], 'Le rire sous contrôle'],
  ['ame', ['nous', 'idee', 'curseur', 'bande'], 'Le sixième sens'],
  ['plan', ['president', 'echecs'], 'Toujours un coup d\'avance'],
  ['verre', ['verres'], 'Le verre le plus plein'],
];
const DE = Object.fromEntries(TALENTS.flatMap(([t, l]) => l.map(k => [k, t])));
// Ajoute une partie à la fiche d'un joueur : p = sa place, pts = les points de tous.
export function compter(st, jeu, pts, p, perdu) {
  const s = { n: 0, or: 0, dauphin: 0, dernier: 0, fin: 0, t: {}, ...st };
  s.n++; s.fin = 0;
  if (perdu || pts.length < 2 || !pts.some(x => x > 0)) return s; // perdu ensemble, ou rien à départager
  const devant = pts.filter(x => x > pts[p]).length, derriere = pts.filter(x => x < pts[p]).length;
  if (!devant && !derriere) return s;
  if (!devant) s.or++;
  if (devant === 1) s.dauphin++;
  if (!derriere) s.dernier++;
  s.fin = [3, 2, 1][devant] || 0;
  const t = DE[jeu];
  if (t && s.fin && pts[p] > 0) s.t = { ...s.t, [t]: (s.t[t] || 0) + s.fin };
  return s;
}
// Chacun repart avec un titre différent : d'abord les vrais talents, puis le parcours, enfin la bonne humeur.
const PARCOURS = [
  ['La machine à gagner', s => s.or > 1 && s.or],
  ['Toujours tout près du sommet', s => s.dauphin > 1 && s.dauphin],
  ['La fin de soirée en beauté', s => s.fin === 3 && !(s.or > 1) && 1],
  ['La lanterne rouge au grand cœur', s => s.dernier > 1 && s.dernier],
  ['Toujours au milieu, toujours là', s => s.n > 1 && !s.or && !s.dernier && 1],
];
const HUMEUR = ['L\'âme de la soirée', 'Un moral d\'acier', 'La force tranquille', 'Le meilleur public', 'La meilleure mauvaise foi', 'Presque, à chaque fois', 'La revanche est déjà prévue', 'L\'important, c\'est de participer', 'Le talent caché, bien caché', 'La chance viendra demain', 'Une stratégie très personnelle', 'Le plus beau sourire de défaite'];
export function titres(joueurs) {
  const r = joueurs.map(() => null), libres = () => joueurs.map((_, i) => i).filter(i => !r[i]);
  // Le talent le plus net se sert d'abord.
  const l = TALENTS.flatMap(([t, , nom]) => joueurs.map((j, i) => ({ i, nom, v: j.st?.t?.[t] || 0 }))).filter(x => x.v > 1).sort((a, b) => b.v - a.v);
  const pris = new Set();
  for (const { i, nom } of l) if (!r[i] && !pris.has(nom)) { r[i] = nom; pris.add(nom); }
  for (const [nom, f] of PARCOURS) { const c = libres().map(i => [i, (joueurs[i].st && f(joueurs[i].st)) || 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1])[0]; if (c) r[c[0]] = nom; }
  libres().forEach((i, k) => { r[i] = HUMEUR[k % HUMEUR.length]; });
  return r;
}
export const TOUS = [...TALENTS.map(t => t[2]), ...PARCOURS.map(t => t[0]), ...HUMEUR]; // pour les essais

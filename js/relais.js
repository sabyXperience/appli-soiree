// Relais de l'hôte : à chaque envoi, l'hôte dépose une copie de la partie sous une clé que seuls les joueurs reçoivent.
// S'il disparaît, le premier téléphone encore là reprend cette copie et devient l'hôte.
const LIMITE = 28000; // la base refuse les textes de 30 000 signes
export function sauvegarde({ vus, ...salon }, t) {
  const s = { t, salon };
  return JSON.stringify(s).length < LIMITE ? s : { t, salon: { ...salon, phase: salon.soiree?.en ? 'annonce' : 'salon', etat: null } };
}
// Combien de temps attendre avant de se proposer : chacun son tour, pour ne pas être deux à reprendre.
export function delaiRelais(v) {
  return (v.phase === 'jeu' || v.soiree?.en ? 45000 : 90000) + v.joueurs.filter((j, i) => i > 0 && i < v.moi && j.la).length * 10000 + (v.joueurs[v.moi]?.la ? 0 : 20000);
}
// Les chronos reprennent où ils en étaient : on décale toutes les heures notées dans la partie.
export function decaler(x, d) {
  if (typeof x === 'number') return x > 9e11 && x < 9e12 ? x + d : x;
  if (Array.isArray(x)) return x.map(y => decaler(y, d));
  return x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, decaler(y, d)])) : x;
}
// L'hôte est toujours le premier joueur : le nouveau passe en tête, chacun garde sa place, ses points et son rôle.
export function reprendre({ t, salon }, id, maintenant) {
  const S = structuredClone(salon), k = S.joueurs.findIndex(j => j.id === id);
  if (k < 1) return null;
  S.parti = S.joueurs[0].id;
  S.joueurs.unshift(...S.joueurs.splice(k, 1));
  S.places = S.places.map(i => (i === k ? 0 : i < k ? i + 1 : i));
  const d = Math.max(0, maintenant - t);
  S.etat = decaler(S.etat, d); S.finA = decaler(S.finA, d);
  return S;
}

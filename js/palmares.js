// Le palmarès de ce téléphone : ses parties, ses victoires et les soirées passées. Rien ne quitte l'appareil.
const SOIREES = 30;
const nombre = x => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
export function propre(p) {
  const s = Array.isArray(p?.s) ? p.s.filter(x => x && typeof x.id === 'string' && Array.isArray(x.l) && x.l.length) : [];
  return { j: nombre(p?.j), g: nombre(p?.g), r: nombre(p?.r), vu: typeof p?.vu === 'string' ? p.vu : '', s: s.slice(0, SOIREES) };
}
export const idSoir = v => `${v.code}-${v.soir || ''}`;
// Ajoute ce que montre cet écran. Rend le palmarès complété, ou null s'il n'y a rien de nouveau.
export function noter(p, v, t) {
  p = propre(p);
  const g = v.g, b = v.phase === 'fin' && v.fin?.bilan, soir = idSoir(v);
  if (v.phase === 'jeu' && v.jeu === 'reflexe' && g?.phase === 'verdict' && v.p >= 0) {
    const ms = nombre(g.temps?.[v.p]);
    return ms && (!p.r || ms < p.r) ? { ...p, r: ms } : null;
  }
  if (v.phase !== 'fin' || !v.fin) return null;
  if (b) {
    const l = v.joueurs.map((j, i) => ({ nom: j.nom, c: j.c, score: j.score, titre: b[i] || '' })), x = { id: soir, n: v.parties || 0, t, moi: v.moi, titre: v.fin.titre, l }, av = p.s.find(z => z.id === soir);
    if (av && av.n === x.n) return null; // déjà noté : ceux qui partent ensuite restent sur la photo
    return { ...p, s: [{ ...x, t: av?.t ?? t }, ...p.s.filter(z => z !== av)].slice(0, SOIREES) };
  }
  const vu = `${soir}-${v.manche}`, pts = v.fin.pts || [];
  if (!(v.p >= 0) || p.vu === vu) return null;
  // En soirée, tout le monde marque des points : gagner, c'est en avoir plus que quelqu'un d'autre et moins que personne.
  const moi = pts[v.p], gagne = !v.fin.perdu && pts.length > 1 && moi > 0 && pts.every(x => x <= moi) && pts.some(x => x < moi);
  return { ...p, vu, j: p.j + 1, g: p.g + (gagne ? 1 : 0) };
}
export const vide = p => !p.j && !p.r && !p.s.length;
// A-t-on fini en tête ce soir-là ?
export const enTete = s => s.l[s.moi]?.score > 0 && s.l.every(x => x.score <= s.l[s.moi].score);
// Les titres gagnés, du plus fréquent au plus rare.
export function titresGagnes(p) {
  const n = new Map();
  for (const s of p.s) { const t = s.l[s.moi]?.titre; if (t) n.set(t, (n.get(t) || 0) + 1); }
  return [...n].sort((a, b) => b[1] - a[1]);
}

// Le dessin tient dans une feuille de 400 × 300. Un trait = un chiffre de couleur puis 4 caractères par point (x et y en base 36).
export const ENCRES = ['#1b1024', '#d8362a', '#2467d6', '#1f9a55', '#e59a12'];
export const LARGE = 400, HAUT = 300, MAX_DESSIN = 14000;
export const point = (x, y) => [[x, LARGE], [y, HAUT]].map(([v, m]) => Math.max(0, Math.min(m, Math.round(v))).toString(36).padStart(2, '0')).join('');
export function chemin(t) {
  const p = [];
  for (let i = 1; i + 3 < t.length; i += 4) p.push([parseInt(t.slice(i, i + 2), 36), parseInt(t.slice(i + 2, i + 4), 36)]);
  if (!p.length) return '';
  let d = `M${p[0]}`;
  if (p.length === 1) return d + 'h.1';
  for (let i = 1; i < p.length - 1; i++) d += `Q${p[i]} ${(p[i][0] + p[i + 1][0]) / 2},${(p[i][1] + p[i + 1][1]) / 2}`;
  return d + `L${p[p.length - 1]}`;
}
export const valide = d => typeof d === 'string' && d.length <= 700 && /^[0-9a-z]*$/.test(d);
export const toile = (traits, actif = false) => `<svg class="toile" ${actif ? 'data-toile="1"' : ''} viewBox="0 0 ${LARGE} ${HAUT}" role="img" aria-label="Dessin">${traits.map(t => `<path stroke="${ENCRES[+t[0]] || ENCRES[0]}" d="${chemin(t)}"/>`).join('')}</svg>`;

// QR code version 4, correction M : jusqu'à 62 caractères, assez pour le lien d'une partie. Renvoie un SVG, ou '' si trop long.
const T = 33;
function multiplier(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 255; }
function correction(donnees, n) {
  const div = Array(n).fill(0); div[n - 1] = 1;
  let r = 1;
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { div[j] = multiplier(div[j], r); if (j + 1 < n) div[j] ^= div[j + 1]; } r = multiplier(r, 2); }
  const reste = Array(n).fill(0);
  for (const b of donnees) { const f = b ^ reste.shift(); reste.push(0); div.forEach((c, i) => { reste[i] ^= multiplier(c, f); }); }
  return reste;
}
export function grilleQR(texte) {
  const o = [...new TextEncoder().encode(texte)];
  if (o.length > 62) return null;
  const bits = [];
  const ajouter = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  ajouter(4, 4); ajouter(o.length, 8); o.forEach(b => ajouter(b, 8)); ajouter(0, Math.min(4, 512 - bits.length));
  while (bits.length % 8) bits.push(0);
  const d = []; for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0xec; d.length < 64; p ^= 0xec ^ 0x11) d.push(p);
  const blocs = [d.slice(0, 32), d.slice(32)], ec = blocs.map(b => correction(b, 18)), flux = [];
  for (let i = 0; i < 32; i++) flux.push(blocs[0][i], blocs[1][i]);
  for (let i = 0; i < 18; i++) flux.push(ec[0][i], ec[1][i]);

  const m = Array.from({ length: T }, () => Array(T).fill(null));
  const poser = (x, y, v) => { if (x >= 0 && y >= 0 && x < T && y < T) m[y][x] = v ? 1 : 0; };
  for (let i = 0; i < T; i++) { poser(6, i, i % 2 === 0); poser(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [T - 4, 3], [3, T - 4]]) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const k = Math.max(Math.abs(a), Math.abs(b)); poser(cx + a, cy + b, k !== 2 && k !== 4); }
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) poser(26 + a, 26 + b, Math.max(Math.abs(a), Math.abs(b)) !== 1);
  const f = i => (0b101010000010010 >>> i) & 1; // niveau M, masque 0
  for (let i = 0; i < 6; i++) poser(8, i, f(i));
  poser(8, 7, f(6)); poser(8, 8, f(7)); poser(7, 8, f(8));
  for (let i = 9; i < 15; i++) poser(14 - i, 8, f(i));
  for (let i = 0; i < 8; i++) poser(T - 1 - i, 8, f(i));
  for (let i = 8; i < 15; i++) poser(8, T - 15 + i, f(i));
  poser(8, T - 8, 1);
  let n = 0;
  for (let d2 = T - 1; d2 >= 1; d2 -= 2) {
    if (d2 === 6) d2 = 5;
    for (let v = 0; v < T; v++) for (let j = 0; j < 2; j++) {
      const x = d2 - j, y = ((d2 + 1) & 2) === 0 ? T - 1 - v : v;
      if (m[y][x] !== null) continue;
      const bit = n < flux.length * 8 ? (flux[n >> 3] >>> (7 - (n & 7))) & 1 : 0; n++;
      m[y][x] = bit ^ ((x + y) % 2 === 0 ? 1 : 0);
    }
  }
  return m;
}
export function dessinQR(texte) {
  const m = grilleQR(texte);
  if (!m) return '';
  let d = '';
  m.forEach((l, y) => l.forEach((v, x) => { if (v) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return `<svg class="qr" viewBox="0 0 ${T + 8} ${T + 8}" shape-rendering="crispEdges" role="img" aria-label="QR code pour rejoindre"><path fill="#fff" d="M0 0h${T + 8}v${T + 8}H0z"/><path fill="#0d0914" d="${d}"/></svg>`;
}

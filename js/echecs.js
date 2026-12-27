// Les règles des échecs. Cases 0 à 63, de a8 à h1. Majuscules : Blancs (camp 0), minuscules : Noirs (camp 1).
export const DEPART = { b: 'rnbqkbnrpppppppp' + '.'.repeat(32) + 'PPPPPPPPRNBQKBNR', t: 0, r: 'KQkq', ep: -1, d: 0 };
export const camp = c => (c === '.' ? -1 : c < 'a' ? 0 : 1);
export const nomCase = k => 'abcdefgh'[k % 8] + (8 - (k >> 3));
const LETTRE = { k: 'R', q: 'D', r: 'T', b: 'F', n: 'C', p: '' };
const DROIT = [[0, 1], [0, -1], [1, 0], [-1, 0]], BIAIS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const SAUTS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const GLISSE = { r: DROIT, b: BIAIS, q: [...DROIT, ...BIAIS] };
const aller = (k, [l, c]) => { const y = (k >> 3) + l, x = k % 8 + c; return y < 0 || y > 7 || x < 0 || x > 7 ? -1 : y * 8 + x; };

function menacee(b, k, par) {
  const est = (z, types) => z >= 0 && camp(b[z]) === par && types.includes(b[z].toLowerCase());
  if (SAUTS.some(d => est(aller(k, d), 'n')) || GLISSE.q.some(d => est(aller(k, d), 'k'))) return true;
  const l = par ? -1 : 1; // les pions blancs montent : ils menacent depuis la ligne du dessous
  if (est(aller(k, [l, 1]), 'p') || est(aller(k, [l, -1]), 'p')) return true;
  for (const [dirs, types] of [[DROIT, 'rq'], [BIAIS, 'bq']]) for (const d of dirs) {
    let z = aller(k, d);
    while (z >= 0 && b[z] === '.') z = aller(z, d);
    if (est(z, types)) return true;
  }
  return false;
}
export const roi = (b, t) => b.indexOf(t ? 'k' : 'K');
export const enEchec = (p, t = p.t) => menacee(p.b, roi(p.b, t), 1 - t);

function bouges(p) {
  const { b, t } = p, l = [];
  for (let k = 0; k < 64; k++) {
    if (camp(b[k]) !== t) continue;
    const c = b[k].toLowerCase(), vers = z => { if (z >= 0 && camp(b[z]) !== t) l.push([k, z]); };
    if (c === 'p') {
      const s = t ? 1 : -1, un = aller(k, [s, 0]);
      if (b[un] === '.') { l.push([k, un]); if (k >> 3 === (t ? 1 : 6) && b[un + 8 * s] === '.') l.push([k, un + 8 * s]); }
      for (const x of [-1, 1]) { const z = aller(k, [s, x]); if (z >= 0 && (camp(b[z]) === 1 - t || z === p.ep)) l.push([k, z]); }
    } else if (c === 'n') SAUTS.forEach(d => vers(aller(k, d)));
    else if (c === 'k') {
      GLISSE.q.forEach(d => vers(aller(k, d)));
      // Roque : cases vides, et le roi ne part pas d'un échec ni ne traverse une case menacée.
      const libre = z => !menacee(b, z, 1 - t);
      if (p.r.includes(t ? 'k' : 'K') && b[k + 1] === '.' && b[k + 2] === '.' && libre(k) && libre(k + 1)) l.push([k, k + 2]);
      if (p.r.includes(t ? 'q' : 'Q') && b[k - 1] === '.' && b[k - 2] === '.' && b[k - 3] === '.' && libre(k) && libre(k - 1)) l.push([k, k - 2]);
    } else for (const d of GLISSE[c]) { let z = aller(k, d); while (z >= 0 && b[z] === '.') { l.push([k, z]); z = aller(z, d); } vers(z); }
  }
  return l;
}
export const promeut = (b, de, vers) => b[de].toLowerCase() === 'p' && (vers < 8 || vers > 55);
export function jouer(p, de, vers, promo = 'q') {
  const b = [...p.b], c = b[de], type = c.toLowerCase();
  let prise = b[vers];
  b[vers] = promeut(p.b, de, vers) ? (p.t ? promo : promo.toUpperCase()) : c; b[de] = '.';
  if (type === 'p' && vers === p.ep) { const z = vers + (p.t ? -8 : 8); prise = b[z]; b[z] = '.'; }
  if (type === 'k' && Math.abs(vers - de) === 2) { const [a, z] = vers > de ? [de + 3, de + 1] : [de - 4, de - 1]; b[z] = b[a]; b[a] = '.'; }
  const perdu = { 60: 'KQ', 63: 'K', 56: 'Q', 4: 'kq', 7: 'k', 0: 'q' };
  const r = [...p.r].filter(x => !(perdu[de] || '').includes(x) && !(perdu[vers] || '').includes(x)).join('');
  let ep = -1;
  if (type === 'p' && Math.abs(vers - de) === 16 && [[0, 1], [0, -1]].some(d => { const z = aller(vers, d); return z >= 0 && b[z] === (p.t ? 'P' : 'p'); })) ep = (de + vers) / 2;
  return { b: b.join(''), t: 1 - p.t, r, ep, d: type === 'p' || prise !== '.' ? 0 : p.d + 1, prise };
}
export const legaux = p => bouges(p).filter(([de, vers]) => !enEchec(jouer(p, de, vers), p.t));
export const cle = p => {
  // La prise en passant ne compte dans la position que si elle est vraiment jouable.
  const ep = p.ep >= 0 && legaux(p).some(([de, v]) => v === p.ep && p.b[de].toLowerCase() === 'p') ? p.ep : '';
  return `${p.b}${p.t}${p.r}${ep}`;
};
export function insuffisant(b) {
  const l = [...b].map((c, k) => [c.toLowerCase(), ((k >> 3) + k) % 2]).filter(([c]) => c !== '.' && c !== 'k');
  return l.length === 0 || (l.length === 1 && 'bn'.includes(l[0][0])) || l.every(([c, x]) => c === 'b' && x === l[0][1]);
}
export function notation(p, de, vers, promo = 'q') {
  const c = p.b[de].toLowerCase(), apres = jouer(p, de, vers, promo), prend = apres.prise !== '.';
  let s;
  if (c === 'k' && Math.abs(vers - de) === 2) s = vers > de ? 'O-O' : 'O-O-O';
  else if (c === 'p') s = (prend ? nomCase(de)[0] + 'x' : '') + nomCase(vers) + (promeut(p.b, de, vers) ? '=' + LETTRE[promo] : '');
  else {
    const autres = legaux(p).filter(([d, v]) => v === vers && d !== de && p.b[d] === p.b[de]).map(([d]) => d);
    const [col, lig] = nomCase(de);
    s = LETTRE[c] + (!autres.length ? '' : autres.every(d => nomCase(d)[0] !== col) ? col : autres.every(d => nomCase(d)[1] !== lig) ? lig : col + lig) + (prend ? 'x' : '') + nomCase(vers);
  }
  return s + (enEchec(apres) ? (legaux(apres).length ? '+' : '#') : '');
}

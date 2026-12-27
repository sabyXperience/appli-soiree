// L'ordinateur d'échecs : à part, car ses parties sont longues.
import test from 'node:test';
import assert from 'node:assert/strict';
import { choisir, coupsLegaux } from '../js/ordi.js';
import * as R from '../js/echecs.js';

const case_ = s => (8 - s[1]) * 8 + s.charCodeAt(0) - 97;
const FEN = f => {
  const [b, t, r, ep] = f.split(' ');
  return { b: b.replace(/\//g, '').replace(/\d/g, d => '.'.repeat(d)), t: t === 'w' ? 0 : 1, r: r === '-' ? '' : r, ep: ep === '-' ? -1 : (8 - ep[1]) * 8 + ep.charCodeAt(0) - 97, d: 0 };
};
const memes = pos => {
  const a = R.legaux(pos).flatMap(([d, v]) => (R.promeut(pos.b, d, v) ? [...'qrbn'] : ['q']).map(p => `${d}-${v}-${p}`)).sort();
  assert.deepEqual(coupsLegaux(pos).map(c => `${c.de}-${c.vers}-${c.p}`).sort(), a, JSON.stringify(pos));
  return a;
};
test('ordi : il connaît exactement les mêmes règles', () => {
  for (const f of ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -']) {
    const p = FEN(f); for (const [d, v] of R.legaux(p)) { const q = R.jouer(p, d, v); memes(q); for (const [e, w] of R.legaux(q)) memes(R.jouer(q, e, w)); }
  }
  for (let g = 0; g < 40; g++) { let p = R.DEPART; for (let k = 0; k < 120; k++) { const l = memes(p); if (!l.length) break; const [d, v, c] = l[Math.floor(Math.random() * l.length)].split('-'); p = R.jouer(p, +d, +v, c); } }
});
test('ordi : il voit les mats et les pièces à prendre', () => {
  const joue = (f, niveau) => { const p = FEN(f), c = choisir(p, niveau, {}, 300); return R.notation(p, c.de, c.vers, c.p); };
  for (const n of ['moyen', 'fort']) {
    assert.equal(joue('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - -', n), 'Ta8#');
    assert.equal(joue('r5k1/5ppp/8/8/8/8/5PPP/6K1 b - -', n), 'Ta1#');
    assert.equal(joue('4k3/8/8/3q4/8/2N5/8/4K3 w - -', n), 'Cxd5');
  }
  assert.equal(joue('kbK5/pp6/1P6/8/8/8/8/R7 w - -', 'fort'), 'Ta6'); // mat en deux coups
});
const duel = (blanc, noir, ms) => {
  let p = R.DEPART; const vues = {};
  for (let k = 0; k < 160; k++) {
    const l = R.legaux(p); if (!l.length) return R.enEchec(p) ? 1 - p.t : -1;
    if (R.insuffisant(p.b) || p.d >= 100) return -1;
    const c = choisir(p, p.t ? noir : blanc, vues, ms); assert.ok(l.some(([d, v]) => d === c.de && v === c.vers));
    p = R.jouer(p, c.de, c.vers, c.p); const cl = R.cle(p); vues[cl] = (vues[cl] || 0) + 1; if (vues[cl] >= 3) return -1;
  }
  const v = [...p.b].reduce((s, c) => s + ({ p: 1, n: 3, b: 3, r: 5, q: 9 }[c.toLowerCase()] || 0) * (R.camp(c) ? -1 : 1), 0);
  return v > 2 ? 0 : v < -2 ? 1 : -1;
};
test('ordi : chaque niveau bat le précédent', () => {
  const bilan = (fort, faible, n, ms) => { let s = 0; for (let k = 0; k < n; k++) { const g = k % 2 ? duel(faible, fort, ms) : duel(fort, faible, ms); s += g < 0 ? 0 : g === k % 2 ? 1 : -1; } return s; };
  const a = bilan('moyen', 'facile', 10, 100), b = bilan('fort', 'moyen', 8, 25);
  console.log('moyen-facile', a, '/ 10 · fort-moyen', b, '/ 8');
  assert.ok(a >= 5 && b >= 3, `${a} ${b}`);
});

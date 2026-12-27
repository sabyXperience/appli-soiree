// L'adversaire ordinateur des échecs. Il tourne sur le téléphone de l'hôte, sans connexion.
// Plateau 10 × 12 : les bords valent 7, les Blancs sont positifs, les Noirs négatifs.
import { jouer, cle } from './echecs.js';

const TYPES = '.PNBRQK', P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
const VALEUR = [0, 100, 320, 330, 500, 900, 0];
const case120 = k => 21 + (k >> 3) * 10 + k % 8, case64 = c => (((c - 21) / 10) | 0) * 8 + (c - 21) % 10;
const PAS = { [N]: [-21, -19, -12, -8, 8, 12, 19, 21], [B]: [-11, -9, 9, 11], [R]: [-10, -1, 1, 10], [Q]: [-11, -10, -9, -1, 1, 9, 10, 11], [K]: [-11, -10, -9, -1, 1, 9, 10, 11] };
const DROITS = new Int8Array(120).fill(15); // 1 K, 2 Q, 4 k, 8 q
DROITS[95] = 12; DROITS[98] = 14; DROITS[91] = 13; DROITS[25] = 3; DROITS[28] = 11; DROITS[21] = 7;

// Valeur des cases, vue par les Blancs : le centre attire, les pions avancent, le roi reste à l'abri.
const LIEUX = [];
for (let t = 0; t <= 6; t++) {
  LIEUX[t] = new Int16Array(120);
  for (let k = 0; k < 64; k++) {
    const l = k >> 3, c = k % 8, centre = 3.5 - Math.max(Math.abs(l - 3.5), Math.abs(c - 3.5)), av = 7 - l;
    LIEUX[t][case120(k)] = Math.round(t === P ? [0, 0, 2, 8, 16, 30, 60, 0][av] + (c > 1 && c < 6 ? centre * 7 : 0) - (av === 1 && (c === 3 || c === 4) ? 14 : 0)
      : t === N ? centre * 14 - 25 : t === B ? centre * 8 - (l === 7 ? 14 : 0) : t === R ? (l === 1 ? 18 : 0) + (l === 7 && (c === 3 || c === 4) ? 8 : 0) : t === Q ? centre * 3
        : t === K ? (l === 7 ? (c === 6 || c === 2 ? 28 : c === 4 ? 4 : 8) : -18 * av) : 0);
  }
}
const miroir = c => 110 - c + 2 * (c % 10); // la même case, vue par les Noirs
const lieu = (p, c) => (p > 0 ? VALEUR[p] + LIEUX[p][c] : -VALEUR[-p] - LIEUX[-p][miroir(c)]);

class Partie {
  constructor(pos) {
    this.b = new Int8Array(120).fill(7);
    this.score = 0; this.roi = [0, 0]; this.pile = [];
    [...pos.b].forEach((x, k) => {
      const c = case120(k), t = TYPES.indexOf(x.toUpperCase()), p = x === '.' ? 0 : x < 'a' ? t : -t;
      this.b[c] = p; if (p) this.score += lieu(p, c);
      if (t === K && p) this.roi[p > 0 ? 0 : 1] = c;
    });
    this.s = pos.t ? -1 : 1; this.ep = pos.ep < 0 ? 0 : case120(pos.ep);
    this.r = [...'KQkq'].reduce((n, x, i) => n + (pos.r.includes(x) ? 1 << i : 0), 0);
  }
  menacee(c, par) {
    const { b } = this;
    if (b[c + 9 * par] === P * par || b[c + 11 * par] === P * par) return true;
    for (const d of PAS[N]) if (b[c + d] === N * par) return true;
    for (let i = 0; i < 8; i++) {
      const d = PAS[Q][i], droit = d === 1 || d === -1 || d === 10 || d === -10;
      let z = c + d;
      if (b[z] === K * par) return true;
      while (b[z] === 0) z += d;
      const p = b[z] * par;
      if (b[z] !== 7 && (p === Q || p === (droit ? R : B))) return true;
    }
    return false;
  }
  echec(s = this.s) { return this.menacee(this.roi[s > 0 ? 0 : 1], -s); }
  // Un coup : départ | arrivée << 7 | promotion << 14 | spécial << 17 (1 en passant, 2 roque)
  coups(prises) {
    const { b, s } = this, l = [];
    for (let c = 21; c < 99; c++) {
      const p = b[c] * s;
      if (b[c] === 7 || p <= 0) continue;
      if (p === P) {
        const a = c - 10 * s, bout = a < 30 || a > 90;
        const pousser = (z, x = 0) => { if (bout) for (const q of prises ? [Q] : [Q, N, R, B]) l.push(c | z << 7 | q << 14); else l.push(c | z << 7 | x << 17); };
        if (b[a] === 0 && (!prises || bout)) { pousser(a); if (!prises && (s > 0 ? c > 80 : c < 40) && b[a - 10 * s] === 0) pousser(a - 10 * s); }
        for (const z of [a - 1, a + 1]) if (b[z] !== 7 && b[z] * s < 0) pousser(z); else if (z === this.ep && this.ep) pousser(z, 1);
        continue;
      }
      for (const d of PAS[p]) for (let z = c + d; b[z] !== 7; z += d) {
        if (b[z] * s > 0) break;
        if (b[z] || !prises) l.push(c | z << 7);
        if (b[z] || p === N || p === K) break;
      }
      if (p === K && !prises) {
        const [petit, grand] = s > 0 ? [1, 2] : [4, 8];
        if (this.r & petit && !b[c + 1] && !b[c + 2] && !this.menacee(c, -s) && !this.menacee(c + 1, -s)) l.push(c | c + 2 << 7 | 2 << 17);
        if (this.r & grand && !b[c - 1] && !b[c - 2] && !b[c - 3] && !this.menacee(c, -s) && !this.menacee(c - 1, -s)) l.push(c | c - 2 << 7 | 2 << 17);
      }
    }
    return l;
  }
  // Joue le coup ; le reprend et rend faux s'il laisse le roi en échec.
  jouer(m) {
    const { b, s } = this, de = m & 127, a = m >> 7 & 127, promo = m >> 14 & 7, x = m >> 17, p = b[de];
    const mange = x === 1 ? a + 10 * s : a, prise = b[mange];
    this.pile.push([m, prise, this.r, this.ep, this.score]);
    this.score -= lieu(p, de); if (prise) this.score -= lieu(prise, mange);
    b[mange] = 0; b[de] = 0; b[a] = promo ? promo * s : p; this.score += lieu(b[a], a);
    if (x === 2) { const [t, v] = a > de ? [de + 3, de + 1] : [de - 4, de - 1]; b[v] = b[t]; b[t] = 0; this.score += lieu(b[v], v) - lieu(b[v], t); }
    if (p === K * s) this.roi[s > 0 ? 0 : 1] = a;
    this.r &= DROITS[de] & DROITS[a];
    this.ep = p === P * s && Math.abs(a - de) === 20 ? (a + de) / 2 : 0;
    this.s = -s;
    if (this.menacee(this.roi[s > 0 ? 0 : 1], -s)) { this.reprendre(); return false; }
    return true;
  }
  reprendre() {
    const [m, prise, r, ep, score] = this.pile.pop(), { b } = this, s = this.s = -this.s;
    const de = m & 127, a = m >> 7 & 127, x = m >> 17;
    b[de] = m >> 14 & 7 ? P * s : b[a]; b[a] = 0; b[x === 1 ? a + 10 * s : a] = prise;
    if (x === 2) { const [t, v] = a > de ? [de + 3, de + 1] : [de - 4, de - 1]; b[t] = b[v]; b[v] = 0; }
    if (b[de] === K * s) this.roi[s > 0 ? 0 : 1] = de;
    Object.assign(this, { r, ep, score });
  }
  valeur() {
    let v = this.score;
    // En finale gagnée, il faut pousser le roi adverse au bord et rapprocher le sien.
    const g = v > 250 ? 1 : v < -250 ? -1 : 0;
    if (g) {
      let reste = 0;
      for (let c = 21; c < 99; c++) { const p = this.b[c]; if (p !== 7 && p * g < 0 && p * -g !== K) reste += VALEUR[p * -g]; }
      if (reste < 700) {
        const lui = this.roi[g > 0 ? 1 : 0], moi = this.roi[g > 0 ? 0 : 1], xy = c => [((c - 21) / 10) | 0, (c - 21) % 10];
        const [y, x] = xy(lui), [v2, w] = xy(moi);
        v += g * (Math.round((Math.abs(y - 3.5) + Math.abs(x - 3.5)) * 14 - Math.max(Math.abs(y - v2), Math.abs(x - w)) * 9 - (Math.abs(y - v2) + Math.abs(x - w)) * 3) - LIEUX[K][g > 0 ? moi : miroir(moi)]);
      }
    }
    return v * this.s;
  }
}

const MAT = 100000;
class Stop extends Error {}
function chercheur(partie, fin) {
  let noeuds = 0;
  const tueurs = [], histoire = new Int32Array(1 << 14);
  const trier = (l, h) => l.map(m => {
    const prise = Math.abs(partie.b[m >> 7 & 127]), promo = m >> 14 & 7;
    return [m, prise ? 1e6 + VALEUR[prise] * 10 - VALEUR[Math.abs(partie.b[m & 127])] / 10 : promo ? 9e5 + promo : tueurs[h] === m ? 8e5 : histoire[m & 16383]];
  }).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const horloge = () => { if ((++noeuds & 511) === 0 && Date.now() > fin) throw new Stop(); };
  // Au bout du calcul, on termine les échanges en cours avant de juger la position.
  function calme(a, z) {
    horloge();
    const v = partie.valeur();
    if (v >= z) return v;
    if (v > a) a = v;
    for (const m of trier(partie.coups(true), -1)) {
      if (!partie.jouer(m)) continue;
      const x = -calme(-z, -a); partie.reprendre();
      if (x >= z) return x;
      if (x > a) a = x;
    }
    return a;
  }
  return function chercher(prof, a, z, h) {
    horloge();
    const echec = partie.echec();
    if (echec && h < 12) prof++;
    if (prof <= 0) return calme(a, z);
    let joue = false;
    for (const m of trier(partie.coups(false), h)) {
      if (!partie.jouer(m)) continue;
      joue = true;
      const x = -chercher(prof - 1, -z, -a, h + 1); partie.reprendre();
      if (x >= z) { if (!partie.b[m >> 7 & 127]) { tueurs[h] = m; histoire[m & 16383] += prof * prof; } return x; }
      if (x > a) a = x;
    }
    return joue ? a : echec ? h - MAT : 0;
  };
}
const lire = m => ({ de: case64(m & 127), vers: case64(m >> 7 & 127), p: '.pnbrqk'[m >> 14 & 7].replace('.', '') || 'q' });
export function coupsLegaux(pos) { const p = new Partie(pos); return p.coups(false).filter(m => p.jouer(m) && (p.reprendre(), true)).map(lire); }

// Facile : un seul coup d'avance, beaucoup d'étourderies. Moyen : deux coups. Fort : tout ce que permet le temps donné.
export const NIVEAUX = { facile: { prof: 1, flou: 130, etourdi: .22 }, moyen: { prof: 2, flou: 30, etourdi: 0 }, fort: { prof: 12, flou: 0, etourdi: 0 } };
export function choisir(pos, niveau, vues = {}, ms = 500) {
  const { prof, flou, etourdi } = NIVEAUX[niveau], partie = new Partie(pos), fin = Date.now() + ms;
  let l = partie.coups(false).filter(m => partie.jouer(m) && (partie.reprendre(), true)).map(m => {
    const { de, vers, p } = lire(m), deja = vues[cle(jouer(pos, de, vers, p))] || 0;
    return { m, deja, v: 0, hasard: Math.random() };
  }).sort((a, b) => a.hasard - b.hasard);
  if (!l.length) return null;
  if (l.length === 1) return lire(l[0].m);
  if (Math.random() < etourdi) return lire(l[0].m);
  const chercher = chercheur(partie, fin);
  try {
    for (let p = 1; p <= prof; p++) {
      let mieux = -Infinity; const notes = [];
      for (const c of l) {
        partie.jouer(c.m);
        // Avec du flou, il faut la vraie note de chaque coup ; sinon on élague.
        let v = c.deja >= 2 ? 0 : -chercher(p - 1, -Infinity, flou ? Infinity : -mieux + 20, 1);
        partie.reprendre();
        if (c.deja === 1 && v > 0) v -= 20; // en avance, il évite de tourner en rond
        if (flou && Math.abs(v) < MAT / 2) v += (Math.random() - .5) * 2 * flou;
        notes.push([c, v]); if (v > mieux) mieux = v;
      }
      for (const [c, v] of notes) c.v = v;
      l = [...l].sort((a, b) => b.v - a.v);
      if (mieux > MAT / 2) break;
    }
  } catch (e) { if (!(e instanceof Stop)) throw e; }
  return lire(l[0].m);
}

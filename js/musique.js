// Musiques d'ambiance originales, fabriquées par le téléphone ou la télé : aucun fichier, aucun droit à payer.
// Une ambiance = un tempo, une suite d'accords et de petits motifs mélangés au fil des mesures.
const A = { // notes MIDI
  detente: { bpm: 76, swing: .16, accords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]],
    gamme: [60, 62, 64, 67, 69, 72, 74, 76], motifs: ['4...3...2.......', '......5.4...2...', '2.....3.4.......', '................'],
    basse: '0.....0...1.....', grosse: 'x.......x.x.....', claire: '....x.......x...', charley: '..x...x...x...x.', son: 'triangle', nappe: .05, chant: .11 },
  fete: { bpm: 118, swing: 0, accords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
    gamme: [69, 72, 74, 76, 79, 81, 84, 86], motifs: ['0.2.3...2.0.....', '3..3..2.4...3...', '0...0.2...3.2...', '5...4...3...2...', '................'],
    basse: '..0...0...0...1.', grosse: 'x...x...x...x...', claire: '....x.......x...', charley: '..x...x...x...x.', piano: '..x..x....x..x..', son: 'sawtooth', nappe: .02, chant: .07 },
  mystere: { bpm: 92, swing: 0, accords: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]],
    gamme: [62, 64, 65, 69, 70, 74, 76, 77], motifs: ['0...2...3.......', '....5...4...3...', '3.2.0...........', '........5.......', '................'],
    basse: '0.......1.......', grosse: 'x...............', claire: '................', charley: '....x.......x...', piano: 'x...x...x...x...', son: 'sine', nappe: .06, chant: .14 },
  arcade: { bpm: 136, swing: 0, accords: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]],
    gamme: [72, 74, 76, 79, 81, 84, 86, 88], motifs: ['0.2.3.5.3.2.0...', '5.5.4.3...2.3...', '3...4...5.4.3.2.', '0.0.3.3.4.4.3...', '................'],
    basse: '0.0.1.0.0.0.1.0.', grosse: 'x.......x.......', claire: '....x.......x..x', charley: 'x.x.x.x.x.x.x.x.', arpege: true, son: 'square', nappe: 0, chant: .045 },
};
export const AMBIANCES = [['auto', 'Automatique'], ['aucune', 'Aucune'], ['detente', 'Détente'], ['fete', 'Fête'], ['mystere', 'Mystère'], ['arcade', 'Arcade']];

// En automatique, l'ambiance suit le jeu : calme en attendant, mystère pour les jeux de rôles, vive pour les jeux rapides.
const DU_JEU = { mystere: ['intrus', 'ombres', 'loups', 'crypte', 'curseur'], arcade: ['quiz', 'reflexe', 'lettre', 'mine'], fete: ['baratin', 'nous', 'bande', 'verres', 'des', 'gribouille', 'fil'] };
export function ambiance({ musique: m, phase, jeu }) {
  if (m !== 'auto') return m;
  return phase === 'fin' ? 'fete' : phase !== 'jeu' ? 'detente' : Object.keys(DU_JEU).find(k => DU_JEU[k].includes(jeu)) || 'detente';
}
export const hz = n => 440 * 2 ** ((n - 69) / 12);
const bruits = new WeakMap();
function bruit(ctx) {
  if (!bruits.has(ctx)) {
    const b = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    bruits.set(ctx, b);
  }
  return bruits.get(ctx);
}
export function note(ctx, sortie, { type, f, vers, t, duree, vol, attaque = .008, filtre }) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree * .5);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attaque); g.gain.exponentialRampToValueAtTime(.0001, t + duree);
  if (filtre) { const q = ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = filtre; o.connect(q).connect(g); } else o.connect(g);
  g.connect(sortie); o.start(t); o.stop(t + duree + .02);
}
export function frappe(ctx, sortie, t, vol, duree, aigu) {
  const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = bruit(ctx); q.type = 'highpass'; q.frequency.value = aigu;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + duree);
  s.connect(q).connect(g).connect(sortie); s.start(t); s.stop(t + duree);
}
// Écrit une mesure à l'instant t et rend sa durée.
export function mesure(ctx, sortie, nom, n, t) {
  const m = A[nom], pas = 60 / m.bpm / 4, accord = m.accords[n % m.accords.length], debut = n < 4;
  const motif = debut ? m.motifs.at(-1) : m.motifs[Math.floor(Math.random() * m.motifs.length)];
  const quand = i => t + (i + (i % 4 === 2 ? m.swing * 2 : 0)) * pas;
  if (m.nappe) for (const k of accord) note(ctx, sortie, { type: 'triangle', f: hz(k), t, duree: pas * 16, vol: m.nappe, attaque: pas * 3, filtre: 1100 });
  for (let i = 0; i < 16; i++) {
    const x = quand(i);
    if (m.basse[i] !== '.') note(ctx, sortie, { type: 'triangle', f: hz(accord[0] - 12 + (m.basse[i] === '1' ? 7 : 0)), t: x, duree: pas * 2.6, vol: .26 });
    if (m.grosse[i] === 'x') note(ctx, sortie, { type: 'sine', f: 130, vers: 44, t: x, duree: .22, vol: nom === 'fete' ? .5 : .3 });
    if (m.claire[i] === 'x') frappe(ctx, sortie, x, nom === 'detente' ? .05 : .1, .14, 1600);
    if (m.charley[i] === 'x' && !(debut && n < 2)) frappe(ctx, sortie, x, .035, .045, 7000);
    if (m.piano?.[i] === 'x') for (const k of accord) note(ctx, sortie, { type: 'triangle', f: hz(k + 12), t: x, duree: pas * 1.8, vol: .055 });
    if (m.arpege && i % 2 === 0) note(ctx, sortie, { type: 'square', f: hz(accord[(i / 2) % 3] + (i % 8 === 6 ? 12 : 0)), t: x, duree: pas * 1.5, vol: .025, filtre: 2600 });
    if (motif[i] !== '.') note(ctx, sortie, { type: m.son, f: hz(m.gamme[+motif[i]]), t: x, duree: pas * 3.2, vol: m.chant, attaque: .015, filtre: 2400 });
  }
  return pas * 16;
}

// Aussi fort que le son d'une vidéo, sans jamais saturer.
export const FORCE = 2.6;
export function sortieForte(c) {
  const g = c.createGain(), l = c.createDynamicsCompressor();
  g.gain.value = FORCE; l.threshold.value = -14; l.knee.value = 6; l.ratio.value = 14; l.attack.value = .002; l.release.value = .16;
  const f = c.createGain(); f.gain.value = .8;
  g.connect(l).connect(f).connect(c.destination);
  return g;
}
let muet = false;
const regler = () => ctx?.maitre.gain.setTargetAtTime(muet ? 0 : FORCE, ctx.currentTime, .03);
export function couper(v) { muet = !!v; regler(); }
let ctx = null, joue = null; // { nom, sortie, n, t, horloge }
function preparer() {
  if (ctx) return ctx;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  ctx = new Audio();
  ctx.maitre = sortieForte(ctx); regler();
  return ctx;
}
export const contexte = () => { const c = preparer(); if (c?.state === 'suspended' && !document.hidden) c.resume().catch(() => {}); return c; };
export function musique(nom, vol = .95) {
  if (!A[nom]) nom = null;
  if (joue && joue.nom === nom && joue.vol !== vol) { joue.vol = vol; joue.sortie.gain.setTargetAtTime(vol, ctx.currentTime, .5); }
  if ((joue?.nom ?? null) === nom) return;
  if (joue) { const { sortie, horloge } = joue; clearInterval(horloge); sortie.gain.setTargetAtTime(0, ctx.currentTime, .15); setTimeout(() => sortie.disconnect(), 900); joue = null; }
  if (!nom || !preparer()) return;
  const sortie = ctx.createGain(), j = joue = { nom, vol, sortie, n: 0, t: 0 };
  sortie.gain.setValueAtTime(0, ctx.currentTime); sortie.gain.setTargetAtTime(vol, ctx.currentTime, .4); sortie.connect(ctx.maitre);
  const avancer = () => {
    if (ctx.state !== 'running' || document.hidden) return;
    if (j.t < ctx.currentTime) j.t = ctx.currentTime + .08; // au départ, ou après une pause
    while (j.t < ctx.currentTime + .6) j.t += mesure(ctx, sortie, nom, j.n++, j.t);
  };
  j.horloge = setInterval(avancer, 150);
  contexte(); avancer();
}
export const etatMusique = () => ({ nom: joue?.nom ?? null, mesures: joue?.n ?? 0, etat: ctx?.state ?? 'aucun' });
// Les navigateurs n'autorisent le son qu'après un premier appui.
if (typeof document !== 'undefined') {
  for (const e of ['pointerdown', 'keydown', 'click']) addEventListener(e, () => contexte(), true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend().catch(() => {}); else if (ctx) contexte(); });
}

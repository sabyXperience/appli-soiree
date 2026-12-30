// Petits bruitages originaux, fabriqués par l'appli comme la musique.
import { contexte, note, frappe, hz } from './musique.js';

const suite = (c, s, t, notes, pas, o = {}) => notes.forEach((n, i) => note(c, s, { type: 'triangle', f: hz(n), t: t + i * pas, duree: pas * 2.4, vol: .3, ...o }));
export const SONS = {
  depart: (c, s, t) => suite(c, s, t, [60, 67, 72], .1),
  tour: (c, s, t) => suite(c, s, t, [72, 79], .12, { vol: .26 }), // sur le téléphone de la personne qui doit jouer
  touche: (c, s, t) => { note(c, s, { type: 'triangle', f: 620, vers: 880, t, duree: .09, vol: .2 }); }, // un bouton
  bouge: (c, s, t) => note(c, s, { type: 'sine', f: 480, t, duree: .05, vol: .12 }), // la télécommande change de bouton
  tic: (c, s, t) => note(c, s, { type: 'square', f: 880, t, duree: .07, vol: .22, filtre: 2600 }),
  temps: (c, s, t) => { for (const k of [0, .16]) note(c, s, { type: 'sawtooth', f: 196, vers: 150, t: t + k, duree: .2, vol: .2, filtre: 1200 }); },
  revelation: (c, s, t) => { suite(c, s, t, [55, 59, 62, 67], .06, { vol: .2 }); frappe(c, s, t + .24, .12, .4, 5000); },
  juste: (c, s, t) => suite(c, s, t, [76, 81, 88], .08, { vol: .28 }),
  faux: (c, s, t) => suite(c, s, t, [56, 51], .16, { type: 'sawtooth', vol: .16, filtre: 900 }),
  coup: (c, s, t) => { note(c, s, { type: 'sine', f: 260, vers: 140, t, duree: .09, vol: .5 }); frappe(c, s, t, .14, .04, 1800); },
  echec: (c, s, t) => suite(c, s, t, [69, 75], .11, { type: 'square', vol: .13, filtre: 2200 }),
  victoire: (c, s, t) => {
    suite(c, s, t, [60, 64, 67, 72], .13, { vol: .26 });
    for (const n of [64, 67, 72, 76]) note(c, s, { type: 'triangle', f: hz(n), t: t + .54, duree: 1.3, vol: .17 });
    for (const k of [0, .26, .54]) frappe(c, s, t + k, .12, .22, 4000);
  },
  defaite: (c, s, t) => suite(c, s, t, [62, 61, 60, 55], .22, { vol: .24 }),
};
export const joues = []; // les derniers sons joués, pour les essais
export function bruit(nom) {
  const c = contexte();
  if (!c || c.state !== 'running' || document.hidden) return; // jamais de son en retard
  joues.push(nom); if (joues.length > 40) joues.shift();
  SONS[nom](c, c.maitre, c.currentTime + .02);
}
// Compare deux états reçus à la suite et rend les sons à jouer.
// haut : cet appareil sert de haut-parleur commun (la télé, sinon le téléphone de l'hôte).
export function sonsDe(av, v, haut, seul) {
  if (!av || av.code !== v.code || v.bruits === false) return null;
  if (av.phase === 'jeu' && v.phase === 'fin') return haut ? (v.fin.perdu ? 'defaite' : 'victoire') : null;
  if (v.soiree?.fini && !av.soiree?.fini && v.phase === 'fin') return haut ? 'victoire' : null;
  if (av.phase !== 'jeu' && v.phase === 'jeu') return haut ? 'depart' : null;
  if (av.phase !== 'jeu' || v.phase !== 'jeu' || av.manche !== v.manche) return null;
  const a = av.g, b = v.g;
  if (v.jeu === 'echecs' && a.n !== b.n) return !haut && !seul ? null : b.echec !== null ? 'echec' : 'coup';
  if (v.p >= 0 && b.pts?.[v.p] > a.pts?.[v.p]) return 'juste';
  if (haut && b.msg && b.msg.k !== a.msg?.k) return b.msg.ton === 'non' ? 'faux' : 'juste';
  if (haut && v.jeu === 'manches' && b.n > a.n) return 'juste';
  if (haut && a.phase !== b.phase && b.phase === 'verdict') return 'revelation';
  return null;
}

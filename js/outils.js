import { tr, langueActuelle, sens } from './langue.js';
// Articles des six langues, ignorés quand on compare deux réponses.
export const ARTICLE = /^(?:l['’]|d['’]|un['’]|(?:le|la|les|un|une|des|du|the|an?|el|los|las|una|unos|unas|il|lo|gli|i|uno|der|die|das|den|ein|eine|einen|o|os|as|um|uma)\s+)/i;
export const alea = n => Math.floor(Math.random() * n);
export const melanger = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = alea(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Un joueur arrivé en cours de jeu prend son tour après les r prochains. m = le nombre de tours déjà joués.
export function glisser(ordre, m, p, r = ordre.length) {
  const n = ordre.length, l = ordre.map((_, k) => ordre[(m + k) % n]), o = [];
  l.splice(r, 0, p);
  l.forEach((x, k) => { o[(m + k) % (n + 1)] = x; });
  return o;
}
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]/g, '');
export const maj = s => s[0].toUpperCase() + s.slice(1);
export const pluriel = (n, mot) => tr(`{0} ${mot}${(langueActuelle() === 'fr' ? Math.abs(n) > 1 : Math.abs(n) !== 1) ? 's' : ''}`, n);
// Une faute de frappe est pardonnée dans les mots d'au moins 5 lettres.
export function proche(a, b) {
  [a, b] = [a, b].map(x => norm(String(x ?? '').trim().replace(ARTICLE, '')));
  if (!a || !b) return false;
  if (a === b) return true;
  if (b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const s = (x, n) => x.slice(i + n);
  return s(a, 1) === s(b, 1) || s(a, 1) === s(b, 0) || s(a, 0) === s(b, 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && s(a, 2) === s(b, 2));
}
// Table à plusieurs langues : ce mot, écrit dans la langue l, veut-il dire la même chose que cet autre ?
const simple = x => norm(String(x ?? '').trim().replace(ARTICLE, ''));
export const sensDe = (t, l) => sens(l || 'fr', simple(t), simple);
export const memeSens = (a, la, b, lb) => la !== lb && sensDe(a, la).some(x => sensDe(b, lb).includes(x));
// Un mot écrit par quelqu'un, suivi de sa traduction quand l'appli le connaît.
export function motDe(t, langues) {
  const moi = langueActuelle();
  for (const l of [langues].flat()) {
    if (!l || l === moi) continue;
    const fr = sensDe(t, l)[0], x = fr && tr(fr);
    if (x && simple(x) !== simple(t)) return `${esc(t)} <i class="trad" lang="${moi}">(${esc(x)})</i>`;
  }
  return esc(t);
}
// Les pastilles de tous les joueurs ; ceux qui n'ont pas encore répondu restent pâles.
export const presence = (x, liste) => `<div class="t-jetons">${x.J.map((_, i) => `<span class="${liste.includes(i) ? '' : 'attend'}">${x.pastille(i, 'xl', liste.includes(i) ? 'content' : 'pense')}</span>`).join('')}</div>`;
// Révélations : les lignes apparaissent l'une après l'autre. k = le rang d'apparition, n = le nombre de lignes.
export const pas = n => Math.min(1200, Math.round(5500 / Math.max(1, n)));
export const apres = (k, n) => `style="animation-delay:${k * pas(n) + 400}ms"`;

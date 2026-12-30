// La langue de cet appareil. Les textes du code et des jeux sont en français : le français est la clé,
// et langues/xx.js donne la traduction. Chaque appareil affiche la partie dans sa propre langue.
export const LANGUES = { fr: 'Français', en: 'English', es: 'Español', it: 'Italiano', de: 'Deutsch', pt: 'Português' };
const DICO = { fr: { textes: {}, crypte: {}, pieces: 'RDTFC' } };
let langue = 'fr';
export const manques = new Set(); // textes sans traduction, pour les essais

export const ajouterLangue = (l, d) => { DICO[l] = d; LANGUES[l] ||= l; }; // pour les essais
export const langueActuelle = () => langue;
export async function charger(l) {
  if (!LANGUES[l]) l = 'fr';
  DICO[l] ||= (await import(`./langues/${l}.js`)).default;
  return l;
}
export async function choisirLangue(l) {
  langue = await charger(l);
  if (typeof document !== 'undefined') document.documentElement.lang = langue;
  return langue;
}
// L'hôte compare les réponses dans toutes les langues : chacun peut taper dans la sienne.
export const chargerTout = () => Promise.all(Object.keys(LANGUES).map(l => charger(l).catch(() => {})));
export const toutes = fr => [...new Set([fr, ...Object.values(DICO).map(d => d.textes[fr]).filter(Boolean)])];
export const versions = fr => Object.fromEntries(Object.entries(DICO).map(([l, d]) => [l, d.textes[fr] ?? fr]));
// Les textes courts d'une langue, retrouvés par leur forme simplifiée : « manzana » mène à « Pomme ».
const INDEX = {};
export function sens(l, forme, simple) {
  if (!DICO[l]) return [];
  if (!INDEX[l] || INDEX[l].de !== DICO[l]) {
    const m = new Map(), textes = l === 'fr' ? Object.keys(Object.values(DICO).find(d => Object.keys(d.textes).length)?.textes || {}).map(k => [k, k]) : Object.entries(DICO[l].textes);
    for (const [fr, t] of textes) if (t.length < 26 && !/[{!?:.…]/.test(t)) { const k = simple(t); if (k) m.has(k) ? m.get(k).push(fr) : m.set(k, [fr]); }
    if (!m.size) return [];
    INDEX[l] = { de: DICO[l], m };
  }
  return INDEX[l].m.get(forme) || [];
}
export const motCrypte = (mot, def) => DICO[langue].crypte[mot] || [mot, def];

const cle = s => s.reduce((a, b, i) => `${a}{${i - 1}}${b}`);
const remplir = (s, v) => (v.length ? s.replace(/\{(\d+)\}/g, (_, i) => v[i]) : s);
// tr`Manche ${1} sur ${3}` ou tr('Café') : le texte dans la langue de cet appareil.
export function tr(s, ...v) {
  if (s === null || s === undefined) return s;
  const k = typeof s === 'string' ? s : cle(s), x = DICO[langue].textes[k];
  if (x === undefined && langue !== 'fr') manques.add(k);
  return remplir(x ?? k, v);
}
// dif`…` garde le texte et ses valeurs, pour que chaque appareil le traduise à l'affichage avec dire().
export const dif = (s, ...v) => ({ k: cle(s), v });
export const dire = x => (Array.isArray(x) ? x.map(dire).join('') : x?.maj ? (s => s[0].toUpperCase() + s.slice(1))(dire(x.maj)) : x?.brut !== undefined ? x.brut : x?.k ? remplir(tr(x.k), x.v.map(dire)) : typeof x === 'string' ? tr(x) : x);
// Aux échecs, la lettre des pièces change d'une langue à l'autre.
export const coupLocal = t => t.replace(/[RDTFC]/g, l => DICO[langue].pieces['RDTFC'.indexOf(l)]);

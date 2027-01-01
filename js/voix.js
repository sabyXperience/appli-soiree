// La télé lit à voix haute la question ou la consigne affichée : avec la voix d'Android dans l'appli, celle du navigateur ailleurs.
// On ne lit que l'écran commun, celui que tout le monde voit déjà : aucun secret ne peut sortir par là.
import { tr } from './langue.js';
import { JEUX } from './jeux/index.js';

// Ces moments changent trop vite, ou demandent le silence.
const MUETS = { president: ['jeu'], des: ['mise'], echecs: ['jeu'], reflexe: ['jouer'] };
const LUS = 'h1,.evenement,.v-carte,.t-indice,.appel,.revele,.nombre,.q-choix li,.t-choix li,.v-boit>span';
const QUESTIONS = '.evenement,.v-carte,.t-indice,.q-choix li,.t-choix li', RESULTATS = /verdict|bilan|album/;
export const DEBITS = { '-1': .8, 0: 1, 1: 1.25 };
const clair = t => t.replace(/\s+/g, ' ').replace(/[«»"]/g, '').replace(/ +([,.])/g, '$1').trim();
const texteDe = e => clair([...e.childNodes].map(n => (n.nodeType === 3 ? n.nodeValue : n.nodeType === 1 && !/^(svg|i|img)$/i.test(n.tagName) ? texteDe(n) : n.tagName === 'I' && e.closest('.v-carte,.t-indice') ? n.textContent : '')).filter(t => t.trim()).join(e.matches('.nombre') ? ' ' : ', '));
// Les phrases à lire sur un écran de jeu, dans l'ordre. rendu : le contenu que la télé affiche. peu : les questions, sans les consignes ni les résultats.
export function phrases(jeu, g, rendu, peu) {
  if (MUETS[jeu]?.includes(g.phase) || (peu && RESULTATS.test(g.phase))) return [];
  const b = document.createElement('template'); b.innerHTML = rendu;
  const l = [...b.content.querySelectorAll(peu ? QUESTIONS : LUS)].filter(e => !e.parentElement?.closest(LUS));
  const choix = l.filter(e => e.matches('li')), autres = l.filter(e => !e.matches('li')).map(texteDe);
  if (choix.length) {
    const juste = choix.find(e => e.matches('.juste'));
    if (juste) autres.push(tr`La réponse : ${texteDe(juste.querySelector('b') || juste)}`);
    else autres.push(choix.length > 6 ? '' : choix.map(texteDe).join('. '));
  }
  return autres.filter(t => t && /[\p{L}\d]/u.test(t));
}
export const joindre = l => l.map(t => (/[.!?…:]$/.test(t) ? t : `${t}.`)).join(' ');

const plug = () => { const c = window.Capacitor; return c?.isNativePlatform?.() && c.isPluginAvailable?.('Voix') ? c.Plugins?.Voix : null; };
export const possible = () => !!plug() || (!window.Capacitor?.isNativePlatform?.() && 'speechSynthesis' in window);
export const dits = []; // les derniers textes lus, pour les essais
let rang = 0, actif = 0;
// Vrai pendant la lecture : la musique baisse d'autant.
export const parle = () => Date.now() < actif;
export function taire() {
  rang++;
  if (!parle()) return;
  actif = 0;
  const p = plug();
  if (p) p.taire().catch(() => {}); else window.speechSynthesis?.cancel();
}
export function lire(texte, langue, change = () => {}, debit = 1) {
  taire();
  if (!texte || !possible() || document.hidden) return;
  const k = rang, fin = () => { if (k === rang) { actif = 0; change(); } };
  dits.push(texte); if (dits.length > 40) dits.shift();
  actif = Date.now() + 3000 + texte.length * 110 / debit; // au pire, si la fin n'est jamais annoncée
  change();
  const p = plug();
  if (p) { p.dire({ texte, langue, debit }).then(fin, fin); return; }
  const s = new SpeechSynthesisUtterance(texte);
  s.lang = { pt: 'pt-PT', es: 'es-ES' }[langue] || langue; s.rate = debit; s.onend = s.onerror = fin;
  speechSynthesis.cancel(); speechSynthesis.speak(s);
}

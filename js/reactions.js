// Les réactions en direct : chacun en envoie depuis son téléphone, et sa créature les lance sur la télé.
import { dif } from './langue.js';
export const REACTIONS = [['😂', dif`Je ris`], ['👏', dif`Bravo`], ['😱', dif`Oh là là`], ['❤️', dif`J'adore`], ['🍅', dif`Une tomate`]];
export const GARDE = 5000, REPOS = 700; // une réaction reste 5 s dans les envois ; une par joueur toutes les 0,7 s

// Sur la télé : une seule fois chacune, et jamais celles d'avant notre arrivée.
const vues = new Set();
export function montrer(v, maintenant, jeton, esc) {
  for (const { t, i, k } of v.reac || []) {
    const c = `${t}-${i}`, j = v.joueurs[i];
    if (vues.has(c) || !j || !REACTIONS[k]) continue;
    vues.add(c); if (vues.size > 60) vues.delete(vues.values().next().value);
    if (maintenant - t > GARDE + 1000) continue;
    let zone = document.getElementById('reactions');
    if (!zone) { zone = document.createElement('div'); zone.id = 'reactions'; zone.setAttribute('aria-hidden', 'true'); document.body.append(zone); }
    if (zone.childElementCount > 11) zone.firstChild.remove();
    const d = document.createElement('div');
    d.style.left = `${3 + 64 * (i + Math.random() * .3) / Math.max(4, v.joueurs.length)}%`; // chacun son couloir
    d.innerHTML = `<b>${REACTIONS[k][0]}</b>${jeton(j, 'xl', k === 4 ? 'triste' : 'content')}<span>${esc(j.nom)}</span>`;
    zone.append(d); setTimeout(() => d.remove(), 3400);
  }
}

// La photo souvenir : le bilan de la soirée, dessiné dans une image à envoyer au groupe.
import { DEGRADES, visage } from './visages.js';

const L = 1080, M = 64, OR = '#ffc93c';
const image = src => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => non(new Error('image')); i.src = src; });
const DEFS = DEGRADES.match(/<defs>.*<\/defs>/s)[0];
const creature = (c, humeur) => image(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(visage(c, humeur).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" ').replace('>', `>${DEFS}`))}`);
function couper(x, texte, large) {
  const l = [];
  for (const mot of texte.split(' ')) { const t = l.length ? `${l.at(-1)} ${mot}` : mot; if (l.length && x.measureText(t).width <= large) l[l.length - 1] = t; else l.push(mot); }
  return l;
}
// Réduit la taille jusqu'à ce que le texte tienne.
function ecrire(x, texte, X, Y, large, taille, gras, police) {
  do { x.font = `${gras} ${taille}px ${police}`; taille -= 2; } while (taille > 16 && x.measureText(texte).width > large);
  x.fillText(texte, X, Y);
}
// s = { titre, date, marque, l: [{ nom, c, score, titre }] }, tout déjà traduit.
export async function dessiner({ titre, date, marque, l }) {
  const police = getComputedStyle(document.querySelector('h1,h2') || document.body).fontFamily;
  await Promise.all([700, 500].map(g => document.fonts?.load(`${g} 40px ${police}`).catch(() => {})));
  const rang = [...l].sort((a, b) => b.score - a.score), haut = rang[0].score, n = rang.length;
  const [fond, ...tetes] = await Promise.all([image('fond.webp').catch(() => null), ...rang.map(j => creature(j.c, 'content'))]);
  const c = document.createElement('canvas'), x = c.getContext('2d'), H = n > 8 ? 112 : 128, pas = H + 16;
  x.font = `700 76px ${police}`;
  const lignes = couper(x, titre, L - 2 * M), yPodium = 150 + lignes.length * 84 + 100, yListe = yPodium + 430;
  c.width = L; c.height = yListe + n * pas + 90;
  x.fillStyle = '#150b2e'; x.fillRect(0, 0, L, c.height);
  if (fond) { const k = Math.max(L / fond.width, c.height / fond.height); x.drawImage(fond, (L - fond.width * k) / 2, (c.height - fond.height * k) / 2, fond.width * k, fond.height * k); }
  const voile = x.createLinearGradient(0, 0, 0, c.height); voile.addColorStop(0, 'rgba(21,11,46,.45)'); voile.addColorStop(1, 'rgba(21,11,46,.8)'); x.fillStyle = voile; x.fillRect(0, 0, L, c.height);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.fillStyle = '#d9cdf2'; ecrire(x, marque, L / 2, 88, L - 2 * M, 38, 500, police);
  x.fillStyle = '#fff'; lignes.forEach((t, i) => ecrire(x, t, L / 2, 180 + i * 84, L - 2 * M, 76, 700, police));
  x.fillStyle = OR; ecrire(x, date, L / 2, 180 + lignes.length * 84 - 14, L - 2 * M, 40, 500, police);
  // Le podium : la tête au milieu, plus grande.
  const PLACES = [[L / 2, 300, 150, OR], [L / 2 - 310, 230, 100, '#cdd6ea'], [L / 2 + 310, 230, 70, '#e0a06a']], sol = yPodium + 390;
  rang.slice(0, Math.min(3, n)).forEach((j, i) => {
    const [X, t, h, coul] = PLACES[i], place = rang.filter(z => z.score > j.score).length + 1;
    x.fillStyle = coul; x.beginPath(); x.roundRect(X - 140, sol - h, 280, h, [28, 28, 0, 0]); x.fill();
    x.drawImage(tetes[i], X - t / 2, sol - h - t + t * .06, t, t);
    x.fillStyle = '#1d1038'; ecrire(x, String(place), X, sol - h / 2 + 24, 200, 64, 700, police);
  });
  x.textAlign = 'left';
  rang.forEach((j, i) => {
    const y = yListe + i * pas, tete = j.score > 0 && j.score === haut;
    x.fillStyle = tete ? OR : 'rgba(52,32,104,.92)'; x.beginPath(); x.roundRect(M, y, L - 2 * M, H, 32); x.fill();
    x.drawImage(tetes[i], M + 18, y + 8, H - 16, H - 16);
    const X = M + H + 24, large = L - 2 * M - H - 24 - 170;
    x.fillStyle = tete ? '#1d1038' : '#fff'; ecrire(x, j.nom, X, y + H * .46, large, 46, 700, police);
    x.fillStyle = tete ? '#4a2f00' : '#d9cdf2'; ecrire(x, j.titre, X, y + H * .8, large, 34, 500, police);
    x.fillStyle = tete ? '#1d1038' : '#fff'; x.textAlign = 'right'; ecrire(x, String(j.score), L - M - 32, y + H * .64, 130, 56, 700, police); x.textAlign = 'left';
  });
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92));
  if (!blob) throw new Error('image');
  return blob;
}

const NOM = 'echappatoire.jpg';
const plug = () => { const c = window.Capacitor; return c?.isNativePlatform?.() ? c.Plugins : null; };
const fichier = b => new File([b], NOM, { type: 'image/jpeg' });
// Peut-on l'envoyer directement ? Sinon, on l'enregistre.
export const envoyable = b => !!plug() || !!navigator.canShare?.({ files: [fichier(b)] });
export async function partager(b, titre, menu) {
  const p = plug();
  if (p) {
    const donnees = await new Promise((ok, non) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = non; r.readAsDataURL(b); });
    const { uri } = await p.Souvenir.ecrire({ donnees });
    return p.Share.share({ title: titre, dialogTitle: menu, files: [uri] });
  }
  if (envoyable(b)) return navigator.share({ title: titre, files: [fichier(b)] });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = NOM; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

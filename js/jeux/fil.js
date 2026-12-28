import { tr } from '../langue.js';
import { DESSINABLES } from '../contenu2.js';
import { melanger, esc, pluriel, norm, presence, apres } from '../outils.js';
import { toile, valide, ENCRES } from '../trait.js';

// Chaque carnet passe de main en main : une phrase, un dessin, ce qu'on y voit, un dessin…
export const MAX = 6000; // deux dessins doivent tenir ensemble dans un seul envoi
const pages = (n, choix) => { const l = Math.min(n, choix); return l % 2 ? l : l - 1; };
const dessinee = k => k % 2 === 1;
const carnet = (e, p, n) => (e.ordre.indexOf(p) - e.k + n * 2) % n;
const texte = z => (z.auto ? tr(z.t) : z.t);
function ouvrir(e, { n, now, reglages }) {
  const s = dessinee(e.k) ? reglages.temps : 60;
  Object.assign(e, { m: e.m + 1, phase: dessinee(e.k) ? 'dessin' : 'ecrire', rendus: {}, traits: dessinee(e.k) ? Array.from({ length: n }, () => []) : null, finA: now + s * 1000, total: s });
}
function tourner(e, ctx) {
  const { n, tirer } = ctx;
  for (let p = 0; p < n; p++) {
    const c = e.carnets[carnet(e, p, n)];
    if (dessinee(e.k)) c.push({ p, d: e.traits[p] });
    else c.push(e.rendus[p] ? { p, ...e.rendus[p] } : e.k ? { p, t: '…' } : { p, t: tirer('fil', DESSINABLES)[0], auto: true });
  }
  e.k++; e.traits = null;
  if (e.k < e.pages) return ouvrir(e, ctx);
  e.c = -1; montrer(e);
}
function montrer(e) { delete e.finA; Object.assign(e, { m: e.m + 1, c: e.c + 1, phase: 'album', votes: {} }); }
function compter(e) {
  e.phase = 'verdict'; e.gain = e.pts.map(() => 0);
  for (const k of Object.values(e.votes)) e.gain[e.carnets[e.c][k].p]++;
  e.gain.forEach((g, p) => { e.pts[p] += g; });
}
const coeurs = (g, k) => (g.phase === 'verdict' ? Object.values(g.votes).filter(v => v === k).length : 0);
const page = (g, x, z, k) => `${z.d ? toile(z.d) : `<b class="f-texte">${esc(texte(z))}</b>`}<small>${x.pastille(z.p)}<span>${z.d ? tr`${x.nom(z.p)} dessine` : k ? tr`${x.nom(z.p)} y voit` : tr`${x.nom(z.p)} écrit`}</span>${coeurs(g, k) ? `<em>♥ ${coeurs(g, k)}</em>` : ''}</small>`;
const titre = (g, x) => { const n = x.nom(g.album[0].p); return /^[aeiouyéèêëàâîïôûœæ]/i.test(n) ? tr`Le carnet d'${n}` : tr`Le carnet de ${n}`; };
export default {
  nom: 'Dessin baladeur', min: 3, max: 12, joueurs: '3 à 12 joueurs', genre: 'Dessin',
  resume: 'Une phrase devient un dessin, puis une phrase, puis un dessin… et le résultat fait rire.',
  regles: ['Écris une phrase ou une petite scène. Elle part chez quelqu\'un d\'autre, qui doit la dessiner.', 'La personne suivante ne voit que le dessin, et écrit ce qu\'elle y voit. Et ainsi de suite !', 'À la fin, on déroule chaque carnet. Vote pour ta page préférée : chaque vote rapporte 1 point.'],
  reglages: { pages: { nom: 'Pages', defaut: 5, choix: [[3, '3'], [5, '5']] }, temps: { nom: 'Dessin', defaut: 90, choix: [[60, '60 s'], [90, '90 s'], [120, '2 min']] } },
  debut(ctx) {
    const { n, reglages } = ctx, e = { m: 0, k: 0, pages: pages(n, reglages.pages), ordre: melanger(Array(n).keys()), carnets: Array.from({ length: n }, () => []), pts: Array(n).fill(0) };
    ouvrir(e, ctx); return e;
  },
  action(e, p, a, ctx, hote) {
    const { n } = ctx, atelier = e.phase === 'ecrire' || e.phase === 'dessin';
    if (hote && a.a === 'passer') { if (atelier) tourner(e, ctx); else if (e.phase === 'album') compter(e); else return false; return; }
    if (hote && a.a === 'suite') { if (e.phase !== 'verdict') return false; if (e.c >= n - 1) e.fin = { titre: 'Quel voyage !' }; else montrer(e); return; }
    if (p < 0 || a.m !== e.m) return false;
    if (e.phase === 'album' && a.a === 'aime') {
      const z = e.carnets[e.c][a.k];
      if (!z || z.p === p) return false;
      e.votes[p] = a.k; if (Object.keys(e.votes).length === n) compter(e); return;
    }
    if (e.phase === 'ecrire' && a.a === 'ecrire') { const t = String(a.texte || '').trim().replace(/\s+/g, ' ').slice(0, 60); if (!norm(t)) return false; e.rendus[p] = { t }; }
    else if (e.phase === 'ecrire' && a.a === 'idee' && !e.k) e.rendus[p] = { t: ctx.tirer('fil', DESSINABLES)[0], auto: true };
    else if (e.phase === 'dessin') {
      const l = e.traits[p];
      if (a.a === 'fini' && l.length) e.rendus[p] = 1;
      else {
        // Personne d'autre ne voit ce trait pour l'instant : on le range sans rien renvoyer.
        if (a.a === 'trait' && valide(a.d) && l.join('').length + a.d.length <= MAX) {
          if (a.k === l.length && /^[0-4]([0-9a-z]{4})+$/.test(a.d)) l.push(a.d);
          else if (l.length && a.k === l.length - 1 && a.d.length % 4 === 0) l[a.k] += a.d;
        } else if (a.a === 'retirer') l.pop();
        return false;
      }
    } else return false;
    if (Object.keys(e.rendus).length === n) tourner(e, ctx);
  },
  tic(e, ctx) { if (!e.finA || ctx.now < e.finA) return false; tourner(e, ctx); return true; },
  vue(e, p, { n }) {
    const v = { phase: e.phase, m: e.m, k: e.k + 1, pages: e.pages, n, pts: e.pts, finA: e.finA, total: e.total };
    if (e.phase === 'album' || e.phase === 'verdict') return { ...v, c: e.c + 1, album: e.carnets[e.c], ...(e.phase === 'album' ? { faits: Object.keys(e.votes).map(Number), vote: e.votes[p] ?? null } : { votes: e.votes, gain: e.gain }) };
    v.faits = Object.keys(e.rendus).map(Number);
    if (p < 0) return v;
    v.recu = e.k ? e.carnets[carnet(e, p, n)].at(-1) : null; v.rendu = e.rendus[p] ?? null;
    if (e.phase === 'dessin') Object.assign(v, { traits: e.traits[p], max: MAX });
    return v;
  },
  etapes: g => (g.phase === 'album' ? g.album.length : 0), // pages dévoilées une à une
  cle: g => `${g.phase}-${g.m}`,
  monTour: g => g.phase === 'ecrire' || g.phase === 'dessin',
  tele(g, x) {
    if (g.album) return { haut: tr`Carnet ${g.c} sur ${g.n}`, c: `<h1>${titre(g, x)}</h1><ol class="f-album f-${g.album.length} ${g.phase === 'album' ? 'rideau' : ''}">${g.album.map((z, k) => `<li ${g.phase === 'album' ? apres(k, g.album.length) : ''}>${page(g, x, z, k)}</li>`).join('')}</ol>${g.phase === 'album' ? `<p>${x.suspense ? '…' : tr`Votez pour votre page préférée.`}</p>` : ''}` };
    return { haut: tr`Page ${g.k} sur ${g.pages}`, c: `${x.chrono(g.finA, g.total)}<h1>${g.phase === 'dessin' ? tr`Dessine ce que tu lis` : g.k > 1 ? tr`Écris ce que tu vois` : tr`Écris une phrase à dessiner`}</h1><p>${tr`Les yeux sur ton téléphone !`}</p>${presence(x, g.faits)}` };
  },
  ecran(g, x) {
    const { p, L } = x;
    if (g.album) {
      const vote = g.phase === 'album', haut = tr`Carnet ${g.c} sur ${g.n}`, N = g.album.length;
      const c = `<h2>${titre(g, x)}</h2>${vote && p >= 0 ? `<p>${tr`Touche ta page préférée.`}</p>` : g.gain?.[p] ? `<p class="ok">+${pluriel(g.gain[p], 'point')}</p>` : ''}${x.tele && !vote ? '' : `<ol class="f-album ${vote ? 'rideau' : ''}">${g.album.map((z, k) => `<li ${vote ? apres(k, N) : ''}>${vote ? `<button class="${g.vote === k ? 'pris' : ''}" ${z.p === p || p < 0 ? 'disabled' : ''} ${x.envoi({ a: 'aime', k, m: g.m })}>${page(g, x, z, k)}</button>` : page(g, x, z, k)}</li>`).join('')}</ol>`}`;
      return { haut, c, pied: vote ? (g.vote === null ? '' : x.attente(tr`En attente des autres`)) : x.suite(g.c >= g.n ? tr`Voir le classement` : tr`Carnet suivant`), passer: vote };
    }
    const haut = tr`Page ${g.k} sur ${g.pages}`, chrono = x.chrono(g.finA, g.total);
    if (p < 0) return { haut, c: chrono, pied: '', passer: true };
    if (g.phase === 'dessin') return { haut, c: `${chrono}<p>${tr`Dessine :`}</p><div class="evenement">${esc(texte(g.recu))}</div>
      <div class="encres">${ENCRES.map((e, i) => `<button data-a="encre" data-v="${i}" class="${(L.encre || 0) === i ? 'pris' : ''}" style="--e:${e}" aria-label="${tr`Couleur ${i + 1}`}"></button>`).join('')}<button class="mini" data-a="retirer">${tr`Retirer`}</button></div>${toile(L.traits || g.traits, true)}`, pied: g.rendu ? x.attente(tr`En attente des autres`) : (L.traits || g.traits).length ? x.bouton(tr`J'ai fini`, { a: 'fini', m: g.m }) : x.attente(tr`Ni lettres, ni chiffres !`), passer: !!g.rendu };
    const moi = g.rendu ? `<p>${tr`Ta phrase :`} <b>${esc(texte(g.rendu))}</b></p>` : '';
    return { haut, c: `${chrono}${g.recu ? `<h2>${tr`Que vois-tu ?`}</h2>${toile(g.recu.d)}` : `<h2>${tr`Écris une phrase à dessiner`}</h2><p class="doux">${tr`Par exemple : un chat qui fait du ski.`}</p>`}${moi}`,
      pied: `${x.formulaire('ecrire', g.rendu ? tr`Changer ma phrase` : tr`Ta phrase`, g.rendu ? tr`Changer` : tr`Envoyer`, 60, { m: g.m })}${g.recu || g.rendu ? '' : x.bouton(tr`Donne-moi une idée`, { a: 'idee', m: g.m }, 'second')}`, passer: true };
  },
};

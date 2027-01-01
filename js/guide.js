// À chaque instant : qui doit jouer, et où regarder. La même réponse s'affiche au même endroit dans tous les jeux.
import { tr } from './langue.js';
import { pluriel } from './outils.js';

const tous = n => [...Array(n).keys()], vifs = (g, n) => tous(n).filter(i => !g.morts.includes(i));
// a : ceux qui doivent agir. f : ceux qui ont fini. t : la consigne. qui : la personne que tout le monde suit.
// lire : la question n'est que sur la télé. tv : la consigne affichée sur la télé. autre : la consigne de ceux qui attendent.
// Rien (undefined) : ce sont les résultats, on les regarde ensemble. h = la place de l'hôte.
const seul = (i, t, plus) => ({ a: [i], qui: i, t, ...plus });
const ETAPES = {
  intrus: (g, n) => ({ mot: { a: tous(n), f: g.prets, t: 'Lis ton mot en secret' }, indices: seul(g.tour, 'Écris ton indice'), vote: { a: tous(n), f: g.votants, t: 'Vote pour démasquer l\'intrus' } })[g.phase],
  quiz: (g, n) => g.phase === 'jouer' && { a: tous(n), f: g.faits, t: 'Touche la bonne réponse', lire: 'Question sur la télé' },
  bande: (g, n) => ({ ecrire: { a: tous(n), f: g.faits, t: 'Écris ta question en secret' }, jouer: { a: tous(n).filter(i => i !== g.auteur), f: g.faits, t: 'Touche la bonne réponse', lire: 'Question sur la télé', autre: 'C\'est ta question, ne dis rien' } })[g.phase],
  ombres: (g, n) => ({ role: { a: tous(n), f: g.faits, t: 'Découvre ton rôle en secret' }, nuit: { a: vifs(g, n), f: g.faits, t: 'Choisis quelqu\'un, en silence' }, jour: { a: vifs(g, n), f: g.faits, t: 'Discutez ensemble, puis vote ici', tv: 'Discutez, puis votez sur votre téléphone' } })[g.phase],
  loups: (g, n) => ['amour', 'nuit', 'potion'].includes(g.phase) ? { a: vifs(g, n), f: g.faits, t: 'Choisis quelqu\'un, en silence' }
    : ({ role: { a: tous(n), f: g.faits, t: 'Découvre ton rôle en secret' }, tir: seul(+(Object.entries(g.connus).find(([, r]) => r === 'chasseur') || [-1])[0], 'Choisis qui tu emportes'), jour: { a: vifs(g, n), f: g.faits, t: 'Discutez ensemble, puis vote ici', tv: 'Discutez, puis votez sur votre téléphone' } })[g.phase],
  manches: (g, n, h, p) => ({ equipes: seul(h, 'Valide les équipes'), pret: seul(g.qui, 'Lance le chrono quand ton équipe est prête', { autre: g.mien === g.tour ? 'Prépare-toi à deviner' : 'Surveille les fautes' }),
    jeu: { a: [g.qui, ...g.eq[g.tour].filter(i => i !== g.qui)], qui: g.qui, t: p === g.qui ? 'Fais deviner la carte à ton équipe' : 'Devine à voix haute', tv: 'Son équipe devine à voix haute', autre: 'Surveille les fautes', voix: true } })[g.phase],
  avant: (g, n) => g.phase === 'placer' && { a: tous(n), f: g.rep, t: 'Choisis la bonne place', lire: 'Question sur la télé' },
  crypte: (g, n) => ({ a: tous(n), t: 'Partage tes indices à voix haute', tv: 'Chacun a des indices différents sur son téléphone : parlez-vous !', voix: true }),
  baratin: (g, n) => ({ ecrire: { a: tous(n), f: g.faits, t: g.offres ? 'Choisis un mensonge crédible' : 'Invente une réponse crédible' }, voter: { a: tous(n), f: g.faits, t: 'Trouve la vraie réponse', lire: 'Question sur la télé' } })[g.phase],
  gribouille: (g, n, h, p) => ({ choix: seul(g.qui, 'Choisis le mot que tu vas dessiner'), dessin: { a: tous(n), f: g.trouve, qui: g.qui, t: p === g.qui ? 'Dessine ton mot ici' : 'Regarde le dessin, écris ta réponse', tv: 'Regardez le dessin, répondez sur votre téléphone', suite: p !== g.qui, titre: 'À toi de deviner !', lire: p !== g.qui && 'Dessin sur la télé' } })[g.phase],
  fil: (g, n) => ({ ecrire: { a: tous(n), f: g.faits, t: 'Écris ta phrase' }, dessin: { a: tous(n), f: g.faits, t: 'Dessine la phrase' }, album: { a: tous(n), f: g.faits, t: 'Touche ta page préférée', tv: 'Regardez le carnet, puis votez sur votre téléphone' } })[g.phase],
  nous: (g, n) => g.phase === 'vote' && { a: tous(n), f: g.faits, t: 'Vote pour une personne' },
  curseur: (g, n) => ({ indice: seul(g.guide, 'Écris ton indice'), viser: { a: tous(n).filter(i => i !== g.guide), f: g.faits, t: 'Place le curseur', tv: 'Placez le curseur sur votre téléphone', autre: 'Ne dis rien, laisse-les chercher' } })[g.phase],
  nez: (g, n) => g.phase === 'estimer' && { a: tous(n), f: g.faits, t: 'Écris ton nombre' },
  idee: (g, n) => g.phase === 'ecrire' && { a: tous(n), f: g.faits, t: 'Écris le même mot que les autres' },
  reflexe: (g, n) => g.phase === 'jouer' && { a: tous(n), f: g.faits, t: 'Garde les yeux ici et sois rapide' },
  lettre: (g, n) => (g.phase === 'ecrire' ? { a: tous(n), f: g.prets, t: 'Remplis toutes les cases' } : { a: tous(n), t: 'Refuse les réponses douteuses', tv: 'Discutez, et refusez les mauvaises réponses sur votre téléphone', voix: true }),
  blague: (g, n, h, p) => ({ duel: seul(g.rieur, 'Mets-toi en face, puis lance le chrono', { autre: p === g.marbre ? 'Mets-toi en face, sans sourire' : 'Prépare-toi à surveiller' }),
    jeu: { a: tous(n), qui: g.rieur, t: p === g.rieur ? 'Raconte ta blague à voix haute' : p === g.marbre ? 'Écoute, et ne ris pas' : 'Signale le moindre rire', tv: 'Regardez-les : au premier rire, signalez-le', voix: true } })[g.phase],
  mine: (g, n, h) => ({ equipes: seul(h, 'Valide les équipes'), indice: seul(g.guides?.[g.tour], 'Écris un indice pour ton équipe'), creuser: { a: g.eq[g.tour]?.filter(i => i !== g.guides?.[g.tour]), t: 'Choisis un mot avec ton équipe', tv: 'Les autres attendent leur tour', titreTv: () => tr`C'est à l'équipe ${tr(['Or', 'Violette'][g.tour])}` } })[g.phase],
  qui: (g, n, h, p) => ({ ecrire: { a: tous(n), f: g.faits, t: 'Écris un nom en secret' }, jeu: { a: tous(n), qui: g.tour, t: p === g.tour ? 'Pose une question à voix haute' : 'Écoute sa question, réponds par oui ou non', tv: 'Écoutez sa question, répondez par oui ou non', voix: true, suite: p !== g.tour } })[g.phase],
  president: (g, n, h) => ({ echange: seul(h, 'Regarde l\'échange, puis lance la manche'), jeu: seul(g.tour, 'Pose tes cartes, ou passe') })[g.phase],
  des: g => g.phase === 'mise' && seul(g.tour, 'Annonce plus haut, ou crie au menteur'),
  verres: (g, n) => (g.phase === 'verre' ? { a: tous(n), f: g.faits, t: 'Choisis ton verre en secret' } : g.phase === 'vote' && (g.qui === null ? { a: tous(n), f: g.faits, t: 'Réponds à la carte' } : seul(g.qui, 'Réponds à la carte'))),
  echecs: g => g.phase === 'jeu' && seul(g.qui[g.t], 'Joue ton coup'),
};
export const etape = (jeu, g, p, n, h) => ETAPES[jeu](g, n, h, p) || null;

// Les noms qu'on attend encore, ou leur nombre s'ils sont trop nombreux.
function attendus(r, nom) {
  const l = r.a.filter(i => !r.f?.includes(i));
  return !l.length ? '' : l.length > 3 ? tr`On attend encore ${pluriel(l.length, 'joueur')}` : tr`On attend ${l.map(nom).join(', ')}`;
}
// Ce que voit la personne assise à la place p (-1 : la télé). genre : toi, fait, autre ou tele.
export function guide(jeu, g, p, { n, h, nom, tele }) {
  const r = etape(jeu, g, p, n, h), dit = i => (i >= 0 && i < n ? nom(i) : tr`l'ordi`), hote = h >= 0 ? nom(h) : '';
  if (p < 0) {
    if (!r) return { genre: 'tele', titre: tr`Regardez ici`, texte: hote ? tr`${hote} lance la suite sur son téléphone` : '' };
    const reste = r.f?.length ? attendus(r, nom) : '';
    if (r.qui !== undefined) return { genre: 'un', qui: r.qui, titre: tr`C'est à ${dit(r.qui)}`, texte: tr(r.tv || 'Sur son téléphone') };
    return { genre: r.voix ? 'voix' : 'tous', titre: r.titreTv?.() || tr`Tout le monde joue`, texte: reste || tr(r.tv || 'Répondez sur votre téléphone') };
  }
  if (!r) return tele ? { genre: 'tele', titre: tr`Regarde la télé`, texte: p === h ? tr`Puis lance la suite ici` : hote ? tr`${hote} lance la suite` : '' } : null;
  if (g.morts?.includes(p) && !r.a.includes(p)) return { genre: 'tele', titre: tele ? tr`Regarde la télé` : tr`Regarde la suite`, texte: tr`Tu es hors jeu, ne dis rien` };
  if (r.f?.includes(p)) return { genre: 'fait', titre: tr`C'est fait !`, texte: attendus(r, nom) };
  if (r.a.includes(p)) {
    if (r.suite) return { genre: 'suis', titre: r.titre ? tr(r.titre) : tr`C'est à ${dit(r.qui)}`, texte: tr(r.t), lire: tele && r.lire };
    return { genre: 'toi', titre: tr`À toi !`, texte: tr(r.t), lire: tele && r.lire, seul: r.qui === p };
  }
  return { genre: 'autre', qui: r.qui, titre: r.qui === undefined ? tr`Aux autres de jouer` : tr`C'est à ${dit(r.qui)}`, texte: tr(r.autre || (tele ? 'Regarde la télé' : 'Regarde et patiente')) };
}
// Pour le tableau de la télé : qui joue en ce moment, et qui a déjà répondu.
export function etats(jeu, g, n, h) {
  const r = etape(jeu, g, -1, n, h);
  return tous(n).map(i => (!r ? '' : r.qui !== undefined ? (r.qui === i ? 'joue' : '') : r.f?.includes(i) ? 'fait' : r.a.includes(i) && !r.voix ? 'joue' : ''));
}

const svg = d => `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const TEL = '<rect x="9" y="3" width="14" height="26" rx="3.500"/><path d="M14.500 24.500h3"/>', ECRAN = '<rect x="3" y="6" width="26" height="17" rx="3"/><path d="M11 28h10"/>';
export const ICONES = {
  toi: svg(TEL), tous: svg(TEL), un: svg(TEL), tele: svg(ECRAN), autre: svg('<path d="M10 4h12M10 28h12M11 4c0 8 10 8 10 12s-10 4-10 12M21 4c0 8-10 8-10 12s10 4 10 12"/>'),
  fait: svg('<path d="M6 17l7 7L26 9"/>'), voix: svg('<path d="M5 6h22v15H16l-7 6v-6H5z"/>'), suis: svg('<path d="M3 16s5-8 13-8 13 8 13 8-5 8-13 8S3 16 3 16z"/><circle cx="16" cy="16" r="3.500"/>'),
};
export const bandeau = (r, plus = '') => (r ? `<div class="guide g-${r.genre}" data-cle="g-${r.genre}-${r.qui ?? ''}" role="status">${plus || `<i>${ICONES[r.genre]}</i>`}<p><b>${r.titre}</b><span>${r.texte}${r.lire ? ` <em>${ICONES.tele}${tr(r.lire)}</em>` : ''}</span></p></div>` : '');

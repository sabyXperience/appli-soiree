// Fabrique js/langues/*.js à partir de outils/traductions/*.txt. Lancer : npm run langues
// Une ligne = un texte, dans l'ordre du français : anglais | espagnol | italien | allemand | portugais.
import fs from 'node:fs';
import { PAIRES, MOTS, DATES, NOMS_CRYPTE } from '../js/contenu.js';
import { BARATINS, DESSINABLES, NOUS, CURSEURS } from '../js/contenu2.js';
import { NOMBRES, THEMES, CATEGORIES } from '../js/contenu3.js';
import { CELEBRITES } from '../js/celebrites.js';
import { JAMAIS, PREFERES, VERITES } from '../js/contenu4.js';
import { BLAGUES } from '../js/blagues.js';

const ICI = new URL('./traductions/', import.meta.url), L = ['en', 'es', 'it', 'de', 'pt'], PIECES = { en: 'RQKBN', es: 'TDRAC', it: 'TDRAC', de: 'TDKLS', pt: 'TDRBC' };
const lire = f => fs.readFileSync(new URL(f + '.txt', ICI), 'utf8').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split('|'));
const T = new Map(), erreurs = [];
const trous = s => [...new Set(s.match(/\{\d\}/g) || [])].sort().join();
function poser(f, fr, ligne) {
  if (ligne.length !== 5) return erreurs.push(`${f} : ${ligne.length} langues au lieu de 5 pour « ${fr} »`);
  if (ligne.some(x => trous(x) !== trous(fr))) erreurs.push(`${f} : un {0} manque pour « ${fr} »`);
  if (T.has(fr) && T.get(fr).join() !== ligne.join()) erreurs.push(`${f} : « ${fr} » est traduit de deux façons : ${T.get(fr)} / ${ligne}`);
  else T.set(fr, ligne);
}
const suivre = (f, liste) => { const l = lire(f); if (l.length !== liste.length) erreurs.push(`${f} : ${l.length} lignes pour ${liste.length} textes`); liste.forEach((fr, i) => l[i] && (l[i][0] === '=' ? T.has(fr) || erreurs.push(`${f} : « ${fr} » n'est traduit nulle part`) : poser(f, fr, l[i]))); };
// Fichiers qui portent leur français en première colonne : l'ordre est libre.
for (const f of ['interface', 'dessins', 'divers']) for (const [fr, ...l] of lire(f)) poser(f, fr, l);
const paires = lire('paires').map(l => l.map(x => x.split('/')));
if (paires.length !== PAIRES.length) erreurs.push('paires : mauvais nombre de lignes');
PAIRES.forEach((p, i) => p.forEach((m, k) => { const l = paires[i].map(x => x[k]); if (!T.has(m)) poser('paires', m, l); }));
suivre('mots', MOTS); suivre('dates', DATES.map(d => d.t)); suivre('blagues', BLAGUES.flat()); suivre('baratins', BARATINS.flat()); suivre('nous', NOUS); suivre('curseurs', CURSEURS.flat());
suivre('nombres', NOMBRES.map(n => n.q)); suivre('jamais', JAMAIS); suivre('preferes', PREFERES.flat()); suivre('verites', VERITES); suivre('themes', THEMES); suivre('categories', CATEGORIES);
for (const [fr, ...l] of lire('celebrites')) poser('celebrites', fr, l);
// Le Quiz : tout est dans quiz.txt, qui sert aussi à écrire js/quiz.js.
const quiz = lire('quiz').map(l => l.map(x => x.split(';'))), genres = quiz.map(l => l[0].shift());
if (genres.some(g => !/^[ghscmpd][12]$/.test(g))) erreurs.push('quiz : un thème ou un niveau manque');
for (const [fr, ...l] of quiz) {
  if (fr.length !== 5 || new Set(fr).size !== 5 || l.some(x => ![1, 5].includes(x.length) || new Set(x).size !== x.length)) erreurs.push(`quiz : ${fr[0]}`);
  fr.forEach((t, i) => { const v = l.map(x => (x.length === 1 && i ? t : x[i])); if (i && T.has(t)) { if (T.get(t).some((x, k) => x !== v[k])) erreurs.push(`quiz : « ${t} » est déjà traduit ${T.get(t)} au lieu de ${v}`); } else poser('quiz', t, v); });
}
// Mots courants, en plus de ceux des jeux.
for (const [fr, ...l] of lire('lexique')) if (!T.has(fr)) poser('lexique', fr, l);
fs.writeFileSync(new URL('../js/quiz.js', import.meta.url), `// Fabriqué par outils/langues.mjs : modifier plutôt outils/traductions/quiz.txt.\n// La question, la bonne réponse, puis trois mauvaises.\nexport const QUIZ = [\n${quiz.map(l => '  ' + JSON.stringify(l[0])).join(',\n')},\n];\n// Le thème et le niveau de chaque question, dans le même ordre.\nexport const GENRES = '${genres.join(' ')}'.split(' ');\n`);
const absents = [...PAIRES.flat(), ...DESSINABLES, ...NOMBRES.map(n => n.u), ...CELEBRITES.flatMap(c => [c[0], c[2]])].filter(m => !T.has(m)); if (absents.length) erreurs.push('sans traduction : ' + absents.join('|'));
// La Crypte : chaque langue a ses propres mots, sans accent, avec leur définition.
const crypte = lire('crypte'); if (crypte.length !== NOMS_CRYPTE.length) erreurs.push('crypte : mauvais nombre de lignes');
for (const l of crypte) l.forEach((x, i) => i < 5 && !/^[A-Z]{8,12}=./.test(x) && erreurs.push(`crypte : ${x}`));
if (erreurs.length) { console.error(erreurs.join('\n')); process.exitCode = 1; }
fs.mkdirSync(new URL('../js/langues/', import.meta.url), { recursive: true });
L.forEach((l, i) => fs.writeFileSync(new URL(`../js/langues/${l}.js`, import.meta.url), `// Fabriqué par outils/langues.mjs : modifier plutôt outils/traductions.\nexport default ${JSON.stringify({ pieces: PIECES[l], crypte: Object.fromEntries(NOMS_CRYPTE.map(([m], k) => [m, crypte[k]?.[i]?.split('=')])), textes: Object.fromEntries([...T].map(([fr, x]) => [fr, x[i]])) }, null, 1)};\n`));
console.log(`${T.size} textes en ${L.length} langues`);

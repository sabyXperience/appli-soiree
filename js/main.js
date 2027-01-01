import { guide, etats, bandeau } from './guide.js';
import { fabriquer } from './apercu.js';
import { tr, dire, LANGUES, choisirLangue, chargerTout, charger, langueActuelle } from './langue.js';
import { presentation, NB_JEUX, ACCROCHES, BUTS } from './presentation.js';
import { BASE, SITE, APK } from './config.js';
import { creerNet } from './net.js';
import { creerHote, creerSalon, MAX } from './hote.js';
import { sauvegarde, delaiRelais, reprendre } from './relais.js';
import { VERSION } from './version.js';
import { JEUX, minimum, assez } from './jeux/index.js';
import { promeut } from './echecs.js';
import { TYPES, NOMBRES, candidats } from './soiree.js';
import { DESSINS, DESSIN_SOIREE } from './dessins.js';
import { visage } from './visages.js';
import { COULEURS, CREATURES } from './couleurs.js';
import { bruit, sonsDe } from './sons.js';
import { musique, AMBIANCES, ambiance, couper } from './musique.js';
import { lire as lireTexte, taire, parle, possible, phrases, joindre, DEBITS } from './voix.js';
import { tuilesLangue, boutonLangue, feuilleLangue, rond } from './drapeaux.js';
import { peindre } from './dom.js';
import { nomJeu, feuilleNoms, trier } from './noms.js';
import { dessinQR } from './qr.js';
import { chemin, point, LARGE, HAUT, MAX_DESSIN } from './trait.js';
import { alea, melanger, esc, pluriel, pas, apres } from './outils.js';
import { noter, idSoir, propre, vide, enTete, titresGagnes } from './palmares.js';
import { dessiner as photo, partager as envoyerPhoto, envoyable } from './souvenir.js';
import { verifier, LONG_Q, LONG_R } from './jeux/bande.js';
import { REACTIONS, REPOS, montrer as montrerReactions } from './reactions.js';

const net = creerNet(BASE);
const app = document.getElementById('app');
const url = new URLSearchParams(location.search);

// ?joueur=2 : plusieurs joueurs dans le même navigateur, pour les essais.
// Un choix gardé avant l'arrivée du jeu à boire ne doit pas le faire entrer dans la soirée sans qu'on l'ait demandé.
const soireeGardee = () => { const s = mem.lire('soiree'); return s?.sans && !s.v ? { ...s, sans: [...s.sans, 'verres'] } : s; };
// Avant la voix réglable, on ne gardait que oui ou non.
const voixGardee = () => { const x = mem.lire('voix'); return { v: x?.v ?? x !== false, peu: !!x?.peu, debit: x?.debit || 0 }; };
const cleMem = k => `soiree:${url.get('joueur') || ''}:${k}`;
const mem = {
  lire(k) { try { return JSON.parse(localStorage.getItem(cleMem(k))); } catch { return null; } },
  ecrire(k, v) { try { v === null ? localStorage.removeItem(cleMem(k)) : localStorage.setItem(cleMem(k), JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};
const nouvelId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(36).padStart(2, '0')).join('');

const E = { ecran: 'accueil', nom: mem.lire('nom') || '', erreur: '', occupe: false, vue: null, L: {}, cle: '', feuille: null, suspens: 0, delta: null, code: '', intro: null, avis: '', nouvelle: 0, combien: 0, ici: undefined };
let session = null; // { code, id, hote, tele, moteur, stop }
const surTele = url.has('tele') || /Chromecast|Google TV|Android TV|SMART-TV|SmartTV|BRAVIA|AFT[A-Z]/i.test(navigator.userAgent);
// Dans l'APK, l'adresse de la page est interne au téléphone : on donne celle du site.
const natif = () => !!window.Capacitor?.isNativePlatform?.();
const lienPartie = code => { const page = natif() ? SITE : location.origin + location.pathname; return page ? `${page}?code=${code}` : ''; };

/* ---------- Connexion ---------- */
const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
async function codeLibre() {
  for (let k = 0; k < 10; k++) {
    const code = Array.from({ length: 4 }, () => LETTRES[alea(LETTRES.length)]).join('');
    const m = await net.lire(`salons/${code}/meta`);
    if (m && net.maintenant() - m.t < 12 * 3600e3) continue;
    await net.effacer(`salons/${code}`);
    return code;
  }
  throw new Error(tr`Aucun code libre`);
}
async function creer(jeu) {
  E.feuille = null; E.voulu = jeu; // si le prénom manque, le valider relancera ce jeu
  if (!verifierNom()) return;
  E.voulu = '';
  await occuper(async () => {
    const id = nouvelId();
    await net.caler(id);
    const code = await codeLibre();
    await net.ecrire(`salons/${code}/meta`, { t: net.maintenant(), hote: id });
    demarrerHote(creerSalon(code, jeu === 'soiree' ? 'intrus' : jeu), id);
    session.moteur.recevoir(id, { t: 'entrer', nom: E.nom, c: mem.lire('creature') ?? -1, l: langueActuelle() });
    envoyer({ t: 'noms', noms: mesNoms() });
    envoyer({ ...soireeGardee(), t: 'soiree', on: jeu === 'soiree' });
    envoyer({ t: 'voix', ...voixGardee() });
  });
}
// Une fois en partie, le code du lien a servi : on l'oublie, pour qu'un rechargement reprenne bien cette partie.
function oublierLien() {
  E.invite = false;
  const u = new URL(location.href);
  if (u.searchParams.has('code')) { u.searchParams.delete('code'); history.replaceState(null, '', u); }
}
function retenir(s) { mem.ecrire('session', s); oublierLien(); }
function demarrerHote(salon, id, relais = false) {
  const { code } = salon, cle = salon.cle ||= nouvelId();
  if (!relais) salon.vus = mem.lire('vus') || salon.vus || {}; // gardé d'une soirée à l'autre
  const vus = new Set();
  let aEnvoyer = null, enCours = false, copieVus = '';
  // Après une coupure ou une mise en veille, on vérifie qu'aucun autre téléphone n'a pris le relais avant de renvoyer quoi que ce soit.
  let doute = false, verif = null, fini = false, tic = Date.now(), controle = Date.now();
  const retenus = [];
  const verifier = () => verif ||= net.lire(`salons/${code}/meta`).then(m => {
    controle = Date.now();
    if (fini) return false;
    if (!m || (m.hote && m.hote !== id)) { fini = true; ceder(code, id); return false; }
    doute = false;
    for (const [k, brut] of retenus.splice(0)) traiter(k, brut);
    return true;
  }).finally(() => { verif = null; });
  const veille = () => { if (Date.now() - tic > 8000) doute = true; };
  // Un envoi à la fois, pour qu'une vieille vue n'écrase jamais une récente. Si le réseau est lent, seule la dernière vue de chacun part.
  async function vider() {
    if (enCours) return;
    enCours = true;
    try {
      while (aEnvoyer && !fini) {
        if (doute && !await verifier()) break;
        const paquet = aEnvoyer; aEnvoyer = null;
        await net.ecrirePlusieurs(`salons/${code}/sortie`, paquet);
      }
    } catch { doute = true; copieVus = ''; }
    enCours = false;
  }
  const moteur = creerHote(salon, net.maintenant, vues => {
    if (vues[id]) { recevoirVue(vues[id]); delete vues[id]; }
    mem.ecrire('hote', { salon, id, t: Date.now() });
    mem.ecrire('vus', salon.vus);
    if (Object.keys(vues).length) { 
      const paquet = structuredClone(vues), v = JSON.stringify(salon.vus);
      if (salon.joueurs.length > 1) {
        paquet[cle] = structuredClone(sauvegarde(salon, net.maintenant()));
        if (v !== copieVus && v.length < 28000) paquet[cle + 'v'] = JSON.parse(copieVus = v);
      }
      aEnvoyer = { ...aEnvoyer, ...paquet };
      vider();
    }
  });
  const traiter = (k, brut) => {
    if (brut === null || vus.has(k) || fini) return;
    veille();
    if (doute) { retenus.push([k, brut]); return; }
    vus.add(k);
    try { const m = JSON.parse(brut); if (typeof m.id === 'string' && (relais || m.id !== id)) moteur.recevoir(m.id, m); } catch (e) { console.error(e); }
    net.effacer(`salons/${code}/entree/${k}`).catch(() => {});
  };
  const stopFlux = net.ecouter(`salons/${code}/entree`, (p, v) => {
    if (p === '/') { if (v) Object.keys(v).sort().forEach(k => traiter(k, v[k])); } else traiter(p.slice(1).split('/')[0], v);
  });
  const battement = setInterval(() => {
    veille(); tic = Date.now();
    if (doute) verifier().then(ok => { if (ok) moteur.diffuser(); }).catch(() => {});
    else { if (Date.now() - controle > 10000) { controle = Date.now(); verifier().catch(() => {}); } moteur.battre(); }
  }, 400);
  session = { code, id, hote: true, moteur, stop() { fini = true; stopFlux(); clearInterval(battement); } };
  chargerTout();
  if (!relais && salon.langue !== langueActuelle()) salon.langue = langueActuelle();
  retenir({ code, id, hote: true });
  veiller();
}
const pause = ms => new Promise(r => setTimeout(r, ms));
function prevenir(texte) { E.avis = texte; rendre(); setTimeout(() => { if (E.avis === texte) { E.avis = ''; rendre(); } }, 9000); }
// L'hôte ne donne plus signe de vie : ce téléphone reprend la partie, si personne ne l'a fait avant lui.
async function relayer() {
  const s = session, v = E.vue;
  if (!s || s.hote || s.tele || s.releve || !v?.cle || v.moi < 1 || net.maintenant() - v.t < delaiRelais(v)) return;
  s.releve = true;
  const lire = p => net.lire(`salons/${s.code}/${p}`);
  try {
    const [meta, copie] = await Promise.all([lire('meta'), lire(`sortie/${v.cle}`)]);
    if (session !== s || !meta || !copie || net.maintenant() - copie.t < 40000) return; // l'hôte va bien, c'est ce téléphone qui n'entendait plus
    if (meta.hote !== s.id && net.maintenant() - meta.t < 15000) return; // un autre vient de se proposer
    await net.ecrire(`salons/${s.code}/meta`, { t: net.maintenant(), hote: s.id });
    await pause(700);
    if ((await lire('meta'))?.hote !== s.id || session !== s) return;
    const [der, vus] = await Promise.all([lire(`sortie/${v.cle}`), lire(`sortie/${v.cle}v`)]);
    const salon = reprendre(der, s.id, net.maintenant());
    if (!salon || session !== s) return;
    salon.vus = { ...mem.lire('vus'), ...vus };
    const ancien = salon.joueurs.find(j => j.id === salon.parti)?.nom;
    s.stop();
    demarrerHote(salon, s.id, true);
    session.moteur.diffuser();
    navigator.vibrate?.([120, 80, 120]);
    prevenir(tr`${ancien} ne répond plus. Tu deviens l'hôte, la partie continue.`);
  } catch { /* on réessaiera */ } finally { s.releve = false; }
}
setInterval(relayer, 3000);
// L'hôte jouait sur la télé, et elle passe en mode télé : ce téléphone reprend la partie tout de suite.
function prendreMain({ t, salon }) {
  const s = session;
  net.effacer(`salons/${s.code}/sortie/${s.id}`).catch(() => {}); // pour ne pas la reprendre une seconde fois plus tard
  if (s.releve || net.maintenant() - t > 60000) return;
  s.stop();
  salon.vus = { ...mem.lire('vus') };
  demarrerHote(salon, s.id, true);
  session.moteur.diffuser();
  navigator.vibrate?.([120, 80, 120]);
  prevenir(tr`La télé affiche le jeu. C'est toi l'hôte : tu lances les parties d'ici.`);
}
// On jouait directement sur la télé : elle garde le même code, mais devient l'écran de tout le monde.
async function enModeTele() {
  const s = session;
  if (!s || s.tele || E.occupe) return;
  E.feuille = null;
  if (!s.hote) { session = null; s.stop(); await s.envoyer({ t: 'partir' }).catch(() => {}); return ouvrirTele(s.code); }
  const suite = s.moteur.passer();
  if (!suite) { await quitter(); return ouvrirTele(); } // aucun téléphone encore là
  s.stop(); session = null; E.vue = null; E.ecran = 'attente';
  mem.ecrire('hote', null); mem.ecrire('session', null);
  await occuper(async () => {
    await pause(500); // le dernier envoi en cours arrive avant le relais
    await net.ecrire(`salons/${s.code}/meta`, { t: net.maintenant(), hote: suite.id });
    await net.ecrire(`salons/${s.code}/sortie/${suite.id}`, suite.vue);
  });
  if (E.erreur) return;
  return ouvrirTele(s.code);
}
// De retour après une absence, l'ancien hôte retrouve sa place de joueur.
async function ceder(code, id) {
  const nom = E.vue?.joueurs?.[E.vue.moi]?.nom;
  session?.stop(); session = null;
  mem.ecrire('hote', null); mem.ecrire('session', { code, id });
  if (nom && !E.nom.trim()) E.nom = nom;
  while (E.occupe) await pause(100);
  await rejoindre(code, id);
  if (session) prevenir(tr`Un autre joueur a pris le relais. Tu gardes ta place et tes points.`);
}
// Filet de sécurité : si le flux en direct se tait, on va lire la dernière vue nous-mêmes.
async function secours(reveil = false) {
  const s = session;
  if (!s || s.hote || s.lecture || (!reveil && E.vue && net.maintenant() - E.vue.t < 20000)) return;
  s.lecture = true;
  try {
    const meta = await net.lire(`salons/${s.code}/meta`);
    if (session !== s || meta?.attente) return; // la télé attend encore son premier téléphone
    if (!meta) return recevoirVue({ ferme: true });
    const v = await net.lire(`salons/${s.code}/sortie/${s.id}`);
    if (session === s && v && v.t > (E.vue?.t || 0)) recevoirVue(v);
  } catch { /* on réessaiera au prochain battement */ } finally { s.lecture = false; }
}
async function rejoindre(code, id = nouvelId()) {
  if (!verifierNom()) return;
  code = code.toUpperCase().replace(/[^A-Z]/g, '');
  if (code.length !== 4) { E.erreur = tr`Le code fait 4 lettres.`; return rendre(); }
  await occuper(async () => {
    await net.caler(id);
    const meta = await net.lire(`salons/${code}/meta`);
    if (!meta) { mem.ecrire('session', null); E.erreur = tr`Aucune partie avec le code ${code}. Vérifie-le avec l'hôte.`; return; }
    if (meta.attente && await devenirHote(code, id, meta)) return;
    const envoyer = m => net.ajouter(`salons/${code}/entree`, { ...m, id });
    const stopFlux = net.ecouter(`salons/${code}/sortie/${id}`, (p, v) => { if (v) recevoirVue(JSON.parse(v)); });
    const battement = setInterval(() => { envoyer({ t: 'coucou' }).catch(() => {}); rendre(); direLangue(); secours(); }, 12000);
    session = { code, id, hote: false, envoyer, stop() { stopFlux(); clearInterval(battement); } };
    E.vue = null; E.ecran = 'attente';
    retenir({ code, id });
    await envoyer({ t: 'entrer', nom: E.nom, c: mem.lire('creature') ?? -1, l: langueActuelle() });
    veiller();
  });
}
// Salon ouvert par une télé : le premier téléphone arrivé devient l'hôte.
async function devenirHote(code, id, meta) {
  await net.ecrire(`salons/${code}/meta`, { t: net.maintenant(), hote: id });
  await new Promise(r => setTimeout(r, 600)); // deux téléphones en même temps : le dernier inscrit l'emporte
  if ((await net.lire(`salons/${code}/meta`))?.hote !== id) return false;
  const salon = creerSalon(code, 'intrus');
  salon.ecrans.push(meta.tele);
  demarrerHote(salon, id);
  session.moteur.recevoir(id, { t: 'entrer', nom: E.nom, c: mem.lire('creature') ?? -1, l: langueActuelle() });
  envoyer({ t: 'noms', noms: mesNoms() });
  envoyer({ ...soireeGardee(), t: 'soiree', on: false });
  envoyer({ t: 'voix', ...voixGardee() });
  return true;
}
// Cet écran devient la télé : il ouvre un salon, ou rejoint celui dont on a tapé le code.
async function ouvrirTele(saisi = '', id = nouvelId(), reprise = false) {
  let code = saisi.toUpperCase().replace(/[^A-Z]/g, '');
  if (saisi && code.length !== 4) { E.erreur = tr`Le code fait 4 lettres.`; return rendre(); }
  await occuper(async () => {
    await net.caler(id);
    let meta = null;
    if (code) {
      meta = await net.lire(`salons/${code}/meta`);
      if (!meta && !reprise) { E.erreur = tr`Aucune partie avec le code ${code}.`; return; }
    }
    if (!meta) {
      code = await codeLibre();
      meta = { t: net.maintenant(), attente: true, tele: id };
      await net.ecrire(`salons/${code}/meta`, meta);
    }
    const envoyer = m => net.ajouter(`salons/${code}/entree`, { ...m, id });
    const stopFlux = net.ecouter(`salons/${code}/sortie/${id}`, (p, v) => { if (v) recevoirVue(JSON.parse(v)); });
    let signe = 0;
    const battement = setInterval(() => { rendre(); direLangue(); secours(); if (session?.id === id && !session.attente && net.maintenant() - signe > 12000) { signe = net.maintenant(); envoyer({ t: 'ecran' }).catch(() => {}); } }, 5000);
    session = { code, id, tele: true, attente: !!meta.attente, envoyer, stop() { stopFlux(); clearInterval(battement); } };
    E.vue = null; E.ecran = 'attente';
    retenir({ code, id, tele: true });
    if (!meta.attente) await envoyer({ t: 'ecran' });
    veiller();
  });
}
function envoyer(m) {
  if (!session) return;
  if (session.hote) session.moteur.recevoir(session.id, m);
  else session.envoyer(m).catch(() => { E.L.coupure = true; rendre(); });
}
async function quitter() {
  const s = session; session = null; taire();
  Object.assign(E, { ecran: 'accueil', vue: null, feuille: null, L: {}, cle: '' });
  mem.ecrire('session', null);
  verrou?.release().catch(() => {}); verrou = null;
  if (s) {
    s.stop();
    if (s.hote) {
      mem.ecrire('hote', null);
      const autres = [...s.moteur.salon.joueurs.map(j => j.id).filter(id => id !== s.id), ...s.moteur.salon.ecrans];
      await net.ecrirePlusieurs(`salons/${s.code}/sortie`, Object.fromEntries(autres.map(id => [id, { ferme: true, t: net.maintenant() }]))).catch(() => {});
      net.effacer(`salons/${s.code}/meta`).catch(() => {});
      setTimeout(() => net.effacer(`salons/${s.code}`).catch(() => {}), 4000);
    } else if (s.tele && s.attente) net.effacer(`salons/${s.code}`).catch(() => {});
    else s.envoyer({ t: 'partir' }).catch(() => {});
  }
  rendre();
}
const connues = new Set();
// L'hôte sait dans quelle langue joue chaque téléphone, et la télé.
let ditLe = 0;
function direLangue(vite) {
  const v = E.vue, l = langueActuelle();
  if (!session || !v || !('lt' in v) || (session.tele ? v.lt : v.joueurs[v.moi]?.l) === l || (!vite && Date.now() - ditLe < 4000)) return;
  ditLe = Date.now(); envoyer({ t: 'parle', l });
}
const melange = v => new Set(v.joueurs.map(j => j.l).filter(Boolean)).size > 1;
// La télé affiche une seule langue : qui en parle une autre voit tout sur son téléphone, sauf choix contraire.
const avecTele = v => !!v.tele && !(E.ici ?? (!!v.lt && v.lt !== langueActuelle()));
let retourLe = 0;
function recevoirVue(v) {
  if (!session) return;
  if (v.prendre && !session.hote && !session.tele) return prendreMain(v.prendre);
  // Le téléphone a dormi trop longtemps et l'hôte l'a retiré : il reprend sa place tout seul.
  if (v.exclu && v.absent && !session.hote && !session.tele && E.nom.trim()) {
    if (Date.now() - retourLe > 5000) { retourLe = Date.now(); session.envoyer({ t: 'entrer', retour: true, nom: E.nom, c: mem.lire('creature') ?? -1, l: langueActuelle() }).catch(() => { retourLe = 0; }); }
    return;
  }
  const raison = v.exclu ? tr`Tu ne fais plus partie de ce salon.` : v.plein ? tr`Ce salon est complet.` : v.ferme ? tr`L'hôte a fermé le salon.` : null;
  if (v.ferme && session.tele) { session.stop(); session = null; E.vue = null; ouvrirTele(); return; } // la télé attend la partie suivante
  if (raison) { session.stop(); session = null; mem.ecrire('session', null); Object.assign(E, { ecran: 'accueil', vue: null, feuille: null, erreur: raison }); return rendre(); }
  // Sans choix personnel, la télé suit la langue de l'hôte. Un téléphone garde la sienne, et la personne confirme une fois.
  if (!mem.lire('langue') && v.langue && v.langue !== langueActuelle()) {
    if (session.tele) choisirLangue(v.langue).then(rendre);
    else if (!E.langueVue && v.moi > 0) { E.langueVue = true; E.feuille ??= 'langue'; }
  }
  const table = [...new Set(v.joueurs.map(j => j.l).filter(l => LANGUES[l]))];
  if (table.length > 1) Promise.all(table.filter(l => !connues.has(l)).map(l => (connues.add(l), charger(l).catch(() => connues.delete(l))))).then(l => l.length && rendre()); // pour traduire les mots des autres
  setTimeout(direLangue, 0);
  // L'hôte reçoit les objets du moteur, qui continuent de changer : on en garde une copie, comme les autres.
  if (session.hote) v = JSON.parse(JSON.stringify(v));
  const son = sonsDe(E.vue, v, hautParleur(v), !v.tele);
  const av = E.vue;
  E.vue = v; E.ecran = 'salon'; session.attente = false;
  if (session.tele) montrerReactions(v, net.maintenant(), jeton, esc);
  if (v.hote && v.soiree) mem.ecrire('soiree', { sans: v.soiree.sans, nb: v.soiree.nb, court: v.soiree.court, v: 2 }); // gardé pour la prochaine fois
  if (v.hote) { const r = { v: v.voix, peu: v.voixPeu, debit: v.debit }; if (JSON.stringify(r) !== JSON.stringify(voixGardee())) mem.ecrire('voix', r); }
  if (av && (v.debit || 0) !== (av.debit || 0)) setTimeout(() => { if (aVoix(E.vue) && E.vue.voix !== false && !muet) lireTexte(tr`Voilà, je parle à cette vitesse.`, langueActuelle(), sonner, DEBITS[E.vue.debit || 0]); }, 100);
  if (v.voix === false) taire();
  if (!session.tele) { const p = noter(mem.lire('palmares'), v, net.maintenant()); if (p) mem.ecrire('palmares', p); }
  const J = JEUX[v.jeu];
  const cle = v.phase === 'jeu' ? `${v.manche}-${J.cle(v.g)}` : `${v.phase}${v.soiree?.en ? `-${v.soiree.k}-${v.jeu}-${v.soiree.fini}` : v.phase === 'salon' && !v.hote ? `-${v.soiree ? 'soiree' : v.jeu}` : v.fin?.bilan ? '-bilan' : ''}`;
  let attente = 0;
  if (cle !== E.cle) {
    E.cle = cle; E.L = {};
    if (E.feuille === 'creature' && v.phase === 'jeu') E.feuille = null; // on ne change plus de créature en pleine partie
    attente = devoiler(av, v, hautParleur(v) && v.bruits !== false);
    taire();
    if (v.phase !== 'salon') plusTard(attente + 450, lireEcran);
    if (v.phase === 'jeu' && v.p >= 0 && J.monTour(v.g, v.p)) { navigator.vibrate?.([90, 60, 90]); const r = consigne(v, true); if (r?.genre === 'toi' && r.seul && v.bruits !== false) plusTard(250, () => bruit('tour')); }
    scrollTo(0, 0);
    // Réflexe : tous les téléphones affichent l'épreuve au même instant.
    if (v.g?.depart) { const s = session, k = cle; setTimeout(() => { if (session === s && E.cle === k) rendre(); }, Math.max(0, v.g.depart - net.maintenant()) + 5); }
  }
  if (son) plusTard(attente, () => bruit(son));
  rendre();
}
// Exécute f plus tard, sauf si l'écran a changé entre-temps.
function plusTard(ms, f) { if (!ms) return f(); const s = session, k = E.cle; setTimeout(() => { if (session === s && E.cle === k) f(); }, ms); }
// Les résultats arrivent ligne par ligne. Rend la durée du suspense, en millisecondes.
const sobre = matchMedia('(prefers-reduced-motion:reduce)');
function devoiler(av, v, haut) {
  E.suspens = 0; E.delta = null;
  if (av?.phase !== 'jeu' || av.jeu !== v.jeu || av.manche !== v.manche) return 0;
  const propre = v.phase === 'jeu' && JEUX[v.jeu].ambiance; // certains jeux ne marquent pas de points à chaque manche
  if (propre) E.delta = propre(v.g);
  else if (v.phase === 'jeu' && v.g.phase === 'verdict' && v.g.pts && av.g.pts) E.delta = v.g.pts.map((x, i) => x - (av.g.pts[i] || 0));
  const n = sobre.matches ? 0 : v.phase === 'fin' ? (v.fin.perdu || v.joueurs.length < 2 ? 0 : Math.min(3, v.joueurs.length)) : JEUX[v.jeu].etapes?.(v.g) || 0;
  if (!n) return 0;
  const duree = (n - 1) * pas(n) + 850;
  E.suspens = Date.now() + duree;
  if (haut) for (let k = 0; k < n - 1; k++) plusTard(k * pas(n) + 400, () => bruit('coup'));
  plusTard(duree + 20, rendre);
  return duree;
}
const suspense = () => Date.now() < E.suspens;
const humeur = i => (E.vue?.phase === 'jeu' && E.delta && E.delta[i] != null && !suspense() ? (E.delta[i] > 0 ? 'content' : 'triste') : '');
let verrou = null;
async function veiller() { try { verrou = await navigator.wakeLock?.request('screen'); } catch { /* refusé ou indisponible */ } }
// L'écran doit rester allumé : si le téléphone a lâché le verrou, on le redemande au premier toucher.
addEventListener('click', () => { if (session && (!verrou || verrou.released)) veiller(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') chercherMaj();
  if (document.visibilityState !== 'visible' || !session) return;
  veiller();
  if (!session.hote && !session.tele) session.envoyer({ t: 'coucou' }).catch(() => {});
  secours(true);
});
addEventListener('online', () => secours(true));

const verifierNom = () => {
  if (E.nom.trim()) return true;
  E.erreur = tr`Écris d'abord ton prénom.`;
  rendre(); document.getElementById('nom')?.focus();
  return false;
};
// Entrée dans le prénom : on reprend ce qui attendait ce prénom, sinon on passe à l'étape suivante.
function validerNom() {
  if (!verifierNom()) return;
  const champ = document.getElementById('code'), code = champ?.value || E.code;
  if (E.voulu) return creer(E.voulu);
  if (code.length === 4) { E.code = code; return rejoindre(code); }
  if (E.erreur) { E.erreur = ''; rendre(); }
  if (E.invite) return document.getElementById('code')?.focus();
  document.activeElement?.blur(); // referme le clavier
  if (surTele) document.querySelector('.cartes .carte')?.focus();
}
async function occuper(f) {
  if (E.occupe) return;
  E.occupe = true; E.erreur = ''; rendre();
  try { await f(); } catch (e) { console.error(e); if (session) { session.stop(); session = null; } E.ecran = 'accueil'; E.erreur = tr`Connexion impossible. Vérifie ton réseau et réessaie.`; }
  E.occupe = false; rendre();
  viserTele();
}
// À la télécommande, il faut toujours un bouton sélectionné.
function viserTele() { if (surTele && document.activeElement === document.body) document.querySelector('.p-suivant, .mode-tele, .t-barre .mini')?.focus(); }

/* ---------- Affichage ---------- */
const attr = o => esc(JSON.stringify(o));
const initiale = n => esc([...n][0]?.toUpperCase() || '?');
const jeton = (j, cl = '', h = '') => `<i class="jeton ${cl} ${h} ${j.la ? '' : 'absent'}" style="--c:${j.c}" data-i="${initiale(j.nom)}">${visage(j.c, h)}</i>`;
const lettres = code => `<span class="lettres-code" aria-label="${esc(code)}">${[...code].map(l => `<i>${esc(l)}</i>`).join('')}</span>`;
const bande = l => `<div class="bande" aria-hidden="true">${l.map(i => `<i class="jeton" style="--c:${COULEURS[i]}">${visage(COULEURS[i])}</i>`).join('')}</div>`;
const confettis = () => `<div class="confettis" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${COULEURS[i % 11]};animation-delay:${(i * 13) % 17 / 10}s;animation-duration:${2.6 + (i * 7) % 9 / 5}s"></i>`).join('')}</div>`;
// Les trois premiers sur leurs marches ; à égalité, même hauteur.
function podium(v, rang, total) {
  const trois = rang.slice(0, 3), place = i => 1 + rang.filter(k => total(k) > total(i)).length;
  return `<ol class="marches rideau">${[trois[1], trois[0], trois[2]].filter(i => i !== undefined).map(i => `<li class="m${place(i)}" ${apres(trois.length - 1 - trois.indexOf(i), trois.length)}>${jeton(v.joueurs[i], 'geant', place(i) === 1 && !v.fin.perdu ? 'content' : '')}<span>${esc(v.joueurs[i].nom)}</span><div><b>${place(i)}</b><small>${pluriel(total(i), 'point')}</small></div></li>`).join('')}</ol>`;
}
const restant = fin => Math.max(0, fin - net.maintenant());
const temps = ms => { const s = Math.ceil(ms / 1000); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s); };

function outilsJeu(v) {
  const J = v.places.map(i => v.joueurs[i] || { nom: tr`Parti`, c: '#777', la: false });
  const envoi = a => `data-a="jeu" data-v="${attr(a)}"`;
  const attente = t => `<p class="attente">${esc(t)}</p>`;
  const bouton = (t, a, cl = '') => `<button class="btn ${cl}" ${envoi(a)}>${esc(t)}</button>`;
  return {
    curseur: (a, bouts, val, plus) => `<form data-form="jeu" data-v="${attr({ a, ...plus })}" data-cle="${esc(E.cle)}"><div class="bouts"><b>${esc(bouts[0])}</b><b>${esc(bouts[1])}</b></div><input type="range" name="t" min="0" max="100" value="${val ?? 50}" aria-label="${esc(tr`De ${bouts[0]} à ${bouts[1]}`)}"><button class="btn">${val === null ? tr`Placer ici` : tr`Changer`}</button></form>`,
    bac: (cats, moi, m, fini) => `<form class="bac" data-form="bac" data-v="${m}" data-cle="${esc(E.cle)}">${cats.map((t, i) => `<label>${esc(t)}<input name="c${i}" value="${esc(moi[i])}" maxlength="26" autocomplete="off" enterkeyhint="next"></label>`).join('')}<button class="btn">${fini ? tr`Corriger mes mots` : tr`Terminé`}</button>${E.L.vide ? `<p class="erreur" role="alert">${tr`Remplis les cinq cases pour finir.`}</p>` : ''}</form>`,
    questionnaire: (page, par) => questionnaire(v, page, par),
    now: net.maintenant(), p: v.p, J, hote: v.hote, tele: v.force ? v.force === 'tel' : avecTele(v) && !session?.tele, L: E.L, envoi, attente, bouton,
    nom: i => esc(J[i].nom),
    suspense: suspense(),
    pastille: (i, cl, h) => jeton(J[i], cl, h ?? humeur(i)),
    suite: t => (v.hote ? bouton(t, { a: 'suite' }) : attente(tr`L'hôte lance la suite`)),
    chrono: compteur,
    formulaire: (a, texte, bt, max, plus = {}, mode = 'text') => `<form data-form="jeu" data-v="${attr({ a, ...plus })}" data-cle="${esc(E.cle)}"><input name="t" maxlength="${max}" inputmode="${mode}" placeholder="${esc(texte)}" aria-label="${esc(texte)}" autocomplete="off" required><button class="btn">${esc(bt)}</button></form>`,
  };
}

// Le Quiz de la Bande : la page où l'on écrit sa question. Celles qu'on garde restent sur ce téléphone.
const IDEES = ['Qui a raté son permis trois fois ?', 'Où sommes-nous partis tous ensemble ?', 'Qui cuisine le plus mal ?', 'Qui a peur des araignées ?', 'Où s\'est-on rencontrés ?', 'Qui arrive toujours en retard ?'];
const gardees = () => { const l = mem.lire('questions'); return Array.isArray(l) ? l.filter(x => x?.q && Array.isArray(x.r)) : []; };
const garderQuestions = l => mem.ecrire('questions', l.length ? l.slice(0, 40) : null);
const ecrite = f => { const c = [...f.querySelectorAll('input[name^=r]')].map(i => i.value); return { q: f.elements.q.value, r: c }; };
function questionnaire(v, { k, q, r }, par) {
  const champ = (i, t) => `<label>${t}<input name="r${i}" value="${esc(r[i] || '')}" maxlength="${LONG_R}" autocomplete="off" enterkeyhint="${i < 3 ? 'next' : 'done'}"></label>`;
  const l = v.force ? [] : gardees().map((z, i) => ({ ...z, i })).filter(z => !v.g.mes?.some(m => m.q === z.q));
  const err = { manque: tr`Écris la question et sa bonne réponse.`, faux: tr`Il faut au moins deux fausses réponses.`, double: tr`Deux réponses sont identiques.` }[E.L.refus];
  return `<form class="bac question" data-form="question" data-v="${k}" data-cle="q-${k}-${esc(q)}">
    <label class="large">${par > 1 ? tr`Ta question ${k + 1} sur ${par}` : tr`Ta question`}<input name="q" value="${esc(q)}" maxlength="${LONG_Q}" autocomplete="off" enterkeyhint="next" placeholder="${tr(IDEES[(Math.max(0, v.p) * 2 + k) % IDEES.length])}"></label>
    ${champ(0, tr`La bonne réponse`)}${champ(1, tr`Une fausse`)}${champ(2, tr`Une autre fausse`)}${champ(3, tr`Une de plus, si tu veux`)}
    <button type="button" class="lien" data-a="prenoms">${tr`Compléter avec des prénoms du groupe`}</button>
    <label class="garder"><input type="checkbox" name="garder" checked>${tr`La garder sur ce téléphone pour une autre soirée`}</label>
    <button class="btn">${tr`Envoyer ma question`}</button>${err ? `<p class="erreur" role="alert">${err}</p>` : ''}</form>
    ${l.length ? `<section class="gardees"><h3>${tr`Mes questions gardées`}</h3>${l.map(({ q, i }) => `<div class="fiche"><button data-a="reutiliser" data-v="${i}">${esc(q)}</button><button class="mini" data-a="oublier" data-v="${i}" aria-label="${tr`Effacer ${esc(q)}`}">×</button></div>`).join('')}<button class="lien" data-a="oublier" data-v="tout">${E.L.sur ? tr`Toucher encore pour tout effacer` : tr`Tout effacer`}</button></section>` : ''}`;
}

// L'APK demande au site le numéro de la dernière version.
let verifieLe = 0;
async function chercherMaj() {
  if (!natif() || Date.now() - verifieLe < 3600e3) return;
  verifieLe = Date.now();
  try {
    const { v } = await (await fetch(`${SITE}version.json?t=${Date.now()}`, { cache: 'no-store' })).json();
    if (Number.isInteger(v) && v > VERSION) { E.nouvelle = v; if (E.ecran === 'accueil') rendre(); }
  } catch { verifieLe = 0; /* hors ligne : on redemandera */ }
}
// Le téléchargement et l'installation se font dans l'appli ; E.maj suit les étapes.
const plugMaj = () => window.Capacitor?.Plugins?.MiseAJour;
function installerMaj() {
  if (E.maj?.etape === 'charge') return;
  const p = plugMaj(), suivre = x => { E.maj = x; if (E.ecran === 'accueil') rendre(); };
  if (!installerMaj.ecoute) { installerMaj.ecoute = true; p.addListener('etape', suivre); }
  suivre({ etape: 'charge', n: 0 });
  p.installer().catch(() => suivre({ etape: 'echec' }));
}
const etatMaj = () => ({ charge: tr`Téléchargement : ${E.maj?.n || 0} %`, installe: tr`Accepte si Android te le demande. L'appli se ferme à la fin : rouvre-la.`, annule: tr`Installation annulée. Touche pour recommencer.`, echec: tr`La mise à jour n'a pas marché. Touche pour réessayer.` })[E.maj?.etape] || tr`Mettre à jour maintenant`;
const majDispo = () => (!E.nouvelle ? '' : !plugMaj() ? `<a class="maj" href="${APK}" target="_blank" rel="noopener"><b>${tr`La version ${`1.${E.nouvelle}`} est disponible.`}</b><span>${tr`Télécharger, puis ouvrir le fichier`}</span></a>`
  : `<button class="maj" data-a="maj" style="--n:${E.maj?.etape === 'charge' ? E.maj.n : E.maj?.etape === 'installe' ? 100 : 0}%"><b>${tr`La version ${`1.${E.nouvelle}`} est disponible.`}</b><span aria-live="polite">${etatMaj()}</span></button>`);
const mesNoms = () => trier(mem.lire('noms'));
function garderNoms(noms) {
  noms = trier(noms);
  mem.ecrire('noms', Object.keys(noms).length ? noms : null);
  E.feuille = null;
  if (session?.hote) envoyer({ t: 'noms', noms });
  rendre();
}
function accueil() {
  const blocTele = `<button class="mode-tele ${surTele ? '' : 'mode-ligne'}" data-a="tele" ${E.occupe ? 'disabled' : ''}><svg viewBox="0 0 48 40" aria-hidden="true"><path d="M5 5h38v24H5zM16 36h16" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg><span><b>${tr`Mode télé`}</b><em>${tr`Le jeu s'affiche ici, on répond sur les téléphones.`}</em></span></button>`;
  const n = E.combien;
  return `<main class="accueil ${E.invite ? 'seul' : ''}">
    <div class="a-gauche">
    <header class="marque"><img src="icone.png" alt="" width="76" height="76"><div><h1>${tr`Échappatoire`}</h1><p>${tr`Les jeux de la soirée`}</p></div>${surTele ? '' : boutonLangue()}</header>
    ${surTele ? tuilesLangue() : ''}
    ${majDispo()}${surTele ? blocTele : ''}
    <section class="rejoindre">${bande([1, 6, 4, 0, 3])}
      <form class="prenom" data-form="prenom"><label for="nom">${tr`Ton prénom`}</label>
      <input id="nom" data-champ="nom" enterkeyhint="go" value="${esc(E.nom)}" maxlength="14" autocomplete="off" placeholder="${tr`Prénom ou surnom`}"></form>
      <form data-form="rejoindre"><label for="code">${E.invite ? tr`Code de la partie` : tr`Rejoindre une partie`}</label><div class="ligne"><input id="code" name="code" value="${esc(E.code)}" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${tr`CODE`}"><button class="btn" ${E.occupe ? 'disabled' : ''}>${tr`Rejoindre`}</button></div></form>
      ${E.erreur ? `<p class="erreur" role="alert">${esc(E.erreur)}</p>` : ''}
    </section>
    ${vide(propre(mem.lire('palmares'))) ? '' : `<button class="btn second palmares" data-a="feuille" data-v="records">${COUPE}${tr`Mon palmarès`}</button>`}
    ${E.invite ? `<button class="btn second" data-a="autre">${tr`Lancer une autre partie`}</button>` : surTele ? '' : blocTele}
    </div>${E.invite ? '' : `<div class="a-droite">
    <div class="a-titre"><h2 class="titre">${tr`Lance une partie`}</h2><div class="combien" role="group" aria-label="${tr`Nombre de joueurs`}"><button class="mini" data-a="combien" data-v="-1" aria-label="${tr`Un joueur de moins`}" ${n ? '' : 'disabled'}>−</button><span aria-live="polite">${n ? pluriel(n, 'joueur') : tr`Combien êtes-vous ?`}</span><button class="mini" data-a="combien" data-v="1" aria-label="${tr`Un joueur de plus`}" ${n < MAX ? '' : 'disabled'}>+</button></div><div class="a-boutons"><button class="mini" data-a="intro" data-v="0">${tr`Voir les buts`}</button>${surTele ? '' : `<button class="mini" data-a="feuille" data-v="noms">${tr`Renommer`}</button>`}</div></div>
    <div class="cartes"><button class="carte j-soiree" data-a="creer" data-v="soiree" ${E.occupe ? 'disabled' : ''}>${DESSIN_SOIREE}<b>${tr`Mode soirée`}</b><em>${tr`Plusieurs jeux à la suite`}</em><small>${tr('2 à 12 joueurs')}</small></button>${ranger(n).map(([k, j]) => `<button class="carte j-${k} ${n && !assez(k, n) ? 'pale' : ''}" data-a="feuille" data-v="jeu-${k}" ${E.occupe ? 'disabled' : ''}>${DESSINS[k]}<b>${nomJeu(k, mesNoms())}</b><em>${esc(tr(ACCROCHES[k]))}</em><small>${esc(tr(j.joueurs))}</small></button>`).join('')}</div></div>`}
  </main>`;
}
// Les jeux qui conviennent à n joueurs d'abord, puis les autres. n = 0 : tous, dans l'ordre habituel.
const ranger = n => { const l = Object.entries(JEUX); return n ? [...l.filter(([k]) => assez(k, n)), ...l.filter(([k]) => !assez(k, n))] : l; };
const pourquoi = (k, n) => (assez(k, n) ? '' : n < JEUX[k].min ? tr`dès ${JEUX[k].min}` : tr`${JEUX[k].max} max`);
const MAISON = '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15L16 5l12 10M8 13v14h16V13"/><path d="M13.500 27v-8h5v8"/></svg>';
const maison = () => `<button class="mini maison" data-a="feuille" data-v="quitter" aria-label="${tr`Revenir à l'accueil`}">${MAISON}</button>`;
const barre = (gauche, v) => `<header class="barre">${maison()}${hautParleur(v) && (surTele || v.phase === 'salon') ? boutonSon() : ''}${v.phase === 'jeu' ? '' : boutonVoix(v)}<span>${gauche}</span>${reagit(v) ? `<button class="mini maison reagir" data-a="reagir" aria-expanded="${!!E.reagir}" aria-label="${tr`Réagir sur la télé`}">${REACTIONS[0][0]}</button>` : ''}<button class="mini" data-a="feuille" data-v="menu">${tr`Salon ${esc(v.code)}`}</button></header>${reagit(v) && E.reagir ? `<div class="reactions" role="group" aria-label="${tr`Réagir sur la télé`}">${REACTIONS.map(([e, n], k) => `<button data-a="reac" data-v="${k}" aria-label="${esc(dire(n))}">${e}</button>`).join('')}</div>` : ''}`;
// Avec une télé, chacun peut réagir depuis son téléphone pendant la partie.
const reagit = v => !!v.tele && !v.force && v.moi >= 0 && v.phase !== 'salon' && !session?.tele;
let reagiLe = 0;
function reagir(b, k) {
  if (Date.now() - reagiLe < REPOS + 50) return;
  reagiLe = Date.now(); navigator.vibrate?.(15);
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) b.animate?.([{ transform: 'none' }, { transform: 'translateY(-.5rem) scale(1.35)' }, { transform: 'none' }], 350);
  if (session.hote) envoyer({ t: 'reac', k }); else session.envoyer({ t: 'reac', k }).catch(() => {}); // une réaction perdue n'est pas grave
}

// Pendant que l'hôte parcourt les jeux, les invités voient en direct celui qu'il a sous les yeux, avec toutes ses infos.
function vitrine(v) {
  const J = JEUX[v.jeu], titre = `<p class="v-qui">${jeton(v.joueurs[0])}<span>${tr`${esc(v.joueurs[0].nom)} regarde ce jeu`}</span></p>`;
  if (v.soiree) return choixSoiree(v);
  const non = pourquoi(v.jeu, v.joueurs.length);
  return `<section class="vitrine j-${v.jeu}" data-cle="vitrine-${v.jeu}" aria-live="polite">${titre}
    <div class="p-dessin">${DESSINS[v.jeu]}</div><h1>${nomJeu(v.jeu, v.noms)}</h1><p class="p-infos"><span class="${non ? 'manque' : ''}">${esc(tr(J.joueurs))}</span><span>${esc(tr(J.genre))}</span></p>
    <p class="p-but"><b>${tr`Le but`}</b>${esc(tr(BUTS[v.jeu]))}</p>${apercu(v.jeu)}<div class="regles"><ol>${J.regles.map(r => `<li>${esc(tr(r))}</li>`).join('')}</ol>
    ${Object.entries(J.reglages).map(([k, r]) => `<div class="reglage"><span>${esc(tr(r.nom))}</span><b>${esc(tr(choisi(r, v.reglages[k])))}</b></div>`).join('')}</div></section>`;
}
const choisi = (r, x) => (r.choix.find(c => c[0] === x) || r.choix.find(c => c[0] === r.defaut))[1];
// Les jeux qui marchent même si on ne se comprend pas : tout ce qui compte est traduit sur chaque téléphone.
const PARTOUT = new Set(['quiz', 'avant', 'baratin', 'gribouille', 'nous', 'nez', 'idee', 'reflexe', 'lettre', 'president', 'des', 'verres', 'echecs']);
const GLOBE = `<i class="globe"><svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.600"><circle cx="16" cy="16" r="12"/><path d="M4 16h24M16 4c-7 7-7 17 0 24M16 4c7 7 7 17 0 24"/></svg></i>`;
const polyglotte = v => (!melange(v) ? '' : `<p class="aide polyglotte">${GLOBE}<span><b>${v.soiree ? tr`Plusieurs langues à table` : PARTOUT.has(v.jeu) ? tr`Jouable sans langue commune` : tr`Plusieurs langues à table`}</b> ${!v.soiree && !PARTOUT.has(v.jeu) ? tr`Ce jeu demande de se parler ou de s'écrire : il vaut mieux une langue commune.` : tr`Chacun joue dans la sienne. Les jeux marqués d'un globe marchent sans langue commune.`}</span></p>`);
function salon(v) {
  const J = JEUX[v.jeu], n = v.joueurs.length, s = v.soiree, manque = (s ? 2 : minimum(v.jeu, v.reglages)) - n;
  const code = `<section class="code"><small>${tr`Code de la partie`}</small>${lettres(v.code)}<button class="btn" data-a="feuille" data-v="inviter">${tr`Inviter`}</button>${v.tele ? `<small class="avec-tele">${tr`Télé connectée`}</small>` : ''}</section>`;
  return `${barre(tr`Salon`, v)}<main class="salon">
    ${v.hote ? code : vitrine(v)}
    <ul class="joueurs">${v.joueurs.map((j, i) => `<li>${jeton(j, 'xl')}${melange(v) && j.l ? `<i class="parle" title="${LANGUES[j.l]}">${rond(j.l)}</i>` : ''}<span>${esc(j.nom)}</span><small>${i === 0 ? tr`hôte` : i === v.moi ? tr`toi` : ''}${j.score ? ` ${j.score} pt` : ''}</small>${v.hote && i ? `<button class="croix" data-a="env" data-v="${attr({ t: 'exclure', i })}" aria-label="${tr`Retirer ${esc(j.nom)}`}">×</button>` : ''}</li>`).join('')}</ul>
    ${aNu(v) ? `<div class="aide nu"><p>${explique(v)}</p><button class="btn second" data-a="en-tele">${tr`Passer en mode télé`}</button></div>` : ''}${v.hote && v.parties > 1 ? `<button class="mini changer" data-a="env" data-v="${attr({ t: 'bilan' })}">${tr`Voir le bilan`}</button>` : ''}${v.moi >= 0 ? `<button class="mini changer" data-a="feuille" data-v="creature"><i class="jeton" style="--c:${v.joueurs[v.moi].c}">${visage(v.joueurs[v.moi].c)}</i>${tr`Changer de créature`}</button><button class="mini changer drapeau" data-a="feuille" data-v="langue">${rond(langueActuelle())}${tr`Changer de langue`}</button>` : ''}${polyglotte(v)}
    ${v.hote ? `<div class="onglets"><button class="j-soiree ${s ? 'pris' : ''}" data-a="env" data-v="${attr({ t: 'soiree', on: true })}" aria-pressed="${!!s}">${DESSIN_SOIREE}<span>${tr`Mode soirée`}</span></button>${ranger(n).map(([k]) => { const pris = !s && k === v.jeu, non = pourquoi(k, n); return `<button class="j-${k} ${pris ? 'pris' : ''} ${non && !pris ? 'pale' : ''}" data-a="env" data-v="${attr({ t: 'choisir', jeu: k })}" aria-pressed="${pris}">${DESSINS[k]}<span>${nomJeu(k, v.noms)}</span>${non ? `<small>${non}</small>` : ''}${melange(v) && PARTOUT.has(k) ? GLOBE : ''}</button>`; }).join('')}</div><button class="mini renommer" data-a="feuille" data-v="noms">${tr`Renommer les jeux`}</button>` : ''}
    ${!v.hote ? code : s ? choixSoiree(v) : `<section class="regles j-${v.jeu}"><h2>${nomJeu(v.jeu, v.noms)}</h2><p class="accroche">${esc(tr(ACCROCHES[v.jeu]))}</p>${apercu(v.jeu)}${avecTele(v) ? '' : `<ol>${J.regles.map(r => `<li>${esc(tr(r))}</li>`).join('')}</ol>`}
    ${Object.entries(J.reglages).map(([k, r]) => `<div class="reglage"><span>${esc(tr(r.nom))}</span>${v.hote ? `<div>${r.choix.map(([x, t]) => `<button class="${v.reglages[k] === x ? 'pris' : ''}" aria-pressed="${v.reglages[k] === x}" data-a="env" data-v="${attr({ t: 'regler', k, v: x })}">${esc(tr(t))}</button>`).join('')}</div>` : `<b>${esc(tr(choisi(r, v.reglages[k])))}</b>`}</div>`).join('')}</section>`}${v.hote ? choixMusique(v) : ''}
  </main><footer class="pied">${v.hote ? `<button class="btn" data-a="env" data-v="${attr({ t: 'lancer' })}" ${manque > 0 || (s && !s.total) ? 'disabled' : ''}>${s && manque <= 0 ? s.total ? tr`Lancer la soirée (${jeux(s.total)})` : tr`Choisis au moins un jeu` : manque > 0 ? tr`Encore ${pluriel(manque, 'joueur')}${!s && J.minimum ? tr`, ou l'ordi` : ''}` : tr`Lancer la partie`}</button>` : `<p class="attente">${tr`L'hôte choisit le jeu et lance la partie`}</p>`}</footer>`;
}
// Les types de jeux de la soirée : on écarte un type entier, ou un seul jeu.
function choixSoiree(v) {
  const s = v.soiree, n = v.joueurs.length, dit = (m, t, pris, cl = '') => `<button class="${pris ? 'pris' : ''} ${cl}" aria-pressed="${pris}" data-a="env" data-v="${attr({ t: 'soiree', ...m })}">${t}</button>`;
  const nombre = x => (x ? String(x) : tr`Tous`), rythme = x => (x ? tr`Courtes` : tr`Normales`);
  const types = TYPES.map(([nom, l]) => {
    const dedans = l.filter(k => !s.sans.includes(k));
    if (!v.hote) return dedans.length ? `<div class="type"><h3>${esc(tr(nom))}</h3><p>${dedans.map(k => nomJeu(k, v.noms)).join(', ')}</p></div>` : '';
    const tout = dedans.length ? [...s.sans, ...l] : s.sans.filter(k => !l.includes(k));
    return `<div class="type"><button class="bascule ${dedans.length ? 'pris' : ''}" role="switch" aria-checked="${dedans.length > 0}" data-a="env" data-v="${attr({ t: 'soiree', sans: tout })}"><b>${esc(tr(nom))}</b><i></i></button>
      <div class="puces">${l.map(k => { const pris = !s.sans.includes(k), non = pourquoi(k, Math.max(2, n)); return dit({ sans: pris ? [...s.sans, k] : s.sans.filter(x => x !== k) }, `${nomJeu(k, v.noms)}${non ? ` <small>${non}</small>` : ''}`, pris, `j-${k} ${non ? 'pale' : ''}`); }).join('')}</div></div>`;
  }).join('');
  return `<section class="regles soiree j-soiree"><h2>${tr`Mode soirée`}</h2><p class="accroche">${tr`Les jeux s'enchaînent tout seuls, avec un classement à la fin.`}</p>
    <p>${tr`À chaque jeu : 5 points au premier, puis 3, 2 et 1. Les points repartent de zéro au début.`}</p>
    <div class="reglage"><span>${tr`Nombre de jeux`}</span>${v.hote ? `<div>${NOMBRES.map(x => dit({ nb: x }, nombre(x), s.nb === x)).join('')}</div>` : `<b>${nombre(s.nb)}</b>`}</div>
    <div class="reglage"><span>${tr`Parties`}</span>${v.hote ? `<div>${[true, false].map(x => dit({ court: x }, rythme(x), s.court === x)).join('')}</div>` : `<b>${rythme(s.court)}</b>`}</div>
    ${v.hote ? `<h3>${tr`Quels jeux ?`}</h3><p class="doux">${tr`Touche un type ou un jeu pour l'écarter.`}</p>` : ''}${types}</section>`;
}
const jeux = n => (n > 1 ? tr`${n} jeux` : tr`${n} jeu`);
const compteur = (finA, total) => `<div class="chrono" data-fin="${finA}" data-total="${total}"><b>${temps(restant(finA))}</b><span><i style="width:${Math.min(100, restant(finA) / total / 10)}%"></i></span></div>`;
const boutonPause = s => `<button class="btn second" data-a="env" data-v="${attr({ t: 'pause' })}">${s.finA ? tr`Pause` : tr`Reprendre`}</button>`;
// Entre deux jeux : le but et les règles du suivant, qui part tout seul.
function annonce(v) {
  const s = v.soiree, J = JEUX[v.jeu];
  return `${barre(tr`Jeu ${s.k} sur ${s.total}`, v)}<main class="annonce-jeu">${s.finA ? compteur(s.finA, 25) : `<p class="attente">${tr`La soirée est en pause`}</p>`}
    <div class="p-dessin">${DESSINS[v.jeu]}</div><h1>${nomJeu(v.jeu, v.noms)}</h1><p class="accroche">${esc(tr(BUTS[v.jeu]))}</p>${avecTele(v) ? '' : `<section class="regles"><ol>${J.regles.map(r => `<li>${esc(tr(r))}</li>`).join('')}</ol></section>`}</main>
    <footer class="pied">${v.hote ? `<button class="btn" data-a="env" data-v="${attr({ t: 'suivant' })}">${tr`C'est parti`}</button><div class="a-deux">${boutonPause(s)}<button class="btn second" data-a="env" data-v="${attr({ t: 'sauter' })}">${tr`Un autre jeu`}</button></div>` : `<p class="attente">${s.finA ? tr`Le jeu va commencer` : tr`L'hôte lance la suite`}</p>`}</footer>`;
}
// Le même bandeau partout : à qui de jouer, et où regarder.
const consigne = (v, tele) => guide(v.jeu, v.g, v.p, { n: v.places.length, h: v.places.indexOf(0), tele, nom: i => esc(v.joueurs[v.places[i]]?.nom ?? tr`Parti`) });
const visageGuide = (v, r) => { const j = r?.qui >= 0 && (r.genre === 'autre' || r.genre === 'un') && v.joueurs[v.places[r.qui]]; return j ? jeton(j, 'xl') : ''; };
function partie(v) {
  const J = JEUX[v.jeu], x = outilsJeu(v), r = J.ecran(v.g, x), cache = x.suspense;
  if (cache) { r.pied = ''; if (x.tele) r.c = ''; }
  const qui = v.p < 0 ? null : consigne(v, x.tele);
  // Avec la télé, l'écran du téléphone est souvent presque vide : ta créature prend la place.
  const calme = x.tele && v.p >= 0 && !/class="(tuile|r-|bac|pret|e-plateau|toile|pile|reponses|grille|clavier|dalles|papier|colonnes|frise|mot|echelle|secret|mines|colonnes|fiches|ouinon|main|q-choix|f-album|d-main)/.test(r.c + r.pied);
  return `${barre(esc(r.haut), v)}${bandeau(qui, visageGuide(v, qui))}<main class="partie ${calme ? 'calme' : ''} ${cache && !x.tele ? 'suspens' : ''}" data-cle="${esc(E.cle)}">${v.p < 0 ? `<p class="aide">${v.entre ? tr`La partie a déjà commencé. Tu entres à la manche suivante.` : tr`La partie a déjà commencé. Tu joueras à la prochaine.`}</p>` : ''}${r.c}${calme ? `<div class="moi">${jeton(v.joueurs[v.moi], 'geant', cache ? 'pense' : humeur(v.p))}<b>${esc(v.joueurs[v.moi].nom)}</b></div>` : ''}</main>
  <footer class="pied">${r.pied}${v.hote && r.passer ? `<button class="lien" data-a="jeu" data-v="${attr({ a: 'passer' })}">${tr`Quelqu'un bloque ? Passer`}</button>` : ''}${v.tele && !v.force ? `<button class="lien" data-a="ici">${!avecTele(v) ? tr`Jouer avec la télé` : tr`Tout afficher sur mon téléphone`}</button>` : ''}</footer>`;
}
const quand = t => (t ? new Date(t) : new Date()).toLocaleDateString(langueActuelle(), { day: 'numeric', month: 'long', year: 'numeric' });
function fin(v) {
  const rang = v.joueurs.map((_, i) => i).sort((a, b) => v.joueurs[b].score - v.joueurs[a].score), cache = suspense();
  const gain = i => v.fin.pts[v.places.indexOf(i)], s = v.soiree?.en ? v.soiree : null, b = v.fin.bilan;
  const suite = s && !s.fini ? `<div class="a-deux"><button class="btn" data-a="env" data-v="${attr({ t: 'suivant' })}">${s.dernier ? tr`Classement final` : tr`Jeu suivant`}</button>${boutonPause(s)}</div>`
    : `<button class="btn" data-a="env" data-v="${attr({ t: 'lancer' })}">${s ? tr`Refaire une soirée` : tr`Rejouer`}</button><button class="btn second" data-a="env" data-v="${attr({ t: 'salon' })}">${tr`Changer de jeu`}</button>${!b && v.parties > 1 ? `<button class="btn second" data-a="env" data-v="${attr({ t: 'bilan' })}">${tr`Voir le bilan`}</button>` : ''}`;
  return `${barre(b ? tr`Bilan de la soirée` : nomJeu(v.jeu, v.noms) + (s ? ` · ${tr`Jeu ${s.k} sur ${s.total}`}` : ''), v)}${v.fin.perdu || cache ? '' : confettis()}<main class="fin ${cache ? 'suspens' : ''}"><h1 class="${v.fin.perdu ? 'perdu' : ''}">${esc(dire(v.fin.titre))}</h1>${v.fin.texte ? `<p>${esc(dire(v.fin.texte))}</p>` : ''}
    ${b && surTele && rang.length > 8 ? '' : podium(v, rang, i => v.joueurs[i].score)}<h2 class="titre">${b ? quand() : tr`Classement de la soirée`}</h2><ol class="podium ${b ? 'bilan' : ''} ${cache ? 'cache' : ''}">${rang.map(i => { const j = v.joueurs[i]; return `<li class="${j.score && j.score === v.joueurs[rang[0]].score ? 'premier' : ''}">${jeton(j, 'xl')}<span>${esc(j.nom)}${b?.[i] ? `<em>${tr(b[i])}</em>` : ''}</span><small>${gain(i) ? '+' + gain(i) : ''}</small><b>${j.score}</b></li>`; }).join('')}</ol>${b && !surTele ? `<button class="btn second photo" data-a="photo">${APPAREIL}${tr`Photo souvenir`}</button>` : ''}</main>
  <footer class="pied">${s?.finA ? compteur(s.finA, 15) : ''}${v.hote ? suite : `<p class="attente">${s && !s.fini ? s.finA ? tr`La suite arrive` : tr`La soirée est en pause` : tr`L'hôte choisit la suite`}</p>`}</footer>`;
}
const APPAREIL = '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round"><path d="M4 10h6l2-4h8l2 4h6v16H4z"/><circle cx="16" cy="17.500" r="5"/></svg>';
const COUPE = '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"><path d="M9 5h14v8a7 7 0 0 1-14 0zM9 7H4q0 7 5.500 7M23 7h5q0 7-5.500 7M16 20v4M11 27h10"/></svg>';
// Une soirée devient une image : celle qui s'affiche, ou une ancienne du palmarès.
async function prendrePhoto(s) {
  const retour = E.feuille;
  E.photo = { retour }; E.feuille = 'photo'; rendre();
  try {
    const b = await photo({ titre: dire(s.titre), date: quand(s.t), marque: tr`Échappatoire, la soirée`, l: s.l.map(j => ({ ...j, titre: tr(j.titre) })) });
    if (E.feuille === 'photo') E.photo = { retour, b, src: URL.createObjectURL(b) };
  } catch (e) { console.error(e); if (E.photo) E.photo.rate = true; }
  rendre();
}
const feuillePhoto = () => { const { b, src, rate } = E.photo || {}; return `<div class="voile" data-a="fermer"><section class="feuille photo" data-cle="photo" role="dialog" aria-label="${tr`Photo souvenir`}"><h2>${tr`Photo souvenir`}</h2>${src ? `<img src="${src}" alt="${tr`Le bilan de la soirée en image`}">` : `<p class="attente">${rate ? tr`La photo n'a pas pu être faite.` : tr`La photo se développe`}</p>`}
  ${E.photo?.non ? `<p class="erreur" role="alert">${tr`L'envoi n'a pas marché. Réessaie.`}</p>` : ''}${b ? `<button class="btn" data-a="envoyer-photo">${envoyable(b) ? tr`Envoyer au groupe` : tr`Enregistrer l'image`}</button>` : ''}<button class="btn second" data-a="fermer">${tr`Revenir`}</button></section></div>`; };
// Ce que ce téléphone retient des soirées passées.
function feuilleRecords() {
  const p = propre(mem.lire('palmares')), t = titresGagnes(p), sec = `${(p.r / 1000).toFixed(2).replace('.', langueActuelle() === 'en' ? '.' : ',')} s`;
  return `<div class="voile" data-a="fermer"><section class="feuille records" data-cle="records" role="dialog" aria-label="${tr`Mon palmarès`}"><h2>${tr`Mon palmarès`}</h2>${vide(p) ? `<p>${tr`Rien à montrer pour l'instant : joue une partie !`}</p>` : `
    <dl>${[[p.j, tr`Parties jouées`], [p.g, tr`Parties gagnées`], [p.s.filter(enTete).length, tr`Soirées gagnées`], ...(p.r ? [[sec, tr`Meilleur réflexe`]] : [])].map(([n, m]) => `<div><dd>${n}</dd><dt>${m}</dt></div>`).join('')}</dl>
    ${t.length ? `<h3>${tr`Titres gagnés`}</h3><ul class="titres">${t.map(([m, n]) => `<li>${esc(tr(m))}${n > 1 ? ` <b>×${n}</b>` : ''}</li>`).join('')}</ul>` : ''}
    ${p.s.length ? `<h3>${tr`Soirées passées`}</h3><div class="fiches">${p.s.map((s, i) => `<div class="fiche">${s.l[s.moi] ? jeton({ ...s.l[s.moi], la: true }) : ''}<div><b>${quand(s.t)}</b><span>${esc(dire(s.titre))}</span></div>${surTele ? '' : `<button class="mini" data-a="photo" data-v="${i}" aria-label="${tr`Photo souvenir`}">${APPAREIL}</button>`}</div>`).join('')}</div>` : ''}
    <small>${tr`Gardé seulement sur ce téléphone.`}</small>`}
    <button class="btn second" data-a="fermer">${tr`Revenir`}</button>${vide(p) ? '' : `<button class="lien" data-a="oublier-tout">${E.sur ? tr`Toucher encore pour tout effacer` : tr`Effacer mon palmarès`}</button>`}</section></div>`;
}
// La musique sort de la télé si elle est là, sinon du téléphone de l'hôte.
const choixMusique = v => `<section class="musique"><h3>${tr`Musique`}</h3><div>${AMBIANCES.map(([k, t]) => `<button class="${v.musique === k ? 'pris' : ''}" aria-pressed="${v.musique === k}" data-a="musique" data-v="${k}">${esc(tr(t))}</button>`).join('')}</div><small>${v.tele ? tr`Elle sort de la télé.` : tr`Elle sort de ton téléphone.`}</small><h3>${tr`Bruitages`}</h3><div>${[[1, tr`Avec`], [0, tr`Sans`]].map(([k, t]) => `<button class="${v.bruits === !!k ? 'pris' : ''}" aria-pressed="${v.bruits === !!k}" data-a="env" data-v="${attr({ t: 'bruits', v: !!k })}">${t}</button>`).join('')}</div>${v.tele || surTele ? `<h3>${tr`Voix de la télé`}</h3><div>${[['tout', tr`Tout`], ['questions', tr`Questions seulement`], ['rien', tr`Rien`]].map(([k, t]) => { const pris = k === (v.voix === false ? 'rien' : v.voixPeu ? 'questions' : 'tout'); return `<button class="${pris ? 'pris' : ''}" aria-pressed="${pris}" data-a="env" data-v="${attr({ t: 'voix', v: k !== 'rien', ...(k !== 'rien' && { peu: k === 'questions' }) })}">${t}</button>`; }).join('')}</div>${v.voix === false ? '' : `<div role="group" aria-label="${tr`Vitesse de la voix`}">${[[-1, tr`Plus lente`], [0, tr`Normale`], [1, tr`Plus rapide`]].map(([k, t]) => `<button class="${(v.debit || 0) === k ? 'pris' : ''}" aria-pressed="${(v.debit || 0) === k}" data-a="env" data-v="${attr({ t: 'voix', debit: k })}">${t}</button>`).join('')}</div>`}<small>${v.voix === false ? tr`La télé ne parle pas.` : v.voixPeu ? tr`Elle lit les questions, sans les consignes ni les résultats.` : tr`Elle lit les questions et les résultats.`}</small>` : ''}</section>`;
const choixCreature = v => `<section class="creatures"><h3>${tr`Ta créature`}</h3><div>${COULEURS.map((c, i) => { const q = v.joueurs.findIndex(j => j.c === c), moi = q === v.moi; return `<button class="${moi ? 'pris' : ''}" ${q >= 0 && !moi ? 'disabled' : ''} aria-pressed="${moi}" aria-label="${tr(CREATURES[i])}${q >= 0 && !moi ? tr`, déjà prise par ${esc(v.joueurs[q].nom)}` : ''}" data-a="creature" data-v="${i}"><i class="jeton" style="--c:${c}">${visage(c)}</i></button>`; }).join('')}</div></section>`;
// L'appareil qui fait entendre les sons communs : la télé, sinon le téléphone de l'hôte.
const hautParleur = v => !!session?.tele || (v.hote && !v.tele);
function sonner() {
  const v = E.vue, ici = session && v && E.ecran !== 'accueil' && (session.tele ? net.maintenant() - v.t < 35000 : v.hote && !v.tele);
  musique(ici ? ambiance(v) : null, parle() ? .2 : v?.phase === 'jeu' ? .7 : .95); // plus douce pendant qu'on joue, et presque muette sous la voix
}
// La voix ne sort que de la télé, et ne lit que ce qui s'y affiche pour tous.
const aVoix = v => !!v && (session?.tele || surTele) && hautParleur(v) && possible();
const nomDit = v => v.noms?.[v.jeu] || tr(JEUX[v.jeu].nom);
let presente = '', entendu = [];
function lireEcran() {
  const v = E.vue;
  if (!aVoix(v) || v.voix === false || muet) return;
  let l = [];
  if (v.voixPeu && v.phase !== 'jeu') l = [];
  else if (v.phase === 'annonce') { presente = v.jeu; l = [nomDit(v), tr(BUTS[v.jeu])]; }
  else if (v.phase === 'fin') l = [dire(v.fin.titre), ...(v.fin.texte ? [dire(v.fin.texte)] : []), ...(v.fin.bilan || []).map((t, i) => (v.joueurs[i] ? `${v.joueurs[i].nom} : ${tr(t)}` : ''))].filter(Boolean);
  else if (v.phase === 'jeu') {
    try { l = phrases(v.jeu, v.g, JEUX[v.jeu].tele(v.g, outilsJeu(v)).c, v.voixPeu); } catch (e) { console.error(e); }
    const neuves = l.filter(t => !entendu.includes(t)); // la question ne se répète pas avec sa réponse
    entendu = l; l = neuves;
    if (presente !== v.jeu && !v.voixPeu) { presente = v.jeu; l.unshift(nomDit(v), tr(BUTS[v.jeu])); }
  }
  lireTexte(joindre(l), langueActuelle(), sonner, DEBITS[v.debit || 0]);
}
const boutonVoix = v => (!aVoix(v) ? '' : `<button class="mini maison" data-a="voix" aria-pressed="${v.voix !== false}" aria-label="${v.voix === false ? tr`Remettre la voix` : tr`Couper la voix`}"><svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h24v16H15l-6 5v-5H4z"/>${v.voix === false ? '<path d="M12 10l8 8M20 10l-8 8"/>' : '<path d="M10 12h12M10 17h8"/>'}</svg></button>`);
// Jouer directement sur la télé : dans ces jeux, toute la pièce verrait ce qui doit rester caché, ou il faut dessiner au doigt.
const SECRETS = new Set(['bande', 'intrus', 'ombres', 'loups', 'manches', 'baratin', 'gribouille', 'fil', 'curseur', 'mine', 'qui', 'president', 'des', 'verres']);
const aNu = v => surTele && !!session && !session.tele && v.joueurs.length > 1 && (v.soiree ? candidats({ ...v.soiree, faits: [], passes: [] }, v.joueurs.length).some(k => SECRETS.has(k)) : SECRETS.has(v.jeu));
const explique = v => (v.soiree ? tr`Dans plusieurs de ces jeux, chacun cache un mot, un rôle ou des cartes, ou dessine du doigt. Ici, tout le monde verrait les tiens.` : tr`Dans ce jeu, chacun cache un mot, un rôle ou des cartes, ou dessine du doigt. Ici, tout le monde verrait les tiens.`);
const feuilleSecrets = v => `<div class="voile" data-a="fermer"><section class="feuille quitter" data-cle="secrets" role="dialog" aria-label="${tr`Cette télé montrerait tes secrets`}"><h2>${tr`Cette télé montrerait tes secrets`}</h2><p>${explique(v)}</p><p>${tr`En mode télé, le jeu s'affiche ici et chacun répond sur son téléphone. Reviens avec le tien, code ${esc(v.code)}.`}</p>
  <button class="btn" data-a="en-tele">${tr`Passer en mode télé`}</button><button class="btn second" data-a="env" data-v="${attr({ t: 'lancer', sur: 1 })}">${tr`Jouer ici quand même`}</button></section></div>`;
setInterval(sonner, 1000);
// Couper ou remettre le son, sur l'appareil qui le fait entendre.
let muet = !!mem.lire('muet'); couper(muet);
const boutonSon = () => `<button class="mini maison" data-a="muet" aria-pressed="${muet}" aria-label="${muet ? tr`Remettre le son` : tr`Couper le son`}"><svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12v8h5l7 6V6l-7 6z" fill="currentColor"/>${muet ? '<path d="M22 12l7 8M29 12l-7 8"/>' : '<path d="M22 11q4 5 0 10M26 7q7 9 0 18"/>'}</svg></button>`;
// Les boutons s'entendent, sauf en jeu sur les téléphones des joueurs.
const bruitBouton = nom => { const v = E.vue; if (v ? hautParleur(v) && v.bruits !== false : true) bruit(nom); };
let touche = 0;
addEventListener('keydown', () => { touche = Date.now(); }, true);
addEventListener('focusin', () => { if (surTele && Date.now() - touche < 150) bruitBouton('bouge'); });
// Retour arrière ou bouton maison : on demande toujours avant de partir.
function feuilleQuitter(v) {
  const rester = t => `<button class="btn" data-a="fermer">${t}</button>`, feuille = (titre, texte, b) => `<div class="voile" data-a="fermer"><section class="feuille quitter" data-cle="quitter" role="dialog" aria-label="${titre}"><h2>${titre}</h2>${texte ? `<p>${texte}</p>` : ''}${b}</section></div>`;
  if (E.ecran === 'accueil') return feuille(tr`Quitter l'appli ?`, '', rester(tr`Rester`) + `<button class="btn second" data-a="sortir">${tr`Quitter l'appli`}</button>`);
  if (session?.tele) return feuille(tr`Quitter le mode télé ?`, tr`La partie continue sur les téléphones.`, rester(tr`Rester ici`) + `<button class="btn second" data-a="quitter">${tr`Revenir à l'accueil`}</button>`);
  const joue = v.phase !== 'salon', seul = v.joueurs.length < 2;
  if (!v.hote) return feuille(tr`Quitter la partie ?`, tr`Les autres continuent sans toi. Pour revenir, tape le code ${esc(v.code)}.`, rester(tr`Rester`) + `<button class="btn danger" data-a="quitter">${tr`Quitter la partie`}</button>`);
  return feuille(joue ? tr`Quitter ce jeu ?` : tr`Revenir à l'accueil ?`, seul ? '' : tr`Tu es l'hôte : revenir à l'accueil ferme le salon pour tout le monde.`, rester(joue ? tr`Continuer à jouer` : tr`Rester`)
    + (joue ? `<button class="btn second" data-a="env" data-v="${attr({ t: 'salon' })}">${tr`Choisir un autre jeu`}</button>` : '') + `<button class="btn danger" data-a="quitter">${tr`Revenir à l'accueil`}</button>`);
}
// La fiche d'un jeu, ouverte depuis l'accueil : le but, un aperçu, et on lance.
function ficheJeu(k) {
  const J = JEUX[k], nom = nomJeu(k, mesNoms());
  return `<div class="voile" data-a="fermer"><section class="feuille fiche-jeu j-${k}" data-cle="fiche-${k}" role="dialog" aria-label="${nom}"><header><div class="p-dessin">${DESSINS[k]}</div><div><h2>${nom}</h2><p class="p-infos"><span>${esc(tr(J.joueurs))}</span><span>${esc(tr(J.genre))}</span></p></div></header>
    <p class="but">${esc(tr(BUTS[k]))}</p>${apercu(k)}<div class="fiche-pied"><button class="btn" data-a="creer" data-v="${k}" ${E.occupe ? 'disabled' : ''}>${tr`Jouer à ce jeu`}</button><button class="btn second" data-a="fermer">${tr`Revenir`}</button></div></section></div>`;
}
// Dessine une vue de l'aperçu avec les vrais écrans du jeu, sans toucher à la partie en cours.
function mettreEnScene(v, force, ecart) {
  const garde = { ...E, points: E.points };
  v = { ...v, force, g: { ...v.g } };
  if (v.g.depart) v.g.depart -= ecart + 3000;
  if (v.g.finA) v.g.finA = E.ap.vu + (v.g.total || 30) * 700;
  Object.assign(E, { L: { voir: true, vu: true }, cle: 'apercu', ici: false, suspens: 0, delta: null, points: null, vue: v });
  try { return force === 'tel' ? partie(v) : tele(v); } finally { Object.assign(E, garde); }
}
function apercu(k) {
  if (E.ap?.k !== k) { try { E.ap = { k, l: fabriquer(k, net.maintenant), i: 0, vu: net.maintenant() }; } catch (e) { console.error(e); E.ap = { k, l: [] }; } }
  const { l, i } = E.ap, s = l[i];
  if (!s) return '';
  const r = consigne(s.tele), t = consigne(s.tel, true), nom = esc(s.tel.joueurs[s.tel.moi].nom);
  return `<section class="apercu j-${k}" aria-live="off" aria-label="${tr`Aperçu du jeu`}"><div class="ap-scene" data-cle="ap-${k}-${i}" inert aria-hidden="true"><div class="ap-tele"><div>${mettreEnScene(s.tele, 'tele', s.ecart)}</div></div><div class="ap-tel"><div>${mettreEnScene(s.tel, 'tel', s.ecart)}</div></div></div>
    <p class="ap-dit"><span><b>${tr`Télé`}</b> ${r.titre}</span><span><b>${tr`Téléphone de ${nom}`}</b> ${['toi', 'suis', 'autre'].includes(t.genre) ? t.texte : t.titre}</span></p>
    ${surTele || session?.tele ? '' : `<div class="ap-points">${l.map((_, n) => `<button data-a="apercu" data-v="${n}" aria-label="${tr`Étape ${n + 1} sur ${l.length}`}" ${n === i ? 'aria-current="true"' : ''}><i></i></button>`).join('')}</div>`}</section>`;
}
setInterval(() => {
  if (!E.ap?.l.length || E.ap.fixe || sobre.matches || document.hidden || !document.querySelector('.apercu')) return;
  E.ap.i = (E.ap.i + 1) % E.ap.l.length; E.ap.vu = net.maintenant(); rendre();
}, 4500);
function feuille(v) {
  if (!E.feuille) return '';
  if (E.feuille === 'quitter') return feuilleQuitter(v);
  if (E.feuille === 'photo') return feuillePhoto();
  if (E.feuille === 'secrets') return v.hote && v.phase !== 'jeu' ? feuilleSecrets(v) : '';
  if (E.feuille === 'langue') return feuilleLangue(tr`Revenir`, `<h2>${tr`Ta langue`}</h2><p>${tr`Tu peux jouer dans ta langue, même si les autres en choisissent une autre.`}</p>`);
  if (E.feuille === 'noms') return v.hote ? feuilleNoms(v.noms, true) : '';
  if (E.feuille === 'creature') return v.moi < 0 ? '' : `<div class="voile" data-a="fermer"><section class="feuille" role="dialog" aria-label="${tr`Ta créature`}">${choixCreature(v)}<button class="btn second" data-a="fermer">${tr`Revenir`}</button></section></div>`;
  if (E.feuille === 'inviter') {
    const lien = lienPartie(v.code);
    return `<div class="voile" data-a="fermer"><section class="feuille inviter" role="dialog" aria-label="${tr`Inviter`}"><h2>${tr`Invite tes amis`}</h2>${dessinQR(lien)}<p>${tr`Ils scannent avec l'appareil photo, ou tapent le code.`}</p>${lettres(v.code)}
    <button class="btn" data-a="partager">${E.L.copie ? tr`Invitation copiée` : tr`Envoyer le lien`}</button><button class="btn second" data-a="fermer">${tr`Revenir`}</button></section></div>`;
  }
  const J = JEUX[v.jeu], s = v.soiree, enSoiree = s?.en && !s.fini, sansJeu = s && (v.phase === 'salon' || s.fini);
  return `<div class="voile" data-a="fermer"><section class="feuille" role="dialog" aria-label="${tr`Menu du salon`}"><h2>${sansJeu ? tr`Mode soirée` : nomJeu(v.jeu, v.noms)}</h2>${sansJeu ? '' : `<ol>${J.regles.map(r => `<li>${esc(tr(r))}</li>`).join('')}</ol>`}
    ${tuilesLangue()}${v.hote ? choixMusique(v) : ''}
    <button class="btn" data-a="feuille" data-v="inviter">${tr`Inviter quelqu'un`}</button>
    ${v.hote && enSoiree ? `${v.phase === 'fin' ? '' : `<button class="btn second" data-a="env" data-v="${attr({ t: 'sauter' })}">${tr`Passer au jeu suivant`}</button>`}<button class="btn second" data-a="env" data-v="${attr({ t: 'salon' })}">${tr`Arrêter la soirée`}</button>` : v.hote && v.phase === 'jeu' ? `<button class="btn second" data-a="env" data-v="${attr({ t: 'salon' })}">${tr`Arrêter ce jeu`}</button>` : ''}
    <button class="btn danger" data-a="quitter">${v.hote ? tr`Fermer le salon pour tous` : tr`Quitter le salon`}</button><button class="btn second" data-a="fermer">${tr`Revenir`}</button></section></div>`;
}
function salonTele(v) {
  const code = v?.code || session.code, lien = lienPartie(code), J = v && JEUX[v.jeu];
  return `<div class="t-salon"><section>${dessinQR(lien)}<p>${lien ? `${tr`Scanne, ou ouvre`} <b>${esc(lien.replace(/^https?:\/\//, '').replace(/\/?\?.*/, ''))}</b>` : tr`Ouvre l'appli sur ton téléphone`}</p></section>
    <section class="t-cote"><div class="t-ajuste"><div class="t-code"><p>${tr`Code de la partie`}</p>${lettres(code)}</div>
    ${v?.soiree ? teleSoiree(v) : v ? `<h1 class="j-${v.jeu}">${nomJeu(v.jeu, v.noms)}</h1><p class="accroche">${esc(tr(ACCROCHES[v.jeu]))}</p><p>${v.joueurs.length < minimum(v.jeu, v.reglages) ? tr`Encore ${pluriel(minimum(v.jeu, v.reglages) - v.joueurs.length, 'joueur')} pour commencer` : tr`${esc(v.joueurs[0].nom)} peut lancer la partie`} <span class="t-options">${Object.entries(J.reglages).map(([k, r]) => `${esc(tr(r.nom))} : <b>${esc(tr(choisi(r, v.reglages[k])))}</b>`).join(' · ')}</span></p><div class="t-jetons">${v.joueurs.map(j => `<span>${jeton(j, 'xl')}${esc(j.nom)}</span>`).join('')}</div><div class="t-decouvrir">${apercu(v.jeu)}<ol class="t-regles">${J.regles.map(r => `<li>${esc(tr(r))}</li>`).join('')}</ol></div>` : `<h1>${tr`À vous de jouer !`}</h1><p>${tr`Le premier téléphone arrivé choisit le jeu.`}</p>${bande([0, 1, 2, 3, 4, 5, 6, 8])}`}</div></section></div>`;
}
function teleSoiree(v) {
  const s = v.soiree, n = v.joueurs.length;
  return `<h1 class="j-soiree">${tr`Mode soirée`}</h1><p class="accroche">${tr`Les jeux s'enchaînent tout seuls, avec un classement à la fin.`}</p><p>${n < 2 ? tr`Encore ${pluriel(2 - n, 'joueur')} pour commencer` : s.total ? tr`${esc(v.joueurs[0].nom)} peut lancer la soirée (${jeux(s.total)})` : tr`Choisis au moins un jeu`}</p>
    <div class="t-jetons">${v.joueurs.map(j => `<span>${jeton(j, 'xl')}${esc(j.nom)}</span>`).join('')}</div><ul class="t-jeux">${candidats({ ...s, faits: [], passes: [] }, Math.max(2, n)).map(k => `<li class="j-${k}">${DESSINS[k]}<span>${nomJeu(k, v.noms)}</span></li>`).join('')}</ul>`;
}
function teleAnnonce(v) {
  const s = v.soiree;
  return `<div class="t-corps"><main data-cle="${esc(E.cle)}"><div class="t-ajuste">${s.finA ? compteur(s.finA, 25) : `<p>${tr`La soirée est en pause`}</p>`}<div class="t-annonce"><div class="p-dessin">${DESSINS[v.jeu]}</div><div><h1>${nomJeu(v.jeu, v.noms)}</h1><p class="accroche">${esc(tr(BUTS[v.jeu]))}</p></div></div><ol class="t-regles">${JEUX[v.jeu].regles.map(r => `<li>${esc(tr(r))}</li>`).join('')}</ol></div></main>${coteTele(v, i => v.joueurs[i].score, tr`Soirée`)}</div>`;
}
function coteTele(v, total, titre = tr`Scores`) {
  // Pendant une révélation, le tableau garde les anciens points pour ne rien dévoiler.
  if (suspense() && E.points) { const p = E.points; titre = p.titre; total = i => p.total[v.joueurs[i].nom] || 0; }
  else E.points = { titre, total: Object.fromEntries(v.joueurs.map((j, i) => [j.nom, total(i)])) };
  const rang = v.joueurs.map((_, i) => i).sort((a, b) => total(b) - total(a));
  const E2 = v.phase === 'jeu' && !suspense() ? etats(v.jeu, v.g, v.places.length, v.places.indexOf(0)) : [], etat = i => E2[v.places?.indexOf(i)] || '';
  return `<aside class="${v.phase === 'jeu' ? 'discret' : ''}"><div class="t-tableau"><div class="t-ajuste"><h2>${titre}</h2><ol class="t-scores">${rang.map(i => `<li class="${total(i) && total(i) === total(rang[0]) ? 'premier' : ''} ${etat(i)}">${jeton(v.joueurs[i])}<span>${esc(v.joueurs[i].nom)}</span><b>${total(i)}</b></li>`).join('')}</ol></div></div><div class="t-inviter">${dessinQR(lienPartie(v.code))}<p>${tr`Scanne ou tape`}<strong>${esc(v.code)}</strong></p></div></aside>`;
}
function tele(v) {
  const barreT = (g, r) => `<header class="t-barre ${r ? 'en-jeu' : ''}">${maison()}${boutonSon()}${boutonVoix(v)}${r ? '' : `<b>${tr`Échappatoire`}</b>`}<span>${g}</span>${bandeau(r, visageGuide(v, r))}</header>`;
  if (!v || v.phase === 'salon') return `<div class="tele">${barreT(tr`Mode télé`)}${salonTele(v)}</div>`;
  const s = v.soiree?.en ? v.soiree : null;
  if (v.phase === 'annonce') return `<div class="tele">${barreT(`${tr`Mode soirée`} · ${tr`Jeu ${s.k} sur ${s.total}`}`)}${teleAnnonce(v)}</div>`;
  const enCours = v.phase === 'jeu', r = enCours ? JEUX[v.jeu].tele(v.g, outilsJeu(v)) : null;
  // En soirée, les points du jeu en cours ne s'ajoutent pas à ceux de la soirée : seul le rang compte.
  const total = i => (s && enCours ? 0 : v.joueurs[i].score) + (enCours ? v.g.pts?.[v.places.indexOf(i)] ?? 0 : 0);
  const rang = v.joueurs.map((_, i) => i).sort((a, b) => total(b) - total(a));
  // Le bilan prend tout l'écran : c'est la photo souvenir.
  if (v.fin?.bilan) return `<div class="tele">${confettis()}${barreT(tr`Bilan de la soirée`)}<div class="t-corps t-bilan"><main data-cle="${esc(E.cle)}"><div class="t-ajuste"><header><h1 class="t-fin">${esc(dire(v.fin.titre))}</h1><p>${quand()}</p></header>${rang.length > 8 ? '' : podium(v, rang, total)}<ol class="podium bilan n${rang.length > 8 ? 3 : 2}">${rang.map(i => `<li class="${total(i) && total(i) === total(rang[0]) ? 'premier' : ''}">${jeton(v.joueurs[i], 'xl')}<span>${esc(v.joueurs[i].nom)}<em>${tr(v.fin.bilan[i] || '')}</em></span><b>${total(i)}</b></li>`).join('')}</ol></div></main></div></div>`;
  const c = enCours ? r.c : `<h1 class="t-fin">${esc(dire(v.fin.titre))}</h1>${v.fin.texte ? `<p>${esc(dire(v.fin.texte))}</p>` : ''}${podium(v, rang, total)}${s?.finA ? `<p>${s.dernier ? tr`Le classement final arrive` : tr`Le jeu suivant arrive`}</p>${compteur(s.finA, 15)}` : `<p>${s && !s.fini ? tr`La soirée est en pause` : tr`${esc(v.joueurs[0].nom)} choisit la suite.`}</p>`}`;
  return `<div class="tele ${suspense() ? 'suspens' : ''}">${enCours || v.fin.perdu || suspense() ? '' : confettis()}${barreT(`${s ? `${s.fini ? tr`Mode soirée` : tr`Jeu ${s.k} sur ${s.total}`}${s.fini ? '' : ' · '}` : ''}${s?.fini ? '' : nomJeu(v.jeu, v.noms)}${enCours ? ` <small>${esc(r.haut)}</small>` : ''}`, enCours ? suspense() ? { genre: 'tele', titre: tr`Regardez ici`, texte: tr`La réponse arrive` } : consigne(v) : null)}<div class="t-corps ${v.joueurs.length > 7 ? 'nombreux' : ''}"><main data-cle="${esc(E.cle)}"><div class="t-ajuste">${c}</div></main>${coteTele(v, total, s && enCours ? tr`Ce jeu` : s ? tr`Soirée` : tr`Scores`)}</div></div>`;
}
// Sur la télé on ne peut pas défiler : un contenu trop haut est réduit juste ce qu'il faut.
function ajusterTele() {
  const reduire = () => { for (const d of document.querySelectorAll('.ap-tele>div,.ap-tel>div')) d.style.transform = `scale(${d.parentElement.clientWidth / d.offsetWidth})`; };
  reduire();
  for (const b of document.querySelectorAll('.t-ajuste')) {
    let z = 1;
    b.style.zoom = z;
    for (let k = 0; k < 6; k++) {
      const h = b.getBoundingClientRect().height, place = b.parentElement.getBoundingClientRect().height;
      if (h <= place + 1) break;
      z = Math.max(.4, z * Math.min(.96, Math.sqrt(place / h)));
      b.style.zoom = z;
    }
  }
  reduire(); // la place a pu changer
}
// À la télécommande, on défile mal : l'écran de jeu rétrécit, sans devenir illisible, jusqu'à tenir en entier.
function ajusterSolo(oui) {
  const h = document.documentElement; h.style.fontSize = '';
  if (!oui) return;
  const base = parseFloat(getComputedStyle(h).fontSize);
  for (let z = .95; z > .69 && h.scrollHeight > innerHeight + 2; z -= .05) h.style.fontSize = `${base * z}px`;
}
addEventListener('resize', () => { if (document.documentElement.classList.contains('solo-t')) rendre(); if (session?.tele || E.ap) ajusterTele(); });
function rendre() {
  const v = E.vue;
  let h;
  if (E.ecran === 'accueil') h = E.intro === null ? accueil() + (E.feuille === 'noms' ? feuilleNoms(mesNoms(), false) : E.feuille === 'langue' ? feuilleLangue(tr`Revenir`) : E.feuille === 'quitter' ? feuilleQuitter() : E.feuille === 'records' ? feuilleRecords() : E.feuille === 'photo' ? feuillePhoto() : JEUX[E.feuille?.slice(4)] ? ficheJeu(E.feuille.slice(4)) : '') : presentation(E.intro, mesNoms(), apercu(Object.keys(JEUX)[E.intro]));
  else if (session?.tele) h = (v && net.maintenant() - v.t > 35000 ? `<p class="coupure" role="alert">${v.joueurs.length > 1 ? tr`Le téléphone de l'hôte ne répond plus. Un autre joueur va prendre le relais.` : tr`Le téléphone de l'hôte ne répond plus. La partie reprendra quand il rouvrira l'appli.`}</p>` : '') + tele(v) + (E.feuille === 'quitter' ? feuilleQuitter(v) : '');
  else if (!v) h = `<main class="vide"><h2>${tr`Connexion au salon ${esc(session?.code || '')}`}</h2><p class="doux">${tr`Si rien ne se passe, vérifie que l'appli de l'hôte est ouverte.`}</p><button class="btn second" data-a="quitter">${tr`Annuler`}</button></main>`;
  else {
    const perdu = !session?.hote && net.maintenant() - v.t > 35000;
    h = (E.avis ? `<p class="avis" role="status">${esc(E.avis)}</p>` : '') + (perdu || E.L.coupure ? `<p class="coupure" role="alert">${perdu ? tr`L'hôte ne répond plus. Un autre joueur va prendre le relais.` : tr`Action non envoyée. Réessaie.`}</p>` : '')
      + (v.phase === 'salon' ? salon(v) : v.phase === 'jeu' ? partie(v) : v.phase === 'annonce' ? annonce(v) : fin(v)) + feuille(v);
  }
  const etat = E.ecran === 'accueil' && E.intro !== null ? 'intro' : E.ecran === 'accueil' || !v ? E.ecran : v.phase;
  document.documentElement.classList.toggle('mode-t', !!session?.tele && E.ecran !== 'accueil');
  app.className = v ? `j-${v.soiree && (v.phase === 'salon' || v.soiree.fini) || v.fin?.bilan ? 'soiree' : v.jeu}` : '';
  peindre(app, `<div class="page" data-cle="${etat}">${h}</div>`);
  sonner(); retenirRetour();
  // Sur une télé où l'on joue directement, l'écran prend toute la largeur ; en partie, le fond s'assombrit partout.
  const html = document.documentElement, solo = surTele && !!session && !session.tele && !!v;
  html.classList.toggle('solo-t', solo); html.classList.toggle('en-partie', !!v && v.phase !== 'salon');
  ajusterSolo(solo && v.phase !== 'salon');
  if (session?.tele || E.ap) ajusterTele();
  const moi = v?.phase === 'jeu' && !session?.tele && v.p >= 0 && !suspense() && consigne(v, avecTele(v));
  document.documentElement.classList.toggle('a-toi', !!moi && (moi.genre === 'toi' || moi.genre === 'suis'));
  // Le chrono de Réflexe part quand l'épreuve est vraiment à l'écran.
  if (v?.g?.depart && !E.L.top && net.maintenant() >= v.g.depart) { const L = E.L; L.top = performance.now(); requestAnimationFrame(t => { L.top = Math.max(L.top, t); }); }
}
// Les cinq dernières secondes s'entendent, puis la fin du temps.
let tictac = '';
function compter() {
  const c = document.querySelector('.chrono'), v = E.vue;
  if (!c || !v?.bruits || v.phase !== 'jeu' || !session || !hautParleur(v)) return;
  const ms = +c.dataset.fin - net.maintenant(), s = Math.ceil(ms / 1000), k = `${c.dataset.fin}-${s}`;
  if (s > 5 || s < 0 || k === tictac) return;
  tictac = k; bruit(s ? 'tic' : 'temps');
}
setInterval(() => {
  compter();
  for (const c of document.querySelectorAll('.chrono')) {
    const ms = restant(+c.dataset.fin), b = c.querySelector('b'), t = temps(ms);
    if (b.textContent !== t) b.textContent = t;
    c.querySelector('i').style.width = Math.min(100, ms / c.dataset.total / 10) + '%';
    c.classList.toggle('urgent', ms < 10000);
  }
}, 200);

/* ---------- Retour arrière ---------- */
function viserFeuille() { if (surTele) document.querySelector('.feuille .btn')?.focus(); }
function fermerFeuille() {
  const f = E.feuille; E.feuille = null; E.sur = false;
  if (f === 'photo') { if (E.photo?.src) URL.revokeObjectURL(E.photo.src); E.feuille = E.photo?.retour || null; E.photo = null; }
  rendre();
  if (surTele) (document.querySelector(`[data-a=feuille][data-v="${f}"]`) || document.querySelector('.mode-tele, .t-barre .mini'))?.focus();
}
// Rend true si l'appli s'est occupée du retour ; false : on peut vraiment la quitter.
window.retourArriere = () => {
  if (E.feuille === 'quitter' && E.ecran === 'accueil') return false;
  if (E.feuille) fermerFeuille();
  else if (E.ecran === 'accueil' && E.intro !== null) { clearInterval(defile); E.intro = null; rendre(); viserTele(); }
  else if (session && !session.tele && !E.vue) quitter();
  else { E.feuille = 'quitter'; rendre(); viserFeuille(); }
  return true;
};
// Dans un navigateur, une étape de plus dans l'historique retient le retour arrière pendant la partie.
function retenirRetour() {
  if (natif()) return;
  if (session && !history.state?.soiree) history.pushState({ soiree: true }, '');
}
addEventListener('popstate', () => { if (!natif() && session) { window.retourArriere(); retenirRetour(); } });

/* ---------- Gestes ---------- */
app.addEventListener('input', e => { if (e.target.dataset.champ === 'nom') { E.nom = e.target.value; mem.ecrire('nom', E.nom); } });
// La Bonne Lettre : les mots partent tout seuls, pour ne rien perdre à la fin du chrono.
let brouillon = 0;
const motsBac = f => [...f.querySelectorAll('input')].map(i => i.value);
app.addEventListener('input', e => {
  const f = e.target.closest('[data-form=bac]');
  if (!f) return;
  clearTimeout(brouillon);
  const m = +f.dataset.v;
  brouillon = setTimeout(() => envoyer({ t: 'jeu', a: 'remplir', m, l: motsBac(f) }), 600);
});
app.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, champs = Object.fromEntries(new FormData(f));
  if (f.dataset.form === 'rejoindre') { E.code = champs.code; return rejoindre(champs.code); }
  if (f.dataset.form === 'prenom') return validerNom();
  if (f.dataset.form === 'noms') return garderNoms(champs);
  if (f.dataset.form === 'bac') {
    clearTimeout(brouillon);
    const l = motsBac(f); E.L.vide = l.some(t => !t.trim());
    envoyer({ t: 'jeu', a: E.L.vide ? 'remplir' : 'fini', m: +f.dataset.v, l });
    return rendre();
  }
  if (f.dataset.form === 'question') {
    const { q, r } = ecrite(f), x = verifier(q, r);
    E.L.refus = typeof x === 'string' ? x : '';
    if (!E.L.refus) {
      if (f.elements.garder.checked) garderQuestions([x, ...gardees().filter(z => z.q !== x.q)]);
      envoyer({ t: 'jeu', a: 'question', k: +f.dataset.v, ...x });
    }
    return rendre();
  }
  if (!champs.t.trim()) return;
  envoyer({ ...JSON.parse(f.dataset.v), texte: champs.t, t: 'jeu' });
  if (!f.querySelector('[type=range]')) f.reset();
});
app.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  if (b.classList.contains('voile') && e.target !== b) return;
  const { a, v } = b.dataset;
  if (a !== 'muet' && a !== 'reac') bruitBouton('touche');
  if (a === 'intro') { clearInterval(defile); E.intro = +v; rendre(); }
  else if (a === 'passer-intro') { clearInterval(defile); E.intro = null; rendre(); scrollTo(0, 0); viserTele(); }
  else if (a === 'maj') installerMaj();
  else if (a === 'creer') creer(v);
  else if (a === 'combien') { E.combien = Math.min(MAX, Math.max(0, E.combien + +v)); rendre(); }
  else if (a === 'reagir') { E.reagir = !E.reagir; rendre(); }
  else if (a === 'reac') reagir(b, +v);
  else if (a === 'ici') { E.ici = avecTele(E.vue); rendre(); }
  else if (a === 'autre') { oublierLien(); E.code = ''; rendre(); }
  else if (a === 'tele') ouvrirTele(document.getElementById('code').value);
  else if (a === 'env') {
    const m = JSON.parse(v);
    if (m.t === 'lancer' && !m.sur && aNu(E.vue) && E.nu !== E.vue.code + (E.vue.soiree ? '' : E.vue.jeu)) { E.feuille = 'secrets'; rendre(); return viserFeuille(); }
    if (m.sur) E.nu = E.vue.code + (E.vue.soiree ? '' : E.vue.jeu); // on ne le redemande pas à chaque partie
    if (m.t !== 'voix' && m.t !== 'bruits') E.feuille = null; // on règle plusieurs sons sans rouvrir le menu
    envoyer(m);
  }
  else if (a === 'en-tele') enModeTele();
  else if (a === 'photo') {
    const f = E.vue, l = propre(mem.lire('palmares')).s;
    // La version notée à l'arrivée du bilan garde aussi ceux qui sont partis depuis.
    const s = v ? l[v] : l.find(x => x.id === idSoir(f) && x.n === f.parties) || { titre: f.fin.titre, l: f.joueurs.map((j, i) => ({ nom: j.nom, c: j.c, score: j.score, titre: f.fin.bilan[i] || '' })) };
    if (s) prendrePhoto(s);
  }
  else if (a === 'envoyer-photo') {
    E.photo.non = false;
    // Fermer le menu de partage sans choisir n'est pas un échec.
    try { await envoyerPhoto(E.photo.b, tr`Bilan de la soirée`, tr`Envoyer au groupe`); } catch (e) { if (E.photo && e?.name !== 'AbortError' && !/cancel/i.test(e?.message || '')) { console.error(e); E.photo.non = true; rendre(); } }
  }
  else if (a === 'oublier-tout') { if (E.sur) { mem.ecrire('palmares', null); E.sur = false; } else E.sur = true; rendre(); }
  else if (a === 'reutiliser') { const f = document.querySelector('[data-form=question]'), x = gardees()[v]; if (f && x) { f.elements.q.value = x.q; for (let i = 0; i < 4; i++) f.elements['r' + i].value = x.r[i] || ''; E.L.refus = ''; rendre(); f.scrollIntoView({ block: 'nearest' }); } }
  else if (a === 'oublier') {
    if (v === 'tout' && !E.L.sur) E.L.sur = true; // deux touches, pour ne pas tout perdre d'un doigt maladroit
    else { E.L.sur = false; garderQuestions(v === 'tout' ? [] : gardees().filter((_, i) => i !== +v)); }
    rendre();
  }
  else if (a === 'prenoms') {
    const f = b.closest('form'), { r } = ecrite(f), noms = melanger(E.vue.joueurs.map(j => j.nom)).filter(n => !r.some(t => t.trim().toLowerCase() === n.toLowerCase()));
    for (let i = 1; i < 4; i++) if (!r[i].trim() && noms.length) f.elements['r' + i].value = noms.pop();
  }
  else if (a === 'voix') envoyer({ t: 'voix', v: E.vue?.voix === false });
  else if (a === 'jeu') { const m = { ...JSON.parse(v), t: 'jeu' }; if (m.a === 'fini') { finTrait(); suivre(m); } else envoyer(m); } // un dessin fini part après son dernier trait
  else if (a === 'voir') { E.L.voir = !E.L.voir; E.L.vu = true; rendre(); }
  else if (a === 'sceau') { const s = E.L.sceaux ||= []; if (s.length < 4) s.push(+v); rendre(); }
  else if (a === 'echec') {
    const L = E.L, g = E.vue?.g, k = +v;
    if (!g?.leg) return;
    L.abandon = false;
    if (L.de != null && g.leg[L.de]?.includes(k)) {
      if (promeut(g.b, L.de, k)) L.promo = k;
      else envoyer({ t: 'jeu', a: 'coup', de: L.de, vers: k, n: g.n });
    } else { L.de = g.leg[k] && L.de !== k ? k : null; L.promo = null; }
    rendre();
  }
  else if (a === 'promo') envoyer({ t: 'jeu', a: 'coup', de: E.L.de, vers: E.L.promo, p: v, n: E.vue.g.n });
  else if (a === 'abandon') { E.L.abandon = !E.L.abandon; rendre(); }
  else if (a === 'langue') { mem.ecrire('langue', v); await choisirLangue(v).catch(() => {}); E.erreur = ''; if (E.feuille === 'langue') E.feuille = null; if (session?.hote) envoyer({ t: 'langue', v }); direLangue(true); rendre(); }
  else if (a === 'creature') { mem.ecrire('creature', +v); E.feuille = null; envoyer({ t: 'creature', c: +v }); }
  else if (a === 'muet') { muet = !muet; mem.ecrire('muet', muet); couper(muet); if (muet) taire(); rendre(); if (!muet) bruit('depart'); }
  else if (a === 'musique') envoyer({ t: 'musique', v });
  else if (a === 'encre') { E.L.encre = +v; rendre(); }
  else if (a === 'retirer') { if (E.vue?.g?.traits && traitsLocaux().length) { finTrait(); traitsLocaux().pop(); suivre({ t: 'jeu', a: 'retirer', m: E.vue.g.m }); rendre(); } }
  else if (a === 'effacer') { E.L.sceaux = []; rendre(); }
  else if (a === 'feuille') { E.feuille = v; rendre(); viserFeuille(); }
  else if (a === 'apercu') { E.ap.i = +v; E.ap.fixe = true; E.ap.vu = net.maintenant(); rendre(); }
  else if (a === 'sortir') window.Capacitor?.Plugins?.MiseAJour?.quitter?.().catch(() => {});
  else if (a === 'noms-origine') garderNoms({});
  else if (a === 'fermer') fermerFeuille();
  else if (a === 'quitter') quitter();
  else if (a === 'partager') {
    const lien = lienPartie(E.vue.code);
    const partage = natif() ? window.Capacitor.Plugins?.Share : null;
    const texte = tr`Rejoins la partie avec le code ${E.vue.code}`;
    try { if (partage) await partage.share({ title: tr`Échappatoire, la soirée`, text: texte, url: lien || undefined }); else if (navigator.share) await navigator.share({ title: tr`Échappatoire, la soirée`, text: texte, url: lien || undefined }); else { await navigator.clipboard.writeText(`${texte} ${lien}`); E.L.copie = true; rendre(); } } catch { /* partage annulé */ }
  }
});
/* ---------- Dessin au doigt ---------- */
// Le trait s'affiche tout de suite ici ; les autres le reçoivent par petits morceaux, dans l'ordre.
let trait = null, fil = Promise.resolve();
const traitsLocaux = () => (E.L.traits ||= [...E.vue.g.traits]);
function suivre(m) {
  const s = session;
  if (!s) return;
  if (s.hote) envoyer(m); else fil = fil.then(() => s.envoyer(m)).catch(() => {});
}
function pousser() {
  if (!trait) return;
  const t = trait.liste[trait.k], d = t.slice(trait.envoye, trait.envoye + 600 + (trait.envoye ? 0 : 1));
  if (d) { trait.envoye += d.length; suivre({ t: 'jeu', a: 'trait', k: trait.k, d, m: trait.m }); }
}
function finTrait() { if (!trait) return; clearInterval(trait.horloge); while (trait.envoye < trait.liste[trait.k].length) pousser(); trait = null; }
function ajouterPoint(e) {
  const r = trait.svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * LARGE, y = (e.clientY - r.top) / r.height * HAUT;
  if (trait.x !== undefined && Math.hypot(x - trait.x, y - trait.y) < 5) return;
  if (trait.liste.join('').length > trait.max - 8) return;
  Object.assign(trait, { x, y }); trait.liste[trait.k] += point(x, y);
}
// Réflexe : on compte dès que le doigt touche l'écran, sans attendre qu'il se relève.
app.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-a=reflexe]'), g = E.vue?.g;
  if (!b || E.L.tape || !g?.depart) return;
  const k = +b.dataset.v, ms = E.L.top && k === g.d.bon ? Math.max(1, Math.round(performance.now() - E.L.top)) : 0;
  Object.assign(E.L, { tape: true, ms: ms >= 100 ? ms : 0 });
  envoyer({ t: 'jeu', a: 'tape', m: g.m, k: ms ? k : -1, ms }); rendre();
});
app.addEventListener('pointerdown', e => {
  const svg = e.target.closest('[data-toile]');
  if (!svg || trait || !E.vue?.g?.traits) return;
  e.preventDefault();
  const liste = traitsLocaux();
  const max = E.vue.g.max || MAX_DESSIN;
  if (liste.join('').length > max - 8) return;
  liste.push(String(E.L.encre || 0));
  trait = { svg, liste, k: liste.length - 1, envoye: 0, id: e.pointerId, m: E.vue.g.m, max };
  try { svg.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ }
  ajouterPoint(e); rendre();
  trait.horloge = setInterval(pousser, 450);
});
app.addEventListener('pointermove', e => {
  if (!trait || e.pointerId !== trait.id) return;
  for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) ajouterPoint(p);
  trait.svg.children[trait.k]?.setAttribute('d', chemin(trait.liste[trait.k]));
});
for (const n of ['pointerup', 'pointercancel']) app.addEventListener(n, e => { if (trait && e.pointerId === trait.id) finTrait(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && E.feuille) fermerFeuille(); });

/* ---------- Démarrage : reprise d'une partie en cours ---------- */
let defile = 0;
addEventListener('keydown', () => clearInterval(defile));
// La langue choisie avant tout, sinon celle de l'appareil.
const langueDepart = () => mem.lire('langue') || (navigator.languages || [navigator.language]).map(l => l.slice(0, 2)).find(l => LANGUES[l]) || 'fr';
async function demarrer() {
  await choisirLangue(langueDepart()).catch(() => {});
  E.code = (url.get('code') || '').toUpperCase().slice(0, 4);
  let s = mem.lire('session');
  // La présentation des jeux s'ouvre au lancement, sauf si une partie attend déjà.
  if (!s && !E.code) E.intro = 0;
  rendre();
  viserTele();
  chercherMaj();
  // Sur la télé, les jeux défilent seuls jusqu'à ce qu'on touche à la télécommande.
  if (surTele && E.intro !== null) defile = setInterval(() => { E.intro = (E.intro + 1) % NB_JEUX; rendre(); }, 8000);
  const h = mem.lire('hote');
  // Un code scanné passe avant une ancienne partie gardée en mémoire.
  if (s && E.code.length === 4 && s.code !== E.code) { mem.ecrire('session', null); s = null; }
  E.invite = !s && !surTele && E.code.length === 4;
  if (E.invite) rendre();
  if (!s) return;
  if (s.hote && h && h.salon.code === s.code && Date.now() - h.t < 6 * 3600e3) {
    await occuper(async () => {
      await net.caler(h.id);
      const meta = await net.lire(`salons/${s.code}/meta`);
      if (!meta) { mem.ecrire('session', null); mem.ecrire('hote', null); return; }
      if (meta.hote && meta.hote !== h.id) { ceder(s.code, h.id); return; } // un autre a pris le relais entre-temps
      demarrerHote(h.salon, h.id); session.moteur.diffuser();
    });
  } else if (s.tele) await ouvrirTele(s.code, s.id, true);
  else if (!s.hote && E.nom) { await rejoindre(s.code, s.id); }
  else mem.ecrire('session', null);
}
demarrer();

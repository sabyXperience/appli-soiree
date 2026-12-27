import { BASE, SITE } from './config.js';
import { creerNet } from './net.js';
import { creerHote, creerSalon } from './hote.js';
import { JEUX } from './jeux/index.js';
import { DESSINS } from './dessins.js';
import { peindre } from './dom.js';
import { alea, esc, pluriel } from './outils.js';

const net = creerNet(BASE);
const app = document.getElementById('app');
const url = new URLSearchParams(location.search);

// ?joueur=2 : plusieurs joueurs dans le même navigateur, pour les essais.
const cleMem = k => `soiree:${url.get('joueur') || ''}:${k}`;
const mem = {
  lire(k) { try { return JSON.parse(localStorage.getItem(cleMem(k))); } catch { return null; } },
  ecrire(k, v) { try { v === null ? localStorage.removeItem(cleMem(k)) : localStorage.setItem(cleMem(k), JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};
const nouvelId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(36).padStart(2, '0')).join('');

const E = { ecran: 'accueil', nom: mem.lire('nom') || '', erreur: '', occupe: false, vue: null, L: {}, cle: '', feuille: null, code: '' };
let session = null; // { code, id, hote, moteur, stop }

/* ---------- Connexion ---------- */
const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
async function creer(jeu) {
  if (!verifierNom()) return;
  await occuper(async () => {
    const id = nouvelId();
    await net.caler(id);
    let code;
    for (let k = 0; ; k++) {
      code = Array.from({ length: 4 }, () => LETTRES[alea(LETTRES.length)]).join('');
      const m = await net.lire(`salons/${code}/meta`);
      if (!m || net.maintenant() - m.t > 12 * 3600e3) break;
      if (k > 8) throw new Error('Aucun code libre');
    }
    await net.effacer(`salons/${code}`);
    await net.ecrire(`salons/${code}/meta`, { t: net.maintenant() });
    demarrerHote(creerSalon(code, jeu), id);
    session.moteur.recevoir(id, { t: 'entrer', nom: E.nom });
  });
}
function demarrerHote(salon, id) {
  const { code } = salon;
  const vus = new Set();
  let file = Promise.resolve();
  const moteur = creerHote(salon, net.maintenant, vues => {
    if (vues[id]) { recevoirVue(vues[id]); delete vues[id]; }
    mem.ecrire('hote', { salon, id, t: Date.now() });
    // Envois à la suite, pour qu'une vieille vue n'écrase jamais une récente.
    if (Object.keys(vues).length) { const paquet = structuredClone(vues); file = file.then(() => net.ecrirePlusieurs(`salons/${code}/sortie`, paquet)).catch(() => {}); }
  });
  const traiter = (k, brut) => {
    if (brut === null || vus.has(k)) return;
    vus.add(k);
    try { const m = JSON.parse(brut); if (typeof m.id === 'string' && m.id !== id) moteur.recevoir(m.id, m); } catch (e) { console.error(e); }
    net.effacer(`salons/${code}/entree/${k}`).catch(() => {});
  };
  const stopFlux = net.ecouter(`salons/${code}/entree`, (p, v) => {
    if (p === '/') { if (v) Object.keys(v).sort().forEach(k => traiter(k, v[k])); } else traiter(p.slice(1).split('/')[0], v);
  });
  const battement = setInterval(() => moteur.battre(), 400);
  session = { code, id, hote: true, moteur, stop() { stopFlux(); clearInterval(battement); } };
  mem.ecrire('session', { code, id, hote: true });
  veiller();
}
async function rejoindre(code, id = nouvelId()) {
  if (!verifierNom()) return;
  code = code.toUpperCase().replace(/[^A-Z]/g, '');
  if (code.length !== 4) { E.erreur = 'Le code fait 4 lettres.'; return rendre(); }
  await occuper(async () => {
    await net.caler(id);
    if (!await net.lire(`salons/${code}/meta`)) { mem.ecrire('session', null); E.erreur = `Aucune partie avec le code ${code}. Vérifie-le avec l'hôte.`; return; }
    const envoyer = m => net.ajouter(`salons/${code}/entree`, { ...m, id });
    const stopFlux = net.ecouter(`salons/${code}/sortie/${id}`, (p, v) => { if (v) recevoirVue(JSON.parse(v)); });
    const battement = setInterval(() => { envoyer({ t: 'coucou' }).catch(() => {}); rendre(); }, 12000);
    session = { code, id, hote: false, envoyer, stop() { stopFlux(); clearInterval(battement); } };
    E.vue = null; E.ecran = 'attente';
    mem.ecrire('session', { code, id });
    await envoyer({ t: 'entrer', nom: E.nom });
    veiller();
  });
}
function envoyer(m) {
  if (!session) return;
  if (session.hote) session.moteur.recevoir(session.id, m);
  else session.envoyer(m).catch(() => { E.L.coupure = true; rendre(); });
}
async function quitter() {
  const s = session; session = null;
  Object.assign(E, { ecran: 'accueil', vue: null, feuille: null, L: {}, cle: '' });
  mem.ecrire('session', null);
  verrou?.release().catch(() => {}); verrou = null;
  if (s) {
    s.stop();
    if (s.hote) {
      mem.ecrire('hote', null);
      const autres = s.moteur.salon.joueurs.filter(j => j.id !== s.id);
      await net.ecrirePlusieurs(`salons/${s.code}/sortie`, Object.fromEntries(autres.map(j => [j.id, { ferme: true, t: net.maintenant() }]))).catch(() => {});
      net.effacer(`salons/${s.code}/meta`).catch(() => {});
      setTimeout(() => net.effacer(`salons/${s.code}`).catch(() => {}), 4000);
    } else s.envoyer({ t: 'partir' }).catch(() => {});
  }
  rendre();
}
function recevoirVue(v) {
  if (!session) return;
  const raison = v.exclu ? 'Tu ne fais plus partie de ce salon.' : v.plein ? 'Ce salon est complet.' : v.ferme ? "L'hôte a fermé le salon." : null;
  if (raison) { session.stop(); session = null; mem.ecrire('session', null); Object.assign(E, { ecran: 'accueil', vue: null, feuille: null, erreur: raison }); return rendre(); }
  E.vue = v; E.ecran = 'salon';
  const J = JEUX[v.jeu];
  const cle = v.phase === 'jeu' ? `${v.manche}-${J.cle(v.g)}` : v.phase;
  if (cle !== E.cle) {
    E.cle = cle; E.L = {};
    if (v.phase === 'jeu' && v.p >= 0 && J.monTour(v.g, v.p)) navigator.vibrate?.(120);
    scrollTo(0, 0);
  }
  rendre();
}
let verrou = null;
async function veiller() { try { verrou = await navigator.wakeLock?.request('screen'); } catch { /* refusé ou indisponible */ } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !session) return;
  veiller();
  if (!session.hote) session.envoyer({ t: 'coucou' }).catch(() => {});
});

const verifierNom = () => {
  if (E.nom.trim()) return true;
  E.erreur = "Écris d'abord ton prénom.";
  rendre(); document.getElementById('nom')?.focus();
  return false;
};
async function occuper(f) {
  if (E.occupe) return;
  E.occupe = true; E.erreur = ''; rendre();
  try { await f(); } catch (e) { console.error(e); if (session) { session.stop(); session = null; } E.ecran = 'accueil'; E.erreur = 'Connexion impossible. Vérifie ton réseau et réessaie.'; }
  E.occupe = false; rendre();
}

/* ---------- Affichage ---------- */
const attr = o => esc(JSON.stringify(o));
const initiale = n => esc([...n][0]?.toUpperCase() || '?');
const jeton = (j, cl = '') => `<i class="jeton ${cl} ${j.la ? '' : 'absent'}" style="--c:${j.c}">${initiale(j.nom)}</i>`;
const restant = fin => Math.max(0, fin - net.maintenant());
const temps = ms => { const s = Math.ceil(ms / 1000); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s); };

function outilsJeu(v) {
  const J = v.places.map(i => v.joueurs[i] || { nom: 'Parti', c: '#777', la: false });
  const envoi = a => `data-a="jeu" data-v="${attr(a)}"`;
  const attente = t => `<p class="attente">${esc(t)}</p>`;
  const bouton = (t, a, cl = '') => `<button class="btn ${cl}" ${envoi(a)}>${esc(t)}</button>`;
  return {
    p: v.p, J, hote: v.hote, L: E.L, envoi, attente, bouton,
    nom: i => esc(J[i].nom),
    pastille: (i, cl) => jeton(J[i], cl),
    suite: t => (v.hote ? bouton(t, { a: 'suite' }) : attente("L'hôte lance la suite")),
    chrono: (fin, total) => `<div class="chrono" data-fin="${fin}" data-total="${total}"><b>${temps(restant(fin))}</b><span><i style="width:${Math.min(100, restant(fin) / total / 10)}%"></i></span></div>`,
    formulaire: (a, texte, bt, max, plus = {}, mode = 'text') => `<form data-form="jeu" data-v="${attr({ a, ...plus })}" data-cle="${esc(E.cle)}"><input name="t" maxlength="${max}" inputmode="${mode}" placeholder="${esc(texte)}" aria-label="${esc(texte)}" autocomplete="off" required><button class="btn">${esc(bt)}</button></form>`,
  };
}

function accueil() {
  return `<main class="accueil">
    <header class="marque"><h1>Échappatoire</h1><p>la soirée</p></header>
    <section class="rejoindre">
      <label for="nom">Ton prénom</label>
      <input id="nom" data-champ="nom" value="${esc(E.nom)}" maxlength="14" autocomplete="off" placeholder="Prénom ou surnom">
      <form data-form="rejoindre"><label for="code">Rejoindre une partie</label><div class="ligne"><input id="code" name="code" value="${esc(E.code)}" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CODE"><button class="btn" ${E.occupe ? 'disabled' : ''}>Rejoindre</button></div></form>
      ${E.erreur ? `<p class="erreur" role="alert">${esc(E.erreur)}</p>` : ''}
    </section>
    <h2 class="titre">Ou lance une partie</h2>
    <div class="cartes">${Object.entries(JEUX).map(([k, j]) => `<button class="carte j-${k}" data-a="creer" data-v="${k}" ${E.occupe ? 'disabled' : ''}>${DESSINS[k]}<span><b>${esc(j.nom)}</b><em>${esc(j.resume)}</em><small>${esc(j.joueurs)}</small></span></button>`).join('')}</div>
  </main>`;
}
const barre = (gauche, v) => `<header class="barre"><span>${gauche}</span><button class="mini" data-a="feuille" data-v="menu">Salon ${esc(v.code)}</button></header>`;

function salon(v) {
  const J = JEUX[v.jeu], manque = J.min - v.joueurs.length;
  return `${barre('Salon', v)}<main class="salon">
    <section class="code"><small>Code de la partie</small><b>${esc(v.code)}</b><button class="btn second" data-a="partager">${E.L.copie ? 'Invitation copiée' : 'Inviter'}</button></section>
    <ul class="joueurs">${v.joueurs.map((j, i) => `<li>${jeton(j, 'xl')}<span>${esc(j.nom)}</span><small>${i === 0 ? 'hôte' : i === v.moi ? 'toi' : ''}${j.score ? ` ${j.score} pt` : ''}</small>${v.hote && i ? `<button class="croix" data-a="env" data-v="${attr({ t: 'exclure', i })}" aria-label="Retirer ${esc(j.nom)}">×</button>` : ''}</li>`).join('')}</ul>
    ${v.hote ? `<div class="onglets">${Object.entries(JEUX).map(([k, j]) => `<button class="j-${k} ${k === v.jeu ? 'pris' : ''}" data-a="env" data-v="${attr({ t: 'choisir', jeu: k })}" aria-pressed="${k === v.jeu}">${DESSINS[k]}<span>${esc(j.nom)}</span></button>`).join('')}</div>` : ''}
    <section class="regles j-${v.jeu}"><h2>${esc(J.nom)}</h2><ol>${J.regles.map(r => `<li>${esc(r)}</li>`).join('')}</ol>
    ${Object.entries(J.reglages).map(([k, r]) => `<div class="reglage"><span>${esc(r.nom)}</span>${v.hote ? `<div>${r.choix.map(([x, t]) => `<button class="${v.reglages[k] === x ? 'pris' : ''}" aria-pressed="${v.reglages[k] === x}" data-a="env" data-v="${attr({ t: 'regler', k, v: x })}">${esc(t)}</button>`).join('')}</div>` : `<b>${esc(r.choix.find(c => c[0] === v.reglages[k])[1])}</b>`}</div>`).join('')}</section>
  </main><footer class="pied">${v.hote ? `<button class="btn" data-a="env" data-v="${attr({ t: 'lancer' })}" ${manque > 0 ? 'disabled' : ''}>${manque > 0 ? `Encore ${pluriel(manque, 'joueur')}` : 'Lancer la partie'}</button>` : '<p class="attente">L\'hôte choisit le jeu et lance la partie</p>'}</footer>`;
}
function partie(v) {
  const J = JEUX[v.jeu], r = J.ecran(v.g, outilsJeu(v));
  return `${barre(esc(r.haut), v)}<main class="partie" data-cle="${esc(E.cle)}">${v.p < 0 ? '<p class="aide">La partie a déjà commencé. Tu joueras à la prochaine.</p>' : ''}${r.c}</main>
  <footer class="pied">${r.pied}${v.hote && r.passer ? `<button class="lien" data-a="jeu" data-v="${attr({ a: 'passer' })}">Quelqu'un bloque ? Passer</button>` : ''}</footer>`;
}
function fin(v) {
  const rang = v.joueurs.map((_, i) => i).sort((a, b) => v.joueurs[b].score - v.joueurs[a].score);
  const gain = i => v.fin.pts[v.places.indexOf(i)];
  return `${barre(esc(JEUX[v.jeu].nom), v)}<main class="fin"><h1 class="${v.fin.perdu ? 'perdu' : ''}">${esc(v.fin.titre)}</h1>${v.fin.texte ? `<p>${esc(v.fin.texte)}</p>` : ''}
    <h2 class="titre">Classement de la soirée</h2><ol class="podium">${rang.map(i => { const j = v.joueurs[i]; return `<li class="${j.score && j.score === v.joueurs[rang[0]].score ? 'premier' : ''}">${jeton(j, 'xl')}<span>${esc(j.nom)}</span><small>${gain(i) ? '+' + gain(i) : ''}</small><b>${j.score}</b></li>`; }).join('')}</ol></main>
  <footer class="pied">${v.hote ? `<button class="btn" data-a="env" data-v="${attr({ t: 'lancer' })}">Rejouer</button><button class="btn second" data-a="env" data-v="${attr({ t: 'salon' })}">Changer de jeu</button>` : '<p class="attente">L\'hôte choisit la suite</p>'}</footer>`;
}
function feuille(v) {
  if (!E.feuille) return '';
  const J = JEUX[v.jeu];
  return `<div class="voile" data-a="fermer"><section class="feuille" role="dialog" aria-label="Menu du salon"><h2>${esc(J.nom)}</h2><ol>${J.regles.map(r => `<li>${esc(r)}</li>`).join('')}</ol>
    ${v.hote && v.phase === 'jeu' ? `<button class="btn second" data-a="env" data-v="${attr({ t: 'salon' })}">Arrêter ce jeu</button>` : ''}
    <button class="btn danger" data-a="quitter">${v.hote ? 'Fermer le salon pour tous' : 'Quitter le salon'}</button><button class="btn second" data-a="fermer">Revenir</button></section></div>`;
}
function rendre() {
  const v = E.vue;
  let h;
  if (E.ecran === 'accueil') h = accueil();
  else if (!v) h = `<main class="vide"><h2>Connexion au salon ${esc(session?.code || '')}</h2><p class="doux">Si rien ne se passe, vérifie que l'appli de l'hôte est ouverte.</p><button class="btn second" data-a="quitter">Annuler</button></main>`;
  else {
    const perdu = !session?.hote && net.maintenant() - v.t > 35000;
    h = (perdu || E.L.coupure ? `<p class="coupure" role="alert">${perdu ? "L'hôte ne répond plus. La partie reprendra quand il rouvrira l'appli." : 'Action non envoyée. Réessaie.'}</p>` : '')
      + (v.phase === 'salon' ? salon(v) : v.phase === 'jeu' ? partie(v) : fin(v)) + feuille(v);
  }
  const etat = E.ecran === 'accueil' || !v ? E.ecran : v.phase;
  app.className = v ? `j-${v.jeu}` : '';
  peindre(app, `<div class="page" data-cle="${etat}">${h}</div>`);
}
setInterval(() => {
  for (const c of document.querySelectorAll('.chrono')) {
    const ms = restant(+c.dataset.fin), b = c.querySelector('b'), t = temps(ms);
    if (b.textContent !== t) b.textContent = t;
    c.querySelector('i').style.width = Math.min(100, ms / c.dataset.total / 10) + '%';
    c.classList.toggle('urgent', ms < 10000);
  }
}, 200);

/* ---------- Gestes ---------- */
app.addEventListener('input', e => { if (e.target.dataset.champ === 'nom') { E.nom = e.target.value; mem.ecrire('nom', E.nom); } });
app.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, champs = Object.fromEntries(new FormData(f));
  if (f.dataset.form === 'rejoindre') { E.code = champs.code; return rejoindre(champs.code); }
  if (!champs.t.trim()) return;
  envoyer({ ...JSON.parse(f.dataset.v), texte: champs.t, t: 'jeu' });
  f.reset();
});
app.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  if (b.classList.contains('voile') && e.target !== b) return;
  const { a, v } = b.dataset;
  if (a === 'creer') creer(v);
  else if (a === 'env') { E.feuille = null; envoyer(JSON.parse(v)); }
  else if (a === 'jeu') envoyer({ ...JSON.parse(v), t: 'jeu' });
  else if (a === 'voir') { E.L.voir = !E.L.voir; E.L.vu = true; rendre(); }
  else if (a === 'sceau') { const s = E.L.sceaux ||= []; if (s.length < 4) s.push(+v); rendre(); }
  else if (a === 'effacer') { E.L.sceaux = []; rendre(); }
  else if (a === 'feuille') { E.feuille = v; rendre(); }
  else if (a === 'fermer') { E.feuille = null; rendre(); }
  else if (a === 'quitter') quitter();
  else if (a === 'partager') {
    // Dans l'APK, l'adresse de la page est interne au téléphone : on envoie celle du site.
    const natif = window.Capacitor?.isNativePlatform?.();
    const page = natif ? SITE : location.origin + location.pathname;
    const lien = page ? `${page}?code=${E.vue.code}` : '';
    const partage = natif ? window.Capacitor.Plugins?.Share : null;
    const texte = `Rejoins la partie avec le code ${E.vue.code}`;
    try { if (partage) await partage.share({ title: 'Échappatoire, la soirée', text: texte, url: lien || undefined }); else if (navigator.share) await navigator.share({ title: 'Échappatoire, la soirée', text: texte, url: lien || undefined }); else { await navigator.clipboard.writeText(`${texte} ${lien}`); E.L.copie = true; rendre(); } } catch { /* partage annulé */ }
  }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && E.feuille) { E.feuille = null; rendre(); } });

/* ---------- Démarrage : reprise d'une partie en cours ---------- */
async function demarrer() {
  E.code = (url.get('code') || '').toUpperCase().slice(0, 4);
  rendre();
  const s = mem.lire('session'), h = mem.lire('hote');
  if (!s) return;
  if (s.hote && h && h.salon.code === s.code && Date.now() - h.t < 6 * 3600e3) {
    await occuper(async () => {
      await net.caler(h.id);
      if (!await net.lire(`salons/${s.code}/meta`)) { mem.ecrire('session', null); mem.ecrire('hote', null); return; }
      demarrerHote(h.salon, h.id); session.moteur.diffuser();
    });
  } else if (!s.hote && E.nom) { await rejoindre(s.code, s.id); }
  else mem.ecrire('session', null);
}
demarrer();

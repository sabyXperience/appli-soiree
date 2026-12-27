// Dialogue avec Firebase Realtime Database par son API REST (aucune bibliothèque).
// Les valeurs sont stockées en texte JSON : Firebase supprime sinon les tableaux vides et les null.
export function creerNet(base) {
  const url = p => `${base}/${p}.json`;
  async function req(method, p, body) {
    let err;
    for (let essai = 0; essai < 3; essai++) {
      if (essai) await new Promise(r => setTimeout(r, 400 * essai));
      try {
        const r = await fetch(url(p), { method, body: body === undefined ? undefined : JSON.stringify(body) });
        if (r.ok) return await r.json();
        err = new Error('Serveur : ' + r.status);
        if (r.status < 500) break;
      } catch (e) { err = e; }
    }
    throw err;
  }
  let decalage = 0;
  return {
    lire: async p => { const v = await req('GET', p); return typeof v === 'string' ? JSON.parse(v) : v; },
    ecrire: (p, v) => req('PUT', p, JSON.stringify(v)),
    ecrirePlusieurs: (p, o) => req('PATCH', p, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)]))),
    ajouter: (p, v) => req('POST', p, JSON.stringify(v)),
    effacer: p => req('DELETE', p),
    maintenant: () => Date.now() + decalage,
    // Tous les téléphones partagent l'heure du serveur, pour des chronos identiques.
    async caler(id) {
      const a = Date.now();
      let t = await req('PUT', 'horloge/' + id, { '.sv': 'timestamp' });
      const b = Date.now();
      if (typeof t !== 'number') t = await req('GET', 'horloge/' + id);
      if (typeof t === 'number') decalage = t - (a + b) / 2;
      req('DELETE', 'horloge/' + id).catch(() => {});
    },
    // Écoute un chemin. cb(chemin relatif, valeur). Se reconnecte seul.
    ecouter(p, cb) {
      let es, vu, fini = false;
      const ouvrir = () => {
        es?.close();
        vu = Date.now();
        es = new EventSource(url(p));
        const recu = ev => {
          vu = Date.now();
          const d = JSON.parse(ev.data);
          if (!d) return;
          if (ev.type === 'patch') for (const k in d.data) cb((d.path === '/' ? '' : d.path) + '/' + k, d.data[k]);
          else cb(d.path, d.data);
        };
        es.addEventListener('put', recu);
        es.addEventListener('patch', recu);
        es.addEventListener('keep-alive', () => { vu = Date.now(); });
      };
      ouvrir();
      const garde = setInterval(() => { if (!fini && (es.readyState === 2 || Date.now() - vu > 70000)) ouvrir(); }, 3000);
      return () => { fini = true; clearInterval(garde); es.close(); };
    },
  };
}

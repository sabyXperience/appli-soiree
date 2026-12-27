// Serveur d'essai : sert l'appli et imite l'API REST + flux de Firebase Realtime Database.
// Lancer : node appli-soiree/outils/serveur.mjs   puis ouvrir http://localhost:4173
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };

export function creerServeur() {
  let base = {};
  const flux = new Set();
  let compteur = 0;
  const morceaux = p => p.split('/').filter(Boolean);
  const lire = m => m.reduce((o, k) => (o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : null), base);
  const resoudre = v => (v && typeof v === 'object' && v['.sv'] === 'timestamp' ? Date.now() : v);

  function ecrire(m, v) {
    if (!m.length) base = v ?? {};
    else {
      let o = base;
      for (const k of m.slice(0, -1)) o = (Object.hasOwn(o, k) && o[k] && typeof o[k] === 'object') ? o[k] : (o[k] = {});
      if (v === null) delete o[m.at(-1)]; else o[m.at(-1)] = v;
    }
    for (const f of flux) {
      const l = f.m;
      if (l.every((k, i) => m[i] === k)) envoyer(f, '/' + m.slice(l.length).join('/'), v);
      else if (m.every((k, i) => l[i] === k)) envoyer(f, '/', lire(l));
    }
  }
  const envoyer = (f, p, data) => f.res.write(`event: put\ndata: ${JSON.stringify({ path: p, data })}\n\n`);

  const srv = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const chemin = decodeURIComponent(url.pathname);
    if (chemin.startsWith('/db/') && chemin.endsWith('.json')) {
      const m = morceaux(chemin.slice(4, -5));
      if (m.some(k => k.startsWith('__'))) { res.writeHead(400); return res.end(); }
      if (req.method === 'GET' && (req.headers.accept || '').includes('text/event-stream')) {
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
        const f = { m, res };
        flux.add(f);
        envoyer(f, '/', lire(m));
        const t = setInterval(() => res.write('event: keep-alive\ndata: null\n\n'), 20000);
        req.on('close', () => { clearInterval(t); flux.delete(f); });
        return;
      }
      let corps = '';
      for await (const c of req) corps += c;
      let v = null, rep;
      try { v = corps ? resoudre(JSON.parse(corps)) : null; } catch { res.writeHead(400); return res.end(); }
      if (req.method === 'GET') rep = lire(m);
      else if (req.method === 'PUT') { ecrire(m, v); rep = v; }
      else if (req.method === 'PATCH') { for (const k in v) ecrire([...m, ...morceaux(k)], v[k]); rep = v; }
      else if (req.method === 'POST') { const nom = '-' + String(Date.now()) + String(++compteur).padStart(8, '0'); ecrire([...m, nom], v); rep = { name: nom }; }
      else if (req.method === 'DELETE') { ecrire(m, null); rep = null; }
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify(rep));
    }
    const f = path.join(RACINE, chemin.endsWith('/') ? chemin + 'index.html' : chemin);
    if (!f.startsWith(RACINE + path.sep)) { res.writeHead(403); return res.end(); }
    try {
      const d = await readFile(f);
      res.writeHead(200, { 'content-type': (TYPES[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-store' });
      res.end(d);
    } catch { res.writeHead(404); res.end('introuvable'); }
  });
  return srv;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 4173;
  // Uniquement ce Mac par défaut ; RESEAU=1 pour ouvrir aux téléphones du même Wi-Fi.
  creerServeur().listen(port, process.env.RESEAU ? '0.0.0.0' : 'localhost', () => console.log('http://localhost:' + port));
}

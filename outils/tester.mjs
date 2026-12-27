// Lance en même temps les tests de l'ordi et ceux des parties, une fois par langue.
import { spawn } from 'node:child_process';
const lancer = (f, LANGUE = 'fr') => new Promise(fin => { let t = ''; const p = spawn(process.execPath, ['--test', new URL(f, import.meta.url).pathname.replaceAll('%20', ' ')], { env: { ...process.env, LANGUE } }); p.stdout.on('data', d => { t += d; }); p.stderr.on('data', d => { t += d; }); p.on('close', c => { console.log(`${c ? 'ÉCHEC' : 'ok'}  ${f} ${LANGUE}`); if (c) console.log(t); fin(c); }); });
const codes = await Promise.all([lancer('ordi.test.mjs'), ...['fr', 'en', 'es', 'it', 'de', 'pt', 'xx'].map(l => lancer('parties.test.mjs', l))]);
process.exitCode = codes.some(Boolean) ? 1 : 0;

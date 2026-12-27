export const alea = n => Math.floor(Math.random() * n);
export const melanger = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = alea(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]/g, '');
export const maj = s => s[0].toUpperCase() + s.slice(1);
export const pluriel = (n, mot) => `${n} ${mot}${Math.abs(n) > 1 ? 's' : ''}`;
// Une faute de frappe est pardonnée dans les mots d'au moins 5 lettres.
export function proche(a, b) {
  [a, b] = [a, b].map(x => norm(String(x ?? '').trim().replace(/^(?:l['’]|d['’]|(?:le|la|les|un|une|des|du)\s+)/i, '')));
  if (!a || !b) return false;
  if (a === b) return true;
  if (b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const s = (x, n) => x.slice(i + n);
  return s(a, 1) === s(b, 1) || s(a, 1) === s(b, 0) || s(a, 0) === s(b, 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && s(a, 2) === s(b, 2));
}
// Les pastilles de tous les joueurs ; ceux qui n'ont pas encore répondu restent pâles.
export const presence = (x, liste) => `<div class="t-jetons">${x.J.map((_, i) => `<span class="${liste.includes(i) ? '' : 'attend'}">${x.pastille(i, 'xl')}</span>`).join('')}</div>`;

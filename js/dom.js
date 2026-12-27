// Met la page à jour sans la reconstruire : le clavier et le texte en cours de frappe restent en place.
export function peindre(cible, html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  accorder(cible, t.content);
}
const cle = n => (n.getAttribute ? n.getAttribute('data-cle') : null);
function accorder(a, b) {
  const nouveaux = [...b.childNodes];
  nouveaux.forEach((y, i) => {
    const x = a.childNodes[i];
    if (!x) a.append(y);
    else if (x.nodeName !== y.nodeName || cle(x) !== cle(y)) x.replaceWith(y);
    else if (x.nodeType === 3) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; }
    else if (x.nodeType === 1) {
      for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
      for (const at of y.attributes) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
      accorder(x, y);
    }
  });
  while (a.childNodes.length > nouveaux.length) a.lastChild.remove();
}

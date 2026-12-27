#!/bin/sh
# Copie dans www/ uniquement ce que l'appli utilise. EN_LIGNE=1 exige l'adresse Firebase.
set -eu
cd "$(dirname "$0")/.."
if [ -n "${EN_LIGNE:-}" ] && ! grep -Eq "^export const FIREBASE = 'https://[^']+'" js/config.js; then
  echo "js/config.js : l'adresse FIREBASE est vide" >&2; exit 1
fi
rm -rf www && mkdir www
cp -R index.html style.css fond.webp icone.png js www/

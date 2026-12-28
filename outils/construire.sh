#!/bin/sh
# Copie dans www/ uniquement ce que l'appli utilise. EN_LIGNE=1 exige l'adresse Firebase.
set -eu
cd "$(dirname "$0")/.."
if [ -n "${EN_LIGNE:-}" ] && ! grep -Eq "^export const FIREBASE = 'https://[^']+'" js/config.js; then
  echo "js/config.js : l'adresse FIREBASE est vide" >&2; exit 1
fi
rm -rf www && mkdir www
cp -R index.html style.css fredoka.woff2 fredoka-licence.txt fond.webp icone.png js www/
# Le même numéro dans l'appli et sur le site : l'APK sait ainsi quand une version plus récente existe.
N="${GITHUB_RUN_NUMBER:-0}"
sed -i.bak "s/VERSION = 0;/VERSION = $N;/" www/js/version.js && rm www/js/version.js.bak
grep -q "VERSION = $N;" www/js/version.js
echo "{\"v\":$N}" > www/version.json

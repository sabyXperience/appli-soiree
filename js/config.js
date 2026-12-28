// Adresse de la base Firebase (Realtime Database), par ex. "https://mon-projet-default-rtdb.europe-west1.firebasedatabase.app"
export const FIREBASE = 'https://echappatoire-soiree-default-rtdb.europe-west1.firebasedatabase.app';
// Adresse publique du site, utilisée dans les invitations envoyées depuis l'APK.
export const SITE = 'https://sabyxperience.github.io/appli-soiree/';
// Toujours la dernière version de l'APK.
export const APK = 'https://github.com/sabyXperience/appli-soiree/releases/latest/download/echappatoire.apk';
// En http (serveur d'essai sur le Mac ou le Wi-Fi) on n'utilise jamais Firebase.
export const BASE = location.protocol === 'http:' ? location.origin + '/db' : FIREBASE.replace(/\/$/, '');

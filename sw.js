// Service worker : fonctionnement hors ligne + vérification en arrière-plan (Android / Chrome).
importScripts('./gel.js');

const CACHE = 'alerte-gel-v3';
const FICHIERS = ['./', './index.html', './gel.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './badge-96.png', './installer.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms
        .filter((n) => n !== CACHE && n !== GEL.CACHE_CONFIG)
        .map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Fichiers de l'appli : réseau d'abord, copie locale si pas de connexion.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((rep) => {
        const copie = rep.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copie));
        return rep;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  );
});

// Vérification périodique, déclenchée par le téléphone quand l'appli est installée.
self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'verif-gel') e.waitUntil(GEL.verifierEtNotifier(self.registration).catch(() => {}));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((fenetres) => {
      if (fenetres.length) return fenetres[0].focus();
      return self.clients.openWindow('./');
    })
  );
});

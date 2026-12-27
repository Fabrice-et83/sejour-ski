// Garde l'écran de l'application pour l'ouvrir même avec un réseau faible. Les données ne passent jamais par ici.
var PREFIXE = 'sejour-ski-';
var COPIE = PREFIXE + '2.2';
var FICHIERS = ['./', 'config.js', 'manifest.webmanifest', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'icone-512-pleine.png'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(COPIE).then(function (c) { return c.addAll(FICHIERS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (ev) {
  // Seules les anciennes copies de cette application sont retirées.
  ev.waitUntil(caches.keys().then(function (noms) {
    return Promise.all(noms.filter(function (n) { return n.indexOf(PREFIXE) === 0 && n !== COPIE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (ev) {
  var url = new URL(ev.request.url);
  if (ev.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Le réseau d'abord, pour recevoir les nouvelles versions ; la copie s'il ne répond pas en 4 secondes.
  ev.respondWith(caches.open(COPIE).then(function (c) {
    var reseau = fetch(ev.request, { cache: 'no-cache' }).then(function (rep) {
      if (rep.ok) c.put(ev.request, rep.clone());
      return rep;
    });
    var copie = function () { return c.match(ev.request, { ignoreSearch: true }); };
    var attente = new Promise(function (suite) { setTimeout(suite, 4000); }).then(copie).then(function (r) { return r || reseau; });
    return Promise.race([reseau, attente]).catch(function () { return copie().then(function (r) { return r || Response.error(); }); });
  }));
});

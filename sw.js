/* LIFE PANEL v5 — service worker (repris de celui de la v4.9)
   Permet d'installer LIFE PANEL comme une appli, de l'ouvrir sans réseau et d'afficher ses notifications.
   · Tous les fichiers du site (la page, app.js, noyau/, modules/, styles, polices, icônes) : le réseau d'abord, en
     revalidant toujours (jamais un mélange d'anciens et de nouveaux modules) ; la copie gardée sans réseau, ou si le
     fichier n'est pas arrivé en entier en 2 secondes. Chaque réponse reçue met la copie à jour : après une première
     visite, tout le site s'ouvre hors ligne (toutes les sections sont chargées au démarrage).
   · Réseau faible (23/12) : le réseau existe mais n'aboutit pas. L'attente se
     répétait à chaque étape de l'ouverture (la page, puis ses fichiers, puis leurs styles : 9 secondes), et sans fin quand
     une réponse s'arrêtait en route. Dès qu'un fichier est venu de la copie, tous les suivants de cette page en viennent
     tout de suite (lentes) ; la page ouverte ensuite réessaie le réseau.
   · Notifications : un rappel envoyé par le robot du dépôt privé arrive chiffré ; il est affiché comme la notification
     d'une appli, même LIFE PANEL fermée. Un appui ouvre LIFE PANEL à la bonne page.
   · Jamais GitHub, Google ni aucun autre site : seulement les fichiers de LIFE PANEL.
   Depuis la bascule (24/11), il remplace celui de la v4.9 à la racine (même adresse : les abonnements aux notifications
   sont gardés). La v4.9 est retirée (23/12) : à son arrivée sur un appareil, il efface les copies qu'elle y a laissées
   (« lifepanel-… » ; seulement des fichiers du site, jamais les données). */
const CACHE = 'lp5-site';
const DELAI_RESEAU = 2000, ABANDON = 10000;   /* après 10 s, une demande sans réponse est coupée : elle gênerait les suivantes, même réseau revenu */
const lentes = new Set();   /* les pages servies par la copie (identifiants des clients) */

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.add(new Request('./', {cache:'reload'})).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys()
  .then(l => Promise.all(l.filter(k => k.startsWith('lifepanel-')).map(k => caches.delete(k)))).catch(() => {})
  .then(() => self.clients.claim())); });

self.addEventListener('fetch', e => {
  const r = e.request;
  if(r.method !== 'GET') return;
  const u = new URL(r.url);
  const portee = new URL(self.registration.scope).pathname;
  if(u.origin !== self.location.origin || !u.pathname.startsWith(portee)) return;   /* rien hors de LIFE PANEL */
  if(/^beta\//.test(u.pathname.slice(portee.length))) return;   /* la bêta avait son propre service worker */
  const cle = r.mode === 'navigate' ? new Request(u.origin + u.pathname) : r;   /* une page : ?action=… et #/… ne comptent pas */
  const page = e.resultingClientId || e.clientId;   /* la page en train de s'ouvrir, ou celle qui demande le fichier */
  /* Seulement notre copie : caches.match() cherche dans toutes, et celle de la v4.9 (« lifepanel-v4.9 »), plus ancienne, passait
     en premier avec la page d'accueil du 24/11 : hors ligne, le code d'aujourd'hui n'y trouvait pas ses fenêtres (23/12) */
  const garde = () => caches.open(CACHE).then(c => c.match(cle, {ignoreSearch:true}));
  const demander = () => fetch(r, {cache:'no-cache', signal:AbortSignal.timeout(ABANDON)}).then(async rep => {
    await rep.clone().arrayBuffer();   /* reçu en entier : une réponse commencée puis coupée ne compte pas */
    if(rep.ok && rep.type === 'basic'){ const copie = rep.clone(); caches.open(CACHE).then(c => c.put(cle, copie)); }
    return rep;
  });
  if(lentes.has(page)){ e.respondWith(garde().then(x => x || demander())); return; }
  const reseau = demander();
  e.waitUntil(reseau.catch(() => {}));   /* la copie se met à jour même si la réponse gardée a déjà servi */
  e.respondWith(new Promise(ok => {
    let fini = false;
    const servir = x => { if(!fini && x){ fini = true; ok(x); } };
    const depuisCopie = x => { if(x && !fini && page) lentes.add(page); servir(x); };
    const t = setTimeout(() => garde().then(depuisCopie), DELAI_RESEAU);
    reseau.then(rep => { clearTimeout(t); servir(rep); }, () => { clearTimeout(t); garde().then(x => x ? depuisCopie(x) : servir(Response.error())); });
  }));
});

/* --- Notifications (comme la v4.9) --- */
const pageSure = u => typeof u === 'string' && /^#\/[\w/?=&%.-]*$/.test(u) ? u : '#/aujourdhui';
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch(x){ m = {titre:'LIFE PANEL', corps:e.data ? e.data.text() : ''}; }
  e.waitUntil(self.registration.showNotification(String(m.titre || 'LIFE PANEL').slice(0, 120), {
    body:String(m.corps || '').slice(0, 500), icon:'icons/icon-192.png', badge:'icons/badge-96.png', lang:'fr',
    tag:m.tag ? String(m.tag) : undefined, renotify:!!m.tag, data:{url:pageSure(m.url)}}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = pageSure(e.notification.data && e.notification.data.url), cible = new URL('./' + url, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(l => {
    const c = l.find(x => x.url.startsWith(self.registration.scope));
    if(c){ c.postMessage({aller:url}); return c.focus(); }   /* LIFE PANEL déjà ouvert : on y va */
    return self.clients.openWindow(cible);
  }));
});

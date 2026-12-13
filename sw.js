var CACHE='planning-v1';
self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
// Réseau d'abord, copie locale si hors ligne
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(function(r){
    if(r.ok){var copie=r.clone();caches.open(CACHE).then(function(c){c.put(e.request,copie)})}
    return r;
  }).catch(function(){return caches.match(e.request,{ignoreSearch:true})}));
});

var C='aqsat-v1';
var FB='https://www.gstatic.com/firebasejs/10.12.2/';
var LOCAL=['./','./index.html','./fb.js','./manifest.json','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
var REMOTE=[FB+'firebase-app-compat.js',FB+'firebase-auth-compat.js',FB+'firebase-firestore-compat.js'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(LOCAL).then(function(){return Promise.all(REMOTE.map(function(u){return fetch(u,{mode:'no-cors'}).then(function(r){return c.put(u,r)}).catch(function(){})}))})}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==C}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){var r=e.request;if(r.method!=='GET')return;var u=new URL(r.url);
  var mine=u.origin===self.location.origin, fb=u.href.indexOf(FB)===0;if(!mine&&!fb)return;
  if(r.mode==='navigate'){
    e.respondWith(new Promise(function(res){var done=false;
      var t=setTimeout(function(){caches.match('./index.html').then(function(m){if(m&&!done){done=true;res(m)}})},3500);
      fetch(r).then(function(n){caches.open(C).then(function(c){c.put('./index.html',n.clone())});if(!done){done=true;clearTimeout(t);res(n)}})
      .catch(function(){caches.match('./index.html').then(function(m){if(!done){done=true;clearTimeout(t);res(m||Response.error())}})})}));
    return}
  e.respondWith(caches.match(r,{ignoreSearch:mine}).then(function(m){var net=fetch(r).then(function(n){if(n&&(n.ok||n.type==='opaque'))caches.open(C).then(function(c){c.put(r,n.clone())});return n}).catch(function(){return m});return m||net}));
});

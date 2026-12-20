const V='hamdeen-v1';
const SHELL=['./','./index.html','./teacher.html','./manifest.json',
             './icon-192.png','./icon-512.png','./icon-512-maskable.png'];

function abs(u){return new URL(u,self.location.href).pathname}
let shellPaths=null;
function isShell(path){
  if(!shellPaths)shellPaths=SHELL.map(abs);
  return shellPaths.indexOf(path)>=0;
}

self.addEventListener('install',function(e){
  e.waitUntil(
    caches.open(V).then(function(c){
      return Promise.all(SHELL.map(function(u){
        return c.add(new Request(u,{cache:'reload'})).catch(function(){});
      }));
    }).then(function(){return self.skipWaiting()})
  );
});

self.addEventListener('activate',function(e){
  e.waitUntil(
    caches.keys().then(function(ks){
      return Promise.all(ks.map(function(k){return k===V?null:caches.delete(k)}));
    }).then(function(){return self.clients.claim()})
  );
});

/* cache-first for the app shell only.
   everything else (Gemini API, fonts, anything with data in it) is never touched. */
self.addEventListener('fetch',function(e){
  const r=e.request;
  if(r.method!=='GET')return;
  let u;
  try{u=new URL(r.url)}catch(x){return}
  if(u.origin!==self.location.origin)return;
  if(!isShell(u.pathname))return;
  e.respondWith(
    caches.match(r).then(function(hit){
      if(hit)return hit;
      return fetch(r).then(function(res){
        if(res&&res.ok&&res.type==='basic'){
          const cp=res.clone();
          caches.open(V).then(function(c){c.put(r,cp)}).catch(function(){});
        }
        return res;
      }).catch(function(){
        return caches.match(new Request(abs('./index.html')))||caches.match('./index.html');
      });
    })
  );
});

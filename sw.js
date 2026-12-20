const V='hamdeen-v2';
const SHELL=['./','./index.html','./teacher.html','./manifest.json','./manifest-teacher.json',
             './icon-192.png','./icon-512.png','./icon-512-maskable.png',
             './icon-teacher-192.png','./icon-teacher-512.png'];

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
      return Promise.all(ks.map(function(k){return k===V?null:caches.delete(k)}))
    }).then(function(){return self.clients.claim()})
  );
});

/* Pages always come from the network first, so a new version shows up on the
   next open. Files (icons, manifests) are served from cache and refreshed in
   the background. Anything else, including the Gemini API, is never touched. */
self.addEventListener('fetch',function(e){
  const r=e.request;
  if(r.method!=='GET')return;
  let u;
  try{u=new URL(r.url)}catch(x){return}
  if(u.origin!==self.location.origin)return;

  if(r.mode==='navigate'){
    e.respondWith(
      fetch(r).then(function(res){
        try{
          const copy=res.clone();
          caches.open(V).then(function(c){c.put(r,copy)}).catch(function(){});
        }catch(x){}
        return res;
      }).catch(function(){
        return caches.match(r).then(function(hit){
          return hit||caches.match(abs('./index.html'))||caches.match('./index.html');
        });
      })
    );
    return;
  }

  if(!isShell(u.pathname))return;
  e.respondWith(
    caches.match(r).then(function(hit){
      const net=fetch(r).then(function(res){
        try{
          const copy=res.clone();
          caches.open(V).then(function(c){c.put(r,copy)}).catch(function(){});
        }catch(x){}
        return res;
      }).catch(function(){return hit});
      return hit||net;
    })
  );
});

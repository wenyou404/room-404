// Cache static Roam assets only. Never intercept login, maps, Supabase or other Room 404 pages.
const nameOfCache='roam-static-13';
const assets=['roam.html','manman.svg','hills.svg','kyoto.svg','tokyo.svg','osaka.svg','shanghai.svg','paris.svg','leaflet.js','leaflet.css','roam.css','roam.js','planner.js','itinerary.js','lookup.js','draft.js','account.js','travel.js','invite.js','board.js','records.js','ledger.js','today.js','supabase.js','strategy.js','hybrid.js','rail.js','transit.js','ai-settings.js','registration.js'];
const urls=assets.map(x=>new URL(x,self.registration.scope).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(nameOfCache).then(c=>c.addAll(urls.map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(names=>Promise.all(names.filter(k=>k.startsWith('roam-static-')&&k!==nameOfCache).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);u.search='';u.hash='';
 if(event.request.method!=='GET'||!urls.includes(u.href))return;
 event.respondWith(fetch(event.request).catch(()=>caches.open(nameOfCache).then(c=>c.match(u.href))));
});

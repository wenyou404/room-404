'use strict';
const placeSearch=(()=>{
 const cache=new Map();
 let current=null,last=0;
 function cancel(){current?.abort();current=null}
 function convert(feature){
  const p=feature.properties||{},[lon,lat]=feature.geometry?.coordinates||[];
  if(!Number.isFinite(lon)||!Number.isFinite(lat))return null;
  const name=[p.name||p.street||p.city,!p.name&&p.housenumber].filter(Boolean).join(' ').slice(0,100);
  if(!name)return null;
  const t=({restaurant:3,cafe:3,park:1,garden:1,castle:4,shrine:0,temple:5})[p.osm_value]??6;
  const desc=[...new Set([p.country,p.state,p.city,p.district,p.street].filter(s=>s&&s!==name))].join(' · ').slice(0,120);
  return {name,ll:[lat,lon],t,desc:desc||'OpenStreetMap',sourceId:'osm:'+p.osm_type+p.osm_id};
 }
 async function lookup(term,center){
  cancel();
  const q=term.normalize('NFKC').trim(),key=JSON.stringify([q,center]);
  if(cache.has(key))return cache.get(key);
  if(Date.now()-last<1200)throw Error('slow');
  last=Date.now();const controller=current=new AbortController();
  const timer=setTimeout(()=>controller.abort('timeout'),12000);
  try{
   const url=new URL('https://photon.komoot.io/api/');
   url.search=new URLSearchParams({q,limit:15,bbox:center?[center[1]-.04,center[0]-.03,center[1]+.04,center[0]+.03].join(','):''});
   if(!center)url.searchParams.delete('bbox');
   if(center&&q==='restaurant'){
    url.searchParams.set('q','restaurant');url.searchParams.set('osm_tag','amenity:restaurant');
   }
   const r=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'origin'});
   if(!r.ok)throw Error('network');
   const {features}=await r.json();
   const unique=new Map();
   for(const feature of features){
    const p=convert(feature);
    if(p)unique.set(p.sourceId,p);
   }
   const matches=[...unique.values()];
   if(cache.size>=40)cache.delete(cache.keys().next().value);
   cache.set(key,matches);
   return matches;
  }finally{clearTimeout(timer)}
 }
 function offer(text,root,choose){
  cancel();
  if(!text||text.length>120)return;
  const region=add('div','',root,'onlineSearch');
  const trigger=button('全球搜索「'+text+'」 ↗',async()=>{
   trigger.disabled=true;out.replaceChildren();out.textContent='正在查找…';
   try{
    const matches=await lookup(text);
    if(!region.isConnected)return;
    out.replaceChildren();
    if(!matches.length)out.textContent='暂无结果，试试当地名称或加上城市。';
    for(const p of matches){
     const btn=button(p.name,()=>choose(p),out);
     add('small',p.desc,btn);
    }
   }catch(e){
    if(region.isConnected)out.textContent=e.message==='slow'?'请稍等一秒再试。':'在线搜索暂不可用，可在街道地图上点选。';
   }finally{trigger.disabled=false}
  },region);
  const out=add('div','',region);out.setAttribute('role','status');
  const source=add('a','Photon · © OpenStreetMap contributors',region);
  source.href='https://www.openstreetmap.org/copyright';source.target='_blank';source.rel='noopener noreferrer';
 }
 return {offer,cancel,lookup};
})();

'use strict';
const $=id=>document.getElementById(id);
const icons={
 heart:'M12 21C-7 9 5-1 12 7C19-1 31 9 12 21Z',
 route:'M5 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5M19 22a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5M8 5h8a3.5 3.5 0 0 1 0 7H8a3.5 3.5 0 0 0 0 7h8',
 search:'M11 19a8 8 0 1 0 0-16 8 8 0 1 0 0 16M17 17l5 5',
 go:'M4 12h15m-6-6 6 6-6 6',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 fit:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5m8 0a3 3 0 1 0 0-6 3 3 0 1 0 0 6',
 stars:'M10 4Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 4ZM19 1v7m-3.5-3.5h7'
};
const icon=k=>`<svg viewBox="0 0 24 24" fill="${k==='heart'?'currentColor':'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
const drawings=[
 ['#ffe2c7','<path fill="#ff6140" d="M12 50l2-32h7l-1 32zm32 0-2-32h7l3 32zM5 9q26 6 54 0l-5 10H10zM8 25h48v6H8z"/><path fill="#ffce49" d="M28 18h8v10h-8z"/><path d="M5 9q27 5 54 0M12 49h8m24 0h8" stroke-width="5"/>'],
 ['#d9f4b7','<path stroke="#458345" stroke-width="7" d="M19 53L14 14m18 39V6m12 47 7-34"/><path fill="#7ab934" d="M31 27Q9 26 7 40q15 0 24-13Zm1-10Q46 3 59 8q-9 12-27 9Zm14 20q-15-8-17-4 4 10 17 4Z"/><path d="M12 22h7m9-1h8m-8 17h8m6 4h7" stroke="#fcf7a2"/>'],
 ['#fff0b7','<path fill="#ffb632" d="M12 49V26h40v23zM18 25V15h28v10z"/><path fill="#527557" d="M6 32l26-13 26 13-5 4H11zm6-13L32 7l20 12-4 3H16z"/><path d="M20 39v8m12-8v8m12-8v8M6 51h52M32 4v5"/>'],
 ['#ffe1d9','<path fill="#fffdf7" d="M7 29h50Q53 53 32 53T7 29Z"/><path fill="#ffbc37" d="M8 29q6-13 14-6 8-12 19-1 10-3 15 7z"/><path stroke="#ed6c49" stroke-width="5" d="M12 39h40"/><path d="M30 24L53 6M38 23l20-11"/>'],
 ['#d9edfc','<path fill="white" d="M14 52V28h6V15h24v13h7v24Z"/><path fill="#499690" d="M6 35l26-17 26 17zm6-15L32 6l20 14Z"/><path d="M7 52h50M22 41v5m10-5v10m10-10v5"/>'],
 ['#f7dcf3','<path fill="#eb6143" d="M17 51V20h30v31z"/><path fill="#526475" d="M6 39l26-12 26 12zm4-11 22-12 22 12zm4-11L32 6l18 11Z"/><path d="M9 52h46M32 3v5m-4 37h8v7h-8z"/>'],
 ['#ddf4d9','<path fill="#69bc54" d="M32 55Q-6 19 20 10q12-6 22 0 27 9-10 45Z"/><circle cx="32" cy="25" r="8" fill="white"/>']
];
function art(t,p){
 let [color,body]=drawings[t];
 if(p&&!atlas.slice(0,3).some(c=>c.bounds.contains(p.ll))){
  if([0,2,4,5].includes(t))body='<path fill="#fff8df" d="M11 24h42v27H11z"/><path fill="#73afba" d="M5 23L32 6l27 17zM6 52h52v5H6z"/><path d="M18 28v19m9-19v19m10-19v19m9-19v19"/><circle cx="32" cy="16" r="3" fill="#ffbe4b"/>';
  if(t===1)body='<path fill="#bd8555" d="M28 30h8v26h-8z"/><path fill="#70ba59" d="M18 42a12 12 0 0 1-5-23 19 19 0 0 1 38 0 12 12 0 0 1-5 23z"/><path stroke="#c1e993" stroke-width="5" d="M21 19q2-6 8-7"/>';
  if(p.name==='埃菲尔铁塔')body='<path fill="#c58d71" d="M9 56Q28 27 30 6h4q2 21 21 50H43q-11-21-22 0zM19 38h26v5H19zM25 23h14v4H25z"/>';
 }
 return `<span class="art" style="background:${color}"><svg aria-hidden="true" viewBox="0 0 64 64" stroke="#484933" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" fill="none">${body}</svg></span>`;
}
const catalog=[
 ['伏见稻荷大社',34.96714,135.77267,0,'伏见区 · 人文历史','伏見稲荷 Fushimi'],
 ['岚山竹林',35.017,135.6714,1,'岚山 · 自然风光','嵐山 Arashiyama'],
 ['金阁寺',35.03937,135.72924,2,'北区 · 人文历史','金閣寺 Kinkakuji'],
 ['锦市场',35.005,135.7647,3,'中京区 · 美食','錦市場 Nishiki'],
 ['二条城',35.0142,135.7482,4,'中京区 · 城市漫步','二條城 Nijo'],
 ['清水寺',34.99486,135.78505,5,'东山区 · 摄影','Kiyomizu'],
 ['八坂神社',35.00366,135.77855,0,'东山区 · 人文历史'],['京都御苑',35.024,135.762,1,'上京区 · 自然风光'],['京都站',34.98585,135.75877,6,'交通'],['银阁寺',35.027,135.798,2,'左京区 · 人文历史'],['京都塔',34.9875,135.7593,6,'摄影'],['东京塔',35.6586,139.7454,6,'东京 · 摄影'],['浅草寺',35.7148,139.7967,5,'东京 · 人文历史'],['河口湖',35.517,138.751,1,'山梨 · 自然风光'],['大阪城',34.6873,135.5262,4,'大阪 · 人文历史']
,['明治神宫',35.6764,139.6993,0,'东京 · 人文历史','明治神宮 Meiji'],['新宿御苑',35.6852,139.7101,1,'东京 · 公园','Shinjuku'],['涩谷十字路口',35.6595,139.7005,6,'东京 · 摄影','渋谷 Shibuya'],['上野公园',35.7156,139.7745,1,'东京 · 散步','Ueno'],['东京站',35.6812,139.7671,6,'东京 · 交通','東京駅 Tokyo'],['秋叶原站',35.6984,139.773,6,'东京 · 交通','秋葉原'],['镰仓高校前站',35.3068,139.5009,6,'镰仓 · 摄影','鎌倉'],['道顿堀',34.6687,135.5013,3,'大阪 · 美食','道頓堀'],['奈良公园',34.685,135.843,1,'奈良 · 散步'],['姬路城',34.8394,134.6939,4,'兵库 · 历史','姫路'],['大阪站',34.7025,135.4959,6,'大阪 · 交通'],['东京晴空塔',35.7101,139.8107,6,'东京 · 摄影','Skytree'],['东京迪士尼海洋',35.6267,139.885,6,'千叶 · 乐园'],['日本环球影城',34.6654,135.4323,6,'大阪 · 乐园','USJ']
].map(([name,x,y,t,desc,alias=''])=>({name,ll:[x,y],t,desc,alias}));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const small=matchMedia('(max-width:760px)'),motion=!matchMedia('(prefers-reduced-motion:reduce)').matches;
const map=L.map('map',{zoomControl:false,zoomSnap:.1,zoomDelta:.6,zoomAnimation:motion,fadeAnimation:motion,markerZoomAnimation:motion,maxZoom:19,minZoom:2});
map.attributionControl.setPrefix(false);
const atlas=[
 ['kyoto','京都',[34.947,135.643],[35.074,135.85],catalog.slice(0,6).map(p=>p.name)],
 ['tokyo','东京',[35.617,139.647],[35.752,139.855],['东京塔','浅草寺','明治神宫','新宿御苑','涩谷十字路口','上野公园']],
 ['osaka','大阪',[34.621,135.412],[34.733,135.58],['大阪城','道顿堀','日本环球影城','梅田蓝天大厦','通天阁','中之岛公园']],
 ['shanghai','上海',[31.19,121.42],[31.275,121.54],['外滩','豫园','东方明珠','武康大楼','上海博物馆','新天地']],
 ['paris','巴黎',[48.82,2.264],[48.901,2.393],['埃菲尔铁塔','卢浮宫','巴黎圣母院','凯旋门','卢森堡公园','圣心大教堂']]
].map(([id,name,sw,ne,places])=>({id,name,bounds:L.latLngBounds(sw,ne),places}));
for(const [name,x,y,t,desc] of [
 ['梅田蓝天大厦',34.7053,135.4904,6,'大阪 · 摄影'],['通天阁',34.6525,135.5063,6,'大阪 · 城市漫步'],['中之岛公园',34.692,135.508,1,'大阪 · 自然风光'],
 ['外滩',31.239,121.4901,6,'上海 · 摄影'],['豫园',31.2272,121.4921,1,'上海 · 园林'],['东方明珠',31.2397,121.4998,6,'上海 · 摄影'],['武康大楼',31.2025,121.438,4,'上海 · 城市漫步'],['上海博物馆',31.2303,121.4707,4,'上海 · 人民广场馆'],['新天地',31.218,121.475,3,'上海 · 美食'],['人民广场站',31.233,121.475,6,'上海 · 交通'],
 ['埃菲尔铁塔',48.85837,2.29448,6,'巴黎 · Tour Eiffel'],['卢浮宫',48.8606,2.3376,4,'巴黎 · Louvre'],['巴黎圣母院',48.853,2.35,5,'巴黎 · Notre-Dame'],['凯旋门',48.8738,2.295,4,'巴黎 · Arc de Triomphe'],['卢森堡公园',48.8462,2.3372,1,'巴黎 · Jardin du Luxembourg'],['圣心大教堂',48.8867,2.3431,5,'巴黎 · Sacré-Cœur'],['巴黎北站',48.8809,2.3553,6,'巴黎 · 交通']
])catalog.push({name,ll:[x,y],t,desc,alias:''});
let demo=atlas[0],activeCity=demo,bounds=demo.bounds,outer=bounds.pad(.5),poster=L.imageOverlay('kyoto.svg',outer);
for(const city of atlas)$('atlas').add(new Option(city.name+' · 插画示例',city.id));
try{demo=atlas.find(c=>c.id===localStorage.getItem('roam-demo-city'))||demo}catch{}
$('atlas').value=demo.id;
$('atlas').onchange=()=>{
 if(!sample||trip)return;
 demo=atlas.find(c=>c.id===$('atlas').value);
 try{localStorage.setItem('roam-demo-city',demo.id)}catch{}
 dismiss();query.value='';load();$('list').scrollTop=0;bounce();
};
const demoPoints=()=>demo.places.map(name=>catalog.find(p=>p.name===name));
const demoKey=()=>demo===atlas[0]?'demo':'demo-'+demo.id;
function illustration(group){
 return group.length?atlas.find(city=>group.every(p=>city.bounds.contains(p.ll))):sample?demo:null;
}
function useCity(city){
 if(!city||city===activeCity)return;
 map.removeLayer(poster);activeCity=city;bounds=city.bounds;outer=bounds.pad(.5);
 poster=L.imageOverlay(city.id+'.svg',outer);
}
const roads=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',maxZoom:19});
const pins=L.layerGroup().addTo(map);
let trip=null,actor=null;
let sample=true,items=[],daily=false,street=false,days=[],timer,attempted=false;
function say(s){
 $('toast').textContent=s;$('toast').className='show';clearTimeout(timer);
 timer=setTimeout(()=>$('toast').className='',2700);
}
roads.on('tileerror',()=>{if(street&&!attempted){attempted=true;say('街道图加载失败，请检查网络或切回插画图')}});
function bounce(){
 const d=$('duck');d.classList.remove('jump');void d.offsetWidth;d.classList.add('jump');
}
$('duck').onclick=()=>{bounce();say('嘎！今天也给散步留点时间吧。')};
function layer(real,city=illustration(items)){
 if(!real&&!city)real=true;
 if(city)useCity(city);
 street=real;map.closePopup();
 map.removeLayer(real?poster:roads);
 map.setMaxBounds(null);map.setMinZoom(2);map.setMaxZoom(real?19:15);
 if(real){
  roads.addTo(map);
 }else{
  poster.addTo(map);
  const z=map.getBoundsZoom(outer,true);
  map.setMinZoom(z);map.setMaxBounds(outer);
  map.setView(bounds.getCenter(),map.getBoundsZoom(bounds),{animate:false});
 }
 $('layer').lastElementChild.textContent=real?(city?city.name+'插画':'城市图册'):'街道地图';
 $('layer').ariaLabel=$('layer').lastElementChild.textContent;
 $('hint').textContent=real?'点地图添加地点':activeCity.name+'插画示意图 · 点空白处切换街道图';
}
function frame(group=daily?routePoints():items){
 if(!group.length){
  if(!sample&&!street)layer(true);
  if(street)map.setView([23,15],2);else layer(false);
  return;
 }
 if(!street&&group.some(p=>!bounds.contains(p.ll)))layer(true);
 map.fitBounds(group.map(p=>p.ll),{paddingTopLeft:small.matches?[40,104]:[74,150],paddingBottomRight:small.matches?[54,59]:[89,74],maxZoom:street?16:14,animate:false});
}
$('layer').onclick=()=>{
 if(street&&!illustration(items)){
  modal('城市插画图册','atlas');
  add('p','选择城市浏览插画，原清单保持不变。点击「显示全部地点」返回当前路线。');
  for(const city of atlas)button(city.name,()=>{sheet.close();useCity(city);layer(false,city)},content,'openTrip');
  return;
 }
 layer(!street);frame();
};
$('plus').onclick=()=>map.zoomIn(.6);
$('minus').onclick=()=>map.zoomOut(.6);
$('fit').onclick=()=>frame();
function key(){return 'roam-v1-'+(sample?demoKey():'personal')}
function load(){
 clearPlanning();
 items=sample?demoPoints():[];
 try{items=JSON.parse(localStorage.getItem(key()))??items}catch{}
 $('mode').textContent=sample?'使用我的清单':'查看城市示例';
 $('atlas').hidden=!sample;$('sample').hidden=sample;$('sample').textContent='本机保存';
 $('heading').textContent=sample?demo.name+'漫游':'我的旅行清单';
 daily=false;layer(!illustration(items));render();frame();
}
$('mode').onclick=()=>{if(trip){exitTrip();return}dismiss();sample=!sample;load();say(sample?'正在查看示例清单':'已切换到我的清单，仅保存在当前浏览器')};
function save(){
 subset=null;foot=null;
 try{localStorage.setItem(key(),JSON.stringify(items))}catch{say('保存失败，仅本页有效')}
 if(!items.length)daily=false;
 if(!street)layer(!illustration(items));else if(illustration(items))layer(true);
 render();
}
function toggle(p){
 if(trip){editWish(p);return}
 map.closePopup();
 if(items.includes(p)){
  items=items.filter(q=>q!==p);say('已移出清单 · '+p.name);
 }else{
  items.push(p);bounce();say('已收藏 · '+p.name);
 }
 save();
}
function focus(p){
 if(!street&&!bounds.contains(p.ll))layer(true);
 const current=(trip?.places||items).find(q=>q===p||(p.name===q.name&&map.distance(p.ll,q.ll)<10));
 if(current)p=current;
 map.stop();map.setView(p.ll,Math.max(map.getZoom(),street?15:13.5),{animate:false});
 const box=document.createElement('div');
 box.innerHTML=`<b>${esc(p.name)}</b>${esc(p.desc)}<a target="_blank" rel="noopener noreferrer" href="https://maps.apple.com/?daddr=${p.ll.join(',')}">Apple 地图导航 ↗</a><button class="green">${current?'移出清单':'＋ 加入想去清单'}</button>`;
 if(trip)box.querySelector('button').textContent=current?'查看意愿与留言':'＋ 加入旅行';
 box.querySelector('button').onclick=()=>toggle(p);
 if(trip&&current)button('查看关联攻略',()=>{map.closePopup();guides(p.id)},box);
 popup(p.ll,box,current);
 const row=$('row'+items.indexOf(p));
 if(row){row.classList.add('selected');row.scrollIntoView({block:'nearest'})}
}
function popup(ll,el,onPin){
 L.popup({offset:[0,onPin?-42:0],autoPanPaddingTopLeft:[10,small.matches?60:86],maxWidth:235}).setLatLng(ll).setContent(el).openOn(map);
}
map.on('popupclose',()=>document.querySelectorAll('.selected').forEach(r=>r.classList.remove('selected')));
map.on('click',e=>{
 if(!$('results').hidden){dismiss();return}
 if(!street){say('已切换到街道地图，请点选准确位置');layer(true);map.setView(e.latlng,15);return}
 const ll=[e.latlng.lat,e.latlng.lng];
 const form=document.createElement('form');
 form.innerHTML='<b>收藏这个位置</b><input required maxlength="45" placeholder="给地点起个名字"><button class="green">＋ 加入清单</button>';
 form.onsubmit=ev=>{
  ev.preventDefault();const name=form.querySelector('input').value.trim();
  if(name)toggle({name,ll,t:6,desc:'自定义地点'});
 };
 popup(ll,form,false);
});
function render(){
 map.closePopup();pins.clearLayers();$('list').replaceChildren();
 $('count').textContent=items.length;
 $('wishlist').classList.toggle('active',!daily);$('plan').classList.toggle('active',daily);
 $('primary').innerHTML='<i>'+icon(daily?'fit':items.length?'stars':'search')+'</i>'+(daily?'查看全部路线':items.length?'帮我规划路线':'搜索想去的地方');
 if(!daily&&items.length){
  const pick=document.createElement('button');pick.className='pickRoute';pick.onclick=pickStops;
  pick.textContent=subset?'修改勾选 · '+routePoints().length+' 站':'勾选地点规划';$('list').append(pick);
 }
 const schedule=daily?routeHeader():[];
 document.querySelector('aside').classList.toggle('planning',daily);
 days=daily?schedule.map(day=>day.stops.map(s=>s.p)):[items];
 if(!items.length)$('list').innerHTML='<p>搜一个地名，或在街道地图上点一下，收藏第一个想去的地方。</p>';
 days.forEach((group,d)=>{
  const color=['#34843e','#ed7534','#556bcd','#b84998'][d%4];
  if(daily){
   drawDay(schedule[d],d,color,schedule[d-1],schedule);
   for(const path of pathsFor(schedule[d].stops.map(s=>({...s,ll:s.p.ll})))){

   L.polyline(path,{color:'white',weight:8,interactive:false}).addTo(pins);
   L.polyline(path,{color,weight:5,dashArray:'8 10',interactive:false}).addTo(pins);
   }
  }
  group.forEach((p,n)=>{
   const i=items.indexOf(p),row=document.createElement('div');
   row.id='row'+i;row.className='row';
   row.innerHTML=`<button class="place">${art(p.t,p)}<span>${daily?n+1+'. ':''}${esc(p.name)}<small>${esc(p.desc)}</small></span></button><button class="love" aria-label="移出清单"><i>${icon('heart')}</i></button>`;
   row.firstChild.onclick=()=>focus(p);row.lastChild.onclick=()=>toggle(p);$('list').append(row);
   if(trip)decorateRow(row,p);
   if(daily)decorateStop(row,schedule[d].stops[n],color,schedule,d);
   const html=`<div class="pin">${trip?badge(p):''}${art(p.t,p)}${daily?'<em style="background:'+color+'">'+(n+1)+'</em>':''}<strong>${esc(p.name)}</strong></div>`;
   L.marker(p.ll,{title:p.name,icon:L.divIcon({className:'spot',html,iconSize:[56,84],iconAnchor:[28,small.matches?46:62]})}).on('click',()=>focus(p)).addTo(pins);
  });
  if(daily)extras(schedule[d]);
 });
 if(sample){
  const reset=document.createElement('button');reset.textContent='恢复初始示例';reset.className='day';
  reset.onclick=()=>{items=demoPoints();daily=false;layer(false);save();frame()};$('list').append(reset);
 }
}
$('wishlist').onclick=()=>{daily=false;render();$('list').scrollTop=0;frame()};
$('plan').onclick=()=>{if(!items.length)return say('先收藏一个地点吧');daily=true;render();$('list').scrollTop=0;frame();bounce()};
$('primary').onclick=()=>{if(!items.length)$('query').focus();else if(daily)frame();else $('plan').click()};
const results=$('results'),query=$('query');
function dismiss(){placeSearch.cancel();results.hidden=true;results.replaceChildren()}
function search(){
 placeSearch.cancel();
 const term=query.value.trim().toLowerCase();results.hidden=false;results.replaceChildren();
 const matches=[...new Map([...catalog,...(trip?.places||items)].map(p=>[p.ll.join()+p.name,p])).values()].filter(p=>(p.name+p.desc+p.alias).toLowerCase().includes(term));
 for(const p of matches.slice(0,15)){
  const btn=document.createElement('button');btn.type='button';btn.textContent=p.name+' · '+p.desc;
  btn.onclick=()=>{dismiss();query.blur();query.value='';focus(p)};results.append(btn);
 }
 if(!matches.length)results.textContent='本地暂无结果。可输入纬度,经度，或在街道地图上点选。';
 const pair=term.split(/[,，]/).map(Number);
 if(/^-?[\d.]+[,，]\s*-?[\d.]+$/.test(term)&&Math.abs(pair[0])<=85&&Math.abs(pair[1])<=180){
  const btn=document.createElement('button');btn.type='button';btn.textContent='定位并标记 '+term;
  btn.onclick=()=>{dismiss();query.blur();layer(true);map.setView(pair,16,{animate:false});map.fire('click',{latlng:L.latLng(pair)})};
  results.replaceChildren(btn);
 }else{
  placeSearch.offer(query.value.trim(),results,p=>{
   dismiss();query.blur();query.value='';
   const known=(trip?.places||items).find(q=>q.sourceId===p.sourceId);
   if(!street)layer(true);
   focus(known||p);
  });
 }
}
query.onfocus=query.oninput=search;
$('finder').onsubmit=e=>{e.preventDefault();search();const local=results.querySelectorAll(':scope > button');
 if(local.length===1)local[0].click();
 else if(!local.length)results.querySelector('.onlineSearch button')?.click()};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#finder'))dismiss()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()});
let lastWidth=0;
new ResizeObserver(()=>{
 const width=$('map').clientWidth;
 if(width===lastWidth)return;
 lastWidth=width;
 map.invalidateSize();
 if(!street)map.setMinZoom(map.getBoundsZoom(outer,true));
 if(!document.querySelector(".leaflet-popup"))frame();
}).observe($('map'));
small.onchange=render;
load();

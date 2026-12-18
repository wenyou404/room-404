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
function art(t){
 const [color,body]=drawings[t];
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
const map=L.map('map',{zoomControl:false,zoomSnap:.1,zoomDelta:.6,zoomAnimation:motion,fadeAnimation:motion,markerZoomAnimation:motion,maxZoom:19,minZoom:3});
map.attributionControl.setPrefix(false);
const bounds=L.latLngBounds([34.947,135.643],[35.074,135.85]);
const outer=bounds.pad(.5);
const poster=L.imageOverlay('kyoto.svg',outer);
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
function layer(real){
 street=real;map.closePopup();
 map.removeLayer(real?poster:roads);
 map.setMaxBounds(null);map.setMinZoom(3);map.setMaxZoom(real?19:15);
 if(real){
  roads.addTo(map);
 }else{
  poster.addTo(map);
  const z=map.getBoundsZoom(outer,true);
  map.setMinZoom(z);map.setMaxBounds(outer);
  map.setView(bounds.getCenter(),map.getBoundsZoom(bounds),{animate:false});
 }
 $('layer').lastElementChild.textContent=real?'京都插画':'街道地图';
 $('layer').ariaLabel=real?'切换到京都插画':'切换到街道地图';
 $('hint').textContent=real?'点地图添加地点':'京都插画示意图 · 点空白处切换街道图';
}
function frame(group=items){
 if(!group.length){
  if(street)map.setView([36.4,137.7],5);else layer(false);
  return;
 }
 if(!street&&group.some(p=>!bounds.contains(p.ll)))layer(true);
 map.fitBounds(group.map(p=>p.ll),{paddingTopLeft:small.matches?[40,104]:[74,150],paddingBottomRight:small.matches?[54,59]:[89,74],maxZoom:street?16:14,animate:false});
}
$('layer').onclick=()=>{layer(!street);if(street)frame()};
$('plus').onclick=()=>map.zoomIn(.6);
$('minus').onclick=()=>map.zoomOut(.6);
$('fit').onclick=()=>frame();
function key(){return 'roam-v1-'+(sample?'demo':'personal')}
function load(){
 items=sample?catalog.slice(0,6):[];
 try{items=JSON.parse(localStorage.getItem(key()))??items}catch{}
 $('mode').textContent=sample?'使用我的清单':'查看京都示例';
 $('sample').textContent=sample?'日本 · 示例旅行':'本机保存';
 $('heading').textContent=sample?'京都漫游':'日本自由行';
 daily=false;layer(!sample||items.some(p=>!bounds.contains(p.ll)));render();frame();
}
$('mode').onclick=()=>{if(trip){exitTrip();return}dismiss();sample=!sample;load();say(sample?'正在查看示例清单':'已切换到我的清单，仅保存在当前浏览器')};
function save(){
 try{localStorage.setItem(key(),JSON.stringify(items))}catch{say('保存失败，仅本页有效')}
 if(!items.length)daily=false;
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
 const schedule=daily?routeHeader():[];
 document.querySelector('aside').classList.toggle('planning',daily);
 days=daily?schedule.map(day=>day.stops.map(s=>s.p)):[items];
 if(!items.length)$('list').innerHTML='<p>搜一个地名，或在街道地图上点一下，收藏第一个想去的地方。</p>';
 days.forEach((group,d)=>{
  const color=['#34843e','#ed7534','#556bcd','#b84998'][d%4];
  if(daily){
   drawDay(schedule[d],d,color,schedule[d-1]);
   for(const path of pathsFor(schedule[d].stops.map(s=>({...s,ll:s.p.ll})))){

   L.polyline(path,{color:'white',weight:8,interactive:false}).addTo(pins);
   L.polyline(path,{color,weight:5,dashArray:'8 10',interactive:false}).addTo(pins);
   }
  }
  group.forEach((p,n)=>{
   const i=items.indexOf(p),row=document.createElement('div');
   row.id='row'+i;row.className='row';
   row.innerHTML=`<button class="place">${art(p.t)}<span>${daily?n+1+'. ':''}${esc(p.name)}<small>${esc(p.desc)}</small></span></button><button class="love" aria-label="移出清单"><i>${icon('heart')}</i></button>`;
   row.firstChild.onclick=()=>focus(p);row.lastChild.onclick=()=>toggle(p);$('list').append(row);
   if(trip)decorateRow(row,p);
   if(daily)decorateStop(row,schedule[d].stops[n],color);
   const html=`<div class="pin">${trip?badge(p):''}${art(p.t)}${daily?'<em style="background:'+color+'">'+(n+1)+'</em>':''}<strong>${esc(p.name)}</strong></div>`;
   L.marker(p.ll,{title:p.name,icon:L.divIcon({className:'spot',html,iconSize:[56,84],iconAnchor:[28,small.matches?46:62]})}).on('click',()=>focus(p)).addTo(pins);
  });
  if(daily)extras(schedule[d]);
 });
 if(sample){
  const reset=document.createElement('button');reset.textContent='恢复初始示例';reset.className='day';
  reset.onclick=()=>{items=catalog.slice(0,6);daily=false;layer(false);save();frame()};$('list').append(reset);
 }
}
$('wishlist').onclick=()=>{daily=false;render();$('list').scrollTop=0;frame()};
$('plan').onclick=()=>{if(!items.length)return say('先收藏一个地点吧');daily=true;render();$('list').scrollTop=0;frame();bounce()};
$('primary').onclick=()=>{if(!items.length)$('query').focus();else if(daily)frame();else $('plan').click()};
const results=$('results'),query=$('query');
function dismiss(){japanSearch.cancel();results.hidden=true;results.replaceChildren()}
function search(){
 japanSearch.cancel();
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
  japanSearch.offer(query.value.trim(),results,p=>{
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

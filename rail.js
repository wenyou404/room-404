'use strict';
// Local transit worker. Tokyo uses published service calendars; Kansai uses selected corridors only.
const Rail=(()=>{
const meters=(a,b)=>Math.round(111195*Math.hypot(a[0]-b[0],(a[1]-b[1])*Math.cos((a[0]+b[0])*Math.PI/360)));
const walk=m=>Math.ceil(m*1.28/70);
const ll=s=>s.slice(1,3);
function fare(legs){
 const km=legs.reduce((n,l)=>n+l.km,0);
 if(legs.length===1&&legs[0].agency==='KyotoBus')return 230;
 if(!legs.every(l=>l.km>0))return null;
 const bands=legs.every(l=>l.agency==='TokyoMetro')?[[6,180],[11,210],[19,260],[27,300],[40,330]]:
  legs.every(l=>l.agency==='Toei'&&['A','E','I','S'].includes(l.code))?[[4,180],[9,220],[15,280],[21,330],[27,380]]:[];
 return bands.find(([to])=>km<=to)?.[1]??null;
}
function kansai(){
 const stations=[],routes=[],patterns=[],indices=new Map();
 // Selected boarding points, not an exhaustive list of stops. Times are planning estimates.
 function line(name,agency,color,points){
  const route=routes.push(['',name,color,agency])-1;
  const ids=points.map(([n,x,y])=>{
   if(!indices.has(n))indices.set(n,stations.push([n,x,y,'',-1])-1);
   return indices.get(n);
  });
  for(const rev of [false,true]){
   const seq=ids.map((id,i)=>[id,points[i][3],points[i][3],0]);
   if(rev){const total=seq.at(-1)[1];seq.reverse().forEach(s=>s[1]=s[2]=total-s[1])}
   patterns.push([0,route,stations[seq.at(-1)[0]][0]+' 方向',seq,null]);
  }
 }
 const k=['京都',34.98585,135.75877,0],o=['大阪',34.7025,135.4959,0];
 line('京都市巴士 205','KyotoBus','248868',[['京都駅前',34.9874,135.7586,0],['西大路七条',34.9895,135.7318,12],['西ノ京円町',35.0187,135.7307,26],['金閣寺道',35.0395,135.7341,42]]);
 line('京都市巴士 206','KyotoBus','298858',[['京都駅前',34.9874,135.7586,0],['博物館三十三間堂前',34.9906,135.7717,10],['五条坂',34.9958,135.7768,17],['清水道',34.998,135.7766,20],['祇園',35.0036,135.778,25]]);
 line('JR 嵯峨野線','JR','993967',[k,['梅小路京都西',34.9876,135.743,3],['丹波口',34.995,135.742,5],['二条',35.0109,135.742,8],['円町',35.0182,135.7302,11],['花園',35.0185,135.7186,13],['太秦',35.017,135.700,16],['嵯峨嵐山',35.0188,135.6812,19]]);
 line('JR 奈良線 · 普通','JR','a16c39',[k,['東福寺',34.9813,135.7698,3],['稲荷',34.967,135.7706,6]]);
 line('地下鉄 烏丸線','Metro','49873b',[k,['五条',34.995,135.7597,2],['四条',35.0038,135.7595,4],['烏丸御池',35.0106,135.7596,6],['丸太町',35.0164,135.7596,8],['今出川',35.0297,135.7594,11],['鞍馬口',35.0371,135.7592,13],['北大路',35.0444,135.7586,15]]);
 line('地下鉄 東西線','Metro','d85c37',[['二条',35.0109,135.742,0],['二条城前',35.0118,135.7504,2],['烏丸御池',35.0106,135.7596,4],['京都市役所前',35.0111,135.7687,6],['三条京阪',35.009,135.773,8],['東山',35.009,135.780,10]]);
 line('JR 京都線 · 新快速','JR','3978ba',[o,['新大阪',34.7335,135.5001,5],['高槻',34.8517,135.617,17],[...k.slice(0,3),30]]);
 line('JR 大阪環状線','JR','c74236',[['大阪城公園',34.6886,135.5346,0],['京橋',34.696,135.534,3],['桜ノ宮',34.705,135.52,6],['天満',34.7049,135.512,8],[...o.slice(0,3),11],['福島',34.6965,135.486,14],['野田',34.689,135.475,16],['西九条',34.6826,135.466,18]]);
 line('JR ゆめ咲線','JR','396db7',[['西九条',34.6826,135.466,0],['安治川口',34.673,135.444,4],['ユニバーサルシティ',34.668,135.438,6]]);
 line('Osaka Metro 御堂筋線','Metro','c74236',[['新大阪',34.7335,135.5001,0],['梅田',34.702,135.498,7],['淀屋橋',34.692,135.501,10],['本町',34.683,135.5,12],['心斎橋',34.675,135.5,14],['なんば',34.666,135.501,17],['動物園前',34.648,135.505,22],['天王寺',34.647,135.514,25]]);
 return {stations,routes,patterns};
}
function plan(db,a,b,date,start){
 const {stations:ss,routes,patterns}=db,day=date.replaceAll('-','');
 if(db.range&&(day<db.range[0]||day>db.range[1]))throw Error('超出东京时刻表有效期（2026-12-14 至 2027-12-14）');
 const active=db.days?.map(ds=>ds[(new Date(date).getUTCDay()+6)%7])||[1];
 for(const [d,s,v] of db.exceptions||[])if(d===day)active[s]=v;
 const graph=ss.map(()=>[]),stops=new Set();
 for(const [service,line,head,seq,times] of patterns){
  if(!active[service])continue;
  for(const [id] of seq)stops.add(id);
 }
 const access=[],exit=[],options=[];
 for(const i of stops){
  const m=meters(a,ll(ss[i]));
  if(m<1450)access[i]={time:start+walk(m)+3,walk:walk(m),legs:[],approach:walk(m)};
  exit[i]=meters(b,ll(ss[i]));
  for(const j of stops){
   if(i===j)continue;
   const dy=Math.abs(ss[i][1]-ss[j][1]);
   if(dy>.009)continue;
   const dist=meters(ll(ss[i]),ll(ss[j]));
   if(dist<260||(ss[i][4]>=0&&ss[i][4]===ss[j][4]))graph[i].push([j,Math.max(6,walk(dist)+4)]);
  }
 }
 let ready=access;
 for(let round=0;round<4;round++){
  const arrivals=[];
  for(const [service,line,head,seq,times] of patterns){
   if(!active[service])continue;
   let boarded=null,origin=Infinity,at;
   for(let i=0;i<seq.length;i++){
    const [id,arr,dep]=seq[i];
    if(boarded&&origin+arr<(arrivals[id]?.time??Infinity)){
     arrivals[id]={time:origin+arr,boarded,line,head,seq,at,i,origin};
    }
    const here=ready[id];
    if(!here||here.time-dep>=origin||here.legs.at(-1)?.line===line)continue;
    const first=times?times.find(t=>t+dep>=here.time):here.time-dep+8;
    if(first!=null&&first<origin){origin=first;at=i;boarded=here}
   }
  }
  const next=[];
  arrivals.forEach(({time,boarded,line,head,seq,at,i,origin},id)=>{
   const [code,name,color,agency]=routes[line];
   const leg={line,code,name,color,agency,head,depart:origin+seq[at][2],arrive:time,approach:boarded.approach,
    stops:seq.slice(at,i+1).map(([n])=>ss[n]),km:(seq[i][3]-seq[at][3])/1000};
   const legs=[...boarded.legs,leg];
   if(exit[id]<1450){
    const tail=walk(exit[id]),end=time+tail;
    options.push({legs,tail,end,start,walk:boarded.walk+tail,fare:fare(legs),scheduled:!!db.range});
   }
   for(const [n,gap] of [[id,6],...graph[id]]){
    if(time+gap<(next[n]?.time??Infinity))next[n]={time:time+gap,legs,walk:boarded.walk+gap,approach:gap};
   }
  });
  ready=next;
 }
 const best=new Map();
 for(const v of options.sort((x,y)=>x.end-y.end||x.walk-y.walk)){
  const sig=v.legs.map(l=>[l.line,l.stops[0][0],l.stops.at(-1)[0]].join(':')).join('/');
  if(!best.has(sig))best.set(sig,v);
 }
 const choices=[...best.values()].filter(p=>new Set(p.legs.map(l=>l.line)).size===p.legs.length);
 return choices.filter(v=>v.end<=choices[0].end+45).slice(0,24);
}
return {plan,kansai,fare};
})();
if(typeof module!=='undefined')module.exports=Rail;
else{
 let tokyo;
 self.onmessage=async({data:{a,b,date,start}})=>{
  try{
   const east=[a,b].every(([x,y])=>x>34&&x<37.5&&y>138&&y<141.5);
   const west=[a,b].every(([x,y])=>x>34.5&&x<35.15&&y>135.32&&y<135.9);
   if(!east&&!west)throw Error('本地线路库暂未覆盖这段路程，可在交通对比中补录。');
   if(east&&!tokyo){
    const r=await fetch('./tokyo-rail.gz');
    if(!r.ok)throw Error('时刻表下载失败，请稍后重试');
    const bytes=await r.arrayBuffer();
    tokyo=await new Response(new Uint8Array(bytes)[0]===31?new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')):bytes).json();
   }
   self.postMessage({plans:Rail.plan(east?tokyo:Rail.kansai(),a,b,date,start)});
  }catch(e){self.postMessage({error:e.message})}
 };
}

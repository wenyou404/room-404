'use strict';
function japaneseName(p){
 const jp=p.votes?.find(v=>v.details?.['日文名'])?.details['日文名'];
 return jp||({'伏见稻荷大社':'伏見稲荷大社','岚山竹林':'嵐山 竹林の小径','金阁寺':'金閣寺','锦市场':'錦市場','二条城':'二条城','清水寺':'清水寺','八坂神社':'八坂神社','京都御苑':'京都御苑','京都站':'京都駅','银阁寺':'銀閣寺','京都塔':'京都タワー','东京塔':'東京タワー','浅草寺':'浅草寺','河口湖':'河口湖','大阪城':'大阪城','明治神宫':'明治神宮','新宿御苑':'新宿御苑','涩谷十字路口':'渋谷スクランブル交差点','上野公园':'上野公園','东京站':'東京駅','秋叶原站':'秋葉原駅','镰仓高校前站':'鎌倉高校前駅','道顿堀':'道頓堀','奈良公园':'奈良公園','姬路城':'姫路城','大阪站':'大阪駅','东京晴空塔':'東京スカイツリー','东京迪士尼海洋':'東京ディズニーシー','日本环球影城':'ユニバーサル・スタジオ・ジャパン'})[p.name]||'';
}
function delayedStops(stops,marks,delay){
 let late=delay;
 return stops.filter(s=>!marks[s.id]).map(s=>{
  const conflict=late>0&&(s.locked||s.meet);
  if(conflict)late=0;
  return {...s,eta:s.arrive+late,conflict};
 });
}
function reorderRemaining(stops,dist,order=[]){
 const result=stops.slice();
 const fixed=s=>s.meet||s.locked||s.free||s.meal||s.who?.length;
 for(let i=0;i<result.length;){
  if(fixed(result[i])){i++;continue}
  let j=i+1;
  while(j<result.length&&!fixed(result[j]))j++;
  const segment=result.slice(i,j),before=result[i-1],after=result[j];
  const length=seq=>[...seq,after].reduce((n,s,k)=>{
   const prev=k?seq[k-1]:before;
   return n+(s&&prev?dist(prev,s):0);
  },0);
  let best=segment;
  if(order.length)best=segment.slice().sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
  else if(segment.length<=20){
   for(let pass=0;pass<3;pass++)for(let a=0;a<segment.length;a++)for(let b=a+1;b<segment.length;b++){
    const trial=best.slice();[trial[a],trial[b]]=[trial[b],trial[a]];
    if(length(trial)+.01<length(best))best=trial;
   }
  }
  if(best.some((s,n)=>s!==segment[n])){
   let eta=segment[0].eta;
   const updates=best.map((s,n)=>{
    if(n)eta+=Math.max(0,segment[n].eta-segment[n-1].eta-segment[n-1].minutes);
    const row={...s,eta};eta+=s.minutes;return row;
   });
   if(!after||eta<=after.eta)result.splice(i,j-i,...updates);
  }
  i=j;
 }
 return result;
}
if(typeof module!=='undefined')module.exports={delayedStops,japaneseName,reorderRemaining};
else{
 $('today').onclick=()=>today();
 window.addEventListener('online',()=>{if(trip)syncCheckins()});
 if('serviceWorker'in navigator)navigator.serviceWorker.register('./offline.js',{scope:'./'}).catch(()=>{});
}
function remember(key,obj){
 try{localStorage.setItem(key,JSON.stringify(obj));return true}catch{return false}
}
function remembered(key){
 try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
let pushing=false,queued=false;
async function syncCheckins(){
 if(!trip||!navigator.onLine)return;
 if(pushing){queued=true;return}
 const key='marks-'+tripKey(),session=generation;
 pushing=true;
 try{
  for(const [id,row] of Object.entries(remembered(key)||{})){
   if(!row.pending||session!==generation)continue;
   try{await request('save_record',{kind:'progress',id,data:row.data})}
   catch(e){
    if(e.message!=='stale_record')throw e;
    const list=await request('list_records',{kind:'progress'});
    if(!list.some(x=>x.id===id))throw e;
   }
   if(session!==generation)return;
   const records=remembered(key)||{};
   if(records[id])records[id].pending=false;
   remember(key,records);
  }
 }catch(e){if(e.message==='no_access'&&generation===session)exitTrip()}
 finally{pushing=false;checkinStatus();if(queued){queued=false;syncCheckins()}}
}
function checkinStatus(){
 if(!trip||!$('checkinState'))return;
 const pending=Object.values(remembered('marks-'+tripKey())||{}).filter(r=>r.pending).length;
 $('checkinState').textContent=pending?'待同步 '+pending+' 条 · 点此重试':'个人记录已同步 · 刷新';
}
async function today(record=null,chosen=0){
 const session=generation,cacheKey='offline-'+tripKey(),markKey='marks-'+tripKey(),ticket=++toolEpoch;
 modal('出发啦','today');
 const active=()=>generation===session&&ticket===toolEpoch&&view==='today'&&sheet.open;
 add('p','正在读取确认版…');
 let offline=false;
 try{
  if(!navigator.onLine)throw Error('offline');
  if(!record)record=(await request('plans')).final;
  if(!active())return;
  if(!record){
   modal('出发啦','today');add('p','请先由创建者确认共享行程。');button('查看共享行程',()=>openBoard());return;
  }
  const remote=await request('list_records',{kind:'progress'});
  if(!active())return;
  const current=remembered(markKey)||{};
  for(const r of remote)current[r.id]={data:r.data,pending:false};
  remember(markKey,current);
 }catch(e){
  if(!active())return;
  if(e.message==='no_access'){exitTrip();return}
  offline=true;record=remembered(cacheKey);
 }
 if(!active())return;
 modal('出发啦','today');
 if(!record){add('p','还没有本机缓存。联网打开一次确认版后可保存当天文字行程。');return}
 const {plan}=record;
 const dayOfTrip=plan.date?Math.floor((Date.parse(travelDate())-Date.parse(plan.date))/86400000)+1:1;
 const day=offline?record.selected:chosen||Math.max(1,Math.min(plan.stops.at(-1).day,dayOfTrip));
 const stops=plan.stops.filter(s=>s.day===day&&(!s.who?.length||s.who.includes(actor)));
 if(!offline){
  const cache={id:record.id,selected:day,at:Date.now(),plan:{date:plan.date,stops:stops.map(({who,...s})=>s)}};
  if(remember(cacheKey,cache))try{sessionStorage.setItem('roam-recent',cacheKey)}catch{}
  const select=pick(content,'查看日期',Array.from({length:plan.stops.at(-1).day},(_,i)=>i+1).map(n=>[n,'第 '+n+' 天　'+scheduleDate(plan.date,n-1)]),day);
  select.onchange=()=>today(record,+select.value);
 }else add('p','离线缓存 · 第 '+day+' 天 · '+new Date(record.at).toLocaleString());
 const sync=button('',async()=>{await syncCheckins();if(active())today(null,day)});
 sync.id='checkinState';
 const display=add('div','');
 function mark(s,state){
  const data={plan:record.id,day,stop:s.id,value:state,at:Date.now()};
  const rows=remembered(markKey)||{};
  rows[crypto.randomUUID()]={pending:true,data};
  if(!remember(markKey,rows))return warn('无法存储，请检查浏览器权限。');
  paint();syncCheckins();
 }
 function paint(){
  display.replaceChildren();checkinStatus();
  const marks={};let delay=0,order=[];
  Object.values(remembered(markKey)||{}).map(r=>r.data).filter(d=>d.plan===record.id&&d.day===day).sort((a,b)=>a.at-b.at).forEach(d=>{
   if(d.stop==='order')order=d.value;else if(d.stop==='delay')delay=Number(d.value);else marks[d.stop]=d.value;
  });
  let left=delayedStops(stops,marks,delay);
  if(Array.isArray(order)&&order.length)left=reorderRemaining(left,kmBetween,order);
  const s=left[0];
  if(s){
   const box=add('div','',display,'linkPanel nextStop');
   add('small',(s.meet?'全员会合':'下一站')+' · 预计 '+RoamPlan.clock(s.eta)+' 到达',box);
   add('h2',s.name,box);add('p',s.jp||'可在地点资料补充当地名称',box);
   add('p','建议停留 '+s.minutes+' 分钟',box);
   const link=add('a','打开 Apple 地图 ↗',box);link.href='https://maps.apple.com/?daddr='+s.ll.join(',');link.target='_blank';link.rel='noopener noreferrer';
   if(left[1]&&!offline)button('查到 '+left[1].name+' 的交通',()=>{
    railSheet(s,left[1],[{offset:day-1,stops:[{p:s,end:s.eta+s.minutes}]}],0,false,null,{date:plan.date,back:()=>today(record,day)});
   },box,'railLaunch');
   const locate=button('查看直线距离',()=>{
    if(!navigator.geolocation)return warn('无法定位，仍可手动导航。');
    navigator.geolocation.getCurrentPosition(pos=>{locate.textContent='相距 '+kmBetween(s,{ll:[pos.coords.latitude,pos.coords.longitude]}).toFixed(1)+' km'},()=>{locate.textContent='未获取定位，可手动导航'},{timeout:7000});
   },box);
   const actions=add('div','',box,'flex');
   button('已到达',()=>mark(s,'已到达'),actions,'green');button('跳过',()=>mark(s,'已跳过'),actions);
   const extra=add('div','',display,'dayTabs');
   button('当天攻略',()=>guides(s.id,plan.date?new Date(Date.parse(plan.date)+(day-1)*86400000).toISOString().slice(0,10):''),extra);
   button('记账',()=>ledger(),extra);
   const shift=pick(display,'剩余行程延后（仅自己）',[0,10,15,20,30,45,60,90,120,180].map(n=>[n,n+' 分钟']),delay);
   shift.onchange=()=>mark({id:'delay'},+shift.value);
   if(left.length>1)button('重排剩余路线',()=>{
    const optimized=reorderRemaining(left,kmBetween);
    if(optimized.every((s,i)=>s.id===left[i].id))return warn('保留固定时间后，没有找到更短的路线。');
    if(confirm('仅调整自己的顺序，营业时间请另行核对。\n'+optimized.map(x=>RoamPlan.clock(x.eta)+' '+x.name).join(' → ')))mark({id:'order'},optimized.map(x=>x.id));
   },display);
   if(order.length)button('恢复原顺序',()=>mark({id:'order'},[]),display);
  }else add('p',stops.length?'今天的行程已完成。':'今天没有分配给你的站点。',display);
  add('h3','今日路线',display);
  for(const stop of [...stops.filter(x=>marks[x.id]),...left]){
   const rest=left.find(x=>x.id===stop.id),row=add('div','',display,'entry');
   add('strong',RoamPlan.clock(rest?.eta??stop.arrive)+'　'+stop.name+(stop.meet?' · 会合':stop.locked?' · 锁定':''),row);
   if(rest?.conflict)add('p','已保留固定时间，请核对是否赶得上。',row,'concerns');
   if(marks[stop.id])button(marks[stop.id]+' · 撤销',()=>mark(stop,''),row);
  }
 }
 paint();syncCheckins();
}
function offlineReader(){
 if(navigator.onLine)return;
 let key;try{key=sessionStorage.getItem('roam-recent')}catch{return}
 if(!key)return;
 const cache=remembered(key);
 if(!cache)return;
 modal('离线 · 最近一天','recent');
 add('p','缓存于 '+new Date(cache.at).toLocaleString()+'，联网后请重新打开旅行。');
 const marks=remembered(key.replace(/^offline-/,'marks-'))||{},done={};
 let delay=0,order=[];
 for(const e of Object.values(marks).map(r=>r.data).filter(d=>d.plan===cache.id&&d.day===cache.selected).sort((a,b)=>a.at-b.at)){
  if(e.stop==='delay')delay=Number(e.value);else if(e.stop==='order')order=e.value;else done[e.stop]=e.value;
 }
 const route=delayedStops(cache.plan.stops,done,delay);
 for(const s of order.length?reorderRemaining(route,kmBetween,order):route)add('p',RoamPlan.clock(s.eta)+'　'+s.name+' '+(s.jp||''));
 for(const s of cache.plan.stops)if(done[s.id])add('p',done[s.id]+' · '+s.name);
 add('p','待同步 '+Object.values(marks).filter(r=>r.pending).length+' 条');
}
if(typeof window!=='undefined')window.addEventListener('load',offlineReader);

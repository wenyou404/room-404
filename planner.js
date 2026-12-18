'use strict';
// The planner uses minutes since midnight and straight-line kilometres.
// It never writes members' wishes or sends coordinates to a routing API.
const RoamPlan=(()=>{
 const modes=[
  {label:'悠闲',limit:3,buffer:35,end:1080},
  {label:'均衡',limit:4,buffer:20,end:1140},
  {label:'紧凑',limit:5,buffer:10,end:1200}
 ];
 const clock=m=>(m>=1440?'次日 ':'')+String(Math.floor(m%1440/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 const parseTime=s=>{
  const match=String(s).trim().match(/^([01]?\d|2[0-3])[:：]([0-5]\d)$/);
  return match?60*Number(match[1])+Number(match[2]):null;
 };
 function duration(s){
  const match=String(s).trim().match(/^(\d+(?:\.\d+)?)\s*(小时|h|分钟|分|min)?$/i);
  if(!match)return 0;
  return Math.round(+match[1]*(/小时|h/i.test(match[2])?60:1));
 }
 function describe(p){
  const vs=p.votes||[],values=k=>vs.map(v=>v.details?.[k]).filter(Boolean);
  const raw=values('预约时间').map(String),dates=[...new Set(raw.map(s=>s.match(/^\d{4}-\d\d-\d\d(?=\s)/)?.[0]).filter(Boolean))];
  const reservations=raw.map(s=>s.replace(/^\d{4}-\d\d-\d\d\s+/,'')),times=[...new Set(reservations.map(parseTime).filter(t=>t!==null))];
  const hours=values('营业时间与休息日').map(String);
  const spans=hours.map(s=>s.match(/\d{1,2}[:：]\d{2}\s*[-–—~至]\s*\d{1,2}[:：]\d{2}/)?.[0]||s),windows=spans.map(s=>s.split(/\s*[-–—~至]\s*/).map(parseTime))
   .filter(w=>w.length===2&&w[0]!=null&&w[1]>w[0]);
  const lengths=values('停留时长').map(duration);
  const minutes=Math.max(0,...lengths)||(/迪士尼|环球影城/.test(p.name)?420:[90,120,90,60,90,100,75][p.t]||75);
  const priority=vs.some(v=>v.level==='必去')?3:!vs.length||vs.some(v=>v.level==='想去')?2:vs.some(v=>v.level==='顺路')?1:0;
  const notes=[];
  if(reservations.some(s=>parseTime(s)===null))notes.push('预约含日期或格式不明，请核对');
  if(windows.length<spans.length)notes.push('请核对营业日与时段');
  if(lengths.includes(0))notes.push('停留时长未识别');
  const cost=Number(values('门票')[0]),photo=parseTime(values('摄影时刻')[0]);
  return {p,minutes,priority,cost,photo,closed:[...values('休息日'),...hours.filter(s=>/休|闭/.test(s))].join(' '),date:dates[0],at:times[0],conflict:times.length>1||dates.length>1,
   open:Math.max(0,...windows.map(w=>w[0])),close:Math.min(1440,...windows.map(w=>w[1])),notes};
 }
 const travel=km=>km===0?0:Math.ceil((km<=1.2?km*16:15+km*4)/5)*5;
 function dateAt(start,index){
  return start?new Date(Date.parse(start)+86400000*index).toISOString().slice(0,10):'';
 }
 function unavailable(s,date){
  if(!date)return '';
  if(s.date&&s.date!==date)return '预约日期为 '+s.date;
  if(s.closed.includes(date)||s.closed.includes('周'+'日一二三四五六'[new Date(date).getUTCDay()]))return '当天休息';
  return '';
 }
 function plan(points,distance,mode=0,start=570,limit=0,opt={}){
  const goal=opt.goal||'松弛',origin=opt.airport||opt.hotel;
  const pace=modes[mode],days=[],issues=[];
  const remaining=points.map(describe).sort((a,b)=>
   Number(!!b.date)-Number(!!a.date)||Number(b.at!=null)-Number(a.at!=null)||b.priority-a.priority||
   (b.p.votes?.length||0)-(a.p.votes?.length||0)||a.p.ll[1]-b.p.ll[1]||a.p.ll[0]-b.p.ll[0]||a.p.name.localeCompare(b.p.name));
  // Try every insertion position, keeping existing stops feasible.
  function evaluate(order){
   if(order.some((s,i)=>i&&s.p===opt.airport))return null;
   const dates=new Set(order.map(s=>s.date).filter(Boolean));
   if(opt.date&&!dates.size&&order.length>1&&order.some(s=>s.closed)){
    const allowed=Math.min(366,limit||366);
    let i=0;
    while(i<allowed&&order.some(s=>unavailable(s,dateAt(opt.date,i))))i++;
    if(i===allowed)return null;
   }
   if(dates.size>1||dates.size&&order.some(s=>unavailable(s,[...dates][0])))return null;
   let time=start,km=0,lunch=false;
   const stops=[];
   for(const s of order){
    const prev=stops.at(-1),leg=prev?distance(prev.p,s.p):0;
    const ride=prev&&(opt.legs?.[JSON.stringify([prev.p.id,s.p.id])]||opt.legs?.[JSON.stringify([prev.p.ll,s.p.ll])]);
    km+=ride?.km??leg;
    const gap=prev?pace.buffer+(ride?.time??travel(leg)):0;
    let arrive=Math.max(time+gap,s.open);
    const meal=!lunch&&!!prev&&arrive>=690&&s.p.t!==3;
    if(meal){arrive=Math.max(time+gap+60,s.open);lunch=true}
    if(s.at!=null){
     if(arrive>s.at)return null;
     arrive=s.at;
    }
    if(s.p.t===3&&arrive>=660&&arrive<=840)lunch=true;
    time=arrive+s.minutes;
    if(time>Math.min(pace.end,s.close))return null;
    stops.push({...s,from:prev?.p,arrive,end:time,leg:ride?.km??leg,meal,ride});
   }
   const food=stops.reduce((n,s)=>n+(s.p.t===3&&(s.arrive<660||s.arrive>840)?3:0),0);
   const walk=stops.reduce((n,s)=>n+(s.ride?s.ride.walk/16:s.leg<=1.2?s.leg:0),0);
   const changes=stops.reduce((n,s)=>n+(s.ride?.changes||0),0);
   const fare=stops.reduce((n,s)=>n+(s.ride?.fare||0),0);
   const rides=stops.filter(s=>s.ride?.km==null&&s.leg>1.2).length;
   const light=stops.reduce((n,s)=>n+(s.photo!=null?Math.abs(s.arrive-s.photo)/12:0),0);
   const hub=opt.hotel||origin;
   const access=hub?distance(hub,stops[0].p)+(opt.hotel?distance(hub,stops.at(-1).p):0):0;
   const penalty=goal==='摄影'?light:goal==='效率'?(time-start)/20:goal==='少走路'?walk*6:goal==='少换乘'?changes*8+rides:goal==='少乘车'?rides*6:goal==='预算'?rides*4+fare/100:goal==='松弛'?walk+rides:0;
   return {order,stops,km,walk,rides,end:time,score:km+access+food+(time-start)/100+penalty};
  }
  while(remaining.length){
   const seed=remaining.shift();
   if(opt.date&&seed.date){
    const slot=(Date.parse(seed.date)-Date.parse(opt.date))/86400000;
    if(!(slot>=0&&slot<Math.min(366,limit||366))||dateAt(opt.date,slot)!==seed.date||unavailable(seed,seed.date)){
     issues.push({p:seed.p,reason:'预约 '+seed.date+' 与出行日期或休息日冲突'});continue;
    }
   }
   let day=evaluate([seed]);
   if(seed.conflict||!day){
    issues.push({p:seed.p,reason:seed.conflict?'旅伴预约时间不同':seed.at!=null?'预约与出发、营业或结束时间冲突':'停留时间过长或营业时段冲突'});continue;
   }
   while(day.stops.length<pace.limit){
    let best=null;
    for(const next of remaining){
     if(next.conflict||day.order.some(s=>distance(s.p,next.p)>15))continue;
     const rank=(next.date?200:0)+(next.at!=null?100:0)+next.priority*20-(goal==='预算'&&next.cost>=0?Math.min(9,next.cost/500):0);
     if(best&&rank<best.rank)continue;
     for(let i=0;i<=day.order.length;i++){
      const seq=day.order.slice();seq.splice(i,0,next);
      const candidate=evaluate(seq);
      if(candidate&&(!best||rank>best.rank||candidate.score<best.day.score))
       best={day:candidate,next,rank};
     }
    }
    if(!best)break;
    day=best.day;remaining.splice(remaining.indexOf(best.next),1);
   }
   days.push(day);
  }
  const needed=days.length;
  if(!opt.date&&limit>0&&limit<needed){
   // Groups were seeded by reservations and must-see votes, before geographic sorting.
   for(const day of days.splice(limit)){
    for(const stop of day.stops){
     const flag=stop.at!=null?'有预约 · ':stop.priority===3?'必去 · ':'';
     issues.push({p:stop.p,reason:flag+'超出天数上限'});
    }
   }
  }
  // Order the day groups from one end of the trip. Avoid repeated long crossings.
  const ordered=[];
  while(days.length){
   const last=ordered.at(-1)?.stops.at(-1).p||origin;
   days.sort((a,b)=>last?distance(last,a.stops[0].p)-distance(last,b.stops[0].p):a.stops[0].p.ll[1]-b.stops[0].p.ll[1]);
   ordered.push(days.shift());
  }
  if(!opt.date)return {days:ordered,issues,needed};
  const placed=[];
  const importance=day=>Math.max(...day.stops.map(s=>(s.date?100:0)+(s.at!=null?10:0)+s.priority));
  const sorted=ordered.slice().sort((a,b)=>limit?importance(b)-importance(a):Number(b.stops.some(s=>s.date))-Number(a.stops.some(s=>s.date)));
  for(const day of sorted){
   const reservation=day.stops.find(s=>s.date)?.date;
   const from=reservation?(Date.parse(reservation)-Date.parse(opt.date))/86400000:0;
   let slot=from;
   const cap=Math.min(limit||366,366);
   while(slot>=0&&slot<cap&&(placed[slot]||day.stops.some(s=>unavailable(s,dateAt(opt.date,slot))))){
    if(reservation){slot=-1;break}
    slot++;
   }
   if(!(slot>=0&&slot<cap)){
    for(const s of day.stops)issues.push({p:s.p,reason:reservation?'预约 '+reservation+' 与日期、休息日或其他安排冲突':'休息日冲突，请增加天数'});
   }else placed[slot]={...day,offset:slot};
  }
  return {days:placed.filter(Boolean),issues,needed:Math.max(needed,placed.length)};
 }
 function suggestions(day,catalog,items,distance){
  const route=day.stops.map(s=>s.p),options=[];
  for(const p of catalog){
   if(p.desc?.includes('交通')||items.some(x=>distance(x,p)<.08))continue;
   let best=Infinity,after;
   for(let i=0;i<route.length;i++){
    const a=route[i],b=route[i+1],d=distance(a,p)+(b?distance(p,b)-distance(a,b):0);
    if(distance(a,p)<=2.5&&d<best){best=d;after=a}
   }
   if(best<=3)options.push({p,after,extra:Math.max(0,best)});
  }
  return options.sort((a,b)=>a.extra-b.extra).slice(0,2);
 }
 function manualDay(group,distance,mode,start,index){
  if(group.entries.some(e=>e.who?.length)){
   const members=[...new Set([...(group.members||[]),...group.entries.flatMap(e=>e.who||[])])];
   const histories=new Map(members.map(m=>[m,[]])),stops=[],warnings=[];
   let km=0;
   for(const e of group.entries){
    const who=e.who?.length?e.who:members;
    const trials=who.map(m=>{
     const seq=[...histories.get(m),{...e,who:[]}];
     const test=manualDay({...group,entries:seq},distance,mode,start,index);
     warnings.push(...test.warnings.filter(w=>w.startsWith(e.p.name+' · ')));
     return test.stops.at(-1);
    });
    const latest=trials.sort((a,b)=>b.arrive-a.arrive||b.leg-a.leg)[0];
    for(const m of who)histories.get(m).push({...e,who:[],lock:latest.arrive});
    const approaches=[...new Map(trials.filter(t=>t.from).map(t=>[t.from,t])).values()];
    stops.push({...latest,approaches,who:e.who||[]});km+=latest.leg;
   }
   return {stops,km,end:Math.max(...stops.map(s=>s.end)),warnings:[...new Set(warnings)],transfer:index?group.transfer||0:0};
  }
  const pace=modes[mode],warnings=[],stops=[];
  const transfer=index?group.transfer||0:0;
  let end=start+transfer,km=0,lunch=false;
  for(const entry of group.entries){
   const s=describe(entry.p),prev=stops.at(-1);
   const t=entry.transit;
   const valid=t&&prev&&t.from===group.entries[stops.length-1].id&&t.date===group.date&&t.depart>=end&&
    t.endpoints===JSON.stringify([prev.p.ll,s.p.ll]);
   if(t&&!valid)warnings.push(s.p.name+' · 原交通方案已失效，请重新查询');
   const ride=valid?{...t,transit:true,time:t.arrival-t.depart}:prev&&(group.legs?.[JSON.stringify([prev.p.id,s.p.id])]||group.legs?.[JSON.stringify([prev.p.ll,s.p.ll])]);
   const leg=ride?.km??(prev?distance(prev.p,s.p):0);
   km+=leg;
   const free=entry.free||0,minutes=entry.minutes??s.minutes;
   const lock=entry.lock??s.at;

   const ready=(valid?t.arrival:end+(prev?pace.buffer+(ride?.time??travel(leg)):0))+free;
   const meal=!!prev&&!lunch&&s.p.t!==3&&ready>=690&&ready<840&&
    (lock==null||ready+60<=lock);
   const earliest=Math.max(ready+(meal?60:0),s.open);
   const arrive=lock??earliest;
   if(meal||(s.p.t===3&&arrive>=660&&arrive<=840))lunch=true;
   const warn=msg=>warnings.push(s.p.name+' · '+msg);
   if(unavailable(s,group.date))warn(unavailable(s,group.date));
   if(s.conflict)warn('旅伴预约时间不同');
   if(s.at!=null&&arrive!==s.at)warn('与预约 '+clock(s.at)+' 冲突');
   if(arrive<earliest)warn('最早可到 '+clock(earliest)+'，请提前出发或减少前序安排');
   if(leg>15)warn('当天跨区，请核对交通时间');
   const finish=arrive+minutes;
   if(finish>s.close)warn('超过营业时段');
   if(finish>pace.end)warn('超出当日结束时间');
   end=Math.max(earliest,arrive)+minutes;
   stops.push({...s,from:prev?.p,ride,meet:!!entry.meet,jp:entry.jp,minutes,arrive,end:finish,free,leg,meal,locked:entry.lock!=null});
  }
  if(stops.length>pace.limit)warnings.push('超过当前节奏建议的站数');
  return {stops,km,end,transfer,warnings};
 }
 // Leave reservations, user locks and the already completed prefix in their slots.
 function optimizeDay(group,distance,mode,start,index,prefix=0){
  const original=manualDay(group,distance,mode,start,index);
  const allowed=new Set(original.warnings);
  let best=original,entries=group.entries.slice();
  const movable=entries.map((e,i)=>i>=prefix&&!e.who?.length&&!e.meet&&e.lock==null&&describe(e.p).at==null);
  // Bounded pair swaps instead of factorial enumeration.
  for(let pass=0;pass<3;pass++){
   const before=best;
   for(let i=prefix;i<entries.length;i++){
    if(!movable[i])continue;
    for(let j=i+1;j<entries.length;j++){
     if(!movable[j])break;
     const next=entries.slice();[next[i],next[j]]=[next[j],next[i]];
     const day=manualDay({...group,entries:next},distance,mode,start,index);
     if(day.warnings.some(w=>!allowed.has(w)))continue;
     if(day.warnings.length<best.warnings.length||
       (day.warnings.length===best.warnings.length&&day.km<best.km-.01&&day.end<=best.end)){
      best=day;entries=next;
     }
    }
   }
   if(best===before)break;
  }
  return {entries,original,best};
 }
 function transport({leg,ride}){
  const routed=ride?.km!=null;
  const mode=routed?'步行':ride?.mode||(ride?'交通方式未填':leg<=1.2?'步行':leg<=5?'公交或地铁':'轨道交通或公交');
  const km=routed?ride.km:ride?.distance??leg*1.3;
  const source=routed?'步行路网':ride?.distance!=null?'手填里程':'估算里程';
  const flag=mode==='步行'?'w':['自驾','出租车'].includes(mode)?'d':'r';
  return {mode,km,source,flag,time:ride?.time??travel(leg),routed};
 }
 return {transport,dateAt,plan,clock,modes,parseTime,suggestions,manualDay,optimizeDay};
})();
if(typeof module!=='undefined')module.exports=RoamPlan;

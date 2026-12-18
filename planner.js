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
  const reservations=values('预约时间'),times=[...new Set(reservations.map(parseTime).filter(t=>t!==null))];
  const spans=values('营业时间与休息日'),windows=spans.map(s=>s.split(/\s*[-–—~至]\s*/).map(parseTime))
   .filter(w=>w.length===2&&w[0]!=null&&w[1]>w[0]);
  const lengths=values('停留时长').map(duration);
  const minutes=Math.max(0,...lengths)||(/迪士尼|环球影城/.test(p.name)?420:[90,120,90,60,90,100,75][p.t]||75);
  const priority=vs.some(v=>v.level==='必去')?3:!vs.length||vs.some(v=>v.level==='想去')?2:vs.some(v=>v.level==='顺路')?1:0;
  const notes=[];
  if(reservations.some(s=>parseTime(s)===null))notes.push('预约含日期或格式不明，请核对');
  if(windows.length<spans.length)notes.push('请核对营业日与时段');
  if(lengths.includes(0))notes.push('停留时长未识别');
  return {p,minutes,priority,at:times[0],conflict:times.length>1,
   open:Math.max(0,...windows.map(w=>w[0])),close:Math.min(1440,...windows.map(w=>w[1])),notes};
 }
 const travel=km=>km===0?0:Math.ceil((km<=1.2?km*16:15+km*4)/5)*5;
 function plan(points,distance,mode=0,start=570,limit=0){
  const pace=modes[mode],days=[],issues=[];
  const remaining=points.map(describe).sort((a,b)=>
   Number(b.at!=null)-Number(a.at!=null)||b.priority-a.priority||
   (b.p.votes?.length||0)-(a.p.votes?.length||0)||a.p.ll[1]-b.p.ll[1]||a.p.ll[0]-b.p.ll[0]||a.p.name.localeCompare(b.p.name));
  // Try every insertion position, keeping existing stops feasible.
  function evaluate(order){
   let time=start,km=0,lunch=false;
   const stops=[];
   for(const s of order){
    const prev=stops.at(-1),leg=prev?distance(prev.p,s.p):0;
    km+=leg;
    const gap=prev?pace.buffer+travel(leg):0;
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
    stops.push({...s,arrive,end:time,leg,meal});
   }
   const food=stops.reduce((n,s)=>n+(s.p.t===3&&(s.arrive<660||s.arrive>840)?3:0),0);
   return {order,stops,km,end:time,score:km+food+(time-start)/100};
  }
  while(remaining.length){
   const seed=remaining.shift();
   let day=evaluate([seed]);
   if(seed.conflict||!day){
    issues.push({p:seed.p,reason:seed.conflict?'旅伴预约时间不同':seed.at!=null?'预约与出发、营业或结束时间冲突':'停留时间过长或营业时段冲突'});continue;
   }
   while(day.stops.length<pace.limit){
    let best=null;
    for(const next of remaining){
     if(next.conflict||day.order.some(s=>distance(s.p,next.p)>15))continue;
     const rank=(next.at!=null?100:0)+next.priority*20;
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
  if(limit>0&&limit<needed){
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
   const last=ordered.at(-1)?.stops.at(-1).p;
   days.sort((a,b)=>last?distance(last,a.stops[0].p)-distance(last,b.stops[0].p):a.stops[0].p.ll[1]-b.stops[0].p.ll[1]);
   ordered.push(days.shift());
  }
  return {days:ordered,issues,needed};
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
  const pace=modes[mode],warnings=[],stops=[];
  const transfer=index?group.transfer||0:0;
  let end=start+transfer,km=0,lunch=false;
  for(const entry of group.entries){
   const s=describe(entry.p),prev=stops.at(-1);
   const leg=prev?distance(prev.p,s.p):0;
   km+=leg;
   const free=entry.free||0,minutes=entry.minutes??s.minutes;
   const lock=entry.lock??s.at;
   const ready=end+(prev?pace.buffer+travel(leg):0)+free;
   const meal=!!prev&&!lunch&&s.p.t!==3&&ready>=690&&ready<840&&
    (lock==null||ready+60<=lock);
   const earliest=Math.max(ready+(meal?60:0),s.open);
   const arrive=lock??earliest;
   if(meal||(s.p.t===3&&arrive>=660&&arrive<=840))lunch=true;
   const warn=msg=>warnings.push(s.p.name+' · '+msg);
   if(s.conflict)warn('旅伴预约时间不同');
   if(s.at!=null&&arrive!==s.at)warn('与预约 '+clock(s.at)+' 冲突');
   if(arrive<earliest)warn('最早可到 '+clock(earliest)+'，请提前出发或减少前序安排');
   if(leg>15)warn('当天跨区，请核对交通时间');
   const finish=arrive+minutes;
   if(finish>s.close)warn('超过营业时段');
   if(finish>pace.end)warn('超出当日结束时间');
   end=Math.max(earliest,arrive)+minutes;
   stops.push({...s,minutes,arrive,end:finish,free,leg,meal,locked:entry.lock!=null});
  }
  if(stops.length>pace.limit)warnings.push('超过当前节奏建议的站数');
  return {stops,km,end,transfer,warnings};
 }
 // Leave reservations, user locks and the already completed prefix in their slots.
 function optimizeDay(group,distance,mode,start,index,prefix=0){
  const original=manualDay(group,distance,mode,start,index);
  const allowed=new Set(original.warnings);
  let best=original,entries=group.entries.slice();
  const movable=entries.map((e,i)=>i>=prefix&&e.lock==null&&describe(e.p).at==null);
  // Bounded pair swaps instead of factorial enumeration.
  for(let pass=0;pass<3;pass++){
   const before=best;
   for(let i=prefix;i<entries.length;i++){
    if(!movable[i])continue;
    for(let j=i+1;j<entries.length;j++){
     if(!movable[j])continue;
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
 return {plan,clock,modes,parseTime,suggestions,manualDay,optimizeDay};
})();
if(typeof module!=='undefined')module.exports=RoamPlan;

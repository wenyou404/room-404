'use strict';
const kmBetween=(a,b)=>map.distance(a.ll,b.ll)/1000;
function preferenceKey(){return 'roam-pace-'+(trip?actor+'-'+trip.id:sample?demoKey():'personal')}
function preferences(){
 let saved={};
 try{saved=JSON.parse(localStorage.getItem(preferenceKey()))||{}}catch{}
 return {limit:Number.isInteger(saved.limit)&&saved.limit>0?saved.limit:0,mode:[0,1,2].includes(saved.mode)?saved.mode:0,start:RoamPlan.parseTime(saved.start)??570};
}
function replan(mode,start,limit=preferences().limit){
 try{localStorage.setItem(preferenceKey(),JSON.stringify({mode,limit,start:RoamPlan.clock(start)}))}
 catch{say('无法保存偏好，请允许浏览器存储');return}
 render();frame();$('list').scrollTop=0;
}
function routeHeader(){
 const items=routePoints();
 const list=$('list'),{mode,start,limit}=preferences();
 const options=strategy();options.legs={...options.legs,...foot};
 const plans=RoamPlan.modes.map((_,i)=>RoamPlan.plan(items,kmBetween,i,start,limit,options));
 const auto=plans[mode],pace=RoamPlan.modes[mode];
 const choices=add('div','',list,'paces');
 plans.forEach((plan,i)=>{
  const btn=button(RoamPlan.modes[i].label,()=>replan(i,start),choices);
  add('strong',plan.needed+' 天'+(plan.issues.length?' *':''),btn);
  btn.setAttribute('aria-pressed',String(mode===i));
 });
 const bar=add('div','',list,'routeTools');
 const label=add('label','出发 ',bar);
 const time=add('input','',label);time.type='time';time.value=RoamPlan.clock(start);
 time.onchange=()=>{
  const val=RoamPlan.parseTime(time.value);
  if(val==null||val>=pace.end){time.value=RoamPlan.clock(start);say('请选择结束时间之前的出发时间');return}
  replan(mode,val);
 };
 const max=add('select','',bar);max.ariaLabel='游玩天数上限';
 max.add(new Option('不限天数','0'));
 for(let n=1;n<=Math.max(14,items.length,limit);n++)max.add(new Option('最多 '+n+' 天',n));
 max.value=String(limit);max.onchange=()=>replan(mode,start,Number(max.value));
 const draft=draftToolbar(auto);
 const result=timingDraft(auto,draft,items,kmBetween,{mode,start,limit,legs:options.legs});
 button('偏好与日期',strategyForm,list.querySelector('.draftTools'));
 if(trip&&items.length>1)button('交通对比',()=>compareLegs(result.days),list.querySelector('.draftTools'));
 button('住宿选区',()=>lodging(result.days),bar);
 button('说明',()=>rules(),bar);
 add('div',(draft?'个人草案 · '+result.days.length+' 天 · ':limit?'已排 '+result.days.length+' 天 · ':'')+'建议每天最多 '+pace.limit+' 站 · '+RoamPlan.clock(pace.end)+' 前结束 · '+(foot?'步行路网优先':'直线估算'),list,'routeMeta');
 if(result.issues.length){
  const box=add('div','',list,'concerns');
  add('strong','* 有 '+result.issues.length+' 站未安排，请调整天数或时间',box);
  result.issues.forEach(({p,reason})=>button(p.name+' · '+reason,()=>draft?editor(auto):trip?editWish(p):focus(p),box));
 }
 const date=draft?draft.date:options.date;
 if(!date&&result.days.some(d=>d.stops.some(s=>s.date||s.closed)))add('div','请设置首日日期，以核对预约日期和休息日。',list,'concerns');
 result.days.forEach((day,i)=>day.date=scheduleDate(date,day.offset??i));
 hybridButtons(result,list.querySelector('.draftTools'));
 if(!subset&&trip&&!filter.value&&result.days.length){
  button('分享这份路线',()=>openBoard(snapshotPlan(result.days,date||'',start)),list.querySelector('.draftTools'),'shareRoute');
 }
 return result.days;
}
function rules(){
 modal('这些天数怎么算？','rules');
 add('p','上方天数为各节奏建议的游玩天数，星号表示有未安排的地点。天数不足时优先保留有预约和必去地点的组。');
 add('p','按当前筛选出的地点生成个人草案，节奏和出发时间只保存在本机。不会改动共享清单。');
 add('p','优先排有明确预约的地点，再看必去意愿和人数。一天内任意两站相距超过 15 公里就分开排。每天尝试不同插入位置，减少折返。');
 add('p','点击站间交通卡片可用 Apple 地图核对。没有路网或手填里程时，按直线距离的 1.3 倍粗估绕行里程。交通方式按距离建议，未核实线路或班次。耗时不含留白。');
 add('p','两站间预留悠闲 35、均衡 20、紧凑 10 分钟。另按直线距离估算移动时间，1.2 公里内每公里 16 分钟，更远按 15 分钟加每公里 4 分钟，向上取整到 5 分钟。午间尽量预留 1 小时。');
 add('p','共享地点可填写停留时长（90 分钟或 1.5 小时）、预约时间（14:00）、营业时段（09:00-17:00）。取旅伴填写的最长时长，缺省按类型估算。设置首日后校验预约日期和单独填写的休息日。跨区移动另计，实时班次未知。');
}
function lodging(groups){
 modal('住在哪一带？','lodging');
 add('p','用内置车站和地标作为找房参考，比较到每日首末站的平均直线距离。价格、换乘和实际通勤时间未知。');
 const areas=new Map(),opts=strategy();
 if(opts.hotel)add('p','指定住宿参考 · '+opts.hotel.name);
 for(const day of groups){
  const a=day.stops[0].p,b=day.stops.at(-1).p;
  const options=[...new Set([opts.hotel,...items.filter(p=>nightPrice(p)!=null),...catalog.filter(p=>p.desc.includes('交通')||['二条城','锦市场','八坂神社','浅草寺','涩谷十字路口','道顿堀'].includes(p.name))].filter(Boolean))].map(p=>({p,km:(kmBetween(a,p)+kmBetween(p,b))/2})).filter(o=>o.km<18).sort((x,y)=>x.km-y.km);
  const key=options.find(o=>o.p.desc?.includes('交通'))?.p.name||options[0]?.p.name||'';
  if(!areas.has(key))areas.set(key,[]);
  areas.get(key).push({day:groups.indexOf(day)+1,options});
 }
 if(!groups.length){add('p','请先解决行程时间冲突。');return}
 add('p','按区域连住预计搬行李 '+[...groups].slice(1).filter((d,i)=>[...areas.values()].some(rows=>rows.some(r=>r.day===i+1)&&!rows.some(r=>r.day===i+2))).length+' 次。');
 for(const [key,rows] of areas){
  add('h3','第 '+rows.map(r=>(groups[r.day-1].offset??r.day-1)+1).join('、')+' 天');
  if(!key){add('p','附近暂无内置参考点，请围绕每日首末站核对交通。');continue}
  const scores=rows[0].options.map(({p})=>{
   const values=rows.map(r=>r.options.find(o=>o.p===p)?.km);
   return {p,avg:values.reduce((a,b)=>a+b,0)/values.length};
  }).filter(o=>Number.isFinite(o.avg)).sort((a,b)=>lodgingScore(a,opts)-lodgingScore(b,opts));
  for(const {p,avg} of scores.slice(0,3)){
   button(p.name+'周边 · 平均单程 '+avg.toFixed(1)+' km ↗',()=>{sheet.close();focus(p)},content,'openTrip');
   lodgingInfo(p,opts,groups,rows);
  }
 }
}
function drawDay(day,d,color,previous,schedule){
 const list=$('list'),group=day.stops.map(s=>s.p);
 if(previous){
  const jump=kmBetween(previous.stops.at(-1).p,group[0]);
  if(jump>15||day.transfer){
   const from=previous.stops.at(-1).p,to=group[0];
   const box=add('div','',list,'concerns');
   add('strong',from.name+' → '+to.name,box);
   add('div','直线 '+jump.toFixed(1)+' km · '+(day.transfer?'已预留 '+day.transfer+' 分钟':'请在编辑行程中预留交通时间'),box);
   railButton(box,from,to,schedule,d,true);
   const link=add('a','Apple 地图查换乘 ↗',box);
   link.href='https://maps.apple.com/?saddr='+from.ll.join(',')+'&daddr='+to.ll.join(',')+'&dirflg=r';
   link.target='_blank';link.rel='noopener noreferrer';
  }
 }
 const head=button('第 '+((day.offset??d)+1)+' 天 '+(day.date||''),()=>frame(group),list,'day dayTitle');
 head.style.color=color;
 day.warnings?.forEach(w=>add('div',w,list,'concerns'));
 const total=day.stops.reduce((sum,s)=>sum+(s.from?RoamPlan.transport(s).km:0),0);
 add('span',group.length+' 站'+(day.stops.some(s=>s.approaches)?' · 分组':total?' · 约 '+total.toFixed(1)+' km':'')+'　↗',head);
}
function decorateStop(row,stop,color,schedule,d){
 const clock=RoamPlan.clock;
 const timing=add('span',clock(stop.arrive),row.firstChild,'timing');
 timing.style.color=color;add('small',clock(stop.end),timing);
 row.firstChild.prepend(timing);row.classList.add('scheduled');
 const desc=row.querySelector('.place > span:last-child small');
 desc.textContent=[stop.meet?'全员会合':stop.who?.length?stop.who.map(label).join('、'):null,stop.locked?'锁定':stop.at!=null?'预约':null,stop.minutes+' 分钟',stop.priority===3?'必去':null,stop.p.votes?desc.textContent:null].filter(Boolean).join(' · ');
 const approaches=stop.approaches||(stop.from?[stop]:[]);
 if(stop.meal||approaches.length||stop.free){
  const line=add('div','',$('list'),'between');
  for(const segment of approaches){
   const {from,ride,leg}=segment;
   const {mode,km,source,flag,time,routed}=RoamPlan.transport(segment);
   const link=add('a','',line,'journeyLeg');
   link.href='https://maps.apple.com/?saddr='+from.ll.join(',')+'&daddr='+stop.p.ll.join(',')+'&dirflg='+flag;
   link.target='_blank';link.rel='noopener noreferrer';
   link.title=from.name+' → '+stop.p.name+' · Apple 地图核对';
   if(stop.approaches)add('small','从 '+from.name+' 出发',link);
   railButton(line,from,stop.p,schedule,d,false,ride);
   if(ride?.transit){
    add('strong',mode+' · '+time+' 分钟 ↗',link);
    add('small',clock(ride.depart)+' → '+clock(ride.arrival)+' · '+(ride.scheduled?'时刻表':'参考估时')+' · '+railPrice(ride.fare)+' · 约 '+km.toFixed(1)+' 公里',link);
    add('small',ride.via,link);continue;
   }
   const distance=km<1?Math.round(km*1000)+' 米':km.toFixed(1)+' 公里';
   add('strong',(ride?'':'建议')+mode+' · '+(ride&&!routed?'':'约 ')+time+' 分钟 ↗',link);
   add('small',[source+' '+distance,!routed&&ride?.distance==null?'直线 '+leg.toFixed(1)+' 公里':'',ride&&!routed?'手填 · 换乘 '+ride.changes+' 次 · 费用 '+ride.fare:''].filter(Boolean).join(' · '),link);
  }
  if(stop.meal)add('div','用餐留白 60 分钟',line);
  if(stop.free)add('div','自由活动 '+stop.free+' 分钟',line);
  row.before(line);
 }
 if(trip)button('攻略',()=>guides(stop.p.id),row,'guideLink');
 if(stop.notes.length)add('div',stop.notes.join(' · '),$('list'),'concerns');
}
function extras(day){
 const options=RoamPlan.suggestions(day,catalog,trip?.places||items,kmBetween);

 const details=add('details','',$('list'),'along');
 add('summary','顺路看看 · '+options.length+' 处推荐及附近搜索',details);
 add('small','来自内置地点库，点开地图后可收藏。绕路按直线估算，个人草案新增地点需手动安排。',details);
 options.forEach(({p,after,extra})=>{
  const b=button(p.name+'　+'+extra.toFixed(1)+' km',()=>focus(p),details);
  add('small',after.name+'之后 · '+p.desc+' · 约 '+(p.t===3?60:90)+' 分钟',b);
 });
 nearby(day,details);
}

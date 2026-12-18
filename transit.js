'use strict';
const railPrice=n=>n==null?'票价待核实':'约 '+n+' 日元 / 人';
function railButton(parent,from,to,schedule,d,cross,ride){
 button(ride?.transit?'查看或更换班次':'查公共交通',()=>railSheet(from,to,schedule,d,cross,ride),parent,'railLaunch');
}
function railSheet(from,to,schedule,d,cross,ride,confirmed){
 const day=schedule[d],offset=day.offset??d,pref=preferences(),clock=RoamPlan.clock;
 const saved=readDraft().current,key=draftKey(),original=JSON.stringify(saved);
 const base=confirmed?confirmed.date:saved?saved.date:strategy().date;
 const dayDate=RoamPlan.dateAt(base,offset);
 const earliest=cross?pref.start:day.stops.find(s=>s.p===from)?.end??pref.start;
 const depart=confirmed?earliest:ride?.transit?ride.depart:earliest+(cross?0:RoamPlan.modes[pref.mode].buffer);
 modal('公共交通','transit');
 if(confirmed)button('‹ 返回出发行程',confirmed.back);
 add('strong',from.name+' → '+to.name);
 const form=add('form','',content,'railForm');
 const date=field(form,'乘车日期',dayDate||new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo'}).format(new Date()),'date',true);
 date.min='1900-01-01';date.max='9998-12-31';
 const time=field(form,'出发 · 日本时间',clock(Math.min(depart,1439)),'time',true);
 add('button','查询',form,'green').type='submit';
 const result=add('div','',content,'railResult');
 let worker,mini;
 function reset(){
  worker?.terminate();worker=null;mini?.remove();mini=null;result.replaceChildren();
 }
 sheet.addEventListener('close',reset,{once:true});
 form.oninput=reset;
 form.onsubmit=e=>{
  e.preventDefault();reset();
  const start=RoamPlan.parseTime(time.value),when=date.value;
  result.textContent='正在本机查找线路…';
  const job=worker=new Worker('rail.js?v=10');
  job.onerror=()=>{if(worker===job)result.textContent='线路库加载失败，请联网刷新后重试。'};
  job.onmessage=({data:{plans,error}})=>{
   job.terminate();
   if(job!==worker||!result.isConnected)return;
   result.replaceChildren();
   if(!plans?.length)return add('p',error||'附近未匹配到可用线路。可调整时间，或保留原有交通估算。',result);
   const scheduled=plans[0].scheduled;
   add('p',scheduled?'东京圈铁路时刻表 · 不含实时延误。步行和换乘按距离估算，地铁票价按里程估算。':'关西精选线路 · 只列主要站。按每次候车 8 分钟估算，未核对班次及首末班，请出发前确认。',result);
   if(scheduled){const a=add('a','时刻表来源与许可',result);a.href='TOKYO-RAIL-LICENSE.txt';a.target='_blank'}
   const tabs=add('div','',result,'dayTabs'),detail=add('div','',result);
   const choices=new Map();
   for(const [title,score] of [['悠闲',p=>p.end+p.legs.length*10+p.walk*.6],['早到',p=>p.end],['少换乘',p=>p.legs.length],['少步行',p=>p.walk]]){
    const plan=plans.slice().sort((a,b)=>score(a)-score(b))[0];
    if(!choices.has(plan))choices.set(plan,title);
   }
   for(const [p,title] of choices){
    const tab=button(title+' · '+(p.end-start)+' 分',()=>{
     mini?.remove();mini=null;detail.replaceChildren();
     for(const b of tabs.children)b.ariaPressed=String(b===tab);
     show(p,detail,when,start);
    },tabs);
   }
   tabs.firstChild.click();
  };
  job.postMessage({a:from.ll,b:to.ll,date:when,start});
 };
 form.requestSubmit();
 function show(p,out,when,start){
  const changes=p.legs.length-1,mode=p.legs.map(l=>l.name).join(' → ');
  const via=p.legs.map(l=>l.stops[0][0]+' → '+l.stops.at(-1)[0]).join(' · 换乘 ');
  add('h3',clock(p.end)+' 到达 · '+(changes?changes+' 次换乘':'直达'),out);
  add('p','步行及换乘约 '+p.walk+' 分钟 · '+railPrice(p.fare),out);
  for(const [i,l] of p.legs.entries()){
   const before=i?p.legs[i-1].arrive:start;
   add('p',(i?'换乘':'步行')+'约 '+l.approach+' 分钟 · 进站及等候 '+(l.depart-before-l.approach)+' 分钟',out);
   const card=add('div','',out,'railCard');card.style.borderLeftColor='#'+l.color;
   add('strong',l.name+' · '+l.head,card);
   add('div',(p.scheduled?clock(l.depart)+' ':'')+l.stops[0][0]+' 上车',card);
   const stops=add('details','',card);
   add('summary',(l.arrive-l.depart)+' 分钟 · '+(p.scheduled?(l.stops.length-1)+' 站':'主要站点'),stops);
   add('small',l.stops.map(s=>s[0]).join(' → '),stops);
   add('div',(p.scheduled?clock(l.arrive)+' ':'')+l.stops.at(-1)[0]+' 下车',card);
  }
  add('p','步行约 '+p.tail+' 分钟到 '+to.name,out);
  const toggle=button('看线路图 · 站间示意连线',()=>{
   toggle.hidden=true;
   const target=add('div','',out,'embeddedMap');toggle.after(target);
   mini=L.map(target,{zoomControl:false});
   L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(mini);
   let last=from.ll;
   const walk=end=>L.polyline([last,end],{dashArray:'4 6',color:'#536b54'}).addTo(mini);
   for(const l of p.legs){
    const path=l.stops.map(s=>s.slice(1,3));walk(path[0]);
    L.polyline(path,{color:'#'+(l.color||'388452'),weight:5}).addTo(mini);
    for(const s of [l.stops[0],l.stops.at(-1)])L.circleMarker(s.slice(1,3),{radius:5,fillOpacity:1}).bindTooltip(s[0]).addTo(mini);
    last=path.at(-1);
   }
   walk(to.ll);mini.fitBounds([from.ll,to.ll,...p.legs.flatMap(l=>l.stops.map(s=>s.slice(1,3)))],{padding:[18,18]});
  },out);
  const first=RoamPlan.dateAt(when,-offset);
  if(confirmed){
   add('p','仅供途中查询，不修改已确认的行程。',out);
  }else if(start<earliest||p.end>=1440||dayDate&&when!==dayDate||day.stops.some(s=>s.approaches)){
   add('p','仅供预览。采纳需匹配行程日期、当天时间和未分组路线，最早 '+clock(earliest)+' 出发。',out);
  }else{
   if(!base)add('p','采纳将把本机行程首日设为 '+first,out);
   button(cross?'预留跨日交通时间':'采纳到本机行程',()=>{
    if(key!==draftKey()||original!==JSON.stringify(readDraft().current))return warn('行程已变更，请重新查询');
    const draft=structuredClone(saved||{groups:schedule.map((g,i)=>({
     rest:(g.offset??i)-(i?(schedule[i-1].offset??i-1):-1)-1,
     entries:g.stops.map(s=>({id:draftId(s.p)}))
    }))});
    draft.date=first;
    const group=draft.groups.find(g=>g.entries.some(e=>e.id===draftId(to)));
    if(cross)group.transfer=p.end-pref.start;
    else group.entries.find(e=>e.id===draftId(to)).transit={from:draftId(from),endpoints:JSON.stringify([from.ll,to.ll]),date:when,depart:start,arrival:p.end,mode,changes,via,scheduled:p.scheduled,fare:p.fare};
    const check=timingDraft({},draft,routePoints(),kmBetween,{...pref,legs:{...strategy().legs,...foot}}).days[d];
    if(!check||check.stops.some(s=>s.arrive<(draftId(s.p)===draftId(to)?p.end:0))||check.warnings.some(w=>w.includes('最早可到')))return warn('与锁定时间冲突，请调整出发时间或预约');
    writeDraft(draft);
   },out,'green railApply');
  }
  if(trip)button('加入个人交通预估',()=>loadRecords('money','交通预估',all=>{
   const rows=all.filter(r=>!r.shared),legKey=JSON.stringify([when,from.id,to.id]);
   const found=rows.find(r=>r.data.type==='estimate'&&r.data.legKey===legKey);
   moneyForm(rows,false,found,{title:(from.name+' → '+to.name+' · '+mode).slice(0,80),legKey,category:'交通',currency:'JPY',type:'estimate',place:to.id,date:when,amount:p.fare??'',rate:''});
   if(found)add('p','已找到同日同一路段的预估，可在此修改原记录。');
  }),out);
 }
}

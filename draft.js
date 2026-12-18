'use strict';
// Persist only ordering keys and local timing overrides, never a copy of a shared trip.
const draftId=p=>p.id||p.sourceId||JSON.stringify([p.name,p.ll]);
function draftKey(){return preferenceKey()+'-timeline-'+(trip?filter.value:'')}
function readDraft(){
 try{return JSON.parse(localStorage.getItem(draftKey()))||{}}catch{return {}}
}
function writeDraft(next){
 try{
  const last=readDraft();
  localStorage.setItem(draftKey(),JSON.stringify({current:next,previous:last.current??null}));
 }catch{warn('无法保存，请允许浏览器使用本地存储');return}
 sheet.close();render();frame();$('list').scrollTop=0;
}
function scheduleDate(date,i){
 if(!date)return '';
 const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+i);
 return d.toISOString().slice(5,10).replace('-','/');
}
function timingDraft(auto,settings,points,dist,prefs){
 if(!settings)return auto;
 const byKey=new Map(points.map(p=>[draftId(p),p]));
 const used=new Set(),groups=[],issues=[];
 for(const day of settings.groups){
  const entries=[];
  for(const entry of day.entries){
   const p=byKey.get(entry.id);
   if(!p||used.has(entry.id))continue;
   used.add(entry.id);entries.push({...entry,p});
  }
  if(entries.length)groups.push({...day,entries});
 }
 // A new wish must be visible, but must never displace a manually locked stop.
 for(const p of points)if(!used.has(draftId(p)))issues.push({p,reason:'未加入本机草案，请编辑行程'});
 const days=groups.map((day,i)=>RoamPlan.manualDay(day,dist,prefs.mode,prefs.start,i));
 if(prefs.limit&&days.length>prefs.limit)days[prefs.limit].warnings.push('超出天数上限，保留手动行程');
 return {...auto,days,issues};
}
function editor(auto){
 const key=draftKey(),pref=preferences();
 const saved=readDraft().current;
 const fingerprint=()=>JSON.stringify(items.map(p=>[draftId(p),p.votes?.map(v=>v.rev)]));
 const initial=fingerprint();
 const base=auto.days.map(d=>({entries:d.stops.map(s=>({id:draftId(s.p)}))}));
 const points=new Map(items.map(p=>[draftId(p),p]));
 const draft=structuredClone(saved||{groups:base,date:''});
 const groups=draft.groups;
 groups.forEach(d=>d.entries=d.entries.filter(e=>points.has(e.id)));
 draft.groups=groups.filter(d=>d.entries.length);
 let dragging=null;
 modal('编辑行程','draft');
 add('p','只保存到当前浏览器。拖动站点或用箭头排序，点站名修改时长、留白和锁定时间。');
 const date=add('input','',add('label','首日日期（可选）'));
 date.type='date';date.value=draft.date;date.onchange=()=>{draft.date=date.value;paint()};
 const canvas=add('div','',content,'draftCanvas');
 const alert=add('p','');
 const save=button('保存个人草案',()=>{
  if(key!==draftKey()||initial!==fingerprint()){
   warn('地点已更新，请重新打开编辑器。');return;
  }
  if(draft.groups.some(g=>!g.entries.length))return warn('请给空白日添加地点，或移除空白日。');
  for(const g of draft.groups)for(const e of g.entries)delete e.expanded;
  writeDraft(draft);
 },content,'green');
 save.classList.add('saveDraft');
 function move(e,to,pos){
  const from=draft.groups.find(g=>g.entries.includes(e));
  if(from){
   const old=from.entries.indexOf(e);
   if(from===to&&old<pos)pos--;
   from.entries.splice(old,1);
  }
  to.entries.splice(pos,0,e);
  paint();
 }
 function drop(node,group,index){
  node.ondragover=ev=>{if(dragging)ev.preventDefault()};
  node.ondrop=ev=>{
   ev.preventDefault();if(dragging)move(dragging,group,index);dragging=null;
  };
 }
 function paint(){
  const scroll=sheet.scrollTop;
  canvas.replaceChildren();$('notice').textContent='';
  const used=new Set(),warnings=[];
  draft.groups.forEach((g,i)=>{
   const section=add('section','',canvas,'editDay');
   const head=add('div','',section,'editHead');
   add('strong','第 '+(i+1)+' 天 '+scheduleDate(draft.date,i),head);
   if(g.entries.length>=2&&g.entries.length<=16)button('优化当天',()=>{
    const {entries,original,best}=RoamPlan.optimizeDay(group,kmBetween,pref.mode,pref.start,i);
    if(best===original){warn('保留预约和锁定项后，没有找到更短或冲突更少的顺序。');return}
    const byId=new Map(g.entries.map(e=>[e.id,e]));
    g.entries=entries.map(e=>byId.get(e.id));
    paint();
    warn('第 '+(i+1)+' 天 · '+original.km.toFixed(1)+' → '+best.km.toFixed(1)+' km，提示 '+original.warnings.length+' → '+best.warnings.length+' 条。保存前可关闭放弃。');
   },head);
   if(i)button('前移一天',()=>{draft.groups.splice(i,1);draft.groups.splice(i-1,0,g);paint()},head);
   if(!g.entries.length)button('移除空白日',()=>{draft.groups.splice(i,1);paint()},head);
   const group={...g,entries:g.entries.map(e=>({...e,p:points.get(e.id)}))};
   const day=RoamPlan.manualDay(group,kmBetween,pref.mode,pref.start,i);
   if(i){
    const prev=draft.groups[i-1].entries.at(-1),first=g.entries[0];
    if(prev&&first){
     const a=points.get(prev.id),b=points.get(first.id);
     const distance=kmBetween(a,b);
     if(distance>15||g.transfer){
      const link=add('a','上日末站 → 首站 · 直线 '+distance.toFixed(1)+' km ↗',section);
      link.href='https://maps.apple.com/?saddr='+a.ll.join(',')+'&daddr='+b.ll.join(',')+'&dirflg=r';
      link.target='_blank';link.rel='noopener noreferrer';
     }
    }
    number(section,'出发后交通预留（分钟）',g.transfer||0,0,720,v=>g.transfer=v);
   }
   g.entries.forEach((entry,n)=>{
    used.add(entry.id);
    const s=day.stops[n],row=add('div','',section,'editStop');
    const line=add('div','',row,'editHead');
    line.draggable=true;
    line.ondragstart=ev=>{dragging=entry;ev.dataTransfer.setData('text/plain','stop')};
    line.ondragend=()=>dragging=null;
    drop(line,g,n);
    const name=button((entry.lock!=null?'🔒 ':'')+RoamPlan.clock(s.arrive)+' '+s.p.name,()=>{entry.expanded=!entry.expanded;paint()},line);
    name.className='editName';name.setAttribute('aria-expanded',String(!!entry.expanded));
    if(n)button('↑',()=>move(entry,g,n-1),line).ariaLabel='上移'+s.p.name;
    if(n+1<g.entries.length)button('↓',()=>move(entry,g,n+2),line).ariaLabel='下移'+s.p.name;
    if(!entry.expanded)return;
    const box=add('div','',row,'editFields');
    number(box,'停留分钟',s.minutes,1,720,v=>entry.minutes=v);
    number(box,'到达前留白',entry.free||0,0,480,v=>entry.free=v);
    const at=add('input','',add('label','锁定开始时间',box));at.type='time';
    at.value=entry.lock!=null?RoamPlan.clock(entry.lock):'';
    at.onchange=()=>{entry.lock=RoamPlan.parseTime(at.value);paint()};
    const target=add('select','',add('label','移至当天末尾',box));
    draft.groups.forEach((_,idx)=>target.add(new Option('第 '+(idx+1)+' 天',idx)));
    target.add(new Option('新增一天','new'));target.value=String(i);
    target.onchange=()=>{
     if(target.value==='new')draft.groups.push({entries:[]});
     const to=target.value==='new'?draft.groups.at(-1):draft.groups[Number(target.value)];
     entry.expanded=false;move(entry,to,to.entries.length);
    };
   });
   const zone=add('div','拖到这里，排在当天最后',section,'dropZone');drop(zone,g,g.entries.length);
   day.warnings.forEach(w=>{add('div',w,section,'concerns');warnings.push(w)});
  });
  const rest=[...points].filter(([k])=>!used.has(k));
  if(rest.length)add('h3','尚未安排',canvas);
  for(const [id,p] of rest)button('＋ '+p.name+' · 加入最后一天',()=>{
   if(!draft.groups.length)draft.groups.push({entries:[]});
   draft.groups.at(-1).entries.push({id});paint();
  },canvas,'openTrip');
  button('＋ 新增一天',()=>{draft.groups.push({entries:[]});paint()},canvas,'openTrip');
  alert.textContent=warnings.length?'有 '+warnings.length+' 处需要核对，保存后仍会提示。':'';
  save.disabled=!draft.groups.length;
  sheet.scrollTop=scroll;
 }
 function number(parent,title,initial,min,max,apply){
  const field=add('input','',add('label',title,parent));
  field.type='number';field.min=min;field.max=max;field.value=initial;field.required=true;
  field.onchange=()=>{
   if(!field.checkValidity()){field.value=initial;warn('请填写 '+min+' 到 '+max+' 之间的整数');return}
   apply(+field.value);paint();
  };
 }
 paint();
}
function draftToolbar(auto){
 const state=readDraft(),bar=add('div','',$('list'),'draftTools');
 button('编辑行程',()=>editor(auto),bar);
 if(Object.hasOwn(state,'previous'))button(state.current?'撤销':'恢复草案',()=>writeDraft(state.previous),bar);
 if(state.current)button('恢复自动',()=>writeDraft(null),bar);
 return state.current;
}
if(typeof module!=='undefined')module.exports={scheduleDate,timingDraft,draftId};

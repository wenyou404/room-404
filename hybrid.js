'use strict';
let subset=null,foot=null,nextQuery=0;
const aiResults=new Map(),pendingAI=new Set();
function clearPlanning(){
 subset=null;foot=null;aiResults.clear();
}
function routePoints(){return subset?items.filter(p=>subset.has(draftId(p))):items}
function pickStops(){
 modal('勾选规划地点','pickStops');
 add('p','仅调整本次规划范围，保留原清单和完整路线草案。');
 const actions=add('div','',content,'dayTabs');
 const list=add('div','',content,'pickList');
 const ids=items.map(draftId);
 const checks=items.map(p=>{
  const c=field(list,p.name,'','checkbox');
  c.checked=subset?subset.has(draftId(p)):false;
  c.onchange=update;
  return c;
 });
 for(const flag of [true,false])button(flag?'全选':'清空',()=>{checks.forEach(c=>c.checked=flag);update()},actions);
 const start=button('',()=>{
  const chosen=items.filter((p,i)=>checks[i].checked);
  if(!chosen.length||checks.length!==items.length||items.some((p,i)=>draftId(p)!==ids[i]))return warn('请重新选择地点');
  subset=chosen.length===items.length?null:new Set(chosen.map(draftId));
  foot=null;sheet.close();$('plan').click();
 },content,'green saveDraft');
 function update(){
  const n=checks.filter(c=>c.checked).length;
  start.disabled=!n;start.textContent='规划选中的 '+n+' 站';
 }
 update();
}
function hybridButtons(result,bar){
 const points=routePoints();
 button(subset?'已选 '+points.length+' 站 · 修改':'勾选地点',pickStops,bar);
 if(subset)button('恢复全部',()=>{subset=null;foot=null;$('plan').click()},bar);
 if(points.length>1)button(foot?'取消步行路网':'步行路网',()=>{
  if(foot){foot=null;render();frame();return}
  walking(points);
 },bar);
 if(result.days.length)button('✨ AI 深度规划',()=>deepPlan(result.days),bar,'aiPlan');
 for(const p of points){
  const issue=locationProblem(p);
  if(issue)button(p.name+' · '+issue,()=>trip?.owner?movePin(p):focus(p),$('list'),'concerns');
 }
}
function walking(points){
 modal('步行路网','walking');
 add('p','向 routing.openstreetmap.de 发送这 '+points.length+' 站坐标，按 OSRM 步行距离和耗时重新排程。手填交通优先，地图连线仍为示意。仅适合同城步行，不含实时路况。');
 if(points.length>12||points.some(a=>points.some(b=>kmBetween(a,b)>15)))return add('p','请勾选 2–12 个相距不超过 15 公里的地点。');
 const signature=JSON.stringify(points.map(p=>p.ll));
 const go=button('免费查询并应用',async()=>{
  if(Date.now()<nextQuery)return warn('请稍后再试');
  nextQuery=Date.now()+2000;go.disabled=true;
  const coords=points.map(p=>p.ll.slice().reverse().join(',')).join(';');
  try{
   const r=await fetch('https://routing.openstreetmap.de/routed-foot/table/v1/driving/'+coords+'?annotations=distance,duration',{credentials:'omit',signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error();
   const data=await r.json(),matrix={};
   if(data.code!=='Ok'||data.sources.some(s=>!s||s.distance>250))throw Error();
   points.forEach((a,i)=>points.forEach((b,j)=>{
    if(i===j)return;
    const m=data.distances[i][j],s=data.durations[i][j];
    if(!Number.isFinite(m)||!Number.isFinite(s))throw Error();
    const time=Math.ceil(s/60);
    matrix[JSON.stringify([a.ll,b.ll])]={time,walk:time,changes:0,fare:0,km:m/1000};
   }));
   if(!go.isConnected||!sheet.open)return;
   if(signature!==JSON.stringify(routePoints().map(p=>p.ll)))return warn('地点有变化，请重新查询');
   foot=matrix;sheet.close();render();frame();say('已应用步行路网');
  }catch{if(go.isConnected)warn('未取得完整步行路线，已保留原规划。')}
  finally{go.disabled=false}
 },content,'green');
}
function locationProblem(p){
 const known=catalog.find(q=>q.name===p.name);
 if(known&&kmBetween(known,p)>2)return '偏离同名地标 '+kmBetween(known,p).toFixed(1)+' 公里';
 const town=atlas.find(c=>p.name.startsWith(c.name));
 if(town&&kmBetween(p,{ll:town.bounds.getCenter()})>60)return '位置远离'+town.name+'，请核对门店和坐标';
 return '';
}
function proposalGroups(days,order){
 if(!Array.isArray(order)||order.length!==days.length)throw Error('天数与当前路线不符');
 const all=days.flatMap(d=>d.stops);
 const ids=order.flat();
 if(ids.length!==all.length||new Set(ids).size!==all.length||ids.some(n=>!Number.isInteger(n)||n<1||n>all.length))throw Error('方案中有遗漏、重复或未知地点');
 return days.map((day,i)=>{
  const seq=order[i];
  if(!Array.isArray(seq)||!seq.length)throw Error('方案包含空白日');
  const grouped=day.stops.some(s=>s.who?.length);
  if(grouped&&seq.length!==day.stops.length)throw Error('分组日不能增减站点');
  day.stops.forEach((s,j)=>{
   if((grouped||s.locked||s.meet||s.at!=null||s.date)&&all[seq[j]-1]!==s)throw Error(s.p.name+' 的固定安排发生变化');
  });
  const rest=(day.offset??i)-(i?(days[i-1].offset??i-1):-1)-1;
  return {rest,transfer:day.transfer||0,entries:seq.map(n=>{
   const s=all[n-1];
   return {id:draftId(s.p),minutes:s.minutes,free:s.free||0,who:s.who||[],meet:!!s.meet,lock:s.locked||s.meet?s.arrive:null};
  })};
 });
}
async function deepPlan(days){
 modal('✨ AI 深度规划','deep');
 const pref=preferences(),opts=strategy(),date=readDraft().current?.date??opts.date??'';
 const points=routePoints(),all=days.flatMap(d=>d.stops);
 if(points.length!==all.length)return add('p','请先处理未排入的地点，或勾选本次要规划的站点。');
 const fingerprint=()=>JSON.stringify([draftKey(),readDraft().current,preferences(),strategy(),foot,trip?.members?.map(m=>m.id),routePoints().map(p=>[draftId(p),p.ll,p.votes?.map(v=>v.rev)])]);
 const original=fingerprint();
 let n=0;
 const route=[RoamPlan.modes[pref.mode].label+' 每天最多'+RoamPlan.modes[pref.mode].limit+'站 · '+(opts.goal||'松弛')+' · 喜欢自然风光、摄影、美食、人文历史与城市漫步。仅标注预约时刻的站有预约，其余均无预约记录。',
 ...days.flatMap((day,i)=>day.stops.map(s=>{
  const area=atlas.find(c=>c.bounds.contains(s.p.ll))?.name||'区域'+(1+all.findIndex(t=>kmBetween(s.p,t.p)<15));
  const near=all.map((t,k)=>({id:k+1,km:kmBetween(s.p,t.p)})).filter(t=>t.id!==n+1).sort((a,b)=>a.km-b.km).slice(0,2).map(t=>'#'+t.id+'约'+t.km.toFixed(1)+'km').join(' ');
  return ['#'+(++n),'第'+((day.offset??i)+1)+'天',day.date,area,s.p.name.slice(0,28),'预计'+RoamPlan.clock(s.arrive),s.priority===3?'必去':'',s.minutes+'分钟',near?'直线近邻'+near:'',s.at!=null?'预约时刻'+RoamPlan.clock(s.at):'',s.meet?'会合':'',s.locked||s.at!=null||s.date?'固定':'',s.who?.length?'分组':'',s.free?'留白'+s.free+'分':'',s.open||s.close<1440?'营业'+RoamPlan.clock(s.open)+'至'+RoamPlan.clock(s.close):''].filter(Boolean).join(' ');
 }))];
 const key=JSON.stringify([original,route]);
 const show=data=>{
  add('p',data.text,content,'paperNote');
  if(!data.days)return;
  try{
   if(original!==fingerprint())throw Error('当前路线已更新，请重新打开规划');
   const draft={date,groups:proposalGroups(days,data.days)};
   const result=timingDraft({},draft,points,kmBetween,{...pref,legs:{...opts.legs,...foot}});
   if(result.issues.length)throw Error('有地点未排入');
   const changes=[];
   result.days.forEach((day,i)=>{
    const old=days[i].stops;
    const changed=day.stops.length!==old.length||day.stops.some((s,j)=>s.p!==old[j]?.p||s.arrive!==old[j]?.arrive);
    add('h3','第 '+(day.offset+1)+' 天'+(changed?' · 有调整':''));
    if(changed){
     changes.push(i);
     add('small','原路线 · '+old.map(s=>s.p.name).join(' → '));
    }
    for(const s of day.stops)add('p',RoamPlan.clock(s.arrive)+'　'+s.p.name+(s.at!=null?' · 预约':s.meet?' · 会合':s.locked?' · 锁定':''));
    for(const msg of day.warnings)add('div',msg,content,'concerns');
   });
   if(result.days.some(d=>d.warnings.length))throw Error('请先解决以上冲突');
   if(!changes.length)return add('p','建议与当前路线相同，无需采纳。');
   add('p','只更新本机个人草案，可撤销。不会覆盖共享行程。');
   button('一键采纳 AI 方案',()=>{
    if(original!==fingerprint())return warn('地点或草案有更新，请重新查看。');
    writeDraft(draft);
   },content,'green saveDraft');
  }catch(e){add('div',e.message+'，未修改原行程。',content,'concerns')}
 };
 if(aiResults.has(key)){add('small','本次页面缓存 · 未再次调用');return show(aiResults.get(key))}
 add('p','仅发送下方行程给 OpenAI，不发送坐标、昵称、笔记或账本。每次最多输出 900 tokens，确认后才会扣减次数。共享调用仅使用当前旅行内的地点和日程。');
 add('p',route.join('\n'),content,'paperNote');
 button('复制规划提示词',async()=>{
  try{await navigator.clipboard.writeText('请按天优化以下路线，尊重固定时间和分组会合，给出沿途推荐和交通风险，标明需核实的信息。\n'+route.join('\n'));warn('已复制')}catch{warn('请手动复制行程')}
 });
 if(!actor)return add('p','请登录配置个人 API，或通过邀请加入已授权的旅行。');
 if(route.length>21||JSON.stringify(route).length>2300)return add('p','请缩短行程，最多 20 站。');
 const suspicious=points.filter(locationProblem);
 if(suspicious.length){
  add('div','位置待核实 · '+suspicious.map(p=>p.name).join('、')+'。请先修正或从本次规划中取消勾选。',content,'concerns');
  button('修改勾选',pickStops);
  return;
 }
 const scope=trip?.id||null;
 const info=add('p','正在检查可用额度…');
 let quote;
 try{quote=(await requestRoamAI({op:'quote',trip:scope})).data}catch{}
 if(!info.isConnected||original!==fingerprint())return;
 if(!quote||quote.error){
  info.textContent=quote?.error||'无法核对额度，未调用 AI。';
  if(!guestMode)button('AI 服务设置',()=>aiSettings());
  return;
 }
 info.textContent=(quote.shared?'由本旅行创建者支付':'由我的个人 API 支付')+' · '+quote.model+' · 当前可用 '+quote.remaining+' 次';
 if(!quote.remaining)return;
 const stops=days.flatMap((day,i)=>day.stops.map(s=>({id:s.p.id,day:i+1,time:s.arrive,minutes:s.minutes,fixed:!!(s.locked||s.meet||s.date||s.at!=null),group:day.stops.some(x=>x.who?.length)})));
 const go=button('确认调用一次 · 消耗额度',async()=>{
  if(pendingAI.has(key))return warn('这份行程正在生成中');
  if(aiResults.has(key)){go.remove();return show(aiResults.get(key))}
  pendingAI.add(key);go.disabled=true;go.textContent='正在规划…';
  const session=generation;
  try{
   if(original!==fingerprint())return warn('行程已变化，请重新规划');
   const {data,error}=await window.requestRoamAI({op:'run',trip:scope,confirm:true,shared:quote.shared,model:quote.model,...(quote.shared?{stops}:{route})});
   if(session!==generation)return;
   if(error||!data?.text){if(go.isConnected)warn(data?.error||'服务暂不可用，未自动重试。');return}
   aiResults.set(key,data);
   if(go.isConnected){go.remove();show(data)}
  }catch{if(go.isConnected)warn('未收到响应，请先核对用量。')}
  finally{pendingAI.delete(key);go.disabled=false;go.textContent='确认调用一次 · 消耗额度'}
 },content,'green');
}

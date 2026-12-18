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
function deepPlan(days){
 modal('✨ AI 深度规划','deep');
 const pref=preferences();
 const route=[RoamPlan.modes[pref.mode].label+' · '+(strategy().goal||'松弛')+' · 喜欢自然风光、摄影、美食、人文历史与城市漫步',
 ...days.flatMap((day,i)=>day.stops.map(s=>['第'+((day.offset??i)+1)+'天',day.date,RoamPlan.clock(s.arrive),s.p.name.slice(0,60),s.priority===3?'必去':'',s.minutes+'分钟',s.meet?'会合':s.locked||s.at!=null?'固定':'',s.who?.length?'分组':'',s.ride?s.ride.time+'分钟交通':s.leg?s.leg.toFixed(1)+'公里直线':''].filter(Boolean).join(' ')))];
 const key=JSON.stringify([preferenceKey(),route]);
 const show=text=>{add('p','建议仅供参考，不会自动修改行程。');add('p',text,content,'paperNote')};
 if(aiResults.has(key)){add('small','本次页面缓存 · 未再次调用');return show(aiResults.get(key))}
 add('p','仅发送下方行程给 OpenAI，不发送坐标、昵称、笔记或账本。每次最多输出 900 tokens，每位创建者 24 小时最多 3 次，全站 24 小时 5 次、30 天 30 次。');
 add('p',route.join('\n'),content,'paperNote');
 button('复制规划提示词',async()=>{
  try{await navigator.clipboard.writeText('请按天优化以下路线，尊重固定时间和分组会合，给出沿途推荐和交通风险，标明需核实的信息。\n'+route.join('\n'));warn('已复制')}catch{warn('请手动复制行程')}
 });
 if(!trip?.owner)return add('p','付费调用仅向已登录的旅行创建者开放。');
 if(route.length>21||JSON.stringify(route).length>2300)return add('p','请缩短行程，最多 20 站。');
 const go=button('确认调用一次 · 消耗额度',async()=>{
  if(pendingAI.has(key))return warn('这份行程正在生成中');
  if(aiResults.has(key)){go.remove();return show(aiResults.get(key))}
  pendingAI.add(key);go.disabled=true;go.textContent='正在规划…';
  const session=generation;
  try{
   const {data,error}=await window.requestRoamAI(route);
   if(session!==generation)return;
   if(error||!data?.text){if(go.isConnected)warn(data?.error||'服务暂不可用，未自动重试。');return}
   aiResults.set(key,data.text);
   if(go.isConnected){go.remove();show(data.text)}
  }catch{if(go.isConnected)warn('未收到响应，请先核对用量。')}
  finally{pendingAI.delete(key);go.disabled=false;go.textContent='确认调用一次 · 消耗额度'}
 },content,'green');
}

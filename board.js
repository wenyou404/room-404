'use strict';
// Only the rendered timetable is shared. Never send the trip object, votes or guest credentials as plan data.
function snapshotPlan(days,date,start){
 return {date,start,stops:days.flatMap((d,i)=>d.stops.map((s,n)=>({
  id:s.p.id,name:s.p.name,ll:s.p.ll,day:(d.offset??i)+1,arrive:s.arrive,minutes:s.minutes,
  who:s.who||[],meet:!!s.meet,jp:typeof japaneseName==='function'?japaneseName(s.p):'',free:s.free||0,transfer:n===0?d.transfer||0:0,locked:!!s.locked||s.at!=null,meal:!!s.meal
 }))),warnings:days.flatMap((d,i)=>(d.warnings||[]).map(w=>'第 '+((d.offset??i)+1)+' 天 · '+w))};
}
function compareRoutes(before,after,clock){
 if(!before)return [];
 const changes=[];
 if(before.date!==after.date)changes.push('首日从 '+(before.date||'未定')+' 改为 '+(after.date||'未定'));
 if(before.start!==after.start)changes.push('出发 '+clock(before.start)+' → '+clock(after.start));
 const old=new Map(before.stops.map(s=>[s.id,s]));
 const describe=s=>'第 '+s.day+' 天 '+clock(s.arrive);
 for(const s of after.stops){
  const was=old.get(s.id);
  if(!was){changes.push('新增 '+s.name+' · '+describe(s));continue}
  old.delete(s.id);
  const details=[];
  if(was.day!==s.day||was.arrive!==s.arrive)details.push(describe(was)+' → '+describe(s));
  for(const [field,title] of [['minutes','停留'],['free','留白'],['transfer','交通']]){
   if(was[field]!==s[field])details.push(title+' '+was[field]+' → '+s[field]+' 分钟');
  }
  if((was.who||[]).join()!==(s.who||[]).join())details.push('同行人有调整');
  if(!!was.meet!==!!s.meet)details.push(s.meet?'设为会合点':'取消会合');
  if(was.locked!==s.locked)details.push(s.locked?'已锁定':'取消锁定');
  if(was.meal!==s.meal)details.push(s.meal?'增加午餐时间':'取消午餐留白');
  if(details.length)changes.push(s.name+' · '+details.join('，'));
 }
 for(const s of old.values())changes.push('移除 '+s.name+' · '+describe(s));
 return changes;
}
if(typeof module!=='undefined')module.exports={snapshotPlan,compareRoutes};
else $('board').onclick=()=>openBoard();
let boardRequest=0;
async function openBoard(candidate=null){
 if(!trip)return;
 const ticket=++boardRequest,session=generation;
 modal('共享行程','board');add('p','正在读取最新版本…');
 const active=()=>ticket===boardRequest&&session===generation&&sheet.open&&view==='board';
 let state;
 try{state=await request('plans')}
 catch(e){
  if(!active())return;
  if(e.message==='no_access'){exitTrip();say('已离开共享旅行');return}
  warn('暂时无法加载共享行程。');button('重试',()=>openBoard(candidate));return;
 }
 if(!active())return;
 const {final,drafts}=state,mine=drafts.find(d=>d.author===actor);
 const byline=d=>(trip.members.some(m=>m.id===d.author)?label(d.author):'原旅伴')+' · '+new Date(d.changed).toLocaleString('zh-CN',{hour12:false});
 const summary=plan=>(plan.date?plan.date+' 起 · ':'')+plan.stops.at(-1).day+' 天 '+plan.stops.length+' 站';
 let saving=false;
 async function commit(op,params,message){
  if(saving||!active())return;
  saving=true;
  content.querySelectorAll('button').forEach(b=>b.disabled=true);
  $('notice').textContent='正在保存…';
  try{
   await request(op,{...params,base:final?.id??null});
   if(!active())return;
   await openBoard();
   if(sheet.open&&view==='board')$('notice').textContent=message;
  }catch(err){
   if(!active())return;
   if(err.message==='no_access'){sheet.close();refresh();say('没有操作权限');return}
   const errors={stale_plan:'其他设备已更新行程，请重新对比最新版本。',place_missing:'清单中有地点已移除，请重新规划。',invalid_plan:'存在重叠、跨午夜或无效时段，请先调整行程。'};
   warn(errors[err.message]||'保存结果未确认，请刷新查看。');
   button('刷新共享行程',()=>openBoard(),content);
  }
 }
 function overview(){
  modal('共享行程','board');
  const box=add('div','',content,'linkPanel');
  add('strong','大家的确认版',box);
  if(final){
   add('p',summary(final.plan),box);
   add('small',byline(final),box);
   button('查看确认版',()=>detail(final,'final'),box,'green');
  }else add('p','还没有确认版。创建者可从下方提案中选定一份。',box);
  add('h3','旅伴提案 · '+drafts.length);
  for(const d of drafts){
   const row=button('',()=>detail(d,'proposal'),content,'planCard');
   add('strong',summary(d.plan)+(d.id===final?.source?' · 已采用':''),row);
   add('small',byline(d),row);
  }
  add('p','从「全部旅伴 → 每日路线 → 分享这份路线」提交提案。每人一份，更新或撤回不会改变确认版。');
  button('刷新共享行程',()=>openBoard());
 }
 function detail(record,kind){
  const plan=record.plan,share=kind==='share',confirmed=kind==='final';
  modal(share?'分享前预览':confirmed?'大家的确认版':'查看旅伴提案','board');
  button('‹ 共享行程',overview);
  add('h3',summary(plan)+' · '+RoamPlan.clock(plan.start)+' 出发');
  if(!share)add('small',byline(record));
  if(!confirmed&&final){
   const changes=compareRoutes(final.plan,plan,RoamPlan.clock);
   const diff=add('div','',content,'planDiff');
   add('strong',changes.length?'与确认版相比 · '+changes.length+' 处变化':'与确认版一致',diff);
   changes.forEach(c=>add('p',c,diff));
  }
  const existing=new Set(trip.places.map(p=>p.id));
  const missing=plan.stops.filter(s=>!existing.has(s.id));
  const included=new Set(plan.stops.map(s=>s.id));
  const omitted=trip.places.filter(p=>!included.has(p.id));
  if(omitted.length)add('div','未安排：'+omitted.map(p=>p.name).join('、'),content,'concerns');
  if(missing.length)add('div','已移出清单：'+missing.map(s=>s.name).join('、')+'。保留原路线供参考。',content,'concerns');
  for(const msg of plan.warnings||[])add('div',msg,content,'concerns');
  button('在地图查看路线',()=>showPlanMap(plan,()=>detail(record,kind)),content,'openTrip');
  if(confirmed)button('进入出行模式',()=>today(record),content,'openTrip');
  let prev;
  for(const s of plan.stops){
   if(prev?.day!==s.day){
    add('h3','第 '+s.day+' 天 '+scheduleDate(plan.date,s.day-1));
    if(s.transfer)add('p','交通预留 '+s.transfer+' 分钟');
   }
   if(s.meet)add('strong','全员会合');
   if(s.who?.length)add('p','同行 · '+s.who.map(label).join('、'));
   if(s.meal)add('p','午餐留白 60 分钟');
   if(s.free)add('p','自由活动 '+s.free+' 分钟');
   const line=add('div','',content,'entry flex');
   add('strong',RoamPlan.clock(s.arrive)+'　'+s.name+(s.locked?' 🔒':''),line);
   add('small',s.minutes+' 分钟',line);
   const link=add('a','导航 ↗',line);
   link.href='https://maps.apple.com/?daddr='+s.ll.join(',');link.target='_blank';link.rel='noopener noreferrer';
   button('攻略',()=>guides(s.id),line);
   prev=s;
  }
  add('p','时间来自分享时的估算。确认版保留当时的地点和时刻，不随收藏变化自动重排。');
  if(share){
   if(missing.length||plan.warnings.length){add('p','请先在「编辑行程」中处理提示，再来分享。');return}
   add('p','旅行内所有成员都能看到这份日程。不会分享个人备注、订单或链接。');
   const stops=plan.stops.map(({name,ll,...rest})=>rest);
   button(mine?'替换我的共享提案':'提交给旅伴',()=>commit('share_plan',{expected:mine?.id??null,date:plan.date,start:plan.start,stops},'已分享给旅伴。'),content,'green');
  }else if(!confirmed){
   if(trip.owner&&record.id!==final?.source&&!missing.length){
    button(final?'替换确认版':'选为确认版',()=>{
     const text=final?'替换后，所有旅伴将看到新的确认版。':'所有旅伴都将看到这份确认版。';
     if(confirm(text+'确定继续？'))commit('confirm_plan',{expected:record.id},'已更新确认版。');
    },content,'green');
   }
   if(record.author===actor)button('撤回我的提案',()=>{
    if(confirm('撤回后仍保留个人草案和已有确认版。确定撤回？'))commit('withdraw_plan',{expected:record.id},'已撤回提案。');
   },content,'danger');
  }
 }
 if(candidate)detail({plan:candidate},'share');else overview();
}

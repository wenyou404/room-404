'use strict';
// Shared trips use the existing account session. The trip snapshot stays in memory. Today caches the selected route separately.
const sheet=$('sheet'),content=$('content'),filter=$('filter');
const animals=['🦆','🐻','🐸','🐧','🦝','🐱','🐰','🦊'];
const levels=['必去','想去','顺路','随缘'];
let generation=0,reading=null,writing=false,view='',snapshot='';
const mine=p=>p.votes?.find(v=>v.user===actor);
const avatar=id=>{
 const index=trip.members.findIndex(m=>m.id===id);
 return animals[trip.members[index]?.avatar??index%animals.length]||'🌿';
};
const label=id=>avatar(id)+' '+(trip.members.find(m=>m.id===id)?.name||'旅伴')+(actor===id?'（我）':'');
const palette=['#ffdd86','#c9e6fe','#bef1ac','#ffc9c3','#ebceff','#ffdca3','#b4eed8','#fad0ed'];
const badge=p=>'<span class="badge" style="background:'+(p.votes.length>1?'#ffe575':palette[trip.members.findIndex(m=>m.id===p.votes[0].user)%palette.length])+'">'+(p.votes.length>1?'★ '+p.votes.length:avatar(p.votes[0].user))+'</span>';
function decorateRow(row,p){
 const my=mine(p),button=row.lastChild;
 row.querySelector('small').textContent=p.votes.map(v=>avatar(v.user)+v.level).join('  ');
 button.classList.toggle('empty',!my);
 button.ariaLabel=my?'修改我的意愿':'我也想去';
}
const errors={bad_code:'请检查旅伴码，对方可能已加入。',expired:'邀请链接已过期或关闭，请联系创建者获取新链接。',conflict:'你的意愿已在其他设备修改。请保留草稿，关闭后重新打开核对。',no_access:'当前账号无权访问这趟旅行。',too_many:'请每次导入不超过 250 个地点。'};
function warn(message){
 if(sheet.open)$('notice').textContent=message;
 else say(message);
}
function modal(title,kind){
 view=kind;content.replaceChildren();$('notice').textContent='';
 const h=document.createElement('h2');h.textContent=title;content.append(h);
 if(!sheet.open)sheet.showModal();
 sheet.scrollTop=0;
}
$('closeSheet').onclick=()=>sheet.close();
sheet.onclose=()=>{if(!sheet.open){content.replaceChildren();view=''}};
function add(tag,str,parent=content,cls=''){
 const el=document.createElement(tag);el.textContent=str;el.className=cls;parent.append(el);return el;
}
function button(str,fn,parent=content,cls=''){
 const btn=add('button',str,parent,cls);btn.type='button';btn.onclick=fn;return btn;
}
function inputForm(title,placeholder,value,max,fn){
 add('h3',title.replace(' ',''));
 const form=add('form','',content,'flex'),field=add('input','',form);
 field.placeholder=placeholder;field.value=value;field.required=true;field.maxLength=max;
 field.ariaLabel=title;
 const submit=add('button',value?'保存':title.split(' ')[0],form);submit.type='submit';
 form.onsubmit=e=>{e.preventDefault();if(field.value.trim())fn(field.value.trim())};
}
function exitTrip(){
 clearTripTools();generation++;trip=null;snapshot='';filter.replaceChildren();$('crew').hidden=true;
 query.value='';dismiss();sheet.close();sample=false;load();
}
window.addEventListener('room-session',e=>{
 if(actor===e.detail)return;
 if(trip)clearTripTools();
 actor=e.detail;generation++;
 if(trip)exitTrip();else sheet.close();
});
async function request(op,params={}){
 if(!actor||!window.roamRPC)throw Error('no_access');
 return window.roamRPC({actor,trip:trip?.id,op,...params});
}
async function write(op,params,after){
 if(writing)return;
 const ticket=generation;
 writing=true;$('notice').textContent='正在保存…';
 try{
  const result=await request(op,params);
  if(ticket!==generation)return;
  $('notice').textContent='';
  await after(result);
 }catch(err){
  if(ticket===generation){
   warn(errors[err.message]||'保存未确认。请检查网络后重试，草稿仍留在这里。');
   if(trip)refresh();
  }
 }finally{writing=false}
}
function applyFilter(){
 const f=filter.value;
 items=trip.places.filter(p=>!f||(f==='shared'?p.votes.length>1:p.votes.some(v=>v.user===f)));
 if(subset&&!routePoints().length){subset=null;daily=false}
 if(!items.length)daily=false;
 render();
 if(f&&!items.length)$('list').innerHTML='<p>没有符合筛选条件的地点，试试全部旅伴。</p>';
}
filter.onchange=()=>{clearPlanning();applyFilter();frame()};
function showTrip(data,initial){
 if(initial){
  clearPlanning();clearTripTools();generation++;sheet.close();dismiss();query.value='';sample=false;daily=false;
  $('toolbelt').hidden=false;$('crew').hidden=false;$('heading').textContent=data.name;
  $('mode').textContent='本机清单';$('atlas').hidden=true;$('sample').hidden=false;
 }
 const old=initial?'':filter.value;
 trip=data;snapshot=JSON.stringify(data);
 $('members').textContent='旅伴 '+trip.members.length;
 $('sample').textContent='共享旅行';
 filter.replaceChildren(new Option('全部旅伴',''),new Option('共同想去','shared'));
 trip.members.forEach(m=>filter.add(new Option(label(m.id),m.id)));
 if([...filter.options].some(o=>o.value===old))filter.value=old;
 const wasEmpty=!items.length;
 dismiss();applyFilter();
 const city=illustration(items);
 if(initial||wasEmpty&&items.length||!street&&city!==activeCity){
  layer(!city,city);frame();
 }else if(street){
  $('layer').lastElementChild.textContent=city?city.name+'插画':'城市图册';
  $('layer').ariaLabel=$('layer').lastElementChild.textContent;
 }
 $('sync').textContent='已同步';
}
async function refresh(force=false){
 if(!trip)return;
 if(reading){
  if(force!==true)return reading;
  await reading;
  return refresh();
 }
 reading=readSnapshot().finally(()=>{reading=null});
 return reading;
}
async function readSnapshot(){
 const ticket=generation;
 try{
  const data=await request('read');
  if(ticket!==generation)return;
  if(snapshot!==JSON.stringify(data)){
   showTrip(data,false);
   if(sheet.open&&view==='members'){
    const code=content.querySelector('input')?.value;
    manage();
    if(code&&content.querySelector('input'))content.querySelector('input').value=code;
   }
  }
  $('sync').textContent='已同步';
 }catch(err){
  if(ticket!==generation)return;
  if(err.message==='no_access'){exitTrip();say('已离开共享旅行');return}
  $('sync').textContent='重试同步';
 }
}
$('sync').onclick=refresh;
setInterval(()=>{if(!document.hidden&&!writing)refresh()},8000);
addEventListener('online',refresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
async function openTrip(id){
 const ticket=++generation;
 try{
  const data=await request('read',{trip:id});
  if(ticket===generation)showTrip(data,true);
 }catch(err){if(ticket===generation)warn(errors[err.message]||'暂时无法打开，点旅行名称重试。')}
}
async function home(){
 if(!actor){$('account').click();return}
 const ticket=++generation;
 modal('我的旅行','home');add('p','正在寻找你的旅行…');
 let data;
 try{data=await request('home')}catch{
  if(ticket===generation&&sheet.open){warn('读取失败，请检查网络。');button('重新加载',home)}
  return;
 }
 if(ticket!==generation||!sheet.open||view!=='home')return;
 modal('我的旅行','home');
 for(const i of data.invites){
  const row=add('div','',content,'entry');
  add('strong',i.from+' 邀请你加入「'+i.name+'」',row);
  const actions=add('div','',row,'flex');
  const info={trip:i.id,token:i.token};
  button('接受',()=>write('accept',info,()=>openTrip(i.id)),actions);
  button('拒绝',()=>write('decline',info,home),actions,'danger');
 }
 if(guestMode)add('p','游客身份保存在当前浏览器中，清除网站数据后无法恢复。');
 if(!guestMode&&!data.trips.length)add('p','创建一趟旅行，和朋友一起在地图上标记想去的地方。');
 for(const t of data.trips)button('🌿 '+t.name+'　↗',()=>openTrip(t.id),content,'openTrip');
 if(!guestMode){
 inputForm('新建 旅行','比如，春天的周末旅行','',40,name=>write('create',{name},openTrip));
 button('刷新邀请',home);
 add('h3','我的旅伴码');
 const row=add('div','',content,'flex');
 add('span',data.code,row,'code');
 button('复制',async()=>{try{await navigator.clipboard.writeText(data.code);$('notice').textContent='旅伴码已复制'}catch{warn('请选中旅伴码复制。')}},row);
 add('p','把自己的码给旅行创建者。收到邀请后，重新打开「我的旅行」即可接受。');
 }
 inputForm('旅行昵称','你希望旅伴怎么称呼你',data.name,16,name=>write('profile',{name},home));
}
$('travel').onclick=home;
function manage(){
 modal(trip.name,'members');
 if(trip.owner){
  button('共享 AI 额度',()=>aiSettings(true));
  invitePanel();
  inputForm('邀请 已有账号（可选）','输入朋友的 12 位旅伴码','',12,code=>write('invite',{code},async()=>{await refresh(true);if(sheet.open&&view==='members')manage()}));
 }
 add('h3','同行旅伴 · '+trip.members.length);
 for(const pending of trip.pending){
  const row=add('div','',content,'entry flex');
  add('span',pending.name+' · 待接受',row);
  button('撤销邀请',()=>write('revoke',{token:pending.token},()=>refresh(true)),row);
 }
 for(const m of trip.members){
  const row=add('div','',content,'entry flex');
  add('span',label(m.id)+(m.owner?' · 创建者':''),row);
  if(!m.owner&&(trip.owner||m.id===actor))button(trip.owner?'移除':'退出旅行',()=>{
   if(confirm('将移除此成员在本旅行的收藏和留言，其他人的收藏会保留。创建者移除成员时，当前邀请链接也会关闭。确定继续？'))
    write(trip.owner?'remove':'leave',{user:m.id},trip.owner?()=>refresh(true):exitTrip);
  },row,'danger');
 }
 button('从本机清单导入',previewImport,content,'green');
}
$('members').onclick=manage;
function previewImport(){
 modal('导入本机收藏','import');
 let local=[];
 try{local=JSON.parse(localStorage.getItem('roam-v1-personal'))||[]}catch{}
 if(!local.length){add('p','当前浏览器没有个人收藏。城市示例不会导入。');return}
 add('p','只勾选你想分享的地点。原件留在本机，重复导入会保留已有意愿。');
 const choices=local.map(p=>{
  const l=add('label',''),c=add('input','',l);c.type='checkbox';l.append(' '+p.name);return c;
 });
 button('导入所选地点',()=>{
  const batch=[];
  for(const [i,p] of local.entries()){
   if(!choices[i].checked)continue;
   const known=p.sourceId&&trip.places.find(q=>q.votes.some(v=>v.details?.['地图标识']===p.sourceId));
   const near=!known&&trip.places.find(q=>q.name===p.name&&map.distance(q.ll,p.ll)<250);
   const {name,ll,t,desc}=known||(near&&confirm(p.name+' 附近已有同名地点，合并到已有收藏？')?near:p);
   batch.push({name,ll,t,desc,details:p.sourceId?{'地图标识':p.sourceId}:{}});
  }
  if(!batch.length)return warn('请先选择地点');
  write('import',{batch},saved);
 },content,'green');
}
async function saved(){
 sheet.close();filter.value='';await refresh(true);
 if(trip){applyFilter();frame();bounce();say($('sync').textContent==='已同步'?'已保存到共享旅行':'已保存，等待同步')}
}
function editWish(place){
 map.closePopup();
 let p=place;
 if(!p.id&&p.sourceId){
  const known=trip.places.find(x=>x.votes.some(v=>v.details?.['地图标识']===p.sourceId));
  if(known)p=known;
 }
 if(!p.id){
  const near=trip.places.find(q=>q.name===p.name&&map.distance(p.ll,q.ll)<250);
  if(near&&confirm('附近已有同名地点，加入它的共同收藏？'))p=near;
 }
 const my=mine(p);
 modal(p.name,'wish');
 add('p',p.desc+' · 旅行成员可见');
 for(const v of p.votes||[]){
  const row=add('div','',content,'entry');
  add('strong',label(v.user)+' · '+v.level,row);
  for(const [key,val] of Object.entries(v.details)){
   if(!val||typeof val!=='string')continue;
   if(['攻略链接','图片链接'].includes(key)&&/^https?:\/\//i.test(val)){
    const link=add('a',key+' ↗',row);link.href=val;link.target='_blank';link.rel='noopener noreferrer';
   }else add('small',(key==='日文名'?'当地名称':key)+' · '+val,row);
  }
 }
 const form=add('form','');
 const level=add('select','',add('label','我的意愿',form));
 levels.forEach(l=>level.add(new Option(l,l)));level.value=my?.level||'想去';
 const inputs={};
 function field(parent,k,type='text',value='',max=500){
  const f=add('input','',add('label',k,parent));f.type=type;f.maxLength=max;f.value=value;return f;
 }
 const fields=add('details','',form);add('summary','＋ 补充地点资料',fields);
 for(const key of ['备注','日文名','地点类型','地址','停留时长','营业时间与休息日','门票','预约时间','休息日','摄影时刻','每晚房价','攻略链接','图片链接']){
  inputs[key]=field(key==='备注'?form:fields,key==='日文名'?'当地名称':key,key.endsWith('链接')?'url':'text',my?.details[key]||'');
 }
 inputs['预约时间'].placeholder='2027-04-01 14:00 或 14:00';
 inputs['休息日'].placeholder='周一 周二 2027-04-05';
 inputs['摄影时刻'].placeholder='16:30';
 inputs['营业时间与休息日'].placeholder='09:00-17:00，休息日另填';
 inputs['门票'].placeholder=inputs['每晚房价'].placeholder='按旅行约定币种填写数字';
 let lat,lng;
 if(!p.id){
  lat=field(fields,'纬度','number',p.ll[0]);lng=field(fields,'经度','number',p.ll[1]);
  for(const f of [lat,lng]){f.step='any';f.required=true;f.min=f===lat?-85:-180;f.max=-f.min}
 }
 add('button',my?'保存我的意愿':'加入想去清单',form,'green').type='submit';
 form.addEventListener('invalid',()=>fields.open=true,true);
 form.onsubmit=e=>{
  e.preventDefault();
  const details={};
  const sourceId=p.sourceId||p.votes?.find(v=>v.details?.['地图标识'])?.details['地图标识'];
  if(sourceId)details['地图标识']=sourceId;
  for(const [k,f] of Object.entries(inputs)){
   if(!f.value.trim())continue;
   if(f.type==='url'&&!/^https?:\/\//i.test(f.value))return warn('请输入 http 或 https 链接');
   details[k]=f.value.trim();
  }
  const ll=lat?[+lat.value,+lng.value]:p.ll;
  write('wish',{place:p.id,name:p.name,ll,t:p.t,desc:p.desc,level:level.value,details,rev:my?.rev},saved);
 };
 if(my)button('取消我的收藏',()=>{
  if(p.votes.length===1&&!confirm('这是最后一份收藏，取消后本地点和关联留言将移除。继续吗？'))return;
  write('unwish',{place:p.id,rev:my.rev},saved);
 },content,'danger');
 if(p.id){
  button('关联攻略',()=>guides(p.id));
  if(trip.owner)button('修正地图坐标',()=>movePin(p));
  add('h3','旅伴留言');
  p.notes.forEach(n=>add('p',label(n.user)+' · '+n.body));
  const post=add('form','',content,'flex'),msg=add('input','',post);
  msg.placeholder='和旅伴商量一下…';msg.maxLength=500;msg.required=true;
  add('button','留言',post).type='submit';
  let nonce=crypto.randomUUID();
  msg.oninput=()=>nonce=crypto.randomUUID();
  post.onsubmit=e=>{
   e.preventDefault();
   if(msg.value.trim())write('note',{place:p.id,body:msg.value,nonce},()=>{
    add('p',label(actor)+' · '+msg.value);msg.value='';refresh(true);
   });
  };
 }
}

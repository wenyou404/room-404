'use strict';
const guestStorage='roam-guest-v1';
const liveURL='https://wenyou404.github.io/room-404/roam.html';
let guestMode=false,joinPending=false;
function readGuest(){
 try{return JSON.parse(localStorage.getItem(guestStorage))||{}}catch{return {}}
}
function guestKey(create){
 const g=readGuest();
 if(!g.secret&&create){
  g.secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
  localStorage.setItem(guestStorage,JSON.stringify(g));
 }
 if(!g.secret)throw Error('no_access');
 return g.secret;
}
function onRoamSession(id,event){
 guestMode=!id&&!!readGuest().actor;
 if(guestMode)actor=readGuest().actor;
 if(event==='INITIAL_SESSION'){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',handleInvite,{once:true});
  else handleInvite();
 }
}
function invitePanel(){
 const panel=add('div','',content,'linkPanel');
 add('strong','邀请朋友一起漫游',panel);
 add('p','朋友打开链接，填昵称就能加入。持链接的人都能加入，请只发给同行朋友。',panel);
 const active=trip.linkUntil&&Date.parse(trip.linkUntil)>Date.now();
 add('p',active?'有效至 '+new Date(trip.linkUntil).toLocaleString('zh-CN',{hour12:false}):'新链接有效期 7 天，可多人使用。',panel);
 const btn=button(active?'复制邀请链接':'生成并复制邀请链接',()=>share('link'),panel,'green');
 if(active){
  const row=add('div','',panel,'flex');
  button('换新链接',()=>{if(confirm('旧链接将立即失效，已加入的旅伴不受影响。'))share('rotate')},row);
  button('关闭邀请',()=>write('disable',{},async()=>{
   await refresh(true);
   if(sheet.open&&view==='members')warn('链接已关闭，现有旅伴可以继续访问。');
  }),row,'danger');
 }
 async function share(op){
  if(writing)return;
  const ticket=generation;
  writing=true;btn.disabled=true;
  try{
   const url=request(op).then(data=>liveURL+'#join='+data.token);
   // Start clipboard work in the click handler for browsers requiring a gesture.
   let copied=false;
   const copy=async()=>{
    try{
     if(window.ClipboardItem&&navigator.clipboard?.write){
      await navigator.clipboard.write([new ClipboardItem({'text/plain':url.then(s=>new Blob([s],{type:'text/plain'}))})]);
     }else await navigator.clipboard.writeText(await url);
     copied=true;
    }catch{}
   };
   const attempt=copy();
   const link=await url;
   await attempt;
   if(ticket!==generation)return;
   await refresh(true);
   if(!sheet.open||view!=='members'||ticket!==generation)return;
   manage();
   const dest=content.querySelector('.linkPanel');
   const box=add('input','',dest);
   box.readOnly=true;box.value=link;box.ariaLabel='邀请链接';box.onclick=()=>box.select();
   add('p',copied?'已复制，可以发给朋友了。':'请选中上方链接复制，发送给朋友。',dest);
   if(!copied)box.select();
  }catch{warn('暂时无法生成，请检查网络后重试。')}
  finally{btn.disabled=false;writing=false}
 }
}
function showJoinError(msg){
 modal('暂时无法加入','join');
 add('p',msg);button('重新检查',handleInvite);
}
async function handleInvite(){
 const raw=location.hash;
 if(raw.startsWith('#reset='))return registration('reset',raw.slice(7));
 if(raw.startsWith('#register='))return registration('tool',raw.slice(10));
 if(!raw.startsWith('#join='))return;
 const token=raw.slice(6);
 if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(token)){
  showJoinError('链接不完整，请向朋友索取完整邀请链接。');return;
 }
 modal('正在查看邀请…','join');
 let info;
 try{info=await window.roamRPC({op:'preview',token})}
 catch(e){if(raw===location.hash&&sheet.open)showJoinError(errors[e.message]||'网络连接失败，请重试。');return}
 if(raw!==location.hash||!sheet.open||view!=='join')return;
 modal('一起出发吧！','join');
 const hero=add('div','',content,'joinHero');
 const duck=add('img','',hero);duck.src='manman.svg';duck.alt='漫漫';
 const text=add('div','',hero);
 add('strong',info.name,text);add('p','已有 '+info.count+' 位旅伴',text);
 if(!actor||guestMode){
  const actions=add('div','',content,'flex');
  button('注册并加入',()=>registration('trip',token),actions,'green');
  button('已有账号登录',()=>{sheet.close();$('account').click()},actions);
  add('h3','或以游客身份加入');
 }
 const form=add('form','');
 let name,index=1;
 if(!actor){
  name=add('input','',add('label','怎么称呼你？',form));
  name.maxLength=16;name.required=true;name.placeholder='填写昵称';name.autocomplete='nickname';
  add('label','挑一个头像',form);
  const choices=add('div','',form,'faces');
  animals.forEach((face,i)=>{
   const item=button(face,()=>{
    index=i;[...choices.children].forEach((el,n)=>el.setAttribute('aria-pressed',String(n===i)));
   },choices);
   item.setAttribute('aria-pressed',String(i===index));
  });
 }
 add('p',actor&&!guestMode?'使用当前 Room 404 账号加入。':'免注册加入。请用常用浏览器打开，换设备或清除网站数据后无法恢复游客身份。',form);
 const submit=add('button',actor?'进入旅行':'加入旅行',form,'green');submit.type='submit';
 form.onsubmit=async e=>{
  e.preventDefault();
  if(joinPending)return;
  if(name&&!name.value.trim())return warn('请填写昵称');
  joinPending=true;submit.disabled=true;
  const ticket=generation;
  try{
   const joined=await window.roamRPC({op:'join',token,name:name?.value.trim(),avatar:index,actor});
   if(ticket!==generation)return;
   if(!actor||guestMode){
    const g=readGuest();
    if(!g.secret)throw Error('storage');
    localStorage.setItem(guestStorage,JSON.stringify({...g,actor:joined.actor}));
    guestMode=true;actor=joined.actor;
   }
   history.replaceState(null,'',location.pathname+location.search);
   await openTrip(joined.id);
  }catch(err){
   warn(errors[err.message]||'加入未成功，请允许网站保存数据，并检查网络后重试。');
  }finally{joinPending=false;submit.disabled=false}
 };
}
window.addEventListener('hashchange',handleInvite);

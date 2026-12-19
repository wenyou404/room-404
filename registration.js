'use strict';
async function manageTools(){
 modal('工具邀请','tools');
 add('p','邀请朋友独立使用漫游。不会加入你的旅行，也不共享你的 AI 额度。');
 const form=add('form','',content,'railForm');
 const days=field(form,'有效天数',7,'number',true),cap=field(form,'注册人数',1,'number',true);
 for(const el of [days,cap]){el.min=1;el.max=30}
 const create=add('button','生成链接',form,'green');create.type='submit';
 const list=add('div','正在读取…');
 async function draw(a){
  if(create.disabled)return;
  create.disabled=true;
  try{
   const links=await toolLinks(a);
   if(!list.isConnected)return;
   list.replaceChildren();
   if(!links.length)add('p','还没有有效的工具邀请。',list);
   for(const item of links){
    const box=add('div','',list,'linkPanel');
    add('strong','已注册 '+item.used+' / '+item.capacity+' 人',box);
    add('p','有效至 '+new Date(item.expires).toLocaleString('zh-CN',{hour12:false}),box);
    if(item.used<item.capacity){
     const url=liveURL+'#register='+item.token;
     const copy=button('复制工具邀请',async()=>{
      try{await navigator.clipboard.writeText(url);copy.textContent='已复制'}
      catch{const link=field(box,'长按复制链接',url);link.readOnly=true;link.select()}
     },box,'green');
    }else add('small','名额已满',box);
    button('撤销',()=>{
     if(confirm('撤销后不能再通过此链接注册，已注册账号不受影响。'))draw({op:'revoke',token:item.token});
    },box);
   }
  }catch{if(list.isConnected)warn('读取或保存失败，请重新打开工具邀请。')}
  finally{create.disabled=false}
 }
 form.onsubmit=e=>{e.preventDefault();draw({op:'create',days:+days.value,capacity:+cap.value})};
 add('h3','重置好友密码');
 add('p','核实本人身份后私下发送。链接仅可使用一次，15 分钟有效。重新生成会使旧链接失效。');
 const reset=add('form','');
 const handle=field(reset,'好友用户名','','text',true);
 const issue=add('button','生成重置链接',reset);issue.type='submit';
 const out=add('div','');
 handle.oninput=()=>out.replaceChildren();
 reset.onsubmit=async e=>{
  e.preventDefault();out.replaceChildren();issue.disabled=true;handle.disabled=true;
  const name=handle.value.trim().toLowerCase();
  try{
   const id=await issueReset(name);
   const link=field(out,name+' 的重置链接',liveURL+'#reset='+id);link.readOnly=true;
   button('复制重置链接',async()=>{try{await navigator.clipboard.writeText(link.value);warn('已复制')}catch{link.select()}},out);
  }catch{warn('无法重置，请核对用户名。仅支持好友用户名账号。')}
  finally{issue.disabled=false;handle.disabled=false}
 };
 await draw({op:'list'});
}
async function registration(kind,token){
 const reset=kind==='reset',travel=kind==='trip',hash=location.hash;
 modal(reset?'设置新密码':travel?'注册并加入旅行':'注册漫游账号','register');
 if(actor&&!guestMode&&!reset){add('p','已登录。如需注册其他账号，请先退出。');return}
 const box=add('div','');
 const valid=()=>box.isConnected&&location.hash===hash;
 const expired='邀请或重置链接已失效、名额已满或达到注册上限，请索取新链接。';
 if(!reset){
  try{
   if(!(await regCall({op:'preview',kind,token})).ok){box.textContent=expired;return}
  }catch{box.textContent='暂时无法验证邀请，请重试。';return}
  if(!valid())return;
  add('p',travel?'创建账号并加入本次旅行。':'创建独立账号，不会自动加入邀请人的旅行。',box);
  if(guestMode)add('p','原游客记录不会自动迁移，退出账号后可在本浏览器继续使用。',box);
 }else add('p','只使用管理员私下发给你的链接。提交成功后请用新密码登录。',box);
 const form=add('form','',box);
 const name=!reset&&field(form,'用户名 · 字母开头，4–24 位字母、数字或下划线','','text',true);
 if(name){name.pattern='[A-Za-z][A-Za-z0-9_]{3,23}';name.autocomplete='username';name.autocapitalize='none'}
 const nick=!reset&&field(form,'昵称','','text',true);
 if(nick)nick.maxLength=16;
 const pw=field(form,'密码 · 至少 10 个字符','','password',true);
 const repeat=field(form,'再次输入密码','','password',true);
 for(const el of [pw,repeat]){el.minLength=10;el.autocomplete='new-password'}
 const go=add('button',reset?'确认重置':travel?'注册并加入':'注册并登录',form,'green');go.type='submit';
 if(!reset)button('已有账号，去登录',()=>{sheet.close();$('account').click()},box);
 if(travel)button('返回旅行邀请',handleInvite,box);
 form.onsubmit=async e=>{
  e.preventDefault();
  if(go.disabled)return;
  const username=name?name.value.toLowerCase():'',password=pw.value,nickname=nick?nick.value.trim():'';
  if(!reset&&!nickname)return warn('请填写昵称');
  if(password!==repeat.value)return warn('两次密码不一致');
  if(new TextEncoder().encode(password).length>72)return warn('密码请控制在 72 字节以内');
  go.disabled=true;
  let created=false;
  try{
   const r=await regCall({op:reset?'reset':'register',kind:travel?'trip':'tool',token,username,password});
   if(!valid())return;
   if(!r.ok)return warn(({expired,account:'用户名不可用或密码不符合要求，请更换后重试。',reset:'重置失败，请向管理员索取新链接。'})[r.error]||'请求失败，请稍后重试。');
   if(reset){
    history.replaceState(null,'',location.pathname+location.search);
    sheet.close();say('密码已重置，请使用新密码登录');if(!actor||guestMode)$('account').click();return;
   }
   created=true;
   const uid=await regLogin(username+'@roam.invalid',password);
   if(actor!==uid||location.hash!==hash)return;
   await roamRPC({op:'home',actor:uid});
   await roamRPC({op:'profile',actor:uid,name:nickname});
   const joined=travel?await roamRPC({op:'join',actor:uid,token}):null;
   history.replaceState(null,'',location.pathname+location.search);
   if(joined)await openTrip(joined.id);else $('travel').click();
  }catch{
   if(created){sheet.close();say('账号已创建，请登录后重新打开邀请链接。')}
   else if(valid())warn('网络异常，请先尝试登录再重试。');
  }finally{pw.value=repeat.value='';go.disabled=false}
 };
}

(()=>{
 const address=value=>value.includes('@')?value:value.toLowerCase()+'@roam.invalid';
 const roaming=!!document.getElementById('travel');
 const trigger=document.getElementById('account');
 const panel=document.createElement('dialog');
 panel.id='accountPanel';
 panel.innerHTML=`<button id="exitAccount" aria-label="关闭" type="button">×</button>
 <small>ROOM 404　/　PRIVATE</small><h2>个人空间</h2>
 <form id="loginForm"><p>使用 Room 404 账号登录。新用户请打开邀请链接注册。${roaming?'登录后可创建旅行或接收旅伴邀请。':'访客也可以直接使用夜场。'}</p>
 <label>用户名或邮箱<input name="email" type="text" required autocomplete="username"></label>
 <label>密码<input name="password" type="password" required autocomplete="current-password"></label>
 <button type="submit">登录</button></form>
 <div id="signed" hidden><p id="who"></p><a id="myCinema" href="./cinema.html#mine">查看我的想看 ↗</a>
 <button id="logout">退出登录</button></div><p role="status" id="feedback"></p>`;
 document.body.append(panel);
 const el=id=>document.getElementById(id),form=el('loginForm'),notice=el('feedback');
 trigger.onclick=()=>panel.showModal();el('exitAccount').onclick=()=>panel.close();
 panel.onclose=()=>{form.reset();notice.textContent=''};
 if(!window.supabase){notice.textContent='登录组件未加载，请刷新页面';form.hidden=true;return}
 const client=supabase.createClient('https://xunoctmekzlsnpibdxzv.supabase.co','sb_publishable_wESHkeLt8an6Lh0RFlHZdA_xCcrERTd',{auth:{detectSessionInUrl:false,storageKey:'room404-auth-v1'}});
 if(roaming)window.roamRPC=async a=>{
  const invite=a.op==='preview'||a.op==='join';
  const guest=!user;
  if(guest&&a.op!=='preview')a={...a,secret:guestKey(a.op==='join')};
  const plan=['plans','share_plan','withdraw_plan','confirm_plan'].includes(a.op);
  const tools=['list_records','save_record','remove_record','get_file','move_pin'].includes(a.op);
  const rpc=client.rpc(tools?'roam_tools':plan?'roam_plan':guest||invite?'roam_link':'roam_trip',{a});
  if(AbortSignal.timeout&&rpc.abortSignal)rpc.abortSignal(AbortSignal.timeout(15000));
  const {data,error}=await rpc;
  if(error)throw error;
  return data;
 };
 if(roaming){
  window.regCall=async body=>{
   const {data,error}=await client.functions.invoke('roam-register',{body});
   if(error||!data)throw Error('network');
   return data;
  };
  window.toolLinks=async a=>{
   const {data,error}=await client.rpc('roam_tool_links',{a});
   if(error||!data?.admin)throw Error('denied');
   return data.links;
  };
  window.issueReset=async handle=>{
   const {data,error}=await client.rpc('roam_issue_reset',{handle});
   if(error||!data)throw Error();
   return data;
  };
  window.regLogin=async(email,password)=>{
   const {data,error}=await client.auth.signInWithPassword({email,password});
   if(error||!data?.user||user?.id!==data.user.id)throw Error('login');
   return data.user.id;
  };
  const tools=document.createElement('button');tools.textContent='工具邀请与密码重置';tools.hidden=true;
  tools.onclick=()=>{panel.close();manageTools()};el('logout').before(tools);
  const open=trigger.onclick;
  trigger.onclick=()=>{
   open();tools.hidden=true;
   const uid=user?.id;
   if(uid)toolLinks({op:'list'}).then(()=>{if(uid===user?.id)tools.hidden=false}).catch(()=>{});
  };
  const settings=document.createElement('button');settings.textContent='AI 服务设置';
  settings.onclick=()=>{panel.close();aiSettings()};el('logout').before(settings);
  window.requestRoamAI=body=>client.functions.invoke('roam-ai',{body:user?{...body,account:user.id}:{...body,secret:guestKey(false)}});
 }
 let user=null;
 client.auth.onAuthStateChange((event,session)=>{
   const next=session?.user??null;
   if(next?.id===user?.id&&event!=='INITIAL_SESSION')return;
   user=next;
   trigger.textContent=user?'我的账号':'登录';
   form.hidden=!!user;el('signed').hidden=!user;
   el('who').textContent=user?.app_metadata?.roam_handle||user?.email||'';
   window.dispatchEvent(new CustomEvent('room-session',{detail:user?.id||null}));
   if(roaming)onRoamSession(user?.id,event);
 });
 form.onsubmit=async e=>{
  e.preventDefault();const button=form.querySelector('button');button.disabled=true;
  notice.textContent='正在登录…';
  try{
   const {error}=await client.auth.signInWithPassword({email:address(form.elements.email.value.trim()),password:form.elements.password.value});
   if(error)notice.textContent=error.status===429?'尝试次数太多，请稍后重试':'登录未成功，请核对用户名或邮箱、密码或网络连接。';
   else {panel.close();if(roaming){if(location.hash.startsWith('#join='))handleInvite();else document.getElementById('travel').click();return}if(!document.getElementById('mine'))location.href='./cinema.html#mine';else location.hash='mine'}
  }finally{button.disabled=false;form.elements.password.value=''}
 };
 el('myCinema').onclick=()=>{panel.close();el('mine')?.click()};
 el('logout').onclick=async()=>{
  const {error}=await client.auth.signOut({scope:'local'});
  if(error)notice.textContent='未能退出，请检查网络后重试。';else panel.close()
 };
 window.roomRPC=async changes=>{
   const {data,error}=await client.rpc('room_lists',{changes});
   if(error)throw error;return data
 };
})();

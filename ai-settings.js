'use strict';
async function aiSettings(shared=false){
 const session=generation,tid=shared?trip?.id:null;
 modal(shared?'共享 AI 额度':'AI 服务设置','aiSettings');
 const box=add('div','正在核对账号…');
 const valid=()=>box.isConnected&&session===generation&&(!shared||trip?.id===tid);
 try{
  const {data:d,error}=await requestRoamAI({op:'settings',trip:tid});
  if(!valid())return;
  box.replaceChildren();
  if(error||!d||d.error)return warn(d?.error||'读取设置失败');
  const form=add('form','',box);
  const num=(title,value,max,min=1,step=1)=>{
   const input=field(form,title,value,'number',true);
   Object.assign(input,{min,max,step});return input;
  };
  const save=async payload=>{
   if(!valid())return;
   submit.disabled=true;
   try{
    const {data}=await requestRoamAI(payload);
    if(!valid())return;
    if(!data?.ok)return warn(data?.error||'保存失败，请核对设置');
    aiResults.clear();sheet.close();say('AI 设置已保存');
   }catch{if(valid())warn('保存未确认，请重新查看设置')}
   finally{submit.disabled=false}
  };
  let remove;
  if(shared){
   if(!d.configured){
    form.remove();add('p','请先在个人账号配置 OpenAI 密钥。',box);
    return button('AI 服务设置',()=>aiSettings(),box);
   }
   const s=d.share||{};
   add('p',trip.name+' · 仅限勾选的旅伴使用此旅行内的地点。新成员默认无权限。',form);
   const check=(title,on)=>{
    const c=field(form,title,'','checkbox');c.checked=!!on;return c;
   };
   const enabled=check('允许旅伴使用我的额度',s.enabled);
   const members=trip.members.filter(m=>m.id!==actor).map(m=>[m.id,check(label(m.id),d.members?.includes(m.id))]);
   if(!members.length)add('p','邀请旅伴加入后，再勾选授权。',form);
   const per=num('每位旅伴 / 24 小时',s.per_user??3,10);
   const daily=num('本旅行旅伴合计 / 24 小时',s.daily??5,30);
   const budget=num('本旅行共享月预算（美元）',s.budget??2,50,.02,.01);
   add('p','本月共享已用及预留 $'+Number(d.spent||0).toFixed(4)+'。每次先预留 $0.02，收到用量后按估算调整。账号总限额同时生效。',form);
   form.onsubmit=e=>{
    e.preventDefault();
    const ids=members.filter(([,c])=>c.checked).map(([id])=>id);
    if(enabled.checked&&!ids.length)return warn('请先选择要授权的旅伴');
    save({op:'share',trip:tid,enabled:enabled.checked,members:ids,per:+per.value,daily:+daily.value,budget:+budget.value});
   };
  }else{
   add('p','OpenAI 官方 · '+(d.configured?'已绑定密钥，留空保留原密钥':'尚未配置密钥'),form);
   add('p','本月 '+d.calls+' 次 · 已知用量估算 $'+Number(d.cost).toFixed(6)+(d.unknown?' · '+d.unknown+' 次费用未返回':''),form);
   const key=field(form,d.configured?'替换 API Key':'API Key','','password',!d.configured);
   key.autocomplete='new-password';key.placeholder='sk-…';key.maxLength=503;
   add('small','密钥加密保存在服务器，保存后无法在页面查看。保存不会试扣费。',form);
   const model=pick(form,'默认模型',['gpt-5.4-mini','gpt-5.4-nano'],d.model||'gpt-5.4-mini');
   const daily=num('账号总次数 / 24 小时（含共享）',d.daily||5,30);
   add('p','本人最多 3 次 / 24 小时，账号合计最多 30 次 / 30 天。月统计按 UTC 计算。',form);
   const update=clear=>{
    const value=clear?'':key.value.trim();
    if(value&&!/^sk-[A-Za-z0-9_-]{20,500}$/.test(value))return warn('请核对 OpenAI 密钥格式');
    key.value='';
    save({op:'save',daily:+daily.value,model:model.value,key:value,remove:clear});
   };
   form.onsubmit=e=>{e.preventDefault();update(false)};
   if(d.configured)remove=()=>{if(confirm('解除当前密钥绑定并关闭所有旅行共享？再次使用需要重新填写密钥。'))update(true)};
  }
  const submit=add('button','保存 AI 设置',form,'green');submit.type='submit';
  if(remove)button('解除密钥绑定',remove,box);
 }catch{if(valid())warn('读取失败，请检查登录状态和网络。')}
}

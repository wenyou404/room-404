'use strict';
function strategy(){
 let data={};
 try{data=JSON.parse(localStorage.getItem(preferenceKey()+'-strategy'))||{}}catch{}
 const get=id=>items.find(p=>draftId(p)===id);
 return {...data,hotel:get(data.hotel),airport:get(data.airport)};
}
function strategyForm(){
 const opts=strategy(),choices=[['','暂未定'],...items.map(p=>[draftId(p),p.name])];
 modal('怎么逛？','strategy');
 const form=add('form','');
 const date=field(form,'首日日期',opts.date||'','date');
 date.min='1900-01-01';date.max='9998-12-31';
 const zone=pick(form,'出行日期时区',[['','跟随当前设备'],...(Intl.supportedValuesOf?.('timeZone')||['Asia/Tokyo','Asia/Shanghai','Europe/Paris','America/New_York'])],opts.zone||'');
 const goal=pick(form,'同等优先级下偏好',['松弛','均衡','效率','预算','摄影','少走路','少乘车','少换乘'],opts.goal||'松弛');
 const airport=pick(form,'抵达机场或车站',choices,opts.airport&&draftId(opts.airport));
 const hotel=pick(form,'住宿参考点',choices,opts.hotel&&draftId(opts.hotel));
 const budget=field(form,'每晚预算上限（约定币种）',opts.budget||'','number');budget.min=1;
 add('p','请先收藏机场和酒店。机场影响区域顺序，酒店影响每日首末站，收藏的地点也会排入行程。交通和入住时间请在编辑行程中预留。',form);
 add('p','按直线距离估算，1.2 公里以内按步行，更远按一次乘车。预算参考填写的门票及乘车段数，摄影参考填写的摄影时刻。可在共享旅行的「交通对比」补充实际换乘、步行和票价。未填时换乘次数未知。',form);
 if(readDraft().current)add('p','已保存的个人草案会保留。切回「恢复自动」后应用新排程。',form);
 add('button','保存偏好',form,'green').type='submit';
 form.onsubmit=e=>{
  e.preventDefault();
  try{localStorage.setItem(preferenceKey()+'-strategy',JSON.stringify({zone:zone.value,legs:opts.legs,date:date.value,goal:goal.value,airport:airport.value,hotel:hotel.value,budget:+budget.value}))}
  catch{return warn('偏好保存失败')}
  sheet.close();render();frame();
 };
}
function nightPrice(p){
 const price=Number(p.votes?.find(v=>v.details?.['每晚房价'])?.details['每晚房价']);
 return price>=0?price:null;
}
function lodgingScore(o,opts){
 const price=nightPrice(o.p);
 return o.avg+(opts.airport?kmBetween(opts.airport,o.p)*.05:0)+(opts.budget?(price==null?5:price>opts.budget?20:0):0);
}
function lodgingInfo(p,opts,groups,rows){
 const price=nightPrice(p),next=groups[rows.at(-1).day]?.stops[0].p;
 const dist=q=>kmBetween(p,q).toFixed(1)+' km';
 add('p',[price==null?'房价未知':price+' /晚（约定币种）'+(opts.budget&&price>opts.budget?' · 超预算':''),opts.airport?'到 '+opts.airport.name+' '+dist(opts.airport):'机场未定',next?'到下一站 '+next.name+' '+dist(next):''].filter(Boolean).join(' · '));
}
function nearby(day,root){
 const types=[['park','自然风光'],['market','城市漫步'],['viewpoint','摄影机位'],['restaurant','美食'],['museum','人文历史']];
 const at=pick(root,'附近搜索',day.stops.map((s,i)=>[i,s.p.name]));
 const kind=pick(root,'想看看',types);
 const go=button('查找沿途地点 ↗',async()=>{
  const center=day.stops[+at.value].p,key=kind.value;
  go.disabled=true;out.textContent='正在查找…';
  try{
   const candidates=await placeSearch.lookup(key,center.ll);
   if(!root.isConnected)return;
   const matches=RoamPlan.suggestions(day,candidates.filter(p=>kmBetween(center,p)<=2.5),trip?.places||items,kmBetween);
   out.replaceChildren();
   if(!matches.length)out.textContent='附近暂无匹配结果，试试另一站。';
   for(const {p,after,extra} of matches){
    const b=button(p.name,()=>focus(p),out);
    add('small',types.find(t=>t[0]===key)[1]+' · '+after.name+'之后直线绕行 '+(extra<.05?'不足 0.1':extra.toFixed(1))+' km · 停留约 '+(key==='restaurant'?60:45)+' 分钟',b);
   }
  }catch(e){out.textContent=e.message==='slow'?'请稍等一秒再试。':'暂时无法搜索，可在地图上选点。'}
  finally{go.disabled=false}
 },root);
 const out=add('div','',root);out.setAttribute('role','status');
 const link=add('a','点击查找会向 Photon 发送该站附近范围和关键词 · © OpenStreetMap',root);
 link.href='https://www.openstreetmap.org/copyright';link.target='_blank';link.rel='noopener noreferrer';
}
function compareLegs(days){
 modal('交通对比','legs');
 const opts=strategy(),legs=opts.legs||{};
 add('p','从 Apple 地图查好交通后手填单向数据，只保存在本机。未填写的段按直线估计耗时，换乘和费用未知。');
 const pairs=days.flatMap(day=>day.stops.slice(1).map((s,i)=>[day.stops[i].p,s.p]));
 const known=pairs.map(([a,b])=>legs[JSON.stringify([a.id,b.id])]).filter(Boolean);
 const sum=k=>known.reduce((n,d)=>n+d[k],0);
 add('p','按列表相邻站统计（不含跨天） · 已填 '+known.length+'/'+pairs.length+' 段 · 步行 '+sum('walk')+' 分钟 · 换乘 '+sum('changes')+' 次 · '+sum('fare')+'（约定币种）');
 const form=add('form','');
 const choices=items.map(p=>[p.id,p.name]);
 const from=pick(form,'出发地',choices,pairs[0]?.[0].id);
 const to=pick(form,'目的地',choices,pairs[0]?.[1].id||items[1].id);
 const link=add('a','去 Apple 地图核对 ↗',form);link.target='_blank';link.rel='noopener noreferrer';
 const mode=pick(form,'交通工具',['交通方式未填','步行','公交','地铁','火车','出租车','自驾','骑行','轮渡','多种交通'],'交通方式未填');
 const distance=field(form,'实际里程（公里，可选）','','number');distance.step='any';distance.min='0';
 const fields={};
 for(const [k,title] of Object.entries({time:'总耗时（分钟）',walk:'含步行（分钟）',changes:'换乘次数',fare:'交通费（约定币种）'})){
  const v=fields[k]=field(form,title,'','number',true);v.min=k==='time'?1:0;v.max=k==='fare'?1000000:1440;
 }
 const key=()=>JSON.stringify([from.value,to.value]);
 function refreshLeg(){
  const point=v=>items.find(p=>p.id===v.value)?.ll.join(',');
  link.href='https://maps.apple.com/?saddr='+point(from)+'&daddr='+point(to)+'&dirflg=r';
  mode.value=legs[key()]?.mode||"交通方式未填";distance.value=legs[key()]?.distance??"";
  for(const [k,v] of Object.entries(fields))v.value=legs[key()]?.[k]??'';
 }
 from.onchange=to.onchange=refreshLeg;refreshLeg();
 function save(){
  try{
   const storage=preferenceKey()+'-strategy';
   localStorage.setItem(storage,JSON.stringify({...JSON.parse(localStorage.getItem(storage)||'{}'),legs}));
  }catch{return warn('保存失败，请检查浏览器存储。')}
  sheet.close();render();frame();
 }
 add('button','保存交通数据',form,'green').type='submit';
 button('清除此段',()=>{delete legs[key()];save()},form);
 form.onsubmit=e=>{
  e.preventDefault();
  if(from.value===to.value||+fields.walk.value>+fields.time.value)return warn('请核对起终点及步行时间。');
  legs[key()]=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,+v.value]));
  legs[key()].mode=mode.value;
  if(distance.value)legs[key()].distance=+distance.value;
  save();
 };
}

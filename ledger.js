'use strict';
const Finance=(()=>{
 function fixed(str,scale){
  const [units,part='']=String(str).split('.');
  return BigInt(units)*10n**BigInt(scale)+BigInt(part.padEnd(scale,'0').slice(0,scale));
 }
 function cents(d){
  const raw=fixed(d.amount,2);
  const amount=d.currency==='CNY'?raw:(raw*fixed(d.rate,8)+5000000000n)/10000000000n;
  return Number(amount)*(d.type==='refund'?-1:1);
 }
 function split(sum,users){
  const ids=[...users].sort();
  return ids.map((id,i)=>[id,Math.sign(sum)*(Math.floor(Math.abs(sum)/ids.length)+(i<Math.abs(sum)%ids.length?1:0))]);
 }
 function compute(rows){
  const used=new Set(rows.filter(r=>r.data.type==='actual').map(r=>r.data.estimate));
  const stats={budget:0,estimate:0,actual:0},categories=new Map(),balance=new Map();
  const credit=(id,m)=>balance.set(id,(balance.get(id)||0)+m);
  for(const r of rows){
   const d=r.data;
   if(!Array.isArray(d.users)||!d.users.length||!['budget','estimate','actual','refund','settle'].includes(d.type))continue;
   const amount=cents(d);
   if(d.type==='estimate'&&used.has(r.id))continue;
   const k=d.type==='refund'?'actual':d.type;
   if(k!=='settle'){
    stats[k]+=amount;
    const cat=categories.get(d.category)||{budget:0,actual:0,estimate:0};
    cat[k]+=amount;categories.set(d.category,cat);
   }
   if(!r.shared||!['actual','settle'].includes(k))continue;
   credit(d.payer,amount);
   for(const [id,share] of split(amount,d.users))credit(id,-share);
  }
  const debts=[],owes=[],gets=[];
  for(const [id,net] of balance){
   if(net)(net>0?gets:owes).push({id,n:Math.abs(net)});
  }
  for(const from of owes)for(const to of gets){
   const n=Math.min(from.n,to.n);
   if(n){debts.push({from:from.id,to:to.id,n});from.n-=n;to.n-=n}
  }
  return {...stats,remaining:stats.budget-stats.actual-stats.estimate,debts,categories,used};
 }
 return {cents,split,compute};
})();
if(typeof module!=='undefined')module.exports=Finance;
else $('ledger').onclick=()=>ledger();
const moneyLabels={actual:'实际支出',estimate:'预估支出',budget:'预算',refund:'退款',settle:'已结算转账'};
const cny=n=>'¥'+(n/100).toFixed(2);
function travelDate(){return new Intl.DateTimeFormat('sv-SE',{timeZone:strategy().zone||undefined}).format(new Date())}
function ledger(shared=false){
 loadRecords('money','旅行账本',all=>{
  const tabs=add('div','',content,'dayTabs');
  for(const flag of [false,true])button(flag?'共同账本':'个人账本',()=>ledger(flag),tabs).ariaPressed=String(flag===shared);
  const rows=all.filter(r=>r.shared===shared),t=Finance.compute(rows);
  const summary=add('div','',content,'linkPanel');
  add('small','人民币 · '+(shared?'全员费用':'仅自己可见'),summary);
  add('h2',(t.remaining<0?'超支 ':'剩余 ')+cny(Math.abs(t.remaining)),summary);
  add('p','预算 '+cny(t.budget)+' · 实际 '+cny(t.actual)+' · 待支出 '+cny(t.estimate),summary);
  button('＋ 记一笔',()=>moneyForm(rows,shared),summary,'green');
  for(const [name,c] of t.categories)add('p',name+' · 已用 '+cny(c.actual)+' / 预算 '+cny(c.budget)+' · 预估 '+cny(c.estimate));
  if(shared){
   add('h3','AA 结算');
   add('p','按人民币分摊，尾差按成员编号分配。仅记账，不会发起转账。');
   if(!t.debts.length)add('p','目前已结清。');
   for(const debt of t.debts){
    const row=add('div','',content,'entry');
    add('strong',personName(debt.from)+' → '+personName(debt.to)+'　'+cny(debt.n),row);
    if(debt.from===actor&&trip.members.some(m=>m.id===debt.to)){
     const id=crypto.randomUUID();
     button('登记已转账',()=>{
      if(!confirm('请确认已经转账 '+cny(debt.n)+'，只登记本次结算。'))return;
      updateRecord('save_record',{id,kind:'money',shared,data:{type:'settle',category:'结算',title:'AA 结算',payer:actor,users:[debt.to],amount:(debt.n/100).toFixed(2),currency:'CNY',rate:'1',date:travelDate()}},()=>ledger(true));
     },row);
    }
   }
  }
  add('h3','明细 · '+rows.length);
  for(const r of rows){
   const d=r.data;
   const row=add('div','',content,'entry');
   add('strong',moneyLabels[d.type]+' · '+d.title+'　'+cny(Finance.cents(d)),row);
   add('p',[d.date,d.category,(d.original?.currency||d.currency)+' '+(d.original?.amount||d.amount),d.original?'100 '+d.original.currency+' = '+d.original.rate+' 元':d.currency==='JPY'?'100 日元 = '+d.rate+' 元':'',t.used.has(r.id)?'已由实际支出替代':'',trip.places.find(p=>p.id===d.place)?.name].filter(Boolean).join(' · '),row);
   if(shared){
    add('p','记录人 '+personName(r.person)+' · '+(d.type==='refund'?'收款人 ':'付款人 ')+personName(d.payer),row);
    add('small',Finance.split(Finance.cents(d),d.users).map(([id,n])=>personName(id)+' '+cny(n)).join(' · '),row);
   }
   if(r.person===actor)button('管理记录',()=>moneyForm(rows,shared,r),row);
  }
  button('刷新账本',()=>ledger(shared));
 });
}
function moneyForm(rows,shared,r,prefill){
 const d=r?.data||prefill||{},original=d.original||d,id=r?.id||crypto.randomUUID();
 modal(shared?'共同记账':'个人记账','moneyForm');
 button('‹ 返回账本',()=>ledger(shared));
 if(d.type!=='settle'){
  const form=add('form','');
  const type=pick(form,'记录类型',Object.entries(moneyLabels).filter(([k])=>k!=='settle'),d.type);
  if(r)type.disabled=true;
  const title=field(form,'名称',d.title,'text',true);title.maxLength=80;
  const cat=pick(form,'分类',['住宿','交通','机票','餐饮','门票','购物','其他'],d.category);
  const date=field(form,'日期',d.date||travelDate(),'date',true);
  const amount=field(form,'金额（填写正数）',original.amount,'number',true);amount.min='.01';amount.step='.01';amount.max='999999999';
  const codes=[...new Set(['CNY','JPY','USD','EUR','GBP','HKD','KRW','THB','SGD','AUD','CAD',...(Intl.supportedValuesOf?.('currency')||[])])];
  const names=new Intl.DisplayNames(['zh-CN'],{type:'currency'});
  const currency=pick(form,'币种',codes.map(k=>[k,names.of(k)+' · '+k]),original.currency||'CNY');
  const rate=field(form,'100 日元折合人民币（手填）',original.currency!=='CNY'?original.rate:'','number');rate.step='0.00000001';rate.min='0.00000001';rate.max='9999';
  currency.onchange=()=>{rate.required=currency.value!=='CNY';rate.parentElement.firstChild.textContent='100 '+currency.value+' 折合人民币（手填）';rate.value=original.currency===currency.value?original.rate||'':'';rate.parentElement.hidden=!rate.required;rate.disabled=!rate.required};
  currency.onchange();
  const place=pick(form,'关联地点',placeOptions(),d.place);
  const estimate=pick(form,'替代预估（同一预估只扣除一次）',[['','不关联'],...rows.filter(x=>x.data.type==='estimate').map(x=>[x.id,x.data.title+' · '+cny(Finance.cents(x.data))])],d.estimate);
  type.onchange=()=>estimate.parentElement.hidden=type.value!=='actual';type.onchange();
  const participants=[];
  let payer;
  if(shared){
   payer=pick(form,'付款人 / 退款接收人',trip.members.map(m=>[m.id,label(m.id)]),d.payer||actor);
   add('h3','参与分摊');
   for(const m of trip.members){
    const check=field(form,label(m.id),m.id,'checkbox');check.checked=!d.users||d.users.includes(m.id);participants.push(check);
   }
  }
  add('button','保存记录',form,'green').type='submit';
  form.onsubmit=e=>{
   e.preventDefault();
   const users=shared?participants.filter(x=>x.checked).map(x=>x.value):[actor];
   if(!users.length)return warn('请至少选择一位参与人。');
   const data={type:type.value,title:title.value.trim(),category:cat.value,date:date.value,amount:(+amount.value).toFixed(2),currency:currency.value,rate:rate.required?(+rate.value).toFixed(8):'1',place:place.value,estimate:type.value==='actual'?estimate.value:'',users,payer:payer?.value||actor};
   if(d.legKey)data.legKey=d.legKey;
   // Keep the original quote while storing a compatible CNY total for older clients.
   if(!['CNY','JPY'].includes(data.currency)){
    const total=Finance.cents(data);
    if(total===0||Math.abs(total)>99999999900)return warn('折合人民币金额超出范围，请核对金额和汇率。');
    data.original={currency:data.currency,amount:data.amount,rate:data.rate};
    data.currency='CNY';data.rate='1';data.amount=(Math.abs(total)/100).toFixed(2);
   }
   updateRecord('save_record',{kind:'money',id,rev:r?.rev,shared,data},()=>ledger(shared));
  };
 }
 removeRecord('money',r,()=>ledger(shared));
}

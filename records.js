'use strict';
const tripKey=()=>actor+'-'+trip.id;
let toolEpoch=0,previewMap;
function clearTripTools(){
 toolEpoch++;
 $('toolbelt').hidden=true;
 previewMap?.remove();previewMap=null;
 if(trip)try{
  const key='offline-'+tripKey();
  localStorage.removeItem(key);
  if(sessionStorage.getItem('roam-recent')===key)sessionStorage.removeItem('roam-recent');
 }catch{}
}
function pathsFor(stops){
 const ids=[...new Set(stops.flatMap(s=>s.who||[]))];
 if(!ids.length)return [stops.map(s=>s.ll)];
 const paths=(trip?.members.map(m=>m.id)||ids).map(id=>stops.filter(s=>!s.who?.length||s.who.includes(id)).map(s=>s.ll));
 return [...new Map(paths.map(path=>[JSON.stringify(path),path])).values()];
}
function showPlanMap(plan,back){
 modal('行程地图','mapPreview');
 button('‹ 返回行程',back);
 const tabs=add('div','',content,'dayTabs'),target=add('div','',content,'embeddedMap');
 const note=add('p','');
 previewMap?.remove();
 const m=previewMap=L.map(target,{attributionControl:true,zoomControl:false});
 m.attributionControl.setPrefix(false);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(m);
 const marks=L.layerGroup().addTo(m);
 function draw(n){
  marks.clearLayers();
  const stops=plan.stops.filter(s=>s.day===n);
  pathsFor(stops).forEach((path,i)=>L.polyline(path,{color:['#368341','#ca6733','#5078c6'][i%3],dashArray:'7 8'}).addTo(marks));
  stops.forEach((s,i)=>{
   const text=RoamPlan.clock(s.arrive)+' '+s.name+(s.who?.length?' · '+s.who.map(label).join('、'):'');
   const marker=L.marker(s.ll,{icon:L.divIcon({className:'numberPin',html:String(i+1),iconSize:[26,26]})}).addTo(marks);
   const node=document.createElement('span');node.textContent=text;marker.bindPopup(node);
  });
  m.fitBounds(stops.map(s=>s.ll),{padding:[30,30],maxZoom:15});
  note.textContent=stops.map(s=>s.name).join(' → ')+' · 虚线示意顺序';
  [...tabs.children].forEach((e,i)=>e.ariaPressed=String(n===[...new Set(plan.stops.map(s=>s.day))][i]));
 }
 for(const n of new Set(plan.stops.map(s=>s.day)))button('第 '+n+' 天',()=>draw(n),tabs);
 draw(plan.stops[0].day);
}
function field(parent,title,value='',type='text',required=false){
 const input=add('input','',add('label',title,parent));input.type=type;input.value=value;input.required=required;return input;
}
function pick(parent,title,options,value){
 const select=add('select','',add('label',title,parent));
 for(const o of options)select.add(Array.isArray(o)?new Option(o[1],o[0]):new Option(o,o));
 if(value!=null)select.value=value;
 return select;
}
const placeOptions=()=>[['','不关联地点'],...trip.places.map(p=>[p.id,p.name])];
const personName=id=>trip.members.some(m=>m.id===id)?label(id):'已离开的旅伴';
const toolErrors={stale_record:'其他设备已更新这条记录，请重新打开核对。',invalid_record:'请检查金额、参与人和关联记录。',file_size:'附件超过 2 MB 或个人旅行附件总额超出约 24 MB。',no_access:'已无权访问这条记录。'};
async function loadRecords(kind,title,draw){
 const epoch=++toolEpoch,session=generation;
 modal(title,kind);add('p','正在读取…');
 const valid=()=>sheet.open&&view===kind&&session===generation&&epoch===toolEpoch;
 let rows;
 try{rows=await request('list_records',{kind})}
 catch(e){if(valid()){warn(toolErrors[e.message]||'读取失败，请检查网络。');button('重试',()=>loadRecords(kind,title,draw))}return}
 if(!valid())return;
 modal(title,kind);draw(rows);
}
async function updateRecord(op,params,done){
 const session=generation,epoch=toolEpoch;
 if(writing)return;
 writing=true;$('notice').textContent='保存中…';
 try{
  await request(op,params);
  if(session===generation&&epoch===toolEpoch&&sheet.open)done();
 }catch(e){if(session===generation)warn(toolErrors[e.message]||'未能确认保存结果，请刷新或重试。')}
 finally{writing=false}
}
function removeRecord(kind,r,done){
 if(r?.person===actor)button('删除记录',()=>{
  if(confirm('确定删除这条记录及其附件？'))updateRecord('remove_record',{kind,id:r.id,rev:r.rev},done);
 },content,'danger');
}
function movePin(p){
 modal('修正坐标','move');
 add('p','仅更新共享地图中的 '+p.name+'，已分享的行程保留原坐标。');
 const f=add('form',''),lat=field(f,'纬度',p.ll[0],'number',true),lng=field(f,'经度',p.ll[1],'number',true);
 for(const el of [lat,lng]){el.max=el===lat?85:180;el.min=-el.max;el.step='any'}
 const known=catalog.find(q=>q.name===p.name);
 if(known&&kmBetween(p,known)>2)button('填入同名地标坐标',()=>{lat.value=known.ll[0];lng.value=known.ll[1]},f);
 const query=field(f,'按店名或地址查找',p.name);
 const matches=add('div','',f);
 button('搜索候选位置',async()=>{
  matches.textContent='正在搜索…';
  try{
   const candidates=await placeSearch.lookup(query.value);
   matches.replaceChildren();
   if(!candidates.length)matches.textContent='未找到候选位置，请补充城市或地址。';
   for(const candidate of candidates){
    button(candidate.name+' · '+candidate.desc,()=>{
     lat.value=candidate.ll[0];lng.value=candidate.ll[1];warn('已填入候选位置，请核对后再更新。');
    },matches,'openTrip');
   }
  }catch{matches.textContent='搜索暂不可用，请稍后再试。'}
 },f);
 add('button','更新共享坐标',f,'green').type='submit';
 f.onsubmit=e=>{e.preventDefault();updateRecord('move_pin',{id:p.id,old:p.ll,lat:+lat.value,lng:+lng.value},saved)};
}
$('guides').onclick=()=>guides();
const guideKinds=['自由笔记','签证入境','航班','酒店','交通','美食','购物','门票','预约'];
function guides(place='',date=''){
 loadRecords('guide','攻略资料库',rows=>{
  const actions=add('div','',content,'flex');
  button('＋ 新建资料',()=>guideForm(null,place,date),actions,'green');
  button('刷新',()=>guides(place,date),actions);
  if(place||date)button('查看全部资料',()=>guides());
  const query=field(content,'搜索资料','','search');
  const list=add('div','');
  function paint(){
   list.replaceChildren();
   for(const r of rows){
    const d=r.data;
    if((place||date)&&!(place&&d.place===place)&&!(date&&d.date===date))continue;
    const addr=trip.places.find(p=>p.id===d.place)?.name||'';
    if(![d.title,d.body,d.category,d.date,addr,d.filename].join(' ').toLowerCase().includes(query.value.toLowerCase()))continue;
    const row=button('',()=>guideDetail(r,place,date),list,'planCard');
    add('strong',d.title,row);
    add('small',[r.shared?'共享':'仅自己',d.category,addr,d.date,r.hasFile?'含附件':''].filter(Boolean).join(' · '),row);
   }
   if(!list.children.length)add('p','这里还没有匹配的资料。',list);
  }
  query.oninput=paint;paint();
 });
}
function guideDetail(r,place,date){
 const d=r.data;
 modal(d.title,'guideDetail');
 button('‹ 资料库',()=>guides(place,date));
 add('p',[d.category,d.date,r.shared?'共享 · '+personName(r.person):'仅自己可见'].filter(Boolean).join(' · '));
 add('p',d.body||'',content,'paperNote');
 if(/^https?:\/\//i.test(d.url)){
  const link=add('a','打开攻略原文 ↗');link.href=d.url;link.target='_blank';link.rel='noopener noreferrer';
 }
 if(r.hasFile)button('下载附件 · '+d.filename,async()=>{
  const session=generation;
  try{
   const body=await request('get_file',{id:r.id,rev:r.rev});
   if(!sheet.open||session!==generation||!body||view!=='guideDetail')return;
   const blob=new Blob([Uint8Array.from(atob(body),c=>c.charCodeAt(0))],{type:'application/octet-stream'});
   const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=d.filename;link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }catch{warn('附件不可用，请刷新资料库或检查权限。')}
 },content,'openTrip');
 if(r.person===actor)button('编辑资料',()=>guideForm(r,place,date),content,'green');
}
function guideForm(r,place,date){
 const d=r?.data||{},id=r?.id||crypto.randomUUID(),session=generation;
 modal('旅行资料','guideForm');
 const form=add('form','');
 const title=field(form,'标题',d.title,'text',true);title.maxLength=120;
 const type=pick(form,'分类',guideKinds,d.category);
 const text=add('textarea','',add('label','笔记',form));text.value=d.body||'';text.rows=4;text.maxLength=8000;
 const url=field(form,'攻略链接',d.url,'url');url.pattern='https?://.+';
 const point=pick(form,'关联地点',placeOptions(),d.place||place),when=field(form,'关联日期',d.date||date,'date');
 const file=field(form,'附件 · 图片、PDF 或文本，最多 2 MB','','file');
 file.accept='image/jpeg,image/png,image/webp,application/pdf,text/plain';
 let clear;
 if(r?.hasFile)clear=field(form,'移除原附件 '+d.filename,'','checkbox');
 const shared=field(form,'与这趟旅行的成员共享（包括附件）','','checkbox');shared.checked=r?.shared||false;
 type.onchange=()=>{if(['签证入境','酒店','航班','门票','预约'].includes(type.value))shared.checked=false};
 add('p','默认仅自己可见。请勿上传证件原件、密码或支付凭证。',form);
 const save=add('button','保存资料',form,'green');save.type='submit';
 form.onsubmit=async e=>{
  e.preventDefault();
  const attachment=file.files[0];
  if(attachment&&(attachment.size>2097152||!attachment.size||!file.accept.split(',').includes(attachment.type)))return warn('请选择不超过 2 MB 的 JPG、PNG、WebP、PDF 或文本。');
  if(shared.checked&&(!r?.shared||attachment)&&!confirm('包括附件在内的资料将对全部旅伴可见，确认共享？'))return;
  const data={title:title.value.trim(),category:type.value,body:text.value,url:url.value,place:point.value,date:when.value,filename:attachment?.name||(clear?.checked?'':d.filename||'')};
  const payload={kind:'guide',data,id,rev:r?.rev,shared:shared.checked};
  if(clear?.checked)payload.body=null;
  save.disabled=true;
  try{
   if(attachment)payload.body=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=no;reader.readAsDataURL(attachment)});
   if(session===generation&&form.isConnected)await updateRecord('save_record',payload,()=>guides());
  }catch{warn('附件读取失败。')}finally{save.disabled=false}
 };
 removeRecord('guide',r,()=>guides());
}

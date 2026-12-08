const R=Rules, $=id=>document.getElementById(id);
let poolSeat=null, presenting=false;
const names=p=>R.firms[p.f][0];

const dialog=$('dialog');
let s, timer, selection=1, configRoute='', configOpts=[];
try{
  const saved=localStorage.getItem('frontier-demo-v3')||localStorage.getItem('frontier-demo-v2');
  if(saved)s=R.restore(JSON.parse(saved));
}catch{}
const fresh=!s;
if(!s)s=R.create([1,0,2,3],42);
function save(){try{localStorage.setItem('frontier-demo-v3',JSON.stringify(s))}catch{}}
function human(){return s.table||s.turn===0||s.phase===3}
function portrait(a){return '<span class="portrait '+(a.portrait>=6?'expansion':'')+'" style="--pos:'+((a.portrait%3)*50)+'% '+(a.portrait%6>=3?100:0)+'%"></span>'}
function stats(a){return '工 '+a.eng+'　研 '+a.res+'　安 '+a.guard}
function assetFace(k){
  const a=R.asset(k);
  if(a.type==='人才')return portrait(a);
  if(a.type==='算力')return '<span class="poker" data-cost="'+a.cost+'"><span class="units">'+Array.from({length:a.units},()=>'<i></i>').join('')+'</span></span>';
  return '<span class="stars">'+'★'.repeat(a.quality)+'</span>';
}
function assetCard(k){
  const a=R.asset(k);
  const info=a.type==='人才'?a.role+'<span class="statline">'+[['工程',a.eng],['研究',a.res],['安全',a.guard]].map(([label,v])=>'<span>'+label+' <b>'+v+'</b></span>').join('')+'</span>':a.type==='算力'?'永久容量 +'+a.units:a.quality+' 星训练数据';
  return '<button class="asset '+(s.auction?.k===k?'selected':'')+'" data-asset="'+k+'">'+assetFace(k)+'<span class="body"><strong>'+a.name+'</strong><small>'+info+'</small><span class="price">'+money(a.cost)+' 起拍</span></span></button>';
}
function openBox(title,body){
  clearTimeout(timer);
  $('heading').textContent=title;$('inside').innerHTML=body;
  if(!dialog.open)dialog.showModal();
}
function action(id,label){return '<button class="cta" data-act="'+id+'">'+label+'</button>'}
function choiceBox(k){
  const a=R.asset(k),p=s.ps[s.turn],lot=R.options(s).find(o=>o.id==='lot'+k);
  const detail=a.type==='人才'?a.role+' · 工程 '+a.eng+' / 研究 '+a.res+' / 安全 '+a.guard+'<p>工程缩短工期，研究提高突破幅度，安全提高新模型的对齐度。</p>':
    a.type==='算力'?'中标后永久增加 '+a.units+' 个算力位。训练完工后释放占用。':'质量 '+a.quality+' 星。每份供一个训练项目使用，提升突破幅度和对齐收益。';
  openBox(a.name,'<div class="detailart">'+assetFace(k)+'</div><p>'+detail+'</p><p>起拍 '+money(a.cost)+'</p>'+
    (human()&&lot?action(lot.id,'以 '+a.cost+' 开拍'):s.auction?.k===k?'当前领价 '+s.auction.bid:'')+
    (p.rep&&R.elite(a)?'<p>非人研究所声望可抵扣 '+s.c.discount+' 资金</p>':''));
}
function model(q){return 'M'+(q.version||0)+'　■ 能力 '+q.cap+'　□ 对齐 '+q.safe}
function progress(j){return Math.min(j.rounds,Math.max(0,s.round-j.start))}
function seat(q,i){
  const job=q.jobs[0];
  const max=Math.max(8,...s.ps.flatMap(p=>[p.cap,p.safe]));
  const ruler='<div class="ruler" aria-hidden="true"><i style="left:'+100*q.cap/max+'%"></i><b style="left:'+100*q.safe/max+'%"></b></div>';
  return '<button class="company '+(names(q).length>7?'longname ':'')+(s.turn===i?'active':'')+'" style="--c:'+brands[q.f][0]+'" data-seat="'+i+'"><div class="pair"><strong>'+logo(q.f)+' '+names(q)+'</strong><b>'+q.score+'</b></div><small>'+R.firms[q.f][1]+' · '+(s.table?'席 '+(i+1):i?'电脑':'你')+'　AGI</small><p class="model">'+model(q)+'</p>'+ruler+'<div class="meter"><i style="width:'+(job?100*progress(job)/job.rounds:0)+'%"></i></div><small>'+(job?'在训 '+q.jobs.length+' · '+progress(job)+'/'+job.rounds+' 轮 · R'+job.due+' 完工':q.ready.length?'待发布 '+q.ready.length+' 个模型':'模型已部署')+'</small><p><span data-wallet="'+i+'">'+money(q.cash)+'</span>　市占 '+q.share+'%</p></button>';
}
function seatInfo(i){
  const q=s.ps[i];
  openBox(names(q),'<p>'+logo(q.f)+' '+R.firms[q.f][2]+'</p><button class="menubtn" data-pool-seat="'+i+'">查看资源池</button><h3>'+model(q)+'</h3><p>已签约 '+q.staff.map(t=>(R.asset(t)||R.junior).name).join('、')+'</p><p>算力 '+Math.max(0,R.slots(q))+' 空闲 / '+(q.capacity+q.lease)+' 总计 · 数据 '+(q.samples.join('★、')||'0')+'★</p>'+
    q.jobs.map(j=>'<p>'+j.name+' · '+(R.asset(j.staff)||R.junior).name+' / '+j.units+' 算力 / '+j.quality+'★　R'+j.start+' 至 R'+j.due+'</p>').join('')+
    q.ready.map(m=>'<p>待部署 · 能力 '+m.cap+' / 对齐 '+m.safe+'　'+(m.roll?'D6 = '+m.roll:'')+'</p>').join('')+(q.contract?'<p>履约中 '+(q.contract.name||'企业合同')+' · R'+q.contract.due+' 截止</p>':''));
}
function contracts(){
  return Object.entries(s.offers).map(([id,c])=>'<button class="offer" data-contract="'+id+'"><b>'+c.name+'</b><small>'+c.term+' 轮 · 能 '+c.cap+' / 齐 '+c.safe+'</small></button>').join('');

}
function deckArt(id){
  const name=R.kind(id);
  if(name.startsWith('lot'))return {人才:0,算力:2,数据:4}[R.asset(+name.slice(3)).type];
  if(R.isTraining(name)||name==='rent')return 2;
  if(['align','audit','lobby'].includes(name))return 3;
  if(name==='contract'||name==='marketing')return 1;
  if(name==='finance'||name.startsWith('fund_'))return 5;
  if(name==='research')return 0;
  return 6;
}
function card(id,title,detail,attr){
  return '<button class="action" '+attr+' style="--tone:'+printColors[deckArt(id)]+'"><img alt="" src="'+prints[deckArt(id)]+'"><b>'+title+'</b><small>'+detail+'</small></button>';
}
function optionsFor(id){return R.options(s).filter(o=>R.kind(o.id)===id||o.id==='fund_'+id||(id==='open'&&o.id.startsWith('reuse')))}
function canTrain(id){return R.isTraining(id)||id==='open'&&R.options(s).some(o=>o.id.startsWith('reuse'))}
function hand(){
  const p=s.ps[s.turn];
  if(s.end)return '<button class="cta" data-new>再开一局</button>';
  if(s.phase!==1||!human()){
    const owner=s.table?p:s.ps[0];
    return owner.hand.map(id=>card(id,R.cardNames[id],'经营阶段使用','data-inspect="'+id+'"')).join('');
  }
  if(s.phase===1)return p.hand.map(id=>{
    const os=optionsFor(id),o=os.find(o=>!o.id.startsWith('fund_'));
    return card(id,R.cardNames[id],o?(canTrain(id)?'选择人才、算力、数据':o.detail):'条件未满足 · 可融资','data-pick="'+id+'"');
  }).join('')+card('skipAction','放弃本次行动','保留手牌','data-act="skipAction"');
  return R.options(s).map(o=>card(o.id,o.label,o.detail,'data-'+(o.id.startsWith('lot')?'asset="'+o.id.slice(3):'act="'+o.id)+'"')).join('');
}
function played(e){
  if(!e)return '<small>公共出牌区</small>';
  return '<button class="public" data-history style="--c:'+brands[s.ps[e.seat].f][0]+'"><small>'+logo(s.ps[e.seat].f)+' '+names(s.ps[e.seat])+' · R'+e.round+'</small><b>'+e.title+'</b><small>'+e.effect+'</small></button>';
}
function draw(){
  const p=s.ps[s.turn],a=s.auction,lead=s.ps[R.frontier(s)];
  $('round').textContent='R '+String(s.round).padStart(2,'0');
  $('phases').innerHTML=R.phases.map((n,i)=>'<span class="'+(s.phase===i?'on':'')+'">'+n+'</span>').join('');
  $('companies').innerHTML=s.ps.map(seat).join('');
  const type=s.marketType;
  $('markets').innerHTML='<section class="station" data-type="'+type+'"><div class="markethead"><h2>'+type+'市场</h2><div class="sequence">'+R.marketTypes.map(t=>'<span class="'+(t===type?'current':'')+'">'+t+'</span>').join('<i>→</i>')+'</div></div><div class="marketrow">'+s.market.map(assetCard).join('')+'</div></section>';
  const sum=s.ps.reduce((n,q)=>n+q.share,0);
  $('commons').innerHTML='<section class="common contracts"><h2>企业合同</h2><div class="contractrow">'+contracts()+'</div></section><button class="common" data-shares><div class="head"><h2>消费者占有率</h2><small>空白 '+(100-sum)+'%</small></div><div class="sharebar">'+s.ps.map(q=>'<i class="share" style="background:'+brands[q.f][0]+';width:'+q.share+'%"></i>').join('')+'</div><div class="legend">'+s.ps.map(q=>'<span style="--c:'+brands[q.f][0]+'"><i></i>'+logo(q.f)+' '+names(q)+' '+q.share+'%</span>').join('')+'</div></button>';
  $('turn').innerHTML='<small>'+logo(p.f)+' '+names(p)+' · '+R.phases[s.phase]+'</small><h2>'+(s.end?(s.end.type==='doom'?'全人类灭绝':names(s.ps[s.end.winner])+' 胜出'):[a?R.asset(a.k).name:'公开拍卖','经营回合','部署模型','事件结算'][s.phase])+'</h2><p>'+(s.end?'本局结束':a?names(s.ps[a.high])+' 领价 '+money(a.bid):s.phase===1?'剩余 '+p.ap+' 个行动点':s.phase===0?'选择市场中的一张牌。':s.phase===2?'比较能力和对齐度。':'收入与合同即将兑现。')+'</p>';
  if(human()&&!s.end&&s.phase!==1){
    const controls=R.options(s).filter(o=>!o.id.startsWith('lot')).map(o=>action(o.id,o.label)).join(' ');
    $('turn').insertAdjacentHTML('beforeend','<div class="turncontrols">'+controls+'</div>');
  }
  $('played').innerHTML=played(s.plays?.[0])+(s.lastSale?receipt(s.lastSale):'');
  drawPool();
  $('risk').textContent='前沿灭世风险　'+R.risk(lead).doom*5+'%';
  const owner=s.table?p:s.ps[0];
  $('handlabel').innerHTML='<div class="handline"><b>'+names(owner)+' · 手牌</b><span>'+owner.hand.length+' 张'+(s.phase===1&&human()?'　剩余 '+p.ap+' 个行动点':'　经营阶段使用')+'</span></div>';

  $('cards').innerHTML=hand();
  schedule();
}
function visiblePool(){return poolSeat??(s.table?s.turn:0)}
function stock(q){
  const purchases=q.purchases||[];
  const acquired=purchases.filter(r=>R.asset(r.k).type==='算力');
  const data=purchases.filter(r=>!r.used&&R.asset(r.k).type==='数据');
  const remaining=q.samples.slice();
  for(const r of data){const i=remaining.indexOf(R.asset(r.k).quality);if(i>=0)remaining.splice(i,1)}
  const base=q.capacity-acquired.reduce((n,r)=>n+R.asset(r.k).units,0);
  return [
    q.staff.slice().reverse().map(t=>(R.asset(t)||R.junior).name+(q.jobs.some(j=>j.staff===t)?' · 在训':'')),
    [...acquired.slice().reverse().map(r=>R.asset(r.k).name+' ×'+R.asset(r.k).units),...(base?['基础算力 ×'+base]:[]),...(q.lease?['时租 ×'+q.lease]:[])],
    [...data.slice().reverse().map(r=>R.asset(r.k).name+' '+R.asset(r.k).quality+'★'),...remaining.map(v=>'已有数据 '+v+'★')]
  ];
}
function receipt(r){
  return '<button class="receipt" data-pool-seat="'+r.seat+'" title="查看中标公司的资源池"><b>已成交</b> '+logo(s.ps[r.seat].f)+' '+names(s.ps[r.seat])+'<br>'+R.asset(r.k).name+' · '+money(r.paid)+(r.bid!==r.paid?'（领价 '+r.bid+'）':'')+'</button>';
}
function drawPool(){
  const seat=visiblePool(),q=s.ps[seat],buckets=stock(q);
  $('pool').innerHTML='<div class="pool-owner"><b>资源池</b><label>'+logo(q.f)+'<select id="pool-owner" aria-label="查看公司的资源池">'+s.ps.map((p,i)=>'<option value="'+i+'" '+(seat===i?'selected':'')+'>'+names(p)+'</option>').join('')+'</select></label></div>'+
    buckets.map((bucket,i)=>'<button data-inventory data-stock="'+i+'" class="stockslot"><b>'+R.marketTypes[i]+'　'+[q.staff.length,Math.max(0,R.slots(q))+'/'+(q.capacity+q.lease),q.samples.length][i]+'</b><small>'+ (bucket[0]||'暂无')+(bucket.length>1?' 等 '+bucket.length+' 项':'')+'</small></button>').join('');
  $('pool-owner').onchange=e=>{poolSeat=Number(e.target.value);drawPool()};
}
function inventory(seat){
  const q=s.ps[seat],buckets=stock(q);
  openBox(names(q)+' · 资源池',buckets.map((bucket,i)=>'<section class="holding"><h3>'+R.marketTypes[i]+'</h3>'+(i===0?'<div class="roster">'+q.staff.filter(t=>t!==-1).map(t=>'<span class="person">'+portrait(R.asset(t))+R.asset(t).name+'</span>').join('')+'</div>':'')+'<p>'+(bucket.join('、')||'暂无')+'</p></section>').join('')+
    '<h3>竞拍入库</h3>'+(q.purchases.slice().reverse().map(r=>'<p>R'+r.round+'　'+R.asset(r.k).name+'　'+money(r.paid)+(r.used?' · 已消耗':'')+'</p>').join('')||'<p>暂无成交记录</p>'));
}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function cashMotion(transactions,reduced){
  const counts=new Map();
  for(const t of transactions){
    const wallet=document.querySelector('[data-wallet="'+t.seat+'"]');
    if(!wallet)continue;
    const rect=wallet.getBoundingClientRect();
    const tag=document.createElement('span');
    tag.className='cashflow '+(t.amount>0?'income':'expense');
    tag.innerHTML=money((t.amount>0?'+':'')+t.amount)+' '+t.reason;
    Object.assign(tag.style,{top:Math.max(5,Math.min(innerHeight-35,rect.top-8))+'px',left:Math.max(2,rect.left)+'px'});
    const delay=(counts.get(t.seat)||0)*420;
    counts.set(t.seat,(counts.get(t.seat)||0)+1);
    document.body.append(tag);
    const anim=tag.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.78},{opacity:0,transform:reduced?'none':'translateY(-22px)'}],{duration:reduced?320:820,delay,fill:'both'});
    anim.onfinish=()=>tag.remove();
  }
  return Math.max(0,...counts.values())*420;
}
async function persistMove(id){
  if(presenting)return;
  presenting=true;clearTimeout(timer);$('table').setAttribute('aria-busy','true');
  const k=s.auction?.k??(id.startsWith('lot')?+id.slice(3):null);
  const source=k==null?null:document.querySelector('.marketrow [data-asset="'+k+'"]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ghost;
  try{
    const event=R.apply(s,id);save();
    if(event.sale&&source){
      const r=event.sale, rect=source.getBoundingClientRect();
      ghost=source.cloneNode(true);ghost.removeAttribute('data-asset');ghost.tabIndex=-1;
      ghost.classList.add('soldcard');ghost.setAttribute('aria-hidden','true');
      Object.assign(ghost.style,{width:rect.width+'px',height:rect.height+'px',left:rect.x+'px',top:rect.y+'px'});
      ghost.insertAdjacentHTML('beforeend','<span class="soldstamp">成交 · '+names(s.ps[r.seat])+' '+money(r.paid)+'</span>');
      document.body.append(ghost);
      $('turn').innerHTML='<small>'+R.asset(k).type+'市场</small><h2>落槌成交</h2><p>'+logo(s.ps[r.seat].f)+' '+names(s.ps[r.seat])+' 以 '+money(r.paid)+' 拍得'+R.asset(k).name+'。</p>';
      $('played').innerHTML=receipt(r);
      await wait(reduced?80:520);
    }
    const previous=poolSeat;
    if(event.sale)poolSeat=event.sale.seat;
    draw();
    let flight=Promise.resolve();
    if(ghost&&!reduced){
      const to=document.querySelector('[data-stock="'+R.marketTypes.indexOf(R.asset(k).type)+'"]').getBoundingClientRect(),from=ghost.getBoundingClientRect();
      flight=ghost.animate([{transform:'none',opacity:1},{transform:'translate('+(to.x+to.width/2-from.x-from.width/2)+'px,'+(to.y+to.height/2-from.y-from.height/2)+'px) scale(.25)',opacity:.15}],{duration:540,easing:'ease-in',fill:'forwards'}).finished;
    }
    const delay=cashMotion(event.cash,reduced);
    await Promise.all([flight,wait(event.sale?(reduced?140:780):delay?(reduced?180:delay+220):0)]);
    if(event.sale){poolSeat=previous;drawPool()}
  }finally{ghost?.remove();presenting=false;$('table').removeAttribute('aria-busy');schedule()}
}
function fly(from,to,text){
  if(!from||!to||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const a=from.getBoundingClientRect(),b=to.getBoundingClientRect(),el=document.createElement('span');
  el.className='fly';el.textContent=text;el.style.left=b.x+'px';el.style.top=b.y+'px';document.body.append(el);
  const animation=el.animate([{transform:'translate('+(a.x-b.x)+'px,'+(a.y-b.y)+'px) scale(.5)'},{transform:'none'}],{duration:420,easing:'ease-out'});animation.onfinish=()=>el.remove();
}
function schedule(){
  clearTimeout(timer);if(presenting||s.end||human()||dialog.open)return;
  timer=setTimeout(()=>{
    const id=R.bot(s),o=R.options(s).find(v=>v.id===id);
    $('played').innerHTML='<div class="public" style="--c:'+brands[s.ps[s.turn].f][0]+'"><small>'+names(s.ps[s.turn])+' 正在出牌</small><b>'+o.label+'</b><small>'+o.detail+'</small></div>';
    fly(document.querySelector('[data-seat="'+s.turn+'"]'),$('played'),o.label);
    timer=setTimeout(()=>persistMove(id),720);
  },520);
}
function trainingDialog(card){
  const all=optionsFor(card);configOpts=all.filter(o=>o.id.includes(':'));configRoute=card;
  const other=all.filter(o=>!o.id.includes(':')).map(o=>action(o.id,o.id.startsWith('fund_')?'转作融资 · +4 资金':o.label+' · '+o.detail)).join(' ');
  if(!configOpts.length){openBox(R.cardNames[card],'<p>需要空闲人才、算力、一份数据以及 2 资金。</p>'+other);return}
  const parsed=configOpts.map(o=>o.id.split(':'));
  function select(index,label,formatter){
    return '<label>'+label+'<select id="cfg'+index+'">'+[...new Set(parsed.map(row=>row[index]))].map(v=>'<option value="'+v+'">'+formatter(v)+'</option>').join('')+'</select></label>';
  }
  openBox(R.cardNames[card],select(0,'训练路线',v=>v.startsWith('reuse')?'采用 '+names(s.ps[+v.slice(5)])+' 的开源模型':R.cardNames[v])+
    select(1,'人才',v=>{const t=R.asset(+v)||R.junior;return t.name+' · '+stats(t)})+select(2,'锁定算力',v=>v+' 个算力位')+select(3,'消耗数据',v=>'★'.repeat(+v)+'　'+v+' 星')+'<div id="forecast"></div>'+other);
  for(let n=0;n<4;n++)$('cfg'+n).onchange=forecast;
  forecast();
}
function forecast(){
  const fields=[0,1,2,3].map(i=>$('cfg'+i).value),id=fields.join(':');
  const x=R.plan(s.ps[s.turn],fields[0],+fields[1],+fields[2],+fields[3]);
  $('forecast').innerHTML='<p><b>'+x.rounds+' 轮　R'+(s.round+x.rounds-1)+' 完工</b><br>完成时掷 D6：能力 +'+x.low+' 至 +'+x.high+'，对齐 +'+x.safety+'。<br>开训支出 2 资金。</p>'+action(id,'确认开训');
}
let lineup=[],editingSeat=0;
function setup(){
  lineup=s.ps.map(p=>p.f);
  while(lineup.length<4)lineup.push(R.firms.findIndex((_,i)=>!lineup.includes(i)));
  editingSeat=0;
  openBox('选择参赛公司','<p>起始 '+money(R.defaults.cash)+' · 开训 '+money(2)+'</p><div class="setupcontrols"><label>席位数<select id="count"><option>2</option><option>3</option><option selected>4</option></select></label><label>对局方式<select id="mode"><option value="cpu">单人对电脑</option><option value="table">同桌轮流操作</option></select></label></div><div class="lineup" id="lineup"></div><div class="choices" id="catalog"></div><label>种子<input id="seed" type="number" value="42"></label><button data-random class="menubtn">随机对手</button> <button data-start>入席开局</button>');
  $('count').onchange=()=>{editingSeat=Math.min(editingSeat,+$('count').value-1);catalog()};
  catalog();
}
function catalog(){
  $('lineup').innerHTML=lineup.slice(0,+$('count').value).map((id,i)=>'<button data-edit="'+i+'" aria-pressed="'+(i===editingSeat)+'">'+logo(id)+' 席 '+(i+1)+' · '+R.firms[id][0]+'</button>').join('');
  $('catalog').innerHTML=R.firms.map((f,id)=>'<button class="choice" data-firm="'+id+'" aria-pressed="'+(lineup[editingSeat]===id)+'"><b>'+logo(id)+' '+f[0]+'</b><span>'+f[1]+'</span><small>'+f[2]+'</small></button>').join('');
}
const marketRules='每轮部署结束，能力排名依次 +5、3、2、1 点，对齐排名 +3、2、1、0 点。并列取相同名次，后续名次顺延。营销牌另加牌面点数。累积总额超过 100 时按比例重分，用最大余数补齐到 100%。';
function rules(){openBox('牌桌规则','<p>先到 100 AGI 并撑过当轮事件者获胜。人才和算力中标后永久持有，每轮依次开放人才、算力、数据市场。各市场有四张牌；成交后立即补位，并按起拍价排序。每家在每个市场最多中标一次。</p><p>起手 5 张，之后每轮抽 2 张，未用牌留手。三个经营行动各出一张牌，也可放弃一次行动并保留手牌。每轮领一份 1 星公共数据。两张公共合同签走即补。开局自带通才和基础算力。每次训练消耗一份数据、2 资金，并锁住一位人才及 1–4 算力位直至完工。</p><p>工期 = 工作量 ÷（工程 + 算力），向上取整。基础、规模、联合、微调的工作量分别为 5、9、8、4。能力增幅 =（D6 + 数据星级 + 研究 + 路线加成）÷ 3，向下取整且至少为 1；规模与联合加成 2。对齐增幅 =（数据星级 + 安全）÷ 3 向下取整。</p><p>'+marketRules+'</p><p>收入为 2 + 市占率 ÷ 8 向下取整，另结算政府采购及合同。部署时可保留旧模型。能力高于对齐 3 级起，事件骰出现灭世面。</p>')}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(b.id==='back'){dialog.close();return}
  if(presenting)return;
  if(d.poolSeat!==undefined){poolSeat=+d.poolSeat;drawPool();inventory(poolSeat);return}
  if(d.inventory!==undefined){inventory(visiblePool());return}
  if(d.act!==undefined){if(!human()||!R.options(s).some(o=>o.id===d.act))return;fly(b,$('played'),b.textContent);if(dialog.open)dialog.close();persistMove(d.act);return}
  if(d.asset!==undefined)return choiceBox(+d.asset);
  if(d.seat!==undefined)return seatInfo(+d.seat);
  if(d.inspect!==undefined)return openBox(R.cardNames[d.inspect],'<p>经营阶段从手牌打出，消耗一个行动点。也可将此牌转作融资。</p>');
  if(d.pick!==undefined){
    if(canTrain(d.pick))return trainingDialog(d.pick);
    return openBox(R.cardNames[d.pick],optionsFor(d.pick).map(o=>action(o.id,(o.id.startsWith('fund_')?'转作融资':o.label)+' · '+o.detail)).join(' '));
  }
  if(d.edit!==undefined){editingSeat=+d.edit;catalog();return}
  if(d.firm!==undefined){
    const id=+d.firm,previous=lineup.indexOf(id);
    if(previous>=0)lineup[previous]=lineup[editingSeat];
    lineup[editingSeat]=id;catalog();return;
  }
  if(d.random!==undefined){
    const pool=R.firms.map((_,i)=>i).filter(i=>i!==lineup[0]);
    for(let i=1;i<4;i++)lineup[i]=pool.splice(Math.floor(Math.random()*pool.length),1)[0];
    catalog();return;
  }
  if(d.start!==undefined){poolSeat=null;s=R.create(lineup.slice(0,+$('count').value),+$('seed').value);s.table=$('mode').value==='table';save();dialog.close();draw();return}
  if(d.new!==undefined)return setup();
  if(d.menu!==undefined)return openBox('牌桌菜单','<button class="menubtn" data-new>开始新对局</button> <button class="menubtn" data-rules>规则</button>'+(document.fullscreenEnabled?' <button class="menubtn" data-full>切换全屏</button>':''));
  if(d.full!==undefined){dialog.close();(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});return}
  if(d.rules!==undefined)return rules();
  if(d.history!==undefined)return openBox('公共出牌堆',(s.plays||[]).map(ev=>'<p>R'+ev.round+' · '+names(s.ps[ev.seat])+'　<b>'+ev.title+'</b><br>'+ev.effect+(ev.transactions||[]).map(t=>'<br><small>'+names(s.ps[t.seat])+' · '+t.reason+' '+money((t.amount>0?'+':'')+t.amount)+'</small>').join('')+'</p>').join('')+'<h3>结算记录</h3>'+s.log.map(v=>'<p>'+v+'</p>').join(''));
  if(d.contract!==undefined){
    const c=s.offers[d.contract],opt=R.options(s).find(o=>o.id===d.contract);
    return openBox(c.name,'<p>'+c.term+' 轮内交付能力 '+c.cap+' / 对齐 '+c.safe+' · 资金 +'+c.money+' / AGI +'+c.points+'</p>'+(human()&&opt?action(opt.id,'打出合同牌并签约'):'<p>经营阶段使用对应合同牌签约。</p>'));
  }
  if(d.shares!==undefined)return openBox('消费者占有率','<p>'+marketRules+'</p>'+s.ps.map(q=>'<p>'+names(q)+' · '+q.share+'%　待结算营销 +'+q.promo+'</p>').join(''));
  if(d.risk!==undefined){const q=s.ps[R.frontier(s)],r=R.risk(q);return openBox('前沿事件骰','<p>'+names(q)+' · '+model(q)+'</p><p>灭世 '+r.doom*5+'%　负面 '+r.bad*5+'%　正面 '+r.good*5+'%</p>')}
});
dialog.onclose=schedule;
draw();if(fresh)setup();

// 阶段舞台界面：每个阶段整屏换一个场景，顶部记分带常驻。人类玩家固定坐 0 号位。
(function(){
'use strict';
const R=window.Rules,ME=0,SAVE='frontier-stage-v2';
const $=q=>document.querySelector(q);
// 公司标识：品牌色 + 单色轮廓，叫价、出牌、成交处都用它代表公司。
const BRANDS=[
 ['#167558','M4 20V4h5v9l6-9h5v16h-5v-9l-6 9z'],['#bc5426','M4 4h16v6h-4V8H8v8h8v-2h4v6H4z'],
 ['#6c439e','M2 14l9-10h8l-6 7h8L9 22l3-8z'],['#006994','M2 12Q12 -3 22 12Q12 27 2 12z M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0'],
 ['#374aba','M2 8l5-5 5 5-5 12z M12 8l5-5 5 5-5 12z'],['#963661','M2 18L6 5l6 7 6-7 4 13h-5l-1-5-4 5-4-5-1 5z'],
 ['#976800','M2 5h20l-4 4H2z M5 11h13l-4 4H5z M8 17h7l-4 4H8z'],['#26717d','M2 4h9v4H6v4H2z M13 4h9v8h-4V8h-5z M4 15h7v7H7v-3H4z M14 14h7v4h-3v4h-4z'],
 ['#ad426f','M2 3h7v4H6v6l6 4 6-4V7h-3V3h7v13l-10 7L2 16z'],['#977117','M2 12h8V8a5 5 0 0 1 10 0h3l-3 4v2q-1 7-10 7-7 0-8-9z M15 7h2v2h-2z'],
 ['#76598a','M17 2a10 10 0 1 0 5 16A10 10 0 0 1 17 2z M16 9l5-4-1 6z'],['#427635','M2 2h13v4H6v13H2z M8 8h13v13H8z M12 12v5h5v-5z']
];
// 资源的完整用途说明：拍卖牌面、悬停提示和触屏点开的弹窗共用。
const USE={
  talent:t=>'放入开训团队：工程缩短工期并给开训费打折，研究提高能力增幅，安全提高对齐。开训时付工资 ₡'+t.wage+'，完工后归队。',
  compute:v=>'投入训练：工期 = ⌈'+R.C.work+' ÷（算力 + 工程）⌉，能力骰 +⌊算力 ÷ 2⌋。留在机房 = 推理容量：市占最多 '+v*R.C.serve+'%，超出的市占会流失。',
  data:q=>'开训至少放一份，最多 '+R.C.slot+' 份。有效星级 = ⌊√（各份星级² 之和）⌋：能力骰 + 2 × 星级，对齐 +⌊（安全 + 星级）÷ 2⌋。训练期间锁在项目里；完工后 1★ 丢弃，2★、3★ 降 1 星归还。这份 '+q+'★'+(q>1?'，训后 '+(q-1)+'★':'，训后丢弃')+'。'
};
const PHASE=[['gavel','拍卖'],['ops','操作'],['rocket','部署'],['ledger','结算']];
const COMBOS=[['ER','工程+研究','能力 +1'],['RS','研究+安全','对齐 +2'],['ES','工程+安全','工期 −1']];
const KIND={talent:['user','人才'],compute:['chip','算力'],data:['db','数据']};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const ic=(n,cls='')=>'<svg class="i '+cls+'" aria-hidden="true"><use href="#i-'+n+'"/></svg>';
// 按钮：图标 + 短标签；o.tip 是完整说明（悬停与读屏），o.num 是醒目的数字。
// o.off 置灰；o.why 是置灰原因（悬停与点按都能看到），置灰按钮仍可点，点了只显示原因。
const btn=(icon,text,act,o={})=>{const why=o.off&&o.why&&o.why.length?o.why.join('、'):'',tip=(o.tip||text)+(why?'（'+why+'）':'');
  return '<button class="ib '+(o.cls||'')+'" data-act="'+act+'" title="'+esc(tip)+'" aria-label="'+esc(tip)+'" '+(o.attrs||'')+(o.off?' aria-disabled="true"':'')+(why?' data-why="'+esc(why)+'"':'')+'>'+ic(icon)+'<span>'+text+'</span>'+(o.num!=null?'<b>'+o.num+'</b>':'')+'</button>'};
// 置灰原因直接写在按钮旁。
const whyTags=w=>w.length?'<span class="why">'+w.map(x=>'<em>'+esc(x)+'</em>').join('')+'</span>':'';
const lack=(need)=>{const n=need-s.ps[ME].cash;return n>0?['资金差 ₡'+n]:[]};
// 标签读数：图标 + 短名 + 数值。
const kv=(icon,name,val,cls='',tip=name)=>'<span class="kv '+cls+'" title="'+esc(tip)+'">'+ic(icon)+'<em>'+name+'</em><b>'+val+'</b></span>';
const head=(icon,name,extra='')=>'<h3>'+ic(icon)+'<span>'+name+'</span>'+extra+'</h3>';
const color=f=>BRANDS[f][0];
const logo=f=>'<svg class="logo" viewBox="0 0 24 24" aria-hidden="true" style="--c:'+color(f)+'"><path fill-rule="evenodd" d="'+BRANDS[f][1]+'"/></svg>';
const en=i=>R.FIRMS[s.ps[i].f].en;
// 虚构国旗：小 SVG，悬停/读屏给出国名。
// 国旗：圆形小徽标，贴近真实旗帜，星星换成芯片 / 神经元小图形。
const FLAGS={
  us:'<rect width="20" height="20" fill="#fff"/><rect y="0.00" width="20" height="1.54" fill="#c8323c"/><rect y="3.08" width="20" height="1.54" fill="#c8323c"/><rect y="6.16" width="20" height="1.54" fill="#c8323c"/><rect y="9.24" width="20" height="1.54" fill="#c8323c"/><rect y="12.32" width="20" height="1.54" fill="#c8323c"/><rect y="15.40" width="20" height="1.54" fill="#c8323c"/><rect y="18.48" width="20" height="1.54" fill="#c8323c"/><rect width="9.5" height="10.8" fill="#2a3f7a"/><rect x="1.6" y="1.6" width="1.3" height="1.3" fill="#fff"/><rect x="1.6" y="4.2" width="1.3" height="1.3" fill="#fff"/><rect x="1.6" y="6.8" width="1.3" height="1.3" fill="#fff"/><rect x="4.2" y="1.6" width="1.3" height="1.3" fill="#fff"/><rect x="4.2" y="4.2" width="1.3" height="1.3" fill="#fff"/><rect x="4.2" y="6.8" width="1.3" height="1.3" fill="#fff"/><rect x="6.8" y="1.6" width="1.3" height="1.3" fill="#fff"/><rect x="6.8" y="4.2" width="1.3" height="1.3" fill="#fff"/><rect x="6.8" y="6.8" width="1.3" height="1.3" fill="#fff"/>',
  cn:'<rect width="20" height="20" fill="#de2910"/><path d="M6 2.6l1.05 3.2h3.37l-2.73 1.98 1.04 3.2L6 9 3.27 10.98l1.04-3.2L1.58 5.8h3.37z" fill="#ffde00"/><rect x="11" y="2.2" width="1.7" height="1.7" fill="#ffde00"/><rect x="13" y="4.6" width="1.7" height="1.7" fill="#ffde00"/><rect x="13" y="7.6" width="1.7" height="1.7" fill="#ffde00"/><rect x="11" y="10" width="1.7" height="1.7" fill="#ffde00"/>',
  eu:'<rect width="20" height="20" fill="#003399"/><circle cx="16.00" cy="10.00" r=".95" fill="#f6d04d"/><circle cx="15.20" cy="13.00" r=".95" fill="#f6d04d"/><circle cx="13.00" cy="15.20" r=".95" fill="#f6d04d"/><circle cx="10.00" cy="16.00" r=".95" fill="#f6d04d"/><circle cx="7.00" cy="15.20" r=".95" fill="#f6d04d"/><circle cx="4.80" cy="13.00" r=".95" fill="#f6d04d"/><circle cx="4.00" cy="10.00" r=".95" fill="#f6d04d"/><circle cx="4.80" cy="7.00" r=".95" fill="#f6d04d"/><circle cx="7.00" cy="4.80" r=".95" fill="#f6d04d"/><circle cx="10.00" cy="4.00" r=".95" fill="#f6d04d"/><circle cx="13.00" cy="4.80" r=".95" fill="#f6d04d"/><circle cx="15.20" cy="7.00" r=".95" fill="#f6d04d"/>'
};
const flag=n=>'<svg class="flag" viewBox="0 0 20 20" role="img" aria-label="'+esc(R.NATIONS[n].name)+'"><title>'+esc(R.NATIONS[n].name)+'</title>'+FLAGS[n]+'</svg>';
const natOf=f=>R.FIRMS[f].nat;
const touch=matchMedia('(hover: none)').matches,still=matchMedia('(prefers-reduced-motion: reduce)').matches;

let s=null,view='setup',pick={firm:1,opp:3},sel={team:[],compute:[],data:[]},pending=null,timer=null,speed=1;
let rv={key:'',n:0},shareSeen=-1,names={},cand=null,evSeen=0,warnSeen=0,shortOK=false,picker=null,counter=0,replay=null;
const D=ms=>window.__fast?5:ms*speed;

// ---------- 卡面零件 ----------
function face(id){
  const t=R.talent(id);
  if(t.portrait<0)return '<span class="pt gen">'+ic('user')+'</span>';
  const i=t.portrait;
  return '<span class="pt" style="background-image:var(--p'+(i>=6?2:1)+');background-position:'+(i%3)*50+'% '+((i%6)>=3?100:0)+'%"></span>';
}
// full：牌面大字「工程 5」；否则小牌「工5」。
function stats(t,full){
  return '<span class="st">'+[['eng','工程',t.eng],['res','研究',t.res],['shield','安全',t.safe]].map(([k,l,v])=>
    '<i class="'+(v>=4?'hi':'')+'" title="'+l+' '+v+'">'+(full?ic(k)+'<em>'+l+'</em>':'<em>'+l[0]+'</em>')+v+'</i>').join('')+'</span>';
}
function poker(c){return '<span class="poker '+(c.suit==='♥'||c.suit==='♦'?'red':'')+'"><em class="a">'+c.v+c.suit+'</em>'+c.v+'<em class="b">'+c.v+c.suit+'</em></span>'}
const stars=q=>'<span class="datac">'+'★'.repeat(q)+'</span>';
const talentTip=id=>{const t=R.talent(id);return t.name+' · '+t.role+' · 工程 '+t.eng+' / 研究 '+t.res+' / 安全 '+t.safe+' · 工资 '+t.wage}
function die(n,rolling){
  const on={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]}[n]||[];
  return '<span class="die '+(rolling?'rolling':'')+'" role="img" aria-label="D6 '+(rolling?'':n)+'">'+Array.from({length:9},(_,k)=>'<i style="'+(on.includes(k)?'visibility:visible':'')+'"></i>').join('')+'</span>';
}
// D20 骰面：灭世 / 信任危机 / 科研外溢 各占几面。
function faces(fr,hit){
  return '<div class="faces">'+Array.from({length:20},(_,k)=>{const f=k+1;const c=f<=fr.faces?'d':fr.seat>=0&&f<=fr.faces+3?'c':f>=19?'s':'';
    return '<i class="'+c+(hit===f?' hit':'')+'"></i>'}).join('')+'</div>';
}
const capSafe=m=>kv('bolt','能力',m?m.cap:'–','cap')+kv('shield','对齐',m?m.safe:'–','sf');
const short=p=>p.share>R.serveCap(p);
// 推理容量量表：可服务上限（容量 × 5）对照当前市占。
function gauge(p,cap=R.capacity(p)){
  const lim=cap*R.C.serve,bad=p.share>lim,max=Math.max(lim,p.share,20);
  return '<div class="gauge '+(bad?'bad':'')+'" title="推理容量 '+cap+' 最多服务 '+lim+'% 市占；当前市占 '+p.share+'%">'+
    '<div class="gbar"><i class="lim" style="width:'+Math.min(100,lim/max*100)+'%"></i><i class="cur" style="left:'+Math.min(100,p.share/max*100)+'%"></i></div>'+
    '<div class="gtx">'+kv('chip','上限',lim+'%','cap')+kv('share','市占',p.share+'%')+(bad?'<span class="tag warn">'+ic('skull')+'推理不足</span>':'')+'</div></div>';
}
const evChip=()=>s.ev?'<button class="evchip" data-act="evinfo" title="'+esc(s.ev.name+'：'+s.ev.effect)+'">'+ic('flag')+'<em>事件</em><b>'+esc(s.ev.name)+'</b></button>':'';

// ---------- 记分带 ----------
function band(){
  if(view==='setup'){$('#band').innerHTML='';return}
  const rk=R.ranks(s),fr=R.frontier(s),n=s.ps.length;
  const phase=s.phase==='end'?3:s.phase==='settle'&&shareSeen!==s.round?2:R.PHASES.indexOf(s.phase);
  const acting=['auction','ops','deploy'].includes(s.phase)?s.turn:-1;
  const steps='<ol class="steps" aria-label="本轮阶段">'+PHASE.map(([icon,name],k)=>'<li class="'+(k===phase?'on':k<phase?'done':'')+'"'+(k===phase?' aria-current="step"':'')+'>'+ic(icon)+'<span>'+name+'</span></li>').join('')+'</ol>';
  const racers=s.ps.map((p,i)=>{
    const lead=rk[i]===1&&p.agi>0,near=p.agi>=R.C.warn;
    const jobs=p.jobs.length?'<span class="kv jobs" title="在训项目剩余工期">'+ic('clock')+'<em>在训</em>'+p.jobs.map(j=>'<span class="pips">'+Array.from({length:j.plan.rounds},(_,k)=>'<i class="'+(k<j.plan.rounds-j.left?'on':'')+'"></i>').join('')+'</span>').join('')+'</span>':'';
    return '<div class="racer '+(i===ME?'me ':'')+(acting===i?'turn ':'')+(lead?'lead ':'')+(near?'near':'')+'" style="--c:'+color(p.f)+'" title="'+esc(R.FIRMS[p.f].cn)+' · AGI '+p.agi+' / '+R.C.goal+' · 第 '+rk[i]+' 名">'+
      '<span class="rank" aria-label="名次">'+rk[i]+'</span>'+logo(p.f)+
      '<span class="nm disp">'+flag(natOf(p.f))+esc(en(i))+(i===ME?'<small>你</small>':'')+'</span>'+
      '<b class="agi">'+(lead?ic('crown','crown'):'')+p.agi+'<small>AGI</small></b>'+
      '<div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="'+R.C.goal+'" aria-valuenow="'+p.agi+'" aria-label="AGI 进度"><i style="width:'+Math.min(100,p.agi)+'%"></i></div>'+
      '<div class="sub">'+(near?'<span class="tag near">'+ic('crown')+'将胜</span>':'')+kv('coin','资金',p.cash)+kv('share','市占',p.share+'%',short(p)?'bad':'',short(p)?'推理不足：市占超过推理上限':'市占')+capSafe(p.model)+(short(p)?'<span class="tag warn">推理不足</span>':'')+jobs+'</div></div>';
  }).join('');
  const doom='<div class="doom '+(fr.faces?'hot':'')+'" title="前沿模型 能力−对齐 = '+fr.gap+'；本轮结算 D20 ≤ '+fr.faces+' 即全员失败">'+
    '<span class="sk">'+ic('skull')+'</span><em>灭世风险</em><b>'+fr.faces+'<small>/20</small></b>'+faces(fr,s.phase==='settle'&&shareSeen===s.round&&s.report?s.report.d20:0)+'</div>';
  $('#band').innerHTML=mine()+'<div class="clock"><div class="rnd"><b>第 '+s.round+' 轮</b>'+
    btn('ff','加速','speed',{tip:'加速电脑对手',attrs:'aria-pressed="'+(speed<1)+'"',cls:'sm'})+btn('home','新局','again',{tip:'放弃本局，回到选公司',cls:'sm'})+'</div>'+steps+'</div>'+
    '<div class="racers" style="--n:'+n+';--m:'+(n-1)+'">'+racers+'</div>'+doom;
}

// 我的状态：常驻记分带最左，所有阶段与弹窗打开时都看得到。资金只在这里放大显示。
function mine(){
  const p=s.ps[ME],rk=R.ranks(s)[ME],lim=R.serveCap(p);
  const acting=['auction','ops','deploy'].includes(s.phase)&&s.turn===ME;
  return '<div class="mine'+(acting?' turn':'')+'" aria-label="我的状态" style="--c:'+color(p.f)+'">'+
    '<div class="cashbig" title="你的资金">'+ic('coin')+'<em>资金</em><b>'+p.cash+'</b></div>'+
    '<div class="ms'+(p.share>lim?' bad':'')+'" title="市占 / 推理上限（推理容量 × '+R.C.serve+'）">'+ic('share')+'<em>市占</em><b>'+p.share+'%</b><small>/ 上限 '+lim+'%</small></div>'+
    '<div class="ms" title="AGI / '+R.C.goal+' · 第 '+rk+' 名">'+ic('crown')+'<em>AGI</em><b>'+p.agi+'</b><small>/'+R.C.goal+' · 第 '+rk+'</small></div></div>';
}
// ---------- 场景 ----------
function stage(){
  let h;
  if(view==='setup')h=sSetup();
  else if(view==='replay')h=sReplay();
  else if(s.phase==='auction')h=sAuction(s.lots[s.lotIdx],s.auction,null);
  else if(s.phase==='ops'&&s.mini&&s.mini.type==='resale')h=sAuction({kind:'compute',card:s.mini.card,cost:s.mini.cost},s.mini,s.mini.seller);
  else if(s.phase==='ops')h=sOps();
  else if(s.phase==='deploy')h=sDeploy(false);
  else if(s.phase==='settle'&&shareSeen!==s.round)h=sDeploy(true);
  else if(s.phase==='settle')h=sSettle();
  else h=sEnd();
  const key=view+':'+(s?s.round+':'+s.phase+':'+!!s.mini+':'+(shareSeen===s.round):'');
  const st=$('#stage');
  const fresh=st.dataset.key!==key;
  st.dataset.key=key;
  st.innerHTML=h;
  document.body.classList.toggle('home',view==='setup');
  // 同一场景内重绘不重播入场动画；市占条从旧值长到新值。
  if(!fresh)st.querySelectorAll('.scene,.rv,.stamp,.brow,.evcard').forEach(e=>e.style.animation='none');
  st.querySelectorAll('[data-to]').forEach(e=>setTimeout(()=>{e.style.flexGrow=e.dataset.to},60));
  overlay();
}
// 全桌提示：轮初事件卡、有人逼近胜利。弹出时电脑暂停。
function overlay(){
  const o=$('#ov');let h='';
  if(view==='game'&&s.phase==='auction'&&evSeen!==s.round&&s.ev)
    h='<div class="evcard big"><span class="kind">'+ic('flag')+'第 '+s.round+' 轮 · 普通事件</span><h2>'+(s.ev.nat?flag(s.ev.nat):'')+esc(s.ev.name)+'</h2><p class="flavor">'+esc(s.ev.text)+'</p><p class="eff">'+kv('check','效果',esc(s.ev.effect))+'</p>'+btn('check','知道了','evok',{cls:'go'})+'</div>';
  else if(view==='game'&&s.warned.length>warnSeen){
    const i=s.warned[warnSeen],p=s.ps[i];
    h='<div class="evcard big warn" style="--c:'+color(p.f)+'"><span class="kind">'+ic('crown')+'全桌提示</span><h2>'+logo(p.f)+esc(en(i))+' 逼近 AGI '+R.C.goal+'</h2><p class="flavor">AGI 已达 '+p.agi+'。再发布一次就可能结束比赛——拦住它，或者抢在它前面。</p>'+btn('check','知道了','warnok',{cls:'go'})+'</div>';
  }
  // 内容没变就不重建，免得入场动画反复重播。
  if(o.dataset.h!==h){o.innerHTML=h;o.dataset.h=h}o.hidden=!h;
}
const blocked=()=>!!(view==='game'&&s&&(s.phase==='auction'&&evSeen!==s.round&&s.ev||s.warned.length>warnSeen));

function sSetup(){
  // 按国家分组排列，每张卡带国旗与国名。
  const order=['us','cn','eu'].flatMap(n=>R.FIRMS.map((f,i)=>i).filter(i=>natOf(i)===n));
  const firms=order.map(i=>{const f=R.FIRMS[i];return '<button class="firm" data-act="firm" data-f="'+i+'" aria-pressed="'+(pick.firm===i)+'" style="--c:'+color(i)+'">'+logo(i)+
    '<b>'+esc(f.en)+'</b><small>'+esc(f.cn)+'<span class="nat">'+flag(f.nat)+R.NATIONS[f.nat].short+'</span></small><p><em>优势</em>'+esc(f.perk)+'</p></button>'}).join('');
  const nations='<div class="nations">'+['us','cn','eu'].map(n=>{const x=R.NATIONS[n];return '<span class="natc" title="'+esc(x.name+' · '+x.brief)+'">'+flag(n)+'<b>'+esc(x.name)+'</b><small>'+esc(x.perk)+'</small></span>'}).join('')+'</div>';
  const opp=[1,2,3].map(n=>'<button class="ib" data-act="opp" data-n="'+n+'" aria-pressed="'+(pick.opp===n)+'" title="'+n+' 个电脑对手">'+ic('bot')+'<b>'+n+'</b></button>').join('');
  return '<section class="scene setup"><div class="sethead"><h1 class="title">前沿竞局 <small>AGI FRONTIER</small></h1>'+
    '<div class="opp" role="group" aria-label="电脑对手数"><span class="lbl">'+ic('bot')+'对手</span>'+opp+'</div>'+btn('play','开局','start',{cls:'go'})+'</div>'+
    '<h2 class="pickhint">'+ic('flag')+'选择你的公司</h2>'+nations+'<div class="firms">'+firms+'</div></section>';
}

// 我的库存：拍卖时常驻，避免竞价时忘了自己手里有什么。
function inventory(){
  const p=s.ps[ME],fc=R.freeCompute(p);
  const train=R.computeTotal(p)-fc.reduce((n,c)=>n+c.v,0);
  return '<div class="panel inv" aria-label="我的库存">'+head('cards','我的库存')+kv('coin','资金',p.cash)+
    '<span class="grp"><em>人才</em>'+p.talents.map(t=>'<span class="mini" title="'+esc(talentTip(t))+'">'+face(t)+'<small>薪'+R.talent(t).wage+'</small></span>').join('')+'</span>'+
    '<span class="grp"><em>算力</em>'+(p.compute.map(c=>'<span class="mini" title="算力 '+c.v+(fc.includes(c)?'':' · 训练中')+'">'+poker(c)+(!fc.includes(c)?'<small>训练中</small>':(p.spent||[]).includes(c.id)?'<small>本轮已训</small>':c.from!=null?'<small>租</small>':'')+'</span>').join('')||'<small>无</small>')+'</span>'+
    '<span class="grp"><em>数据</em>'+(p.data.map(d=>'<b class="star">'+d.q+'★</b>').join(' ')||'<small>无</small>')+'</span>'+
    '<span class="grp">'+kv('chip','推理',R.capacity(p),'cap')+kv('ops','训练中',train)+'</span>'+gauge(p)+'</div>';
}
function lotVisual(lot){return lot.kind==='talent'?face(lot.id):lot.kind==='compute'?poker(lot.card):stars(lot.q)}
// 拍卖厅：正式拍卖和「算力拍卖」共用。seller ≥ 0 时是玩家转售自己的算力牌。
function sAuction(lot,a,seller){
  const n=s.ps.length,me=s.ps[ME],resale=seller!=null;
  const pos=n===2?['l mid','r mid']:n===3?['l r1','l r0','r mid']:['l r1','l r0','r r0','r r1'];
  const seats=s.ps.map((p,i)=>{
    const out=a.out.includes(i),turn=s.turn===i,high=a.high===i,won=!resale&&s.won[i][lot.kind];
    const tag=i===seller?'<span class="tag">'+ic('coin')+'卖家</span>':high?'<span class="tag hi">'+ic('gavel')+'最高价</span>':won?'<span class="tag out">'+ic('check')+'已中标</span>':out?'<span class="tag out">'+ic('x')+'已退出</span>':turn?'<span class="tag now">'+ic('hand')+'出价中</span>':'<span class="tag">'+ic('clock')+'等待</span>';
    return '<div class="seat '+pos[i]+(out||i===seller?' out':'')+(turn?' turn':'')+(i===ME?' me':'')+'" data-seat="'+i+'" style="--c:'+color(p.f)+';--dur:'+D(750)+'ms">'+
      '<div class="ring">'+logo(p.f)+'</div><div class="who"><b class="disp">'+flag(natOf(p.f))+'<em class="natn">'+R.NATIONS[natOf(p.f)].short+'</em>'+esc(en(i))+(i===ME?'<small>你</small>':'')+'</b>'+kv('coin','资金',p.cash)+tag+'</div>'+
      (high?'<span class="chip" title="最高价">'+a.bid+'</span>':'')+'</div>';
  }).join('');
  let title,sub='',use;
  if(lot.kind==='talent'){const t=R.talent(lot.id);title=t.name;sub='<div class="role">'+esc(t.role)+'</div>'+stats(t,true)+kv('coin','工资',t.wage,'','每次开训支付');use=USE.talent(t)}
  else if(lot.kind==='compute'){title='算力 '+lot.card.v;use=USE.compute(lot.card.v)}
  else{title='数据 '+lot.q+'★';use=USE.data(lot.q)}
  const myTurn=s.turn===ME&&!blocked(),min=R.minBid(s);
  const high=a.high>=0?'<em>最高价</em><span class="big">'+a.bid+'</span>'+logo(s.ps[a.high].f)+'<b class="disp">'+esc(en(a.high))+'</b>':'<em>起拍价</em><span class="big start">'+a.cost+'</span><b class="none">暂无出价</b>';
  const bids=s.turn===ME?btn('gavel','出价','bid',{num:min,tip:'出价 '+min,attrs:'data-amt="'+min+'"',off:!myTurn||me.cash<min,why:lack(min),cls:'turnbtn'})+
    btn('gavel','跳价','bid',{num:min+2,tip:'跳价到 '+(min+2),attrs:'data-amt="'+(min+2)+'"',off:!myTurn||me.cash<min+2,why:lack(min+2)})+btn('x','放弃','pass',{tip:'放弃这件拍品',off:!myTurn})+whyTags(lack(min)):
    '<span class="wait">'+logo(s.ps[s.turn].f)+esc(en(s.turn))+' 出价中…</span>';
  const queue=resale?'<div class="q now"><span class="ic">'+logo(s.ps[seller].f)+'</span><span class="res"><small>转售</small><b>'+lot.card.v+'</b></span></div><p class="usage">'+esc(en(seller))+' 打出「算力拍卖」：成交款归卖家，无人出价则流拍。</p>':
    s.lots.map((l,k)=>{
      const r=l.result,now=k===s.lotIdx;
      const thumb=l.kind==='talent'?face(l.id):l.kind==='compute'?'<b>'+l.card.v+'</b>':'<b class="star">'+l.q+'★</b>';
      const res=r?(r.seat>=0?logo(s.ps[r.seat].f)+'<b>'+r.price+'</b>':'<small>流拍</small>'):now?'<small>竞拍中</small>':'<small>起拍</small><b>'+l.cost+'</b>';
      return '<div class="q '+(now?'now':r?'done':'')+'" title="'+esc(R.lotName(l))+'"><span class="ic">'+thumb+'</span><span class="res">'+res+'</span></div>';
    }).join('');
  return '<section class="scene auction">'+seats+
    '<div class="lot"><div class="high" aria-live="polite">'+high+'</div>'+
    '<article class="lotcard"><div class="vis">'+lotVisual(lot)+'</div><span class="kind">'+ic(resale?'coin':KIND[lot.kind][0])+(resale?'算力拍卖':KIND[lot.kind][1])+'</span><h2>'+esc(title)+'</h2><div>'+sub+'<span class="price">'+ic('coin')+'起拍 '+a.cost+'</span></div><p class="usage">'+use+(resale?'':' 本轮在同类里中标后，就不能再拍这一类。')+'</p></article>'+
    '<div class="bids">'+bids+'</div></div><div class="queue" aria-label="拍品队列">'+evChip()+'<h3>'+ic('gavel')+(resale?'转售':'拍品')+'</h3>'+queue+'</div>'+inventory()+'</section>';
}

function playTitle(a){return a.t==='card'?R.CARDS[a.card].name:{train:'开训',sell:'变卖',contract:'签约',end:'收手'}[a.t]}
const tok=(k,id,inner,tip,state)=>'<button class="tok '+state+'" data-act="tok" data-k="'+k+'" data-id="'+id+'" title="'+esc(tip)+'" aria-label="'+esc(tip)+'" draggable="true"'+(state==='busy'?' aria-disabled="true"':'')+'>'+inner+'</button>';
const tokTip=(k,id)=>{const p=s.ps[ME];
  if(k==='t')return talentTip(id)+'。'+USE.talent(R.talent(id));
  if(k==='c'){const c=p.compute.find(c=>c.id===id);return '算力 '+c.v+(c.from!=null?'（租来的，本轮结算后归还）':'')+'。'+USE.compute(c.v)}
  const d=p.data.find(d=>d.id===id);return '数据 '+d.q+'★。'+USE.data(d.q)};
function rentPanel(){
  const m=s.mini,mine=s.turn===ME;
  const hist=m.history.map(h=>'<li>'+logo(s.ps[h.seat].f)+'<b>'+esc(en(h.seat))+'</b>'+(h.t==='offer'?'报价 <b>'+h.amt+'</b>':h.t==='accept'?'接受':'拒绝')+'</li>').join('');
  const canCounter=m.history.length<3;
  const acts=mine?btn('check','接受','raccept',{tip:'接受 '+m.amt+' 的价格',cls:'go',num:m.amt,off:m.renter===ME&&s.ps[ME].cash<m.amt})+
    '<span class="stepper">'+btn('down','少','cdown',{cls:'sm',tip:'还价 −1'})+'<b>'+counter+'</b>'+btn('up','多','cup',{cls:'sm',tip:'还价 +1'})+'</span>'+
    btn('sign','还价','rcounter',{tip:canCounter?'还价 '+counter:'报价次数已用完',off:!canCounter})+btn('x','拒绝','rreject',{tip:'拒绝，谈判结束'}):
    '<span class="wait">'+logo(s.ps[s.turn].f)+esc(en(s.turn))+' 考虑中…</span>';
  return '<div class="nego panel" role="dialog" aria-label="租用谈判"><h3>'+ic('sign')+'<span>租用谈判</span><small>报价 '+m.history.filter(h=>h.t==='offer').length+'/3</small></h3>'+
    '<div class="negobody">'+poker(m.card)+'<div><p>'+logo(s.ps[m.renter].f)+'<b>'+esc(en(m.renter))+'</b> 想租 '+logo(s.ps[m.owner].f)+'<b>'+esc(en(m.owner))+'</b> 的算力 '+m.card.v+'，租到本轮结算后归还。</p>'+
    kv('coin','当前报价',m.amt)+'<ol class="hist">'+hist+'</ol></div></div><div class="row">'+acts+'</div></div>';
}
function sOps(){
  const p=s.ps[ME],myTurn=s.turn===ME&&!pending&&!s.mini;
  const ft=R.freeTalents(p),fc=R.freeCompute(p).map(c=>c.id);
  sel.team=sel.team.filter(t=>ft.includes(t));sel.compute=sel.compute.filter(c=>fc.includes(c));sel.data=sel.data.filter(id=>p.data.some(d=>d.id===id));
  // 出牌轨道：已结算的行动、电脑正在亮的牌、轮到谁。
  const rail=evChip()+'<span class="lbl">'+ic('cards')+'出牌</span>'+s.plays.map(x=>'<div class="play" style="--c:'+color(s.ps[x.seat].f)+'">'+logo(s.ps[x.seat].f)+'<b>'+esc(x.title)+(x.target!=null?' → '+logo(s.ps[x.target].f):'')+'</b><small>'+esc(x.detail||'')+'</small></div>').join('')+
    (pending?'<div class="play reveal" style="--c:'+color(s.ps[pending.seat].f)+'">'+logo(s.ps[pending.seat].f)+'<b>'+ic('cards')+'亮牌 · '+esc(playTitle(pending))+(pending.target!=null?' → '+logo(s.ps[pending.target].f):'')+'</b><small>'+(pending.t==='card'?esc(R.CARDS[pending.card].effect):'')+'</small></div>':
     s.turn>=0?'<div class="play next" style="--c:'+color(s.ps[s.turn].f)+'">'+logo(s.ps[s.turn].f)+'<b>'+(s.mini?'谈判中':s.turn===ME?'轮到你':'思考中')+'</b></div>':'');
  const busy=' · 训练中（本轮不能做推理）',spent=p.spent||[];
  const trayT=p.talents.map(t=>tok('t',t,face(t)+stats(R.talent(t)),tokTip('t',t)+(ft.includes(t)?'':busy),ft.includes(t)?(sel.team.includes(t)?'in':''):'busy')).join('');
  const trayC=p.compute.map(c=>tok('c',c.id,poker(c)+(!fc.includes(c.id)?'<small class="badge tr">训练中</small>':spent.includes(c.id)?'<small class="badge tr">本轮已训</small>':c.from!=null?'<small class="badge">租</small>':''),tokTip('c',c.id)+(fc.includes(c.id)?'':busy),fc.includes(c.id)?(sel.compute.includes(c.id)?'in':''):'busy')).join('');
  const trayD=p.data.map(d=>tok('d',d.id,stars(d.q),tokTip('d',d.id),sel.data.includes(d.id)?'in':'')).join('');
  const tray='<aside class="panel tray">'+head('user','人才')+'<div class="tokens">'+trayT+'</div>'+
    '<div class="pair"><div>'+head('chip','算力','<small>推理 '+R.capacity(p)+'</small>')+gauge(p)+'<div class="tokens">'+trayC+'</div></div>'+
    '<div>'+head('db','数据','<small>可叠加</small>')+'<div class="tokens">'+trayD+'</div></div></div></aside>';
  // 装配线：团队 + 训练算力 + 数据 → 预测读数。
  const x=R.plan(s,ME,sel.team,sel.compute,sel.data),has=sel.team.length>0;
  const well='<span class="well">'+ic('plus')+'</span>';
  const wellsT=sel.team.map(t=>tok('t',t,face(t)+stats(R.talent(t)),tokTip('t',t),'')).join('')+well.repeat(Math.max(0,4-sel.team.length));
  // 训练算力与数据叠成一摞：最大的在最上面，旁边写总数；点牌堆展开查看、移出单张。
  const SL=R.C.slot,cs=sel.compute.map(id=>p.compute.find(c=>c.id===id)).sort((a,b)=>b.v-a.v),ds=sel.data.map(id=>p.data.find(d=>d.id===id)).sort((a,b)=>b.q-a.q);
  const stack=(k,list,top,total,unit)=>'<div class="stackrow">'+(list.length?'<button class="stack" data-act="stack" data-k="'+k+'" style="--n:'+list.length+'" title="展开牌堆" aria-label="展开牌堆：'+esc(total)+'">'+top+'<span class="cnt">'+list.length+'/'+SL+'</span></button>':'')+(list.length<SL?well:'')+'<span class="total">'+total+'<small>'+unit+'</small></span></div>';
  const wellsC=stack('c',cs,cs.length?poker(cs[0]):'',x.C+' 点',cs.length+' 张');
  const wellsD=stack('d',ds,ds.length?stars(ds[0].q):'',ds.reduce((n,d)=>n+d.q,0)+'★',ds.length+' 份');
  const after=ds.length?'<span class="after" title="完工后：1★ 丢弃，2★、3★ 降 1 星归还">训后 '+ds.map(d=>d.q>1?(d.q-1)+'★':'弃').join(' ')+'</span>':'';
  const maxG=Math.max(...x.gains,1);
  const dist='<div class="dist" title="掷 D6：每个点数对应的能力增幅"><em class="cap">能力骰</em>'+x.gains.map((g,k)=>'<div><b>'+(has?'+'+g:'')+'</b><span style="height:'+(has?Math.round(100*g/Math.max(6,maxG)):4)+'%"></span><i>'+(k+1)+'</i></div>').join('')+'</div>';
  const combos='<div class="combos">'+COMBOS.map(([id,pair,eff])=>'<span class="combo '+(x.combos.includes(id)?'on':'off')+'" title="团队里两人各在一项 ≥3：'+pair+' → '+eff+'">'+ic('plus')+pair+' <b>'+eff+'</b></span>').join('')+'</div>';
  const metric=(icon,name,v,cls,tip)=>'<div class="metric '+cls+'" title="'+tip+'"><em>'+ic(icon)+name+'</em><span class="v">'+v+'</span></div>';
  const fee='<div class="metric fee" title="开训费 = max（1，工资合计 − ⌊工程合计 ÷ 2⌋）"><em>'+ic('coin')+'费用</em><span class="v">'+x.cost+'</span><small>工资 '+x.wages+' − 折扣 '+x.discount+'</small></div>';
  const fore='<div class="fore">'+metric('clock','工期',has?x.rounds+'<small>轮</small>':'–','','完工前要等几轮')+
    metric('bolt','能力增幅',has?'+'+x.gains[0]+'–'+x.gains[5]:'–','cap','完工时掷 D6 决定')+dist+
    metric('shield','对齐增幅',has?'+'+x.align:'–','sf','完工时固定增加')+fee+'</div>';
  // 推理预警：开训后剩下的容量能服务多少市占。
  const lost=Math.floor(p.share/5)-Math.floor(x.serveAfter/5);
  const warn='<div class="infwarn '+(x.short?'bad':'')+'">'+ic(x.short?'skull':'chip')+'<span>开训后推理 <b>'+R.capacity(p)+' → '+x.capAfter+'</b> · 可服务市占 <b>'+x.serveAfter+'%</b> · 当前市占 <b>'+p.share+'%</b> · 训练用的牌本轮不能做推理</span>'+
    (x.short?'<strong>推理不足：本轮市占最多 '+x.serveAfter+'%，收入 −'+lost+'</strong>':'')+'</div>';
  const lw=s.mini||pending?['不是你的回合']:R.blockers(s,ME,{t:'train',team:sel.team,compute:sel.compute,data:sel.data});
  const line='<section class="panel line" id="line"><div class="slots">'+
    '<div class="slot">'+head('user','团队','<small>1–4 人</small>')+'<div class="wells team">'+wellsT+'</div></div>'+
    '<div class="slot">'+head('chip','训练算力','<small>最多 '+SL+' 张</small>')+'<div class="wells">'+wellsC+'</div></div>'+
    '<div class="slot">'+head('db','数据','<b title="有效星级">'+(sel.data.length?'有效 '+x.q+'★':'–')+'</b>')+'<div class="wells">'+wellsD+after+'</div></div></div>'+
    warn+fore+'<div class="launch">'+combos+'<span class="lbtn">'+btn('x','清空','clear',{tip:'清空装配线',cls:'sm',off:!(sel.team.length+sel.compute.length+sel.data.length)})+btn('play','开训','launch',{tip:'开训（占 1 次行动）',cls:'go',off:!(myTurn&&x.valid),why:lw})+whyTags(lw)+'</span></div></section>';
  // 右侧：模型、在训、合同
  const m=p.model,gap=m?m.cap-m.safe:0;
  const model='<div class="model"><b>'+(m?esc(m.name):'尚未部署')+'</b><span class="kvs">'+capSafe(m)+(m&&R.doomFaces(s,gap)?kv('skull','灭世面',R.doomFaces(s,gap),'gapw','能力−对齐 = '+gap):'')+'</span></div>';
  const jobs=p.jobs.map(j=>'<div class="job" title="在训项目：剩 '+j.left+' 轮"><span class="faces3">'+j.team.map(face).join('')+'</span><em>剩 '+j.left+' 轮</em>'+kv('bolt','能力','+'+j.plan.gains[0]+'–'+j.plan.gains[5],'cap')+(j.red?kv('shield','红队','+'+j.red,'sf'):'')+'</div>').join('')+
    (p.shelf.length?'<div class="job" title="候选架上未发布的模型">'+ic('archive')+'<em>雪藏</em>'+p.shelf.map(m=>'<span class="cap">'+m.cap+'</span>/<span class="sf">'+m.safe+'</span>').join(' ')+'</div>':'');
  const offer=(k,i,mine)=>k?'<div class="offer '+(mine?'mine':'')+'" data-act="kinfo" data-i="'+i+'" role="button" tabindex="0" title="'+esc(k.name)+'"><b>'+(mine?'<span class="tag hi">已签</span>':'')+esc(k.name)+'</b><div class="terms">'+
    kv('bolt','能力','≥'+k.cap,'cap','能力门槛')+kv('shield','对齐','≥'+k.safe,'sf','对齐门槛')+kv('clock',mine?'截止':'期限',mine?'R'+k.due:k.term+'轮')+kv('coin','回款',k.pay)+kv('crown','AGI','+'+k.agi)+'</div>'+
    (mine?'':btn('sign','签约','contract',{cls:'sm',attrs:'data-i="'+i+'"',off:!(myTurn&&!p.contract),why:R.blockers(s,ME,{t:'contract',i})}))+'</div>':'';
  const taken=s.offers.filter(k=>!k).length;
  const side='<aside class="panel side">'+head('rocket','模型')+model+(p.jobs.length||p.shelf.length?head('clock','在训')+jobs:'')+head('sign','合同','<small>先到先得 · 持有 1 份</small>')+(p.contract?offer(p.contract,-1,true):'')+s.offers.map((k,i)=>offer(k,i,false)).join('')+(taken?'<p class="lbl">'+ic('x')+'已被签走 '+taken+' 份</p>':'')+'</aside>';
  // 手牌：费用 / 效果 / 条件 / 时机 都写在牌面上。
  const hand=p.hand.map(c=>{const k=R.CARDS[c],ok=myTurn&&R.canPlay(s,ME,c);
    return '<div class="card '+(ok?'':'dim')+'" data-act="info" data-card="'+c+'" tabindex="0" role="button" aria-label="'+esc(k.name)+' 详情">'+
      '<div class="hd"><b>'+esc(k.name)+'</b><span class="cost" title="费用">'+ic('coin')+k.cost+'</span></div><div class="eff">'+esc(k.effect)+'</div>'+
      '<div class="need"><em>条件</em>'+esc(k.need)+'</div><div class="need"><em>时机</em>'+esc(k.when)+'</div>'+
      '<div class="acts">'+btn('play','打出','play',{tip:'打出 '+k.name,attrs:'data-card="'+c+'"',off:!ok,why:R.blockers(s,ME,{t:'card',card:c}),cls:'sm go'})+btn('coin','变卖','sell',{num:'+'+R.C.sell,tip:'变卖 '+k.name+' 换 ₡'+R.C.sell,attrs:'data-card="'+c+'"',off:!myTurn,cls:'sm'})+'</div>'+whyTags(lack(k.cost))+'</div>'}).join('');
  const turnbox='<div class="turnbox">'+'<span class="kv" title="本轮剩余行动"><em>行动</em><span class="pips">'+Array.from({length:Math.max(R.C.ap,p.ap)},(_,k)=>'<i class="'+(k<p.ap?'on':'')+'"></i>').join('')+'</span></span>'+btn('flag','结束回合','end',{tip:'本轮不再行动',cls:'turnbtn',off:!myTurn,why:R.blockers(s,ME,{t:'end'})})+'</div>';
  return '<section class="scene ops"><div class="rail" aria-label="出牌轨道" aria-live="polite">'+rail+'</div>'+tray+line+side+
    '<div class="handrow"><div class="hand" aria-label="手牌">'+(hand||'<span class="lbl">'+ic('cards')+'没有手牌</span>')+'</div>'+turnbox+'</div>'+(s.mini&&s.mini.type==='rent'?rentPanel():'')+'</section>';
}

function sDeploy(after){
  const key=s.round+':'+s.reveals.length;
  if(rv.key!==key)rv={key,n:0};
  const reveals=s.reveals.map((r,k)=>{
    const p=s.ps[r.seat],h='<h3>'+logo(p.f)+esc(en(r.seat))+'</h3>';
    if(k>rv.n)return '<div class="rv hidden" style="--c:'+color(p.f)+'">'+die(0)+h+'<div class="delta"><small>待开奖</small></div></div>';
    const rolling=k===rv.n&&!after;
    return '<div class="rv" style="--c:'+color(p.f)+'">'+die(r.roll,rolling)+h+
      (rolling?'<div class="delta"><small>掷骰中…</small></div>':'<div class="delta">'+kv('bolt','能力','+'+r.gain,'cap')+kv('shield','对齐','+'+r.align,'sf')+'</div><div class="res"><em>新模型</em>'+capSafe(r)+'</div>')+'</div>';
  }).join('')||'<div class="rv hidden">'+ic('archive')+'<h3>本轮没有完工项目</h3></div>';
  const stamps=(s.launches||[]).map(l=>{const p=s.ps[l.seat];return '<div class="stamp '+(l.name?'':'shelved')+'" style="--c:'+color(p.f)+'">'+logo(p.f)+(l.name?'<span class="tag hi">'+ic('rocket')+'发布</span><b>'+esc(l.name)+'</b>'+capSafe(l):'<span class="tag">'+ic('archive')+'雪藏</span>')+'</div>'}).join('');
  let decide='';
  const allShown=rv.n>=s.reveals.length;
  if(!after&&s.phase==='deploy'&&allShown){
    if(s.turn===ME){
      const p=s.ps[ME];
      if(cand==null||!p.shelf.some(m=>m.id===cand))cand=p.shelf.reduce((b,m)=>!b||m.cap>b.cap?m:b,null).id;
      decide='<div class="decide">'+(p.model?'<div class="cand cur"><span class="tag">'+ic('rocket')+'在线</span><b>'+esc(p.model.name)+'</b><span class="kvs">'+capSafe(p.model)+'</span></div>':'')+
        p.shelf.map(m=>'<div class="cand" data-act="cand" data-id="'+m.id+'" aria-pressed="'+(cand===m.id)+'" role="button" tabindex="0"><label><span class="tag">'+ic('sign')+'起名</span><input data-name="'+m.id+'" value="'+esc(names[m.id]??m.name)+'" maxlength="18" aria-label="模型名称"></label><span class="kvs">'+capSafe(m)+kv('skull','灭世面',R.doomFaces(s,m.cap-m.safe),R.doomFaces(s,m.cap-m.safe)?'gapw':'','发布后能力−对齐 = '+(m.cap-m.safe))+'</span></div>').join('')+
        '<div class="decbtn">'+btn('rocket','发布','publish',{tip:'发布选中的模型',cls:'go'})+btn('archive','雪藏','shelve',{tip:'这轮不发布，全部留在候选架'})+'</div></div>';
    }else if(s.turn>=0)decide='<span class="wait">'+logo(s.ps[s.turn].f)+esc(en(s.turn))+' 决定发布中…</span>';
  }
  const before=after?s.shareBefore:s.ps.map(p=>p.share),to=after?s.shareMid:null;
  const seg=(v,t,f,i)=>'<div style="--c:'+color(f)+';flex-grow:'+v+'"'+(to?' data-to="'+t+'"':'')+' title="'+esc(en(i))+' '+(to?t:v)+'%">'+logo(f)+(to?t:v)+'%</div>';
  const sum=a=>a.reduce((x,y)=>x+y,0);
  const bar='<div class="sharebar" aria-label="消费者市占">'+s.ps.map((p,i)=>seg(before[i],to?to[i]:0,p.f,i)).join('')+'<div class="rest" style="flex-grow:'+(100-sum(before))+'"'+(to?' data-to="'+(100-sum(to))+'"':'')+'>未占</div></div>';
  const capped=after?s.ps.map((p,i)=>s.shareRaw[i]>p.share?'<span class="tag warn">'+logo(p.f)+'推理封顶 −'+(s.shareRaw[i]-p.share)+'%</span>':'').join(''):'';
  return '<section class="scene deploy"><h2 class="title">'+ic('rocket')+(after?'市占重分配':'发布会')+'</h2><div class="reveals">'+reveals+'</div>'+
    '<div class="bottom">'+(stamps?'<div class="stamps">'+stamps+'</div>':'')+decide+(capped?'<div class="stamps">'+capped+'</div>':'')+'<div class="row"><span class="lbl">'+ic('share')+'市占</span>'+bar+(after?btn('ledger','结算','share-ok',{tip:'查看本轮结算',cls:'go'}):'')+'</div></div></section>';
}

function sSettle(){
  const r=s.report;
  const rows=r.rows.slice().sort((a,b)=>r.rankAfter[a.seat]-r.rankAfter[b.seat]).map((x,k)=>{
    const p=s.ps[x.seat],d=r.rankBefore[x.seat]-r.rankAfter[x.seat];
    const ct=x.contract?(x.contract.ok?'<span class="up">'+ic('check')+'兑现</span><small>₡'+x.contract.pay+' AGI+'+x.contract.agi+'</small>':'<span class="bad">'+ic('x')+'作废</span>'):'<small>—</small>';
    return '<div class="brow" style="--c:'+color(p.f)+';animation-delay:'+k*.12+'s"><span class="rk">'+r.rankAfter[x.seat]+(d>0?ic('up','up'):d<0?ic('down','dn'):'')+'</span>'+
      '<span class="nm">'+logo(p.f)+esc(en(x.seat))+'</span>'+
      '<span class="cell">'+x.raw+'%</span>'+
      '<span class="cell">'+x.capacity*R.C.serve+'%<small>推理 '+x.capacity+'</small></span>'+
      '<span class="cell '+(x.capped?'bad':'')+'">'+x.served+'%'+(x.capped?'<span class="tag warn">封顶 −'+x.capped+'</span>':'')+'</span>'+
      '<span class="cell">+'+x.income+'</span>'+
      '<span class="cell">'+ct+'</span>'+
      '<span class="agi">'+p.agi+'<small class="up">+'+x.agi+'</small></span></div>';
  }).join('');
  const hd='<div class="brow hd"><span>名次</span><span>公司</span><span title="排名与营销算出的市占">'+ic('share')+'市占</span><span title="推理容量 × 5">'+ic('chip')+'推理上限</span><span title="实际服务的市占">'+ic('check')+'实际服务</span><span>'+ic('coin')+'收入</span><span>'+ic('sign')+'合同</span><span class="agi">AGI</span></div>';
  const fr=r.frontier;
  const legend='<div class="legend"><span><i class="d"></i>灭世 '+fr.faces+'</span><span><i class="c"></i>危机 '+(fr.seat>=0?3:0)+'</span><span><i class="s"></i>外溢 2</span></div>';
  const card='<div class="evcard '+r.event+'"><span class="kind">'+ic('skull')+'前沿事件卡</span><h2>'+R.EVENTS[r.event]+'</h2><p class="flavor">'+esc(r.text)+'</p><p class="eff">'+
    ({doom:'全员失败。',crisis:(fr.seat>=0?esc(en(fr.seat)):'前沿公司')+' 资金 −3、市占 −5。',spill:'全员资金 +2。',calm:'无事发生。'})[r.event]+'</p></div>';
  return '<section class="scene settle"><h2 class="title">'+ic('ledger')+'第 '+r.round+' 轮结算</h2><div class="board">'+hd+rows+
    '<p class="lbl">'+ic('chip')+'市占最多 = 推理容量 × '+R.C.serve+'；超出的部分流失，收入 = '+R.C.income+' + ⌊实际服务 ÷ 5⌋'+(s.ev&&s.ev.id==='winter'?' − 2（融资寒冬）':'')+'</p></div>'+
    '<div class="panel d20 '+r.event+'"><h3>'+ic('skull')+'<span>前沿事件 D20</span></h3><div class="poly rolling" role="img" aria-label="D20 = '+r.d20+'"><span>'+r.d20+'</span></div>'+faces(fr,r.d20)+legend+
    (fr.seat>=0?'<div class="fr"><em>前沿模型</em>'+logo(s.ps[fr.seat].f)+kv('skull','差距',fr.gap,'','能力−对齐')+'</div>':'<div class="fr"><em>还没有已部署模型</em></div>')+card+
    btn('play',s.end?'终局':'下一轮','next',{cls:'go'})+'</div></section>';
}

function sEnd(){
  const e=s.end,rk=R.ranks(s);
  const standings=s.ps.map((p,i)=>i).sort((a,b)=>rk[a]-rk[b]).map(i=>'<div class="stamp" style="--c:'+color(s.ps[i].f)+'"><b>'+rk[i]+'</b>'+logo(s.ps[i].f)+'<b>'+esc(en(i))+'</b>'+kv('crown','AGI',s.ps[i].agi)+'</div>').join('');
  const hero=e.type==='doom'?'<div class="hero">'+ic('skull')+'<span class="big">灭世</span><span>第 '+e.round+' 轮 · 前沿模型失控，全员失败</span></div>':
    '<div class="hero">'+ic('crown','crown')+logo(s.ps[e.winner].f)+'<span class="big">'+esc(en(e.winner))+'</span><span>'+(e.type==='win'?'率先达到 '+R.C.goal+' AGI':'第 '+R.C.maxRound+' 轮时 AGI 最高')+' · AGI '+s.ps[e.winner].agi+' · 第 '+e.round+' 轮</span></div>';
  return '<section class="scene end '+(e.type==='doom'?'doomed':'')+'">'+hero+'<div class="standings">'+standings+'</div><div class="row">'+btn('play','回看','replay',{tip:'回看这一局',cls:'go'})+btn('refresh','再来一局','again')+'</div></section>';
}

// ---------- 终局回看：AGI 曲线逐轮推进，关键时刻卡片跟着出现 ----------
function moments(){
  const list=s.moments.filter(m=>m.type!=='event').map(m=>({...m}));
  const b=s.best;
  if(b.jump)list.push({round:b.jump.round,type:'jump',seat:b.jump.seat,text:en(b.jump.seat)+' 最大一次跃升：能力 +'+b.jump.gain+' → '+b.jump.cap});
  if(b.lot)list.push({round:b.lot.round,type:'lot',seat:b.lot.seat,text:'最贵拍品：'+en(b.lot.seat)+' 以 '+b.lot.price+' 拍下 '+b.lot.name});
  return list.sort((a,b)=>a.round-b.round);
}
const MICON={first:'rocket',contract:'sign',crisis:'skull',spill:'share',doom:'skull',win:'crown',jump:'bolt',lot:'gavel'};
function sReplay(){
  const H=s.hist,N=H.length,k=Math.min(replay.step,N),top=Math.max(R.C.goal,...H.map(h=>Math.max(...h.agi)));
  const W=600,Ht=260,X=i=>40+i*(W-60)/Math.max(1,N),Y=v=>Ht-24-v*(Ht-44)/top;
  // 曲线末端标签按高度排开，靠得太近时往下错开，免得叠字。
  const ly=s.ps.map((_,i)=>({i,y:Y(k?H[k-1].agi[i]:0)})).sort((a,b)=>a.y-b.y);
  ly.forEach((o,j)=>{if(j&&o.y<ly[j-1].y+13)o.y=ly[j-1].y+13});
  const labY=i=>ly.find(o=>o.i===i).y;
  const lines=s.ps.map((p,i)=>{
    const pts=[[X(0),Y(0)]].concat(H.slice(0,k).map((h,r)=>[X(r+1),Y(h.agi[i])]));
    const last=pts[pts.length-1];
    return '<polyline points="'+pts.map(q=>q.join(',')).join(' ')+'" fill="none" stroke="'+color(p.f)+'" stroke-width="3" stroke-linejoin="round"/>'+
      '<circle cx="'+last[0]+'" cy="'+last[1]+'" r="5" fill="'+color(p.f)+'"/><text x="'+(last[0]+8)+'" y="'+(labY(i)+4)+'" fill="'+color(p.f)+'">'+esc(en(i))+' '+(k?H[k-1].agi[i]:0)+'</text>';
  }).join('');
  const axis='<line x1="40" y1="'+Y(R.C.goal)+'" x2="'+(W-20)+'" y2="'+Y(R.C.goal)+'" class="goal"/><text x="44" y="'+(Y(R.C.goal)-5)+'" class="ax">AGI '+R.C.goal+'</text>'+
    H.map((_,r)=>'<text x="'+X(r+1)+'" y="'+(Ht-6)+'" class="ax" text-anchor="middle">R'+(r+1)+'</text>').join('')+'<line x1="40" y1="'+(Ht-24)+'" x2="'+(W-20)+'" y2="'+(Ht-24)+'" class="base"/>';
  const ms=moments().filter(m=>m.round<=k);
  const cards=ms.slice(-5).map((m,j,a)=>'<div class="mcard '+(j===a.length-1?'now':'')+'" style="--c:'+(m.seat>=0?color(s.ps[m.seat].f):'var(--doom)')+'"><span class="tag">'+ic(MICON[m.type]||'flag')+'R'+m.round+'</span>'+(m.seat>=0?logo(s.ps[m.seat].f):'')+'<span>'+esc(m.text)+'</span></div>').join('');
  return '<section class="scene replay"><h2 class="title">'+ic('play')+'回看 · 第 '+k+'/'+N+' 轮</h2><div class="panel chart"><svg viewBox="0 0 '+W+' '+Ht+'" role="img" aria-label="各家 AGI 逐轮曲线">'+axis+lines+'</svg></div>'+
    '<div class="moments">'+head('flag','关键时刻')+(cards||'<p class="lbl">还没有关键时刻</p>')+'</div>'+
    '<div class="row">'+btn('ff','跳过','rskip',{tip:'直接看完整曲线',off:k>=N})+btn('refresh','重播','rplay')+btn('x','返回','rback',{tip:'回到终局'})+'</div></section>';
}

// ---------- 推进 ----------
let lastCash=null;
function render(){syncCounter();band();stage();bump();schedule();save()}
function bump(){
  const c=s&&view==='game'?s.ps[ME].cash:null;
  if(c!=null&&lastCash!=null&&c!==lastCash)document.querySelectorAll('.cashbig').forEach(e=>{
    e.classList.add(c>lastCash?'gain':'spend');const d=document.createElement('i');d.className='delta';d.textContent=(c>lastCash?'+':'−')+Math.abs(c-lastCash);e.appendChild(d)});
  lastCash=c;
}
function save(){try{if(s&&s.phase!=='end')localStorage.setItem(SAVE,JSON.stringify(s));else localStorage.removeItem(SAVE)}catch{}}
// 成交动画：拍品从台中央飞向赢家席位，并亮出成交价。
function fly(html,from,to,price){
  if(still||!from||!to)return;
  const el=document.createElement('div');el.className='flying';el.innerHTML=html+'<b>'+price+'</b>';
  Object.assign(el.style,{left:from.left+'px',top:from.top+'px',width:Math.min(from.width,160)+'px'});
  document.body.appendChild(el);
  const dx=to.left+to.width/2-(from.left+Math.min(from.width,160)/2),dy=to.top+to.height/2-(from.top+60);
  el.animate([{transform:'none',opacity:1},{transform:'translate('+dx*.6+'px,'+(dy*.6-40)+'px) scale(.7)',opacity:1,offset:.6},{transform:'translate('+dx+'px,'+dy+'px) scale(.35)',opacity:0}],{duration:1100,easing:'cubic-bezier(.3,.1,.2,1)'}).onfinish=()=>el.remove();
}
function act(a){
  const inAuction=s.phase==='auction'||s.mini&&s.mini.type==='resale';
  const vis=inAuction&&$('.lotcard .vis'),from=vis&&vis.getBoundingClientRect(),seats={};
  if(inAuction)document.querySelectorAll('.seat[data-seat]').forEach(e=>seats[e.dataset.seat]=e.getBoundingClientRect());
  const lotIdx=s.lotIdx,lot=s.lots[lotIdx],mini=s.mini;
  try{R.apply(s,a)}catch(e){console.error(e);return}
  if(a.t==='train')sel={team:[],compute:[],data:[]};
  const html=vis&&vis.innerHTML;
  render();
  if(inAuction&&lot&&!mini&&lot.result&&lot.result.seat>=0&&s.lotIdx!==lotIdx)fly(html,from,seats[lot.result.seat],lot.result.price);
  if(mini&&!s.mini&&s.lastMini.high>=0&&s.lastMini.detail.includes('卖给'))fly(html,from,seats[s.lastMini.high],s.lastMini.bid);
}
// 电脑节奏：拍卖逐次叫价；操作阶段先亮牌再结算；谈判和转售逐步应答；部署阶段逐个开奖。全桌提示弹出时暂停。
function schedule(){
  clearTimeout(timer);
  if(view!=='game'||!s||blocked())return;
  if(s.phase==='deploy'&&rv.n<s.reveals.length){timer=setTimeout(()=>{rv.n++;render()},D(1100));return}
  const bot=s.turn>=0&&s.ps[s.turn]&&s.ps[s.turn].bot;
  if(!bot)return;
  if(s.phase==='auction'||s.mini)timer=setTimeout(()=>act(R.bot(s)),D(s.mini?900:750));
  else if(s.phase==='ops'){
    if(!pending)timer=setTimeout(()=>{pending=Object.assign(R.bot(s),{seat:s.turn});render()},D(300));
    else timer=setTimeout(()=>{const a=pending;pending=null;act(a)},D(1000));
  }else if(s.phase==='deploy')timer=setTimeout(()=>act(R.bot(s)),D(900));
}
function reset(){sel={team:[],compute:[],data:[]};pending=null;shareSeen=-1;names={};cand=null;rv={key:'',n:0};evSeen=0;warnSeen=0;shortOK=false;replay=null}
function start(){
  const seed=+new URLSearchParams(location.search).get('seed')||(Date.now()%1e9);
  let x=seed;const firms=[pick.firm];
  while(firms.length<pick.opp+1){x=(Math.imul(x,1103515245)+12345)>>>0;const f=x%12;if(!firms.includes(f))firms.push(f)}
  s=R.create(firms,seed,{humans:[ME]});
  view='game';reset();render();
}
function toggle(k,id){
  const flip=(a,v)=>a.includes(v)?a.filter(x=>x!==v):a.concat(v);
  if(k==='t'){if(sel.team.includes(id)||sel.team.length<4)sel.team=flip(sel.team,id)}
  else if(k==='c'){if(sel.compute.includes(id)||sel.compute.length<R.C.slot)sel.compute=flip(sel.compute,id)}
  else if(sel.data.includes(id)||sel.data.length<R.C.slot)sel.data=flip(sel.data,id);
  render();
}
const inLine=(k,id)=>(k==='t'?sel.team:k==='c'?sel.compute:sel.data).includes(id);
// 置灰按钮的原因：贴在按钮上方的短提示。
function toast(el,msg){
  document.querySelectorAll('.toast').forEach(e=>e.remove());
  const r=el.getBoundingClientRect(),d=document.createElement('div');
  d.className='toast';d.setAttribute('role','status');d.textContent=msg;document.body.appendChild(d);
  d.style.left=Math.max(8,Math.min(innerWidth-d.offsetWidth-8,r.left+r.width/2-d.offsetWidth/2))+'px';d.style.top=Math.max(8,r.top-d.offsetHeight-6)+'px';
  setTimeout(()=>d.remove(),2200);
}
function stackDialog(k){
  const p=s.ps[ME],list=k==='c'?sel.compute.map(id=>p.compute.find(c=>c.id===id)).sort((a,b)=>b.v-a.v):sel.data.map(id=>p.data.find(d=>d.id===id)).sort((a,b)=>b.q-a.q);
  if(!list.length){$('#dlg').close();return}
  dialog(k==='c'?'训练算力':'数据','<span class="price">'+(k==='c'?list.reduce((n,c)=>n+c.v,0)+' 点':list.reduce((n,d)=>n+d.q,0)+'★')+' · '+list.length+'/'+R.C.slot+'</span>',
    '<div class="picks">'+list.map(x=>'<div class="pk">'+(k==='c'?poker(x):stars(x.q))+btn('x','移出','tokset',{cls:'sm',attrs:'data-k="'+k+'" data-id="'+x.id+'"'})+'</div>').join('')+'</div>','');
  $('#dlg').dataset.stack=k;
}
function dialog(title,side,body,acts){
  delete $('#dlg').dataset.stack;
  $('#dlg').innerHTML='<div class="dc"><div class="hd"><h2>'+title+'</h2>'+side+'</div>'+body+'<div class="row">'+btn('x','关闭','close',{cls:'sm'})+acts+'</div></div>';
  if(!$('#dlg').open)$('#dlg').show();
}
// 触屏没有悬停：点一下资源小牌先看完整说明，再决定放入或移出装配线。
function tokInfo(k,id){
  const busy=k==='t'?!R.freeTalents(s.ps[ME]).includes(id):k==='c'?!R.freeCompute(s.ps[ME]).some(c=>c.id===id):false;
  const [title,vis]=k==='t'?[R.talent(id).name,face(id)+stats(R.talent(id),true)]:k==='c'?['算力',poker(s.ps[ME].compute.find(c=>c.id===id))]:['数据',stars(s.ps[ME].data.find(d=>d.id===id).q)];
  dialog(esc(title),'','<div class="tokinfo">'+vis+'</div><p>'+esc(tokTip(k,id))+(busy?'（训练中）':'')+'</p>',
    busy?'':btn(inLine(k,id)?'x':'plus',inLine(k,id)?'移出':'放入','tokset',{cls:'sm go',attrs:'data-k="'+k+'" data-id="'+id+'"'}));
}
function kinfo(i){
  const p=s.ps[ME],k=i<0?p.contract:s.offers[i];if(!k)return;
  const ok=i>=0&&s.turn===ME&&!pending&&!p.contract;
  dialog(esc(k.name),ic('sign'),'<p class="kvs">'+kv('bolt','能力','≥'+k.cap,'cap')+kv('shield','对齐','≥'+k.safe,'sf')+kv('clock',i<0?'截止':'期限',i<0?'R'+k.due:k.term+' 轮')+kv('coin','回款',k.pay)+kv('crown','AGI','+'+k.agi)+'</p>'+
    '<p>先到先得，签走就没了。签约占 1 次行动，同时只能持有一份。截止轮结算时，已部署模型能力与对齐同时达标即兑现回款与 AGI；过期作废。</p>',
    i>=0?btn('sign','签约','contract',{cls:'sm go',attrs:'data-i="'+i+'"',off:!ok}):'');
}
function info(card){
  const k=R.CARDS[card],mine=s.turn===ME&&!pending&&!s.mini;
  dialog(esc(k.name),'<span class="price">'+ic('coin')+'费用 '+k.cost+'</span>',
    '<p><b>'+esc(k.effect)+'</b></p><p>'+kv('check','条件',esc(k.need))+'</p><p>'+kv('clock','时机',esc(k.when))+'</p>',
    btn('coin','变卖','sell',{num:'+'+R.C.sell,cls:'sm',attrs:'data-card="'+card+'"',off:!mine})+btn('play','打出','play',{cls:'sm go',attrs:'data-card="'+card+'"',off:!(mine&&R.canPlay(s,ME,card))}));
}
// 需要选目标的牌：算力拍卖选自己的牌，租用选对手的牌并出价，投毒选对手。
function pickDialog(){
  const c=picker.card,p=s.ps[ME];let body='',acts='';
  if(c==='resale'){
    body='<p>选一张闲置算力牌拍给对手，起拍价 = 牌面数字。</p><div class="picks">'+R.freeCompute(p).filter(x=>x.from==null).map(x=>'<button class="pk" data-act="pk" data-cid="'+x.id+'" aria-pressed="'+(picker.cid===x.id)+'">'+poker(x)+'<span>起拍 '+x.v+'</span></button>').join('')+'</div>';
    acts=btn('gavel','开拍','pkgo',{cls:'sm go',off:picker.cid==null});
  }else if(c==='rent'){
    body='<p>选一张对手的闲置算力牌并出价。对方可以接受、还价或拒绝，双方合计最多报价 3 次；租到本轮结算后归还。</p><div class="picks">'+
      s.ps.map((q,i)=>i===ME?'':R.rentable(q).map(x=>'<button class="pk" data-act="pk" data-cid="'+x.id+'" data-t="'+i+'" aria-pressed="'+(picker.cid===x.id)+'">'+logo(q.f)+poker(x)+'<span>'+esc(en(i))+'</span></button>').join('')).join('')+'</div>'+
      '<p class="stepper"><em>出价</em>'+btn('down','少','pdown',{cls:'sm'})+'<b>'+picker.amt+'</b>'+btn('up','多','pup',{cls:'sm',off:picker.amt>=p.cash})+'</p>';
    acts=btn('sign','出价','pkgo',{cls:'sm go',off:picker.cid==null});
  }else{
    body='<p>选一家对手：其星级最高的一份数据 −1★，1★ 的直接作废。所有人都会看到是你干的。</p><div class="picks">'+
      s.ps.map((q,i)=>i===ME||!q.data.length?'':'<button class="pk" data-act="pk" data-t="'+i+'" aria-pressed="'+(picker.target===i)+'">'+logo(q.f)+'<span>'+esc(en(i))+'</span><b class="star">'+Math.max(...q.data.map(d=>d.q))+'★</b></button>').join('')+'</div>';
    acts=btn('skull','投毒','pkgo',{cls:'sm go',off:picker.target==null});
  }
  dialog(esc(R.CARDS[c].name),'<span class="price">'+ic('coin')+'费用 '+R.CARDS[c].cost+'</span>',body,acts);
}
function launch(){
  const x=R.plan(s,ME,sel.team,sel.compute,sel.data);
  if(x.short&&!shortOK){
    dialog('推理不足',ic('skull'),'<p>开训后推理容量 '+R.capacity(s.ps[ME])+' → <b>'+x.capAfter+'</b>，最多服务 <b>'+x.serveAfter+'%</b> 市占，你现在有 <b>'+s.ps[ME].share+'%</b>。</p><p>部署后超出的市占会流失，收入也跟着少。少放几张算力进训练，就能留给推理。</p>',
      btn('play','仍然开训','shortgo',{cls:'sm go'}));
    return;
  }
  act({t:'train',team:sel.team,compute:sel.compute,data:sel.data});
}

document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el||el.disabled)return;
  if(el.getAttribute('aria-disabled')==='true'&&el.classList.contains('ib')){if(el.dataset.why)toast(el,el.dataset.why);return}
  if(e.target.closest('input'))return;
  const A=el.dataset.act,dlg=$('#dlg');
  if(dlg.open&&!['info','kinfo','tok','pk','pup','pdown','tokset'].includes(A))dlg.close();
  switch(A){
    case 'firm':pick.firm=+el.dataset.f;render();break;
    case 'opp':pick.opp=+el.dataset.n;render();break;
    case 'start':start();break;
    case 'bid':act({t:'bid',amt:+el.dataset.amt});break;
    case 'pass':act({t:'pass'});break;
    case 'tok':{const k=el.dataset.k,id=+el.dataset.id;if(touch)tokInfo(k,id);else if(el.getAttribute('aria-disabled')!=='true')toggle(k,id);break}
    case 'tokset':toggle(el.dataset.k,+el.dataset.id);if(dlg.open&&dlg.dataset.stack)stackDialog(dlg.dataset.stack);else dlg.close();break;
    case 'stack':stackDialog(el.dataset.k);break;
    case 'clear':sel={team:[],compute:[],data:[]};render();break;
    case 'launch':launch();break;
    case 'shortgo':shortOK=true;launch();break;
    case 'play':{const c=el.dataset.card;if(R.CARDS[c].pick){picker={card:c,cid:null,target:null,amt:2};pickDialog()}else act({t:'card',card:c});break}
    case 'pk':if(el.dataset.cid)picker.cid=+el.dataset.cid;if(el.dataset.t)picker.target=+el.dataset.t;pickDialog();break;
    case 'pup':picker.amt++;pickDialog();break;
    case 'pdown':picker.amt=Math.max(0,picker.amt-1);pickDialog();break;
    case 'pkgo':act(picker.card==='resale'?{t:'card',card:'resale',cid:picker.cid}:picker.card==='rent'?{t:'card',card:'rent',target:picker.target,cid:picker.cid,amt:picker.amt}:{t:'card',card:'poison',target:picker.target});picker=null;break;
    case 'raccept':act({t:'accept'});break;
    case 'rreject':act({t:'reject'});break;
    case 'rcounter':act({t:'counter',amt:counter});break;
    case 'cup':counter++;render();break;
    case 'cdown':counter=Math.max(0,counter-1);render();break;
    case 'sell':act({t:'sell',card:el.dataset.card});break;
    case 'info':info(el.dataset.card);break;
    case 'kinfo':kinfo(+el.dataset.i);break;
    case 'contract':act({t:'contract',i:+el.dataset.i});break;
    case 'end':act({t:'end'});break;
    case 'cand':cand=+el.dataset.id;render();break;
    case 'publish':act({t:'deploy',pick:cand,names});break;
    case 'shelve':act({t:'deploy',pick:null,names});break;
    case 'share-ok':shareSeen=s.round;render();break;
    case 'next':act({t:'next'});break;
    case 'again':view='setup';s=null;render();break;
    case 'speed':speed=speed===1?.35:1;render();break;
    case 'evok':evSeen=s.round;render();break;
    case 'warnok':warnSeen++;render();break;
    case 'evinfo':dialog(esc(s.ev.name),ic('flag'),'<p class="flavor">'+esc(s.ev.text)+'</p><p>'+kv('check','效果',esc(s.ev.effect))+'</p>','');break;
    case 'replay':view='replay';replay={step:0};render();stepReplay();break;
    case 'rplay':replay={step:0};render();stepReplay();break;
    case 'rskip':replay.step=s.hist.length;render();break;
    case 'rback':view='game';replay=null;render();break;
  }
});
function stepReplay(){
  clearTimeout(timer);
  if(view!=='replay'||replay.step>=s.hist.length)return;
  timer=setTimeout(()=>{if(view!=='replay')return;replay.step++;stage();stepReplay()},window.__fast?60:still?200:900);
}
// 租用谈判轮到真人时，还价默认从当前报价起调。
let cKey='';
const syncCounter=()=>{const m=s&&s.mini;if(m&&m.type==='rent'&&cKey!==s.round+':'+m.history.length){cKey=s.round+':'+m.history.length;counter=m.amt}};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#dlg').open)$('#dlg').close();
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role=button][data-act]')){e.preventDefault();e.target.click()}});
document.addEventListener('input',e=>{if(e.target.dataset.name)names[e.target.dataset.name]=e.target.value});
// 桌面端可把资源拖进装配线。
document.addEventListener('dragstart',e=>{const t=e.target.closest('.tok');if(t)e.dataTransfer.setData('text/plain',t.dataset.k+':'+t.dataset.id)});
document.addEventListener('dragover',e=>{const l=e.target.closest('#line');if(l){e.preventDefault();l.classList.add('drop')}});
document.addEventListener('dragleave',e=>{const l=e.target.closest('#line');if(l)l.classList.remove('drop')});
document.addEventListener('drop',e=>{const l=e.target.closest('#line');if(!l)return;e.preventDefault();const [k,id]=e.dataTransfer.getData('text/plain').split(':');
  if(!inLine(k,+id))toggle(k,+id);else render()});

// ---------- 背景：双色烟雾着色器（domain-warped fbm），指针推开烟雾并留下短暂拖尾 ----------
// 开始页全强度，对局中同一着色器低强度做桌面背景；无 WebGL 或减少动态时用 CSS 静态双色渐变。
function smoke(){
  const cv=$('#bg');if(still||!cv)return;
  const gl=cv.getContext('webgl',{antialias:false,depth:false});if(!gl)return;
  const fs='precision mediump float;uniform vec2 r;uniform float t,k;uniform vec3 P[8];'+
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}'+
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}'+
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}'+
    'void main(){vec2 uv=gl_FragCoord.xy/r.y,d=vec2(0.);'+
    'for(int i=0;i<8;i++){vec2 q=uv-P[i].xy;float l=length(q);d+=P[i].z*(q/(l+.03)+vec2(-q.y,q.x)*2.)*exp(-l*l*30.)*.16;}'+
    'vec2 p=uv*2.4-d*2.5;float T=t*.04;'+
    'vec2 q=vec2(fbm(p+T),fbm(p+vec2(5.2,1.3)-T));'+
    'vec2 w=vec2(fbm(p+3.*q+vec2(1.7,9.2)+T*1.6),fbm(p+3.*q+vec2(8.3,2.8)-T));'+
    'float f=fbm(p+3.*w);'+
    'vec3 a=vec3(.918,.894,.886),b=vec3(.90,.47,.33);'+
    'vec3 c=mix(a,b,smoothstep(.38,.9,f)*.8+length(d)*.25);'+
    'gl_FragColor=vec4(mix(a,c,k),1.);}';
  const sh=(type,src)=>{const o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);return o};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const U=n=>gl.getUniformLocation(pr,n),uP=U('P'),uR=U('r'),uT=U('t'),uK=U('k');
  // 指针拖尾：最近 8 个采样点，按年龄衰减。
  const trail=[];let lastAt=0;
  addEventListener('pointermove',e=>{const now=performance.now();if(now-lastAt<35)return;lastAt=now;trail.push({x:e.clientX,y:e.clientY,at:now});if(trail.length>8)trail.shift()},{passive:true});
  document.body.classList.add('gl');
  // 手机降分辨率渲染；烟雾本身是模糊的，拉伸看不出来。
  const scale=touch?.3:.5;let k=1,raf=0;
  function frame(now){
    raf=requestAnimationFrame(frame);
    const W=Math.max(1,innerWidth*scale|0),H=Math.max(1,innerHeight*scale|0);
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;gl.viewport(0,0,W,H)}
    k+=((view==='setup'?1:.32)-k)*.05;
    const pts=new Float32Array(24);
    trail.forEach((p,i)=>{const life=Math.max(0,1-(now-p.at)/900);pts.set([p.x/innerHeight,(innerHeight-p.y)/innerHeight,life],i*3)});
    gl.uniform3fv(uP,pts);gl.uniform2f(uR,W,H);gl.uniform1f(uT,now/1000);gl.uniform1f(uK,k);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  // 页面不可见时暂停。
  document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(raf);if(!document.hidden)raf=requestAnimationFrame(frame)});
  raf=requestAnimationFrame(frame);
}

// 浏览器允许本地存储时自动续局。
try{const saved=JSON.parse(localStorage.getItem(SAVE));if(saved&&saved.ps&&saved.phase!=='end'){s=saved;view='game';evSeen=s.round;warnSeen=s.warned.length;if(s.phase==='settle')shareSeen=s.round}}catch{}
window.__state=()=>s;
smoke();
render();
})();

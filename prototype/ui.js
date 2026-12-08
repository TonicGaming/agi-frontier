// 阶段舞台界面：每个阶段整屏换一个场景，顶部记分带常驻。人类玩家固定坐 0 号位。
(function(){
'use strict';
const R=window.Rules,ME=0,SAVE='frontier-stage-v1';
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
  talent:'放入开训团队：工程缩短工期，研究提高能力增幅，安全提高对齐。每人开训费 ₡'+R.C.trainFee+'，完工后归队。',
  compute:v=>'投入训练：工期 = ⌈'+R.C.work+' ÷（算力 + 工程）⌉，能力骰 +⌊算力 ÷ 2⌋，投入多少都行。留在机房：结算时服务 '+v*R.C.serve+' 点市占，决定经营收入。',
  data:q=>'开训必需一份，训练时消耗：能力骰 +'+2*q+'，对齐 +⌊（安全 + '+q+'）÷ 2⌋。'
};
const PHASE=[['gavel','拍卖'],['ops','操作'],['rocket','部署'],['ledger','结算']];
const COMBOS=[['ER','工程+研究','能力 +1'],['RS','研究+安全','对齐 +2'],['ES','工程+安全','工期 −1']];
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const ic=(n,cls='')=>'<svg class="i '+cls+'" aria-hidden="true"><use href="#i-'+n+'"/></svg>';
// 按钮：图标 + 短标签；o.tip 是完整说明（悬停与读屏），o.num 是醒目的数字。
const btn=(icon,text,act,o={})=>'<button class="ib '+(o.cls||'')+'" data-act="'+act+'" title="'+esc(o.tip||text)+'" aria-label="'+esc(o.tip||text)+'" '+(o.attrs||'')+(o.off?' disabled':'')+'>'+ic(icon)+'<span>'+text+'</span>'+(o.num!=null?'<b>'+o.num+'</b>':'')+'</button>';
// 标签读数：图标 + 短名 + 数值。
const kv=(icon,name,val,cls='',tip=name)=>'<span class="kv '+cls+'" title="'+esc(tip)+'">'+ic(icon)+'<em>'+name+'</em><b>'+val+'</b></span>';
const head=(icon,name,extra='')=>'<h3>'+ic(icon)+'<span>'+name+'</span>'+extra+'</h3>';
const color=f=>BRANDS[f][0];
const logo=f=>'<svg class="logo" viewBox="0 0 24 24" aria-hidden="true" style="--c:'+color(f)+'"><path fill-rule="evenodd" d="'+BRANDS[f][1]+'"/></svg>';
const en=i=>R.FIRMS[s.ps[i].f].en;
const touch=matchMedia('(hover: none)').matches;

let s=null,view='setup',pick={firm:1,opp:3},sel={team:[],compute:[],data:null},pending=null,timer=null,speed=1;
let rv={key:'',n:0},shareSeen=-1,names={},cand=null;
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
const talentTip=id=>{const t=R.talent(id);return t.name+' · '+t.role+' · 工程 '+t.eng+' / 研究 '+t.res+' / 安全 '+t.safe}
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

// ---------- 记分带 ----------
function band(){
  if(view!=='game'){$('#band').innerHTML='';return}
  const rk=R.ranks(s),fr=R.frontier(s),n=s.ps.length;
  const phase=s.phase==='end'?3:s.phase==='settle'&&shareSeen!==s.round?2:R.PHASES.indexOf(s.phase);
  const acting=['auction','ops','deploy'].includes(s.phase)?s.turn:-1;
  const steps='<ol class="steps" aria-label="本轮阶段">'+PHASE.map(([icon,name],k)=>'<li class="'+(k===phase?'on':k<phase?'done':'')+'"'+(k===phase?' aria-current="step"':'')+'>'+ic(icon)+'<span>'+name+'</span></li>').join('')+'</ol>';
  const racers=s.ps.map((p,i)=>{
    const lead=rk[i]===1&&p.agi>0;
    const jobs=p.jobs.length?'<span class="kv jobs" title="在训项目剩余工期">'+ic('clock')+'<em>在训</em>'+p.jobs.map(j=>'<span class="pips">'+Array.from({length:j.plan.rounds},(_,k)=>'<i class="'+(k<j.plan.rounds-j.left?'on':'')+'"></i>').join('')+'</span>').join('')+'</span>':'';
    return '<div class="racer '+(acting===i?'turn ':'')+(lead?'lead':'')+'" style="--c:'+color(p.f)+'" title="'+esc(R.FIRMS[p.f].cn)+' · AGI '+p.agi+' / '+R.C.goal+' · 第 '+rk[i]+' 名">'+
      '<span class="rank" aria-label="名次">'+rk[i]+'</span>'+logo(p.f)+
      '<span class="nm disp">'+esc(en(i))+(i===ME?'<small>你</small>':'')+'</span>'+
      '<b class="agi">'+(lead?ic('crown','crown'):'')+p.agi+'<small>AGI</small></b>'+
      '<div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="'+R.C.goal+'" aria-valuenow="'+p.agi+'" aria-label="AGI 进度"><i style="width:'+Math.min(100,p.agi)+'%"></i></div>'+
      '<div class="sub">'+kv('coin','资金',p.cash)+kv('share','市占',p.share+'%')+capSafe(p.model)+jobs+'</div></div>';
  }).join('');
  const doom='<div class="doom '+(fr.faces?'hot':'')+'" title="前沿模型 能力−对齐 = '+fr.gap+'；本轮结算 D20 ≤ '+fr.faces+' 即全员失败">'+
    '<span class="sk">'+ic('skull')+'</span><em>灭世风险</em><b>'+fr.faces+'<small>/20</small></b>'+faces(fr,s.phase==='settle'&&shareSeen===s.round&&s.report?s.report.d20:0)+'</div>';
  $('#band').innerHTML='<div class="clock"><div class="rnd"><b>第 '+s.round+' 轮</b>'+
    btn('ff','加速','speed',{tip:'加速电脑对手',attrs:'aria-pressed="'+(speed<1)+'"',cls:'sm'})+btn('home','新局','again',{tip:'放弃本局，回到选公司',cls:'sm'})+'</div>'+steps+'</div>'+
    '<div class="racers" style="--n:'+n+'">'+racers+'</div>'+doom;
}

// ---------- 场景 ----------
function stage(){
  let h;
  if(view==='setup')h=sSetup();
  else if(s.phase==='auction')h=sAuction();
  else if(s.phase==='ops')h=sOps();
  else if(s.phase==='deploy')h=sDeploy(false);
  else if(s.phase==='settle'&&shareSeen!==s.round)h=sDeploy(true);
  else if(s.phase==='settle')h=sSettle();
  else h=sEnd();
  const key=view+':'+(s?s.round+':'+s.phase+':'+(shareSeen===s.round):'');
  const st=$('#stage');
  const fresh=st.dataset.key!==key;
  st.dataset.key=key;
  st.innerHTML=h;
  // 同一场景内重绘不重播入场动画；市占条从旧值长到新值。
  if(!fresh)st.querySelectorAll('.scene,.rv,.stamp,.brow').forEach(e=>e.style.animation='none');
  st.querySelectorAll('[data-to]').forEach(e=>setTimeout(()=>{e.style.flexGrow=e.dataset.to},60));
}

function sSetup(){
  const firms=R.FIRMS.map((f,i)=>'<button class="firm" data-act="firm" data-f="'+i+'" aria-pressed="'+(pick.firm===i)+'" style="--c:'+color(i)+'">'+logo(i)+
    '<b>'+esc(f.en)+'</b><small>'+esc(f.cn)+'</small><p><em>优势</em>'+esc(f.perk)+'</p></button>').join('');
  const opp=[1,2,3].map(n=>'<button class="ib" data-act="opp" data-n="'+n+'" aria-pressed="'+(pick.opp===n)+'" title="'+n+' 个电脑对手">'+ic('bot')+'<b>'+n+'</b></button>').join('');
  return '<section class="scene setup"><div class="sethead"><h1 class="title">前沿竞局 <small>AGI FRONTIER</small></h1>'+
    '<div class="opp" role="group" aria-label="电脑对手数"><span class="lbl">'+ic('bot')+'对手</span>'+opp+'</div>'+btn('play','开局','start',{cls:'go'})+'</div>'+
    '<h2 class="pickhint">'+ic('flag')+'选择你的公司</h2><div class="firms">'+firms+'</div></section>';
}

function lotVisual(lot){return lot.kind==='talent'?face(lot.id):lot.kind==='compute'?poker(lot.card):stars(lot.q)}
const KIND={talent:['user','人才'],compute:['chip','算力'],data:['db','数据']};
function sAuction(){
  const lot=s.lots[s.lotIdx],a=s.auction,n=s.ps.length,me=s.ps[ME];
  const pos=n===2?['l mid','r mid']:n===3?['l r1','l r0','r mid']:['l r1','l r0','r r0','r r1'];
  const seats=s.ps.map((p,i)=>{
    const out=a.out.includes(i),turn=s.turn===i,high=a.high===i;
    const tag=high?'<span class="tag hi">'+ic('gavel')+'最高价</span>':out?'<span class="tag out">'+ic('x')+'已退出</span>':turn?'<span class="tag now">'+ic('hand')+'出价中</span>':'<span class="tag">'+ic('clock')+'等待</span>';
    return '<div class="seat '+pos[i]+(out?' out':'')+(turn?' turn':'')+(i===ME?' me':'')+'" style="--c:'+color(p.f)+';--dur:'+D(750)+'ms">'+
      '<div class="ring">'+logo(p.f)+'</div><div class="who"><b class="disp">'+esc(en(i))+(i===ME?'<small>你</small>':'')+'</b>'+kv('coin','资金',p.cash)+tag+'</div>'+
      (high?'<span class="chip" title="最高价">'+a.bid+'</span>':'')+'</div>';
  }).join('');
  let title,sub='',use;
  if(lot.kind==='talent'){const t=R.talent(lot.id);title=t.name;sub='<div class="role">'+esc(t.role)+'</div>'+stats(t,true);use=USE.talent}
  else if(lot.kind==='compute'){title='算力 '+lot.card.v;use=USE.compute(lot.card.v)}
  else{title='数据 '+lot.q+'★';use=USE.data(lot.q)}
  const myTurn=s.turn===ME,min=R.minBid(s);
  const high=a.high>=0?'<em>最高价</em><span class="big">'+a.bid+'</span>'+logo(s.ps[a.high].f)+'<b class="disp">'+esc(en(a.high))+'</b>':'<em>起拍价</em><span class="big start">'+lot.cost+'</span><b class="none">暂无出价</b>';
  const bids=myTurn?btn('gavel','出价','bid',{num:min,tip:'出价 '+min,attrs:'data-amt="'+min+'"',off:me.cash<min,cls:'turnbtn'})+
    btn('gavel','跳价','bid',{num:min+2,tip:'跳价到 '+(min+2),attrs:'data-amt="'+(min+2)+'"',off:me.cash<min+2})+btn('x','放弃','pass',{tip:'放弃这件拍品'}):
    '<span class="wait">'+logo(s.ps[s.turn].f)+esc(en(s.turn))+' 出价中…</span>';
  const queue=s.lots.map((l,k)=>{
    const r=l.result,now=k===s.lotIdx;
    const thumb=l.kind==='talent'?face(l.id):l.kind==='compute'?'<b>'+l.card.v+'</b>':'<b class="star">'+l.q+'★</b>';
    const res=r?(r.seat>=0?logo(s.ps[r.seat].f)+'<b>'+r.price+'</b>':'<small>流拍</small>'):now?'<small>竞拍中</small>':'<small>起拍</small><b>'+l.cost+'</b>';
    return '<div class="q '+(now?'now':r?'done':'')+'" title="'+esc(R.lotName(l))+'"><span class="ic">'+thumb+'</span><span class="res">'+res+'</span></div>';
  }).join('');
  return '<section class="scene auction">'+seats+
    '<div class="lot"><div class="high" aria-live="polite">'+high+'</div>'+
    '<article class="lotcard"><div class="vis">'+lotVisual(lot)+'</div><span class="kind">'+ic(KIND[lot.kind][0])+KIND[lot.kind][1]+'</span><h2>'+esc(title)+'</h2><div>'+sub+'<span class="price">'+ic('coin')+'起拍 '+lot.cost+'</span></div><p class="usage">'+use+'</p></article>'+
    '<div class="bids">'+bids+'</div></div><div class="queue" aria-label="拍品队列"><h3>'+ic('gavel')+'拍品</h3>'+queue+'</div></section>';
}

function playTitle(a){return a.t==='card'?R.CARDS[a.card].name:{train:'开训',sell:'变卖',contract:'签约',end:'收手'}[a.t]}
const tok=(k,id,inner,tip,state)=>'<button class="tok '+state+'" data-act="tok" data-k="'+k+'" data-id="'+id+'" title="'+esc(tip)+'" aria-label="'+esc(tip)+'" draggable="true"'+(state==='busy'?' aria-disabled="true"':'')+'>'+inner+'</button>';
const tokTip=(k,id)=>{const p=s.ps[ME];
  if(k==='t')return talentTip(id)+'。'+USE.talent;
  if(k==='c'){const c=p.compute.find(c=>c.id===id);return '算力 '+c.v+'。'+USE.compute(c.v)}
  const d=p.data.find(d=>d.id===id);return '数据 '+d.q+'★。'+USE.data(d.q)};
function sOps(){
  const p=s.ps[ME],myTurn=s.turn===ME&&!pending;
  const ft=R.freeTalents(p),fc=R.freeCompute(p).map(c=>c.id);
  sel.team=sel.team.filter(t=>ft.includes(t));sel.compute=sel.compute.filter(c=>fc.includes(c));
  if(!p.data.some(d=>d.id===sel.data))sel.data=null;
  // 出牌轨道：已结算的行动、电脑正在亮的牌、轮到谁。
  const rail='<span class="lbl">'+ic('cards')+'出牌</span>'+s.plays.map(x=>'<div class="play" style="--c:'+color(s.ps[x.seat].f)+'">'+logo(s.ps[x.seat].f)+'<b>'+esc(x.title)+'</b><small>'+esc(x.detail||'')+'</small></div>').join('')+
    (pending?'<div class="play reveal" style="--c:'+color(s.ps[pending.seat].f)+'">'+logo(s.ps[pending.seat].f)+'<b>'+ic('cards')+'亮牌 · '+esc(playTitle(pending))+'</b><small>'+(pending.t==='card'?esc(R.CARDS[pending.card].effect):'')+'</small></div>':
     s.turn>=0?'<div class="play next" style="--c:'+color(s.ps[s.turn].f)+'">'+logo(s.ps[s.turn].f)+'<b>'+(s.turn===ME?'轮到你':'思考中')+'</b></div>':'');
  const busy=' · 训练中';
  const trayT=p.talents.map(t=>tok('t',t,face(t)+stats(R.talent(t)),tokTip('t',t)+(ft.includes(t)?'':busy),ft.includes(t)?(sel.team.includes(t)?'in':''):'busy')).join('');
  const trayC=p.compute.map(c=>tok('c',c.id,poker(c),tokTip('c',c.id)+(fc.includes(c.id)?'':busy),fc.includes(c.id)?(sel.compute.includes(c.id)?'in':''):'busy')).join('');
  const trayD=p.data.map(d=>tok('d',d.id,stars(d.q),tokTip('d',d.id),sel.data===d.id?'in':'')).join('');
  const cap=R.capacity(p),served=Math.min(p.share,cap*R.C.serve);
  const tray='<aside class="panel tray">'+head('user','人才')+'<div class="tokens">'+trayT+'</div>'+
    '<div class="pair"><div>'+head('chip','算力')+'<div class="infer">'+kv('chip','推理',cap,'cap','推理容量：未投入训练的算力')+kv('share','服务',served+'/'+p.share,'','可服务市占 / 当前市占')+'</div><div class="tokens">'+trayC+'</div></div>'+
    '<div>'+head('db','数据')+'<div class="tokens">'+trayD+'</div></div></div></aside>';
  // 装配线：团队 + 训练算力 + 数据 → 预测读数。
  const x=R.plan(s,ME,sel.team,sel.compute,sel.data),has=sel.team.length>0;
  const well='<span class="well">'+ic('plus')+'</span>';
  const wellsT=sel.team.map(t=>tok('t',t,face(t)+stats(R.talent(t)),tokTip('t',t),'')).join('')+well.repeat(Math.max(0,4-sel.team.length));
  const wellsC=sel.compute.map(id=>tok('c',id,poker(p.compute.find(c=>c.id===id)),tokTip('c',id),'')).join('')+well;
  const dsel=p.data.find(d=>d.id===sel.data);
  const wellD=dsel?tok('d',dsel.id,stars(dsel.q),tokTip('d',dsel.id),''):well;
  const maxG=Math.max(...x.gains,1);
  const dist='<div class="dist" title="掷 D6：每个点数对应的能力增幅"><em class="cap">能力骰</em>'+x.gains.map((g,k)=>'<div><b>'+(has?'+'+g:'')+'</b><span style="height:'+(has?Math.round(100*g/Math.max(6,maxG)):4)+'%"></span><i>'+(k+1)+'</i></div>').join('')+'</div>';
  const combos='<div class="combos">'+COMBOS.map(([id,pair,eff])=>'<span class="combo '+(x.combos.includes(id)?'on':'off')+'" title="团队里两人各在一项 ≥3：'+pair+' → '+eff+'">'+ic('plus')+pair+' <b>'+eff+'</b></span>').join('')+'</div>';
  const metric=(icon,name,v,cls,tip)=>'<div class="metric '+cls+'" title="'+tip+'"><em>'+ic(icon)+name+'</em><span class="v">'+v+'</span></div>';
  const fore='<div class="fore">'+metric('clock','工期',has?x.rounds+'<small>轮</small>':'–','','完工前要等几轮')+
    metric('bolt','能力增幅',has?'+'+x.gains[0]+'–'+x.gains[5]:'–','cap','完工时掷 D6 决定')+dist+
    metric('shield','对齐增幅',has?'+'+x.align:'–','sf','完工时固定增加')+metric('coin','费用',x.cost,'','每人 ₡'+R.C.trainFee)+'</div>';
  const line='<section class="panel line" id="line"><div class="slots">'+
    '<div class="slot">'+head('user','团队','<small>1–4 人</small>')+'<div class="wells">'+wellsT+'</div></div>'+
    '<div class="slot">'+head('chip','训练算力','<b class="cap">'+x.C+'</b>')+'<div class="wells">'+wellsC+'</div></div>'+
    '<div class="slot">'+head('db','数据','<small>1 份</small>')+'<div class="wells">'+wellD+'</div></div></div>'+
    fore+'<div class="launch">'+combos+btn('x','清空','clear',{tip:'清空装配线',cls:'sm',off:!(sel.team.length+sel.compute.length+(sel.data?1:0))})+btn('play','开训','launch',{tip:'开训（占 1 次行动）',cls:'go',off:!(myTurn&&x.valid)})+'</div></section>';
  // 右侧：模型、在训、合同
  const m=p.model,gap=m?m.cap-m.safe:0;
  const model='<div class="model"><b>'+(m?esc(m.name):'尚未部署')+'</b><span class="kvs">'+capSafe(m)+(m&&R.doomFaces(s,gap)?kv('skull','灭世面',R.doomFaces(s,gap),'gapw','能力−对齐 = '+gap):'')+'</span></div>';
  const jobs=p.jobs.map(j=>'<div class="job" title="在训项目：剩 '+j.left+' 轮"><span class="faces3">'+j.team.map(face).join('')+'</span><em>剩 '+j.left+' 轮</em>'+kv('bolt','能力','+'+j.plan.gains[0]+'–'+j.plan.gains[5],'cap')+(j.red?kv('shield','红队','+'+j.red,'sf'):'')+'</div>').join('')+
    (p.shelf.length?'<div class="job" title="候选架上未发布的模型">'+ic('archive')+'<em>雪藏</em>'+p.shelf.map(m=>'<span class="cap">'+m.cap+'</span>/<span class="sf">'+m.safe+'</span>').join(' ')+'</div>':'');
  const offer=(k,i,mine)=>k?'<div class="offer '+(mine?'mine':'')+'" data-act="kinfo" data-i="'+i+'" role="button" tabindex="0" title="'+esc(k.name)+'"><b>'+(mine?'<span class="tag hi">已签</span>':'')+esc(k.name)+'</b><div class="terms">'+
    kv('bolt','能力','≥'+k.cap,'cap','能力门槛')+kv('shield','对齐','≥'+k.safe,'sf','对齐门槛')+kv('clock',mine?'截止':'期限',mine?'R'+k.due:k.term+'轮')+kv('coin','回款',k.pay)+kv('crown','AGI','+'+k.agi)+'</div>'+
    (mine?'':btn('sign','签约','contract',{cls:'sm',attrs:'data-i="'+i+'"',off:!(myTurn&&!p.contract)}))+'</div>':'';
  const side='<aside class="panel side">'+head('rocket','模型')+model+(p.jobs.length||p.shelf.length?head('clock','在训')+jobs:'')+head('sign','合同','<small>持有 1 份</small>')+(p.contract?offer(p.contract,-1,true):'')+s.offers.map((k,i)=>offer(k,i,false)).join('')+'</aside>';
  // 手牌：费用 / 效果 / 条件 / 时机 都写在牌面上。
  const hand=p.hand.map(c=>{const k=R.CARDS[c],ok=myTurn&&R.canPlay(s,ME,c);
    return '<div class="card '+(ok?'':'dim')+'" data-act="info" data-card="'+c+'" tabindex="0" role="button" aria-label="'+esc(k.name)+' 详情">'+
      '<div class="hd"><b>'+esc(k.name)+'</b><span class="cost" title="费用">'+ic('coin')+k.cost+'</span></div><div class="eff">'+esc(k.effect)+'</div>'+
      '<div class="need"><em>条件</em>'+esc(k.need)+'</div><div class="need"><em>时机</em>'+esc(k.when)+'</div>'+
      '<div class="acts">'+btn('play','打出','play',{tip:'打出 '+k.name,attrs:'data-card="'+c+'"',off:!ok,cls:'sm go'})+btn('coin','变卖','sell',{num:'+'+R.C.sell,tip:'变卖 '+k.name+' 换 ₡'+R.C.sell,attrs:'data-card="'+c+'"',off:!myTurn,cls:'sm'})+'</div></div>'}).join('');
  const turnbox='<div class="turnbox"><span class="kv" title="本轮剩余行动"><em>行动</em><span class="pips">'+Array.from({length:Math.max(R.C.ap,p.ap)},(_,k)=>'<i class="'+(k<p.ap?'on':'')+'"></i>').join('')+'</span></span>'+btn('flag','结束回合','end',{tip:'本轮不再行动',cls:'turnbtn',off:!myTurn})+'</div>';
  return '<section class="scene ops"><div class="rail" aria-label="出牌轨道" aria-live="polite">'+rail+'</div>'+tray+line+side+
    '<div class="handrow"><div class="hand" aria-label="手牌">'+(hand||'<span class="lbl">'+ic('cards')+'没有手牌</span>')+'</div>'+turnbox+'</div></section>';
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
        p.shelf.map(m=>'<div class="cand" data-act="cand" data-id="'+m.id+'" aria-pressed="'+(cand===m.id)+'" role="button" tabindex="0"><label><span class="tag">'+ic('sign')+'起名</span><input data-name="'+m.id+'" value="'+esc(names[m.id]??m.name)+'" maxlength="18" aria-label="模型名称"></label><span class="kvs">'+capSafe(m)+kv('skull','灭世面',R.doomFaces(s,m.cap-m.safe),m.cap-m.safe>=R.C.doomFrom?'gapw':'','发布后能力−对齐 = '+(m.cap-m.safe))+'</span></div>').join('')+
        '<div class="decbtn">'+btn('rocket','发布','publish',{tip:'发布选中的模型',cls:'go'})+btn('archive','雪藏','shelve',{tip:'这轮不发布，全部留在候选架'})+'</div></div>';
    }else if(s.turn>=0)decide='<span class="wait">'+logo(s.ps[s.turn].f)+esc(en(s.turn))+' 决定发布中…</span>';
  }
  const before=after?s.shareBefore:s.ps.map(p=>p.share),to=after?s.shareMid:null;
  const seg=(v,t,f,i)=>'<div style="--c:'+color(f)+';flex-grow:'+v+'"'+(to?' data-to="'+t+'"':'')+' title="'+esc(en(i))+' '+(to?t:v)+'%">'+logo(f)+(to?t:v)+'%</div>';
  const sum=a=>a.reduce((x,y)=>x+y,0);
  const bar='<div class="sharebar" aria-label="消费者市占">'+s.ps.map((p,i)=>seg(before[i],to?to[i]:0,p.f,i)).join('')+'<div class="rest" style="flex-grow:'+(100-sum(before))+'"'+(to?' data-to="'+(100-sum(to))+'"':'')+'>未占</div></div>';
  return '<section class="scene deploy"><h2 class="title">'+ic('rocket')+(after?'市占重分配':'发布会')+'</h2><div class="reveals">'+reveals+'</div>'+
    '<div class="bottom">'+(stamps?'<div class="stamps">'+stamps+'</div>':'')+decide+'<div class="row"><span class="lbl">'+ic('share')+'市占</span>'+bar+(after?btn('ledger','结算','share-ok',{tip:'查看本轮结算',cls:'go'}):'')+'</div></div></section>';
}

function sSettle(){
  const r=s.report;
  const rows=r.rows.slice().sort((a,b)=>r.rankAfter[a.seat]-r.rankAfter[b.seat]).map((x,k)=>{
    const p=s.ps[x.seat],d=r.rankBefore[x.seat]-r.rankAfter[x.seat];
    const ct=x.contract?(x.contract.ok?'<span class="up">'+ic('check')+'兑现</span><small>₡'+x.contract.pay+' AGI+'+x.contract.agi+'</small>':'<span class="bad">'+ic('x')+'作废</span>'):'<small>—</small>';
    return '<div class="brow" style="--c:'+color(p.f)+';animation-delay:'+k*.12+'s"><span class="rk">'+r.rankAfter[x.seat]+(d>0?ic('up','up'):d<0?ic('down','dn'):'')+'</span>'+
      '<span class="nm">'+logo(p.f)+esc(en(x.seat))+'</span>'+
      '<span class="cell">'+x.capacity+'<small>→ '+x.served+'/'+(x.share+x.lost)+'%</small></span>'+
      '<span class="cell">+'+x.income+'</span>'+
      '<span class="cell">'+ct+'</span>'+
      '<span class="cell '+(x.lost?'bad':'')+'">'+(x.lost?'−'+x.lost:'0')+'%</span>'+
      '<span class="agi">'+p.agi+'<small class="up">+'+x.agi+'</small></span></div>';
  }).join('');
  const hd='<div class="brow hd"><span>名次</span><span>公司</span><span title="推理容量 → 服务市占 / 总市占">'+ic('chip')+'推理→服务</span><span>'+ic('coin')+'收入</span><span>'+ic('sign')+'合同</span><span title="没服务到的市占流失一半">'+ic('down')+'流失</span><span class="agi">AGI</span></div>';
  const fr=r.frontier;
  const legend='<div class="legend"><span><i class="d"></i>灭世 '+fr.faces+'</span><span><i class="c"></i>危机 '+(fr.seat>=0?3:0)+'</span><span><i class="s"></i>外溢 2</span></div>';
  return '<section class="scene settle"><h2 class="title">'+ic('ledger')+'第 '+r.round+' 轮结算</h2><div class="board">'+hd+rows+'</div>'+
    '<div class="panel d20 '+r.event+'"><h3>'+ic('skull')+'<span>前沿事件 D20</span></h3><div class="poly rolling" role="img" aria-label="D20 = '+r.d20+'"><span>'+r.d20+'</span></div><div class="ev">'+R.EVENTS[r.event]+'</div>'+faces(fr,r.d20)+legend+
    (fr.seat>=0?'<div class="fr"><em>前沿模型</em>'+logo(s.ps[fr.seat].f)+kv('skull','差距',fr.gap,'','能力−对齐')+'</div>':'<div class="fr"><em>还没有已部署模型</em></div>')+
    btn('play',s.end?'终局':'下一轮','next',{cls:'go'})+'</div></section>';
}

function sEnd(){
  const e=s.end,rk=R.ranks(s);
  const standings=s.ps.map((p,i)=>i).sort((a,b)=>rk[a]-rk[b]).map(i=>'<div class="stamp" style="--c:'+color(s.ps[i].f)+'"><b>'+rk[i]+'</b>'+logo(s.ps[i].f)+'<b>'+esc(en(i))+'</b>'+kv('crown','AGI',s.ps[i].agi)+'</div>').join('');
  const hero=e.type==='doom'?'<div class="hero">'+ic('skull')+'<span class="big">灭世</span><span>第 '+e.round+' 轮 · 前沿模型失控，全员失败</span></div>':
    '<div class="hero">'+ic('crown','crown')+logo(s.ps[e.winner].f)+'<span class="big">'+esc(en(e.winner))+'</span><span>'+(e.type==='win'?'率先达到 '+R.C.goal+' AGI':'第 '+R.C.maxRound+' 轮时 AGI 最高')+' · AGI '+s.ps[e.winner].agi+' · 第 '+e.round+' 轮</span></div>';
  return '<section class="scene end '+(e.type==='doom'?'doomed':'')+'">'+hero+'<div class="standings">'+standings+'</div>'+btn('refresh','再来一局','again',{cls:'go'})+'</section>';
}

// ---------- 推进 ----------
function render(){band();stage();schedule();save()}
function save(){try{if(s&&s.phase!=='end')localStorage.setItem(SAVE,JSON.stringify(s));else localStorage.removeItem(SAVE)}catch{}}
function act(a){
  try{R.apply(s,a)}catch(e){console.error(e);return}
  if(a.t==='train')sel={team:[],compute:[],data:null};
  render();
}
// 电脑节奏：拍卖逐次叫价；操作阶段先亮牌再结算；部署阶段逐个开奖。
function schedule(){
  clearTimeout(timer);
  if(view!=='game'||!s)return;
  if(s.phase==='deploy'&&rv.n<s.reveals.length){timer=setTimeout(()=>{rv.n++;render()},D(1100));return}
  const bot=s.turn>=0&&s.ps[s.turn]&&s.ps[s.turn].bot;
  if(!bot)return;
  if(s.phase==='auction')timer=setTimeout(()=>act(R.bot(s)),D(750));
  else if(s.phase==='ops'){
    if(!pending)timer=setTimeout(()=>{pending=Object.assign(R.bot(s),{seat:s.turn});render()},D(300));
    else timer=setTimeout(()=>{const a=pending;pending=null;act(a)},D(1000));
  }else if(s.phase==='deploy')timer=setTimeout(()=>act(R.bot(s)),D(900));
}
function reset(){sel={team:[],compute:[],data:null};pending=null;shareSeen=-1;names={};cand=null;rv={key:'',n:0}}
function start(){
  const seed=+new URLSearchParams(location.search).get('seed')||(Date.now()%1e9);
  let x=seed;const firms=[pick.firm];
  while(firms.length<pick.opp+1){x=(Math.imul(x,1103515245)+12345)>>>0;const f=x%12;if(!firms.includes(f))firms.push(f)}
  s=R.create(firms,seed,{humans:[ME]});
  view='game';reset();render();
}
function toggle(k,id){
  if(k==='t'){if(sel.team.includes(id))sel.team=sel.team.filter(t=>t!==id);else if(sel.team.length<4)sel.team.push(id)}
  else if(k==='c')sel.compute=sel.compute.includes(id)?sel.compute.filter(c=>c!==id):sel.compute.concat(id);
  else sel.data=sel.data===id?null:id;
  render();
}
const inLine=(k,id)=>k==='t'?sel.team.includes(id):k==='c'?sel.compute.includes(id):sel.data===id;
function dialog(title,side,body,acts){
  $('#dlg').innerHTML='<div class="dc"><div class="hd"><h2>'+title+'</h2>'+side+'</div>'+body+'<div class="row">'+btn('x','关闭','close',{cls:'sm'})+acts+'</div></div>';
  $('#dlg').showModal();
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
    '<p>签约占 1 次行动，同时只能持有一份。截止轮结算时，已部署模型能力与对齐同时达标即兑现回款与 AGI；过期作废。</p>',
    i>=0?btn('sign','签约','contract',{cls:'sm go',attrs:'data-i="'+i+'"',off:!ok}):'');
}
function info(card){
  const k=R.CARDS[card],mine=s.turn===ME&&!pending;
  dialog(esc(k.name),'<span class="price">'+ic('coin')+'费用 '+k.cost+'</span>',
    '<p><b>'+esc(k.effect)+'</b></p><p>'+kv('check','条件',esc(k.need))+'</p><p>'+kv('clock','时机',esc(k.when))+'</p>',
    btn('coin','变卖','sell',{num:'+'+R.C.sell,cls:'sm',attrs:'data-card="'+card+'"',off:!mine})+btn('play','打出','play',{cls:'sm go',attrs:'data-card="'+card+'"',off:!(mine&&R.canPlay(s,ME,card))}));
}

document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el||el.disabled)return;
  if(e.target.closest('input'))return;
  const A=el.dataset.act,dlg=$('#dlg');
  if(dlg.open&&!['info','kinfo','tok'].includes(A))dlg.close();
  switch(A){
    case 'firm':pick.firm=+el.dataset.f;render();break;
    case 'opp':pick.opp=+el.dataset.n;render();break;
    case 'start':start();break;
    case 'bid':act({t:'bid',amt:+el.dataset.amt});break;
    case 'pass':act({t:'pass'});break;
    case 'tok':{const k=el.dataset.k,id=+el.dataset.id;if(touch)tokInfo(k,id);else if(el.getAttribute('aria-disabled')!=='true')toggle(k,id);break}
    case 'tokset':toggle(el.dataset.k,+el.dataset.id);break;
    case 'clear':sel={team:[],compute:[],data:null};render();break;
    case 'launch':act({t:'train',team:sel.team,compute:sel.compute,data:sel.data});break;
    case 'play':act({t:'card',card:el.dataset.card});break;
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
  }
});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role=button][data-act]')){e.preventDefault();e.target.click()}});
document.addEventListener('input',e=>{if(e.target.dataset.name)names[e.target.dataset.name]=e.target.value});
// 桌面端可把资源拖进装配线。
document.addEventListener('dragstart',e=>{const t=e.target.closest('.tok');if(t)e.dataTransfer.setData('text/plain',t.dataset.k+':'+t.dataset.id)});
document.addEventListener('dragover',e=>{const l=e.target.closest('#line');if(l){e.preventDefault();l.classList.add('drop')}});
document.addEventListener('dragleave',e=>{const l=e.target.closest('#line');if(l)l.classList.remove('drop')});
document.addEventListener('drop',e=>{const l=e.target.closest('#line');if(!l)return;e.preventDefault();const [k,id]=e.dataTransfer.getData('text/plain').split(':');
  if(!inLine(k,+id))toggle(k,+id);else render()});

// 浏览器允许本地存储时自动续局。
try{const saved=JSON.parse(localStorage.getItem(SAVE));if(saved&&saved.ps&&saved.phase!=='end'){s=saved;view='game';if(s.phase==='settle')shareSeen=s.round}}catch{}
window.__state=()=>s;
render();
})();

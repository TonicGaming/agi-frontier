// style-seed: 356122078
// 变体 A「牌桌」：所有人坐在同一张桌子旁，东西在座位、毡面和我的垫子之间移动。
// 对手是毡面四周的座位（左 / 上 / 右，错位摆放），每家座位前躺着它最近打出的牌；
// 毡面中央放共享的东西（市场环图、模型榜、事件、合同 / 难题 / 融资页签）和「出牌位」；
// 我的垫子在底部：状态 + 三个资源库 + 手牌扇 + 回合盒。对手打到我身上时，箭头从座位指到垫子，
// 红色印章盖在被打中的数字上，并留在垫子上直到我下一回合结束。
window.__variants.a=api=>{
const {R,ME,L,$,esc,ic,btn,kv,logo,flag,color,nm,natOf}=api;
const S=()=>api.s;
const PHONE='(max-width:700px),(max-height:520px),(max-width:900px) and (orientation:portrait)';
const phone=()=>matchMedia(PHONE).matches;
const FXI={cash:'coin',share:'share',agi:'crown',talent:'user',compute:'chip',data:'db',stars:'db'};
let stack=[],wasMine=false,lastS=null,sheet=false,lastPhone=phone(),rt=0,sTab='dice';

// ---------- 小零件 ----------
const lastPlay=i=>{const p=S().plays||[];for(let k=p.length-1;k>=0;k--)if(p[k].seat===i&&p[k].t!=='end')return {x:p[k],k};return null};
const fan=n=>{const m=Math.min(n,7);return '<span class="tb-fan" title="'+esc(L('ui.hand')+' '+n)+'" aria-label="'+esc(L('ui.hand')+' '+n)+'">'+
  Array.from({length:m},(_,k)=>'<i style="--r:'+((k-(m-1)/2)*8).toFixed(1)+'deg;--x:'+k*5+'px"></i>').join('')+'<b>'+n+'</b></span>'};
const jobsOf=p=>{
  const pips=p.jobs.filter(j=>j.kind==='train').map(j=>j.plan.rounds>6?kv('rocket','',j.left,'',L('ui.inTrain')+' · '+L('ui.left')+' '+j.left):
    '<span class="pips" title="'+esc(L('ui.inTrain')+' · '+L('ui.left')+' '+j.left)+'">'+ic('rocket')+Array.from({length:j.plan.rounds},(_,k)=>'<i class="'+(k<j.plan.rounds-j.left?'on':'')+'"></i>').join('')+'</span>').join('');
  const np=p.jobs.filter(j=>j.kind==='prob').length,prob=np?'<span class="pb" title="'+esc(L('ui.inProb')+' × '+np)+'">'+ic('atom')+(np>1?'<b>'+np+'</b>':'')+'</span>':'';
  return pips+prob;
};
const dots='<span class="tb-think" aria-label="…"><i></i><i></i><i></i></span>';
function lastCard(i){
  const lp=lastPlay(i);
  if(!lp)return '<span class="tb-last empty" aria-hidden="true"></span>';
  const x=lp.x,c=x.t==='card'?R.CARDS[x.card]:null,s=S(),fresh=api.beat&&api.beat.k===lp.k;
  return '<button class="tb-last'+(fresh?' fresh':'')+'" data-act="playinfo" data-k="'+lp.k+'" title="'+esc(api.playTitle(x)+' · '+api.playLine(x))+'" aria-label="'+esc(api.playTitle(x))+'">'+
    '<span class="h">'+ic(api.recentIcon(x))+'<b>'+esc(api.playTitle(x))+'</b>'+(c?'<i>'+ic('coin')+c.cost+'</i>':'')+'</span>'+
    '<span class="e">'+esc(api.playLine(x))+'</span>'+(x.target!=null?'<span class="t">'+ic('right')+logo(s.ps[x.target].f)+'</span>':'')+'</button>';
}
// 结算时座位前面放本轮收入 / AGI 变化。
function chips(i){
  const r=S().report&&S().report.rows.find(x=>x.seat===i);if(!r)return '';
  return '<span class="tb-chips"><span class="ch inc" title="'+esc(L('ui.income'))+'">'+ic('coin')+'<b>+'+r.income+'</b></span><span class="ch agi'+(r.agi<0?' neg':'')+'" title="AGI">'+ic('crown')+'<b>'+(r.agi<0?'−':'+')+Math.abs(r.agi)+'</b></span>'+
    '<span class="ch srv" title="'+esc(L('ui.served'))+'">'+ic('share')+'<b>'+r.served+'%</b></span></span>';
}
function seat(i,pos,mode){
  const s=S(),p=s.ps[i],order=s.order||R.turnOrder(s),acting=api.shownSeat()===i,so=api.sotaSeat()===i,cap=R.serveCap(p),short=p.share>cap;
  const think=api.pending&&api.pending.seat===i&&s.plays.at(-1)?.seat!==i;
  const dl=mode==='share'&&s.shareBefore?p.share-s.shareBefore[i]:null;
  return '<div class="tb-seat '+pos+(acting?' turn':'')+(think?' thinking':'')+'" data-seat="'+i+'" style="--c:'+color(p.f)+'">'+
    '<button class="tb-who" data-act="seatinfo" data-seat="'+i+'" title="'+esc(nm(i))+'" aria-label="'+esc(nm(i))+'"><span class="av">'+logo(p.f)+flag(natOf(p.f))+'<i class="ord" title="'+esc(L('ui.order'))+'">'+(order.indexOf(i)+1)+'</i></span>'+
      '<span class="nmx"><b class="nm">'+esc(nm(i))+'</b><span class="bd">'+(so?api.sotaTag('mini'):'')+api.stageTag(p)+(think?dots:'')+'</span></span></button>'+
    '<div class="tb-st"><span class="st-cash">'+kv('coin',L('ui.cash'),p.cash)+'</span>'+
      '<span class="st-agi">'+kv('crown','AGI',p.agi)+'</span>'+
      '<span class="st-share'+(short?' bad':'')+'" title="'+esc(L('tip.shareLim',{n:R.C.serve}))+'">'+ic('share')+'<b>'+p.share+'%</b><small>/'+cap+'%</small></span>'+
      fan(p.hand.length)+'</div>'+
    '<div class="tb-jobs">'+jobsOf(p)+'</div>'+
    '<div class="tb-front">'+(mode==='settle'?chips(i):lastCard(i))+'</div>'+
    (dl!=null?'<i class="tb-dl '+(dl>0?'up':dl<0?'dn':'')+'" title="'+esc(L('ui.share'))+'">'+(dl>0?'+':dl<0?'−':'±')+Math.abs(dl)+'%</i>':'')+'</div>';
}
function table(mode,felt){
  const s=S(),ids=s.ps.map((_,i)=>i).filter(i=>i!==ME),n=ids.length,pos=n===1?['top']:n===2?['left','right']:['left','top','right'];
  return '<section class="tb-scene n'+n+'" data-mode="'+mode+'">'+ids.map((i,k)=>seat(i,pos[k],mode)).join('')+'<div class="tb-felt tb-felt-'+mode+'">'+felt+'</div></section>';
}

// ---------- 毡面：共享的东西 ----------
function topRow(){
  const s=S(),won=s.lots.filter(l=>l.result&&l.result.seat>=0);
  return '<div class="tb-fl-top">'+api.evChip()+(won.length?'<span class="lastlots" title="'+esc(L('ui.lastLots'))+'">'+ic('gavel')+won.map(l=>'<span class="ll" title="'+esc(nm(l.result.seat)+' · '+api.lotName(l)+' · '+l.result.price)+'">'+logo(s.ps[l.result.seat].f)+'<i>'+(l.kind==='talent'?ic('user'):l.kind==='compute'?l.card.v:l.q+'★')+'</i><b>'+l.result.price+'</b></span>').join('')+'</span>':'')+'</div>';
}
function tabsPanel(){
  const s=S(),p=s.ps[ME],ph=phone(),list=ph?[['market','pie'],['contracts','sign'],['problems','atom'],['funding','coin'],['plays','cards']]:[['contracts','sign'],['problems','atom'],['funding','coin'],['plays','cards']];
  let tab=api.tab;if(!list.some(x=>x[0]===tab)){tab=ph?'market':'contracts';api.tab=tab}
  const held=p.contracts.filter(c=>c.src==='offer'),taken=s.offers.filter(k=>!k).length;
  const body=tab==='contracts'?held.map(k=>api.offerCard(k,-1-p.contracts.indexOf(k),true)).join('')+s.offers.map((k,i)=>k?api.offerCard(k,i,false):'').join('')+(taken?'<p class="lbl">'+ic('x')+taken+'</p>':''):
    tab==='funding'?api.fundingPanel(p):tab==='problems'?api.probList():tab==='market'?api.board():
    '<div class="tb-plays">'+(s.plays.map((x,k)=>'<button class="play" data-act="playinfo" data-k="'+k+'" style="--c:'+color(s.ps[x.seat].f)+'" title="'+esc(api.playTitle(x)+' · '+api.playLine(x))+'">'+logo(s.ps[x.seat].f)+'<b>'+esc(api.playTitle(x))+(x.target!=null?ic('right')+logo(s.ps[x.target].f):'')+'</b><small>'+esc(api.playLine(x))+'</small></button>').join('')||'<small class="none">—</small>')+'</div>';
  return '<aside class="tb-tabs"><div class="tabs" role="tablist">'+list.map(([k,i])=>btn(i,k==='plays'?'':L('tab.'+k),'tab',{cls:'sm tab',tip:L(k==='plays'?'ui.plays':'tab.'+k),attrs:'data-t="'+k+'" role="tab" aria-selected="'+(tab===k)+'"'})).join('')+'</div><div class="tabbody">'+body+'</div></aside>';
}
// 对手这一手摆在毡面中央的出牌位：谁出的、打给谁、卡面、前 → 后。
function spot(){
  const s=S(),b=api.beat,x=b&&s.plays[b.k];
  if(!x||!api.bigAction(x))return '';
  const p=s.ps[x.seat];
  return '<div class="tb-spot" data-beat data-act="playinfo" data-k="'+b.k+'" role="button" tabindex="0" style="--c:'+color(p.f)+'" title="'+esc(api.playTitle(x))+'" aria-label="'+esc(api.playTitle(x))+'">'+
    '<div class="who">'+logo(p.f)+'<b>'+esc(nm(x.seat))+'</b>'+(x.target!=null?ic('right')+logo(s.ps[x.target].f)+'<b>'+esc(nm(x.target))+'</b>':'')+'</div>'+
    '<div class="body">'+api.actBody(x)+'</div></div>';
}
function benchBtns(){
  const p=S().ps[ME],tr=p.jobs.find(j=>j.kind==='train'),atk=p.jobs.filter(j=>j.kind==='prob');
  return '<div class="tb-bar" role="group">'+btn('rocket',L('ui.train'),'mode',{cls:'sm',attrs:'data-m="train"',num:tr?tr.left:null,tip:L('ui.train')+(tr?' · '+L('ui.left')+' '+tr.left:'')})+
    btn('atom',L('ui.attack'),'mode',{cls:'sm',attrs:'data-m="prob"',num:atk.length||null,tip:L('ui.attack')+(atk.length?' × '+atk.length:'')})+'</div>';
}
function opsFelt(){
  const s=S(),p=s.ps[ME],ph=phone();
  const ft=R.freeTalents(p),fc=R.freeCompute(p).map(c=>c.id),sel=api.sel;
  sel.team=sel.team.filter(t=>ft.includes(t));sel.compute=sel.compute.filter(c=>fc.includes(c));sel.data=sel.data.filter(id=>p.data.some(d=>d.id===id));
  if(api.bench.mode==='prob'&&api.bench.pid&&!s.problems.includes(api.bench.pid))api.bench.pid=null;
  const mine=s.turn===ME&&!api.pending&&!api.beat&&!s.mini;
  let mid;
  if(s.mini&&s.mini.type==='rent')mid=api.rentPanel();
  else if(mine&&!ph)mid='<div class="tb-tray">'+api.sBench()+'</div>';
  else mid=spot()+benchBtns();
  return topRow()+(ph?'':'<div class="tb-fl-mkt">'+api.board()+'</div>')+'<div class="tb-fl-mid'+(mine&&!ph?' tray':'')+'">'+mid+'</div>'+tabsPanel();
}
function sOps(){return table('ops',opsFelt())}

// 部署：揭晓和发布在毡面上，市占环图放中央；每家的涨跌贴在各自座位旁。
function parse(html){const t=document.createElement('template');t.innerHTML=html;return t.content.firstElementChild}
function sDeploy(after){
  const root=parse(api.orig.sDeploy(after)),rev=root.querySelector('.reveals'),bot=root.querySelector('.bottom');
  return table(after?'share':'deploy','<div class="tb-fl-dep">'+(rev?rev.outerHTML:'')+(bot?bot.outerHTML:'')+'</div>');
}
// 结算：D20 在中央滚，每家的收入 / AGI 在座位前；完整结算板（含收支明细）在另一页。
function sSettle(){
  const root=parse(api.orig.sSettle()),d20=root.querySelector('.d20'),board=root.querySelector('.board'),sw=root.querySelector('.sotaw');
  const tabs='<div class="tabs" role="tablist">'+btn('dice','D20','stab',{cls:'sm tab',attrs:'data-t="dice" role="tab" aria-selected="'+(sTab==='dice')+'"'})+btn('ledger',L('ui.statement'),'stab',{cls:'sm tab',attrs:'data-t="ledger" role="tab" aria-selected="'+(sTab==='ledger')+'"'})+'</div>';
  const two=!phone();
  return table('settle','<div class="tb-fl-set">'+'<div class="tb-set-top">'+(two?'':tabs)+(sw?sw.outerHTML:'')+'</div>'+
    '<div class="tb-set-body '+(two?'both':sTab)+'">'+(two?(d20?d20.outerHTML:'')+(board?board.outerHTML:''):sTab==='dice'?(d20?d20.outerHTML:''):(board?board.outerHTML:''))+'</div></div>');
}

// ---------- 打到我身上：印章堆 ----------
const ready=it=>!(api.beat&&S().plays[api.beat.k]===it.x&&!it.ok);
function hitChips(){
  const s=S();if(api.view==='game')trackStack();return '<div class="tb-stack" aria-label="'+esc(L('ui.plays'))+'">'+stack.filter(ready).map(it=>{
    const label=nm(it.x.seat)+' · '+api.playTitle(it.x)+' · '+it.fx.map(api.delta).join(' / ');
    return '<button class="tb-hitchip" data-act="tablehit" data-hit="'+stack.indexOf(it)+'" title="'+esc(label)+'" aria-label="'+esc(label)+'">'+logo(s.ps[it.x.seat].f)+ic(api.recentIcon(it.x))+'<b>'+it.fx.map(f=>ic(FXI[f.k]||'flag')+api.delta(f)).join(' ')+'</b></button>'}).join('')+'</div>';
}
// ---------- 底部：我的垫子 ----------
function dock(){
  const s=S(),el=$('#dock');
  if(api.view!=='game'||!s||s.phase==='end'||!['ops','deploy','settle'].includes(s.phase)||s.mini&&s.mini.type==='resale'){api.orig.dock();return}
  const ph=phone(),mine=s.phase==='ops'&&s.turn===ME&&!api.pending&&!api.beat&&!s.mini,hs=document.querySelector('#dock .hand'),hx=hs?hs.scrollLeft:0;
  let right='';
  if(s.phase==='ops'){
    const libs=api.orig.libs(null,mine,false);
    if(ph)right=(sheet&&mine?'<div class="tb-sheet"><div class="tb-sheethd">'+btn('x',L('ui.close'),'sheet',{cls:'sm',attrs:'data-v="0"'})+'</div>'+libs+api.sBench()+'</div>':'')+
      '<div class="tb-sheetbar">'+btn('rocket',L('ui.train'),'sheet',{cls:'sm',attrs:'data-m="train" data-v="1"',off:!mine,why:[{k:'turn'}]})+btn('atom',L('ui.attack'),'sheet',{cls:'sm',attrs:'data-m="prob" data-v="1"',off:!mine,why:[{k:'turn'}]})+'</div>'+api.orig.handRow();
    else right='<div class="tb-libs">'+libs+'</div>'+api.orig.handRow();
  }else right='<div class="tb-libs">'+api.orig.libs(null,false,false)+'</div>';
  el.innerHTML='<div class="tb-dock'+(ph?' ph':'')+'"><div class="tb-mat">'+api.orig.me()+'</div><div class="tb-right">'+right+'</div></div>';
  const hn=document.querySelector('#dock .hand');if(hn&&hx)hn.scrollLeft=hx;
}
function trackStack(){
  const s=S();
  if(s!==lastS){lastS=s;stack=[];wasMine=false}
  const mine=s.phase==='ops'&&s.turn===ME;
  if(wasMine&&!mine)stack=[];
  wasMine=mine;
  for(const it of [...api.reviewHits,...api.hits])if(!stack.some(z=>z.x===it.x))stack.push({x:it.x,fx:it.fx,ok:false});
  const b=api.beat;
  for(const it of stack)if(!ready(it)&&!it.timer){it.timer=setTimeout(()=>okItem(it.x),Math.max(0,b.t0+api.D(1000)-performance.now()))}
}
function renderStamps(){
  document.querySelectorAll('.tb-stamp').forEach(e=>e.remove());
  document.querySelectorAll('.tb-stamped').forEach(e=>e.classList.remove('tb-stamped'));
  const per=new Map();
  for(const it of stack.filter(ready))for(const f of it.fx){
    const t=api.hitTarget(f);if(!t)continue;
    const a=per.get(t)||[];a.push({f,k:stack.indexOf(it)});per.set(t,a);
  }
  per.forEach((arr,t)=>{
    t.classList.add('tb-stamped');
    arr.slice(-2).forEach((o,j)=>{const e=document.createElement('i');e.className='tb-stamp';e.style.setProperty('--j',j);e.dataset.act='tablehit';e.dataset.hit=o.k;e.title=api.delta(o.f);e.innerHTML=ic(FXI[o.f.k]||'flag')+'<b>'+api.delta(o.f)+'</b>';t.appendChild(e)});
  });
}
function renderStack(){const e=$('.tb-stack');if(e)e.outerHTML=hitChips()}
function okItem(x){
  const it=stack.find(z=>z.x===x);if(!it||it.ok)return;
  it.ok=true;clearTimeout(it.timer);
  renderStack();renderStamps();
  const m=$('.mystat');if(!m)return;
  m.classList.add('tb-hit');setTimeout(()=>m.classList.remove('tb-hit'),api.D(1400));
  if(!api.still&&!window.__fast)m.animate([0,-7,7,-5,5,0].map(n=>({translate:n+'px 0'})),{duration:api.D(320)});
}

// ---------- 动画：从座位发牌到出牌位，再画箭头到被改动的地方 ----------
function clearArrows(){document.querySelectorAll('.tb-arrow').forEach(e=>e.remove())}
function animateAction(x,fx){
  const s=S(),spotEl=$('[data-beat]'),seatEl=document.querySelector('.tb-seat[data-seat="'+x.seat+'"]');
  if(!spotEl||!seatEl){okItem(x);return}
  if(window.__fast){okItem(x);return}
  const reduced=api.still,col=color(s.ps[x.seat].f);
  if(phone())spotEl.scrollIntoView({block:'nearest'});
  if(!reduced){
    const from=(seatEl.querySelector('.tb-last')||seatEl).getBoundingClientRect(),to=spotEl.getBoundingClientRect(),fl=spotEl.cloneNode(true);
    fl.removeAttribute('data-beat');fl.removeAttribute('data-act');fl.setAttribute('aria-hidden','true');fl.classList.add('tb-fly');
    Object.assign(fl.style,{position:'fixed',left:to.left+'px',top:to.top+'px',width:to.width+'px',height:to.height+'px',margin:0,zIndex:60,pointerEvents:'none'});
    document.body.append(fl);spotEl.style.opacity='0';
    const dx=from.left+from.width/2-(to.left+to.width/2),dy=from.top+from.height/2-(to.top+to.height/2),back=()=>{fl.remove();spotEl.style.opacity=''};
    fl.animate([{transform:'translate('+dx+'px,'+dy+'px) scale(.3) rotate(-14deg)',opacity:.55},{transform:'none',opacity:1}],{duration:api.D(320),easing:'cubic-bezier(.22,1,.36,1)'}).finished.then(back,back);
  }
  setTimeout(()=>{
    const sp=$('[data-beat]');if(!sp||!api.beat){okItem(x);return}
    let tg;
    if(fx.length)tg=api.hitTarget(fx[0]);
    else if(x.target!=null)tg=x.target===ME?$('.mystat'):document.querySelector('.tb-seat[data-seat="'+x.target+'"]');
    else if(x.d&&x.d.k==='lease')tg=$('.tb-fl-mkt')||$('.tb-tabs');
    else tg=document.querySelector('.tb-seat[data-seat="'+x.seat+'"] .tb-st');
    if(!tg){okItem(x);return}
    const a=sp.getBoundingClientRect(),b=tg.getBoundingClientRect(),cx=r=>r.left+r.width/2,cy=r=>r.top+r.height/2;
    // 起点取出牌位朝向目标的那一侧边缘，终点停在目标边缘上。
    const ang=Math.atan2(cy(b)-cy(a),cx(b)-cx(a)),edge=(r,t)=>{const hw=r.width/2,hh=r.height/2,k=Math.min(hw/Math.max(1e-6,Math.abs(Math.cos(t))),hh/Math.max(1e-6,Math.abs(Math.sin(t))));return [cx(r)+Math.cos(t)*k,cy(r)+Math.sin(t)*k]};
    const [x1,y1]=edge(a,ang),[x2,y2]=edge(b,ang+Math.PI),len=Math.hypot(x2-x1,y2-y1);
    clearArrows();
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','tb-arrow');svg.setAttribute('aria-hidden','true');
    svg.innerHTML='<defs><marker id="tbah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.6" markerHeight="3.6" orient="auto"><path d="M0 0L10 5L0 10z" fill="'+col+'"/></marker></defs>'+
      '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#fff" stroke-width="10" stroke-linecap="round"/><line class="ln" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+col+'" stroke-width="5" stroke-linecap="round" marker-end="url(#tbah)" stroke-dasharray="'+len+'"/>';
    document.body.append(svg);
    const dur=api.D(300);
    if(!reduced)svg.querySelector('.ln').animate([{strokeDashoffset:len},{strokeDashoffset:0}],{duration:dur,easing:'ease-out'});
    setTimeout(()=>okItem(x),reduced?0:dur);
  },api.D(700));
}

// ---------- 其余钩子 ----------
function after(){
  const s=S();
  if(api.view!=='game'||!s){clearArrows();return}
  trackStack();
  if(!api.beat)clearArrows();
  const mine=s.phase==='ops'&&s.turn===ME&&!api.pending&&!api.beat;
  if(!mine&&sheet){sheet=false;api.render();return}
  renderStamps();
  {const d=$('#dock');document.documentElement.style.setProperty('--tbdock',(d?d.offsetHeight:150)+'px')}
  // 手牌扇：张数多了就互相叠一点，悬停抬起来。
  const hand=$('.tb-dock .hand');
  if(hand){const cs=[...hand.querySelectorAll('.hcard')],n=cs.length,cw=148,w=hand.clientWidth-12,ph=phone();
    const ov=n>1&&!ph?Math.max(-(cw-64),Math.min(8,(w-n*cw)/(n-1))):8;
    hand.style.setProperty('--ov',ov+'px');
    cs.forEach((c,i)=>{const m=i-(n-1)/2;c.style.setProperty('--r',(ph?0:m*1.6).toFixed(2)+'deg');c.style.setProperty('--dy',(ph?0:m*m*1.1).toFixed(1)+'px');c.style.setProperty('--z',i)})}
  // 部署后：我自己的市占涨跌也贴在垫子上。
  if(s.phase==='settle'&&s.shareBefore&&$('.tb-scene[data-mode=share]')){
    const m=$('.mystat .ms:not(.agi)'),d=s.ps[ME].share-s.shareBefore[ME];
    if(m&&!m.querySelector('.tb-dl')){const e=document.createElement('i');e.className='tb-dl '+(d>0?'up':d<0?'dn':'');e.textContent=(d>0?'+':d<0?'−':'±')+Math.abs(d)+'%';m.appendChild(e)}
  }
}
const onAct=(name,el)=>{
  const s=S();
  if(name==='tablehit'){
    const it=stack[+el.dataset.hit];if(!it)return true;
    const x=it.x,fxs=(x.fx||[]).filter(f=>f.k!=='ap').map(f=>'<li>'+logo(s.ps[f.seat].f)+'<b>'+esc(nm(f.seat))+'</b><em>'+L('fx.'+f.k)+'</em><span>'+f.from+'</span>'+ic('right')+'<b class="'+(f.to>f.from?'up':'dn')+'">'+f.to+'</b></li>').join('');
    api.dlgOpen(esc(api.playTitle(x)),logo(s.ps[x.seat].f)+'<b class="disp">'+esc(nm(x.seat))+'</b>',(x.t==='card'?'<p><b>'+esc(L('card.'+x.card+'.effect'))+'</b></p>':'')+(x.d?'<p>'+esc(api.playLine(x))+'</p>':'')+'<ul class="fx">'+fxs+'</ul>','');
    it.fx.forEach(api.highlightHit);
    return true;
  }
  if(name==='stab'){sTab=el.dataset.t;api.render();return true}
  if(name==='sheet'){
    if(el.dataset.m)api.bench.mode=el.dataset.m;
    sheet=el.dataset.v==='1';api.render();return true;
  }
  if(name==='mode'&&!(s.phase==='ops'&&s.turn===ME&&!api.pending&&!api.beat&&!s.mini)){
    api.bench.mode=el.dataset.m;api.render();api.seatInfo(ME);return true;
  }
  return false;
};
addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{const p=phone();if(p!==lastPhone){lastPhone=p;if(api.view==='game')api.render()}},150)});

return {
  opps:()=>'',
  turnStatus:()=>{const s=S(),sn=api.shownSeat(),i=sn<0?s.turn:sn,phase=s.mini&&s.mini.type==='resale'?'auction':s.phase;
    return '<div class="table-status">'+(s.ps[i]?logo(s.ps[i].f):'')+ic({auction:'gavel',ops:'cards',deploy:'rocket',settle:'dice'}[phase]||'ledger')+
      btn('ff',api.speed<1?'3×':'1×','ff',{cls:'sm',tip:L('ui.ff')})+(phase==='ops'?btn('next',L('ui.skip'),'skip',{cls:'sm',off:i===ME&&!api.beat&&!api.pending||!!s.mini}):'')+'</div>'},
  turnStage:()=>'',
  sOps,sDeploy,sSettle,dock,hitChips,animateAction,after,onAct,
  beatDur:(x,fx)=>api.D(api.bigAction(x)?2700+(fx.length?700:0):700)
};
};

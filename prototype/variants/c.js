// style-seed: 38775116
// 变体 C「聚光」：整块屏幕是一场转播，谁行动谁站在舞台上。
// 顶部是一排等大的公司墙（含我），行动的那家升起、其余变暗；中央是大舞台：
// 对手行动时，公司 + 行动牌被大幅「发」到台上，打到我身上时变成面对面（他在左，我被改的数字在右从前数到后）；
// 我的回合舞台变成工作台（训练台 + 资源库 + 我的手牌）。市场 / 合同 / 难题 / 融资在右栏页签里常驻。
// 部署：每家的揭晓依次占台，再是大环图；结算：每家结果行依次聚光，最后是完整榜单 + 大 D20。
// 节奏：回合开场（公司标识 ~500ms 扫入）→ 慢而稳的拍间过渡 → 大动作多停一会（beatDur）；小动作合并成一拍快过。
window.__variants.c=api=>{
const {R,ME,L,esc,ic,kv,btn,logo,flag,color,nm,capSafe,recentIcon,recentActions,bigAction,playTitle,actBody,evChip,sotaSeat,sotaTag,stageTag,die,delta,D,highlightHit,obligations}=api;
const $=api.$,tpl=h=>{const t=document.createElement('template');t.innerHTML=h;return t.content};
// 数字类别 → 图标（对手改到我身上的数字）
const FXI={cash:'coin',agi:'crown',share:'share',cloud:'chip',promo:'trend',hand:'cards',stars:'db',data:'db',compute:'chip',cap:'bolt',safe:'shield',left:'clock',red:'shield',fin:'sign'};
const FXS={share:'%',stars:'★'};
// 谁在台上：render 里只记候选（cand），下一帧才定（lastSeat）。act() 会在同一个任务里先渲染「下一位」再渲染 beat，中间那次不该冲掉开场动画。
let lastSeat=-1,cand=-1,introSeat=-1,introAt=0,tabFor=null,cntRaf=0,want=null,saved={};
let spotRound=-1,spotK=0,spotAt=0,spotAtK=-1,spotKey='',spotTimer=0,tether=null,tetherT=0;
const SCROLLS=['.c-main .bench','.c-side .tabbody','.c-libs'];

// ---------- 公共小零件 ----------
const played=seat=>api.s.plays.filter(q=>q.seat===seat&&q.t!=='end');
const apTotal=seat=>Math.max(R.C.ap,played(seat).length+api.s.ps[seat].ap);
const apPips=seat=>'<span class="c-ap" title="'+esc(L('ui.ap'))+'" aria-label="'+esc(L('ui.ap')+' '+api.s.ps[seat].ap)+'">'+Array.from({length:apTotal(seat)},(_,k)=>'<i class="'+(k<api.s.ps[seat].ap?'on':'')+'"></i>').join('')+'</span>';
const sfx=f=>FXS[f.k]||'';
// 开场动画：新公司上台的那一刻起算（introAt），重绘时用 --iel 接着播，不会重来也不会被中途掐掉。
let booted=false;
function introOf(seat){const now=performance.now();if(!booted){booted=true;lastSeat=seat}if(seat!==lastSeat&&introSeat!==seat){introSeat=seat;introAt=now}const ie=introSeat===seat?now-introAt:1e9;return {on:ie<D(900),ie:Math.round(ie)}}
// 谁在台上（公司墙的升起 / 变暗也跟它）
function lit(){
  const s=api.s;if(!s||api.view!=='game')return {seat:-1,dim:false};
  const beat=api.beat,pending=api.pending;
  if(s.phase==='ops'&&!(s.mini&&s.mini.type==='resale'))return {seat:beat?beat.seat:pending?pending.seat:s.turn,dim:true};
  if(s.phase==='deploy'){const n=api.rv.n,rs=s.reveals,len=rs.length;
    return {seat:n>=len?s.turn:(rs[Math.max(0,n-1)]||{seat:s.turn}).seat,dim:true}}
  if(s.phase==='settle'&&want&&want.spot)return {seat:want.seat,dim:true};
  if(s.phase==='auction')return {seat:s.turn,dim:false};
  return {seat:-1,dim:false};
}

// ---------- 公司墙：每家一张等大的卡 ----------
function wallCard(i,L0){
  const s=api.s,p=s.ps[i],lim=R.serveCap(p),short=p.share>lim,so=sotaSeat(),order=s.order||R.turnOrder(s),me=i===ME;
  const left=' · '+L('ui.left')+' ';
  const pips=p.jobs.filter(j=>j.kind==='train').map(j=>j.plan.rounds>6?kv('rocket','',j.left,'',L('ui.inTrain')+left+j.left):'<span class="pips" title="'+esc(L('ui.inTrain')+left+j.left)+'">'+Array.from({length:j.plan.rounds},(_,k)=>'<i class="'+(k<j.plan.rounds-j.left?'on':'')+'"></i>').join('')+'</span>').join('');
  const np=p.jobs.filter(j=>j.kind==='prob').length,prob=np?'<span class="pb" title="'+esc(L('ui.inProb')+' × '+np)+'">'+ic('atom')+(np>1?'<b>'+np+'</b>':'')+'</span>':'';
  const inc=me?R.incomeLines(s,p):null;
  const extra=me?'<button class="c-inc'+(inc.lost?' bad':'')+'" data-act="proj" title="'+esc(L('ui.proj')+': '+api.projLines(p))+'" aria-label="'+esc(L('ui.proj')+' +'+inc.total)+'">'+ic('trend')+'<b>+'+inc.total+'</b></button>'+(p.contracts.length?'<span class="obl">'+obligations(p)+'</span>':''):'';
  const cls='c-co'+(me?' me':'')+(L0.seat===i?' on':L0.dim&&L0.seat>=0?' dim':'');
  return '<div class="'+cls+'" role="button" tabindex="0" data-act="seatinfo" data-seat="'+i+'" style="--c:'+color(p.f)+'" title="'+esc(nm(i))+'" aria-label="'+esc(nm(i)+' · '+L('ui.cash')+' '+p.cash+' · AGI '+p.agi)+'">'+
    '<span class="r1"><span class="ord" title="'+esc(L('ui.order'))+'">'+(order.indexOf(i)+1)+'</span>'+logo(p.f)+'<b class="nmx disp">'+esc(nm(i))+'</b>'+(so===i?sotaTag('mini'):'')+stageTag(p)+kv('cards','',p.hand.length,'hc',L('ui.hand'))+'</span>'+
    '<span class="r2">'+kv('coin','',p.cash,me?'cashbig':'',L('ui.cash'))+kv('share','',p.share+'%<small>/'+lim+'%</small>',(me?'ms ':'sh ')+(short?'bad':''),short?L('ui.short'):L('ui.share'))+kv('crown','',p.agi,me?'ms agi':'ag','AGI '+p.agi+' / '+R.C.goal)+'<span class="mdl">'+capSafe(p.model)+'</span></span>'+
    '<span class="r3">'+pips+prob+extra+'<span class="recent-actions">'+recentActions(i)+'</span></span></div>';
}
const opps=()=>{
  const s=api.s,L0=lit();
  return '<div class="c-wall" style="--n:'+s.ps.length+'" aria-label="'+esc(L('ui.order'))+'">'+s.ps.map((_,i)=>wallCard(i,L0)).join('')+'</div>';
};
// 升起 / 变暗在渲染后补一遍，让它有过渡（慢而稳）。
function syncLit(){
  const L0=lit();
  document.querySelectorAll('.c-co').forEach(e=>{const i=+e.dataset.seat;e.classList.toggle('on',L0.seat===i);e.classList.toggle('dim',L0.dim&&L0.seat>=0&&L0.seat!==i)});
}

// ---------- 顶行：事件 + 自上次我行动以来的出牌（打到我身上的标红，可点） ----------
function top(){
  const s=api.s,items=api.hits.length?api.hits:api.reviewHits;
  let from=s.plays.length-1;while(from>=0&&s.plays[from].seat!==ME)from--;
  const list=s.plays.map((x,k)=>({x,k})).slice(from+1).filter(o=>o.x.t!=='end');
  const orphan=items.filter(h=>!s.plays.includes(h.x)).map(h=>({x:h.x,k:-1}));
  const chip=({x,k})=>{
    const hi=items.findIndex(h=>h.x===x),who=logo(s.ps[x.seat].f),tip=esc(nm(x.seat)+' · '+playTitle(x)+(hi>=0?' · '+items[hi].fx.map(delta).join(' / '):''));
    if(hi>=0)return '<button class="c-hit hit" data-act="tablehit" data-hit="'+hi+'" title="'+tip+'" aria-label="'+tip+'">'+who+ic(recentIcon(x))+'<b>'+items[hi].fx.map(delta).join(' / ')+'</b></button>';
    return '<button class="c-hit" data-act="playinfo" data-k="'+k+'" title="'+tip+'" aria-label="'+tip+'">'+who+ic(recentIcon(x))+(x.target!=null?ic('right')+logo(s.ps[x.target].f):'')+'</button>'};
  const all=orphan.concat(list).slice(-8);
  return '<div class="c-top">'+evChip()+(all.length?'<span class="c-reel" aria-label="'+esc(L('ui.plays'))+'" title="'+esc(L('ui.plays'))+'">'+ic('clock')+all.map(chip).join('')+'</span>':'')+'</div>';
}

// ---------- 对手回合的舞台 ----------
function mineSide(fx){
  const s=api.s;
  return '<div class="c-mine"><span class="c-mlogo" title="'+esc(nm(ME))+'">'+logo(s.ps[ME].f)+'</span>'+fx.slice(0,2).map(f=>{
    const d=f.to-f.from,bad=f.k==='left'||f.k==='fin'?d>0:d<0,n=Math.max(f.from,f.to);
    const slots=['compute','data','hand','fin'].includes(f.k)&&n<=12?'<span class="c-slots">'+Array.from({length:n},(_,i)=>'<i class="'+(i>=Math.min(f.from,f.to)?(d<0?'gone':'new'):'')+'"></i>').join('')+'</span>':'';
    return '<div class="c-stat '+(bad?'bad':'good')+'" title="'+esc(L('fx.'+f.k))+'" aria-label="'+esc(L('fx.'+f.k)+' '+f.from+' → '+f.to)+'"><span class="c-sic">'+ic(FXI[f.k]||'flag')+'</span>'+
      '<span class="c-num"><b class="c-count" data-from="'+f.from+'" data-to="'+f.to+'">'+f.from+'</b><small>'+sfx(f)+'</small></span><i class="c-d">'+(d>0?'+':'−')+Math.abs(d)+sfx(f)+'</i>'+slots+'</div>'}).join('')+'</div>';
}
// 这位对手本轮的行动点：已做的行动（可点开）+ 当前一步亮起 + 还没做的空格；右侧是跳过 / 快进，贴在舞台上。
function timeline(seat,beat,x){
  const s=api.s,list=played(seat),total=apTotal(seat),cur=x?list.indexOf(x):-1,el=beat?Math.round(performance.now()-beat.t0):0;
  const pips=Array.from({length:total},(_,k)=>{const q=list[k];
    return q?'<button class="c-pip done'+(k===cur?' now':'')+'" data-act="playinfo" data-k="'+s.plays.indexOf(q)+'" title="'+esc(playTitle(q))+'" aria-label="'+esc(playTitle(q))+'">'+ic(recentIcon(q))+'</button>':
      '<span class="c-pip'+(k===list.length&&!beat?' think':'')+'"></span>'}).join('');
  return '<div class="c-time">'+logo(s.ps[seat].f)+'<span class="c-pips">'+pips+'</span>'+(beat?'<i class="c-prog" style="--dur:'+beat.dur+'ms;--el:'+el+'ms"></i>':'')+
    '<span class="c-ctl">'+btn('ff',api.speed<1?'3×':'1×','ff',{cls:'sm',tip:L('ui.ff')})+btn('next',L('ui.skip'),'skip',{cls:'sm',off:!(beat||api.pending)||!!s.mini})+'</span></div>';
}
function oppStage(){
  const s=api.s,beat=api.beat,pending=api.pending,seat=beat?beat.seat:pending?pending.seat:s.turn,p=s.ps[seat];
  const x=beat&&s.plays[beat.k],fx=x?(x.fx||[]).filter(f=>f.seat===ME&&f.k!=='ap'):[],hit=fx.length>0;
  const io=introOf(seat),intro=io.on;cand=seat;
  const el=beat?Math.max(0,Math.round(performance.now()-beat.t0)):0,big=x&&bigAction(x);
  const who='<div class="c-who'+(intro?' intro':'')+'" title="'+esc(nm(seat))+'"><span class="c-big">'+logo(p.f)+'</span><b class="c-nm disp">'+esc(nm(seat))+'</b><span class="c-tags">'+flag(api.natOf(p.f))+(sotaSeat()===seat?sotaTag('mini'):'')+stageTag(p)+'</span>'+apPips(seat)+(beat?'':'<span class="c-think"><i></i><i></i><i></i></span>')+'</div>';
  const card=x?'<article class="c-card'+(big?'':' small')+'" data-beat data-k="'+beat.k+'" data-act="playinfo" role="button" tabindex="0" title="'+esc(playTitle(x))+'" aria-label="'+esc(nm(seat)+' · '+playTitle(x))+'">'+actBody(x)+'</article>':'<div class="c-card ghost" aria-hidden="true"></div>';
  return '<div class="c-main c-stage'+(hit?' hit':'')+'" style="--c:'+color(p.f)+';--sp:'+api.speed+';--el:'+el+'ms;--iel:'+(intro?io.ie:0)+'ms;--dur:'+(beat?beat.dur:0)+'ms" aria-live="polite">'+top()+
    '<div class="c-play">'+who+card+(hit?mineSide(fx):'')+'</div>'+timeline(seat,beat,x)+'</div>';
}

// ---------- 操作阶段：舞台 / 工作台 + 资源库 + 右栏页签 ----------
function sOps(){
  const s=api.s,p=s.ps[ME],sel=api.sel,bench=api.bench;
  const ft=R.freeTalents(p),fc=R.freeCompute(p).map(c=>c.id);
  sel.team=sel.team.filter(t=>ft.includes(t));sel.compute=sel.compute.filter(c=>fc.includes(c));sel.data=sel.data.filter(id=>p.data.some(d=>d.id===id));
  if(bench.mode==='prob'&&bench.pid&&!s.problems.includes(bench.pid))bench.pid=null;
  if(tabFor!==s){tabFor=s;api.tab='market'}
  SCROLLS.forEach(q=>{const e=$(q);if(e)saved[q]=e.scrollTop});
  const beat=api.beat,pending=api.pending,mine=s.turn===ME&&!pending&&!beat,tab=api.tab;
  let main;
  if(mine){
    const io=introOf(ME),intro=io.on;cand=ME;
    main='<div class="c-main c-bench" style="--c:'+color(p.f)+';--sp:'+api.speed+';--iel:'+io.ie+'ms">'+top()+(intro?'<div class="c-yours" aria-hidden="true">'+logo(p.f)+apPips(ME)+'</div>':'')+api.sBench()+'</div>';
  }else main=oppStage();
  const tabs=[['market','pie'],['contracts','sign'],['problems','atom'],['funding','coin']];
  const held=p.contracts.filter(c=>c.src==='offer'),taken=s.offers.filter(k=>!k).length;
  const body=tab==='contracts'?held.map(k=>api.offerCard(k,-1-p.contracts.indexOf(k),true)).join('')+s.offers.map((k,i)=>k?api.offerCard(k,i,false):'').join('')+(taken?'<p class="lbl">'+ic('x')+taken+'</p>':''):
    tab==='funding'?api.fundingPanel(p):tab==='problems'?api.probList():api.board();
  const side='<aside class="panel side c-side"><div class="tabs" role="tablist">'+tabs.map(([k,icn])=>btn(icn,L('tab.'+k),'tab',{cls:'sm tab',attrs:'data-t="'+k+'" role="tab" aria-selected="'+(tab===k)+'"'})).join('')+'</div><div class="tabbody">'+body+'</div></aside>';
  return '<section class="c-scene '+(mine?'c-mineturn':'c-oppturn')+'">'+main+'<aside class="panel libcol c-libs">'+api.orig.libs(null,mine,false)+'</aside>'+side+(s.mini&&s.mini.type==='rent'?api.rentPanel():'')+'</section>';
}

// ---------- 底栏：手牌常驻（对手回合收成一行，位置不动） ----------
function dock(){
  const s=api.s;
  if(api.view!=='game'||!s||s.phase==='settle'||s.phase==='end'){$('#dock').innerHTML='';return}
  if(s.phase!=='ops'||(s.mini&&s.mini.type==='resale'))return api.orig.dock();
  const hs=$('#dock .hand'),hx=hs?hs.scrollLeft:0,mine=s.turn===ME&&!api.pending&&!api.beat&&!s.mini;
  $('#dock').innerHTML='<div class="c-hand'+(mine?'':' c-off')+'">'+api.orig.handRow()+'</div>';
  const hn=$('#dock .hand');if(hn&&hx)hn.scrollLeft=hx;
}

// ---------- 部署：每家揭晓依次占台，再是大环图 ----------
function sDeploy(after){
  const s=api.s;cand=-1;want=null;
  const t=tpl(api.orig.sDeploy(after));
  if(after){
    const sh=t.querySelector('.shift'),ok=t.querySelector('.bottom .row');
    return '<section class="c-deploy c-donut">'+(sh?sh.outerHTML:'')+(ok?'<div class="c-okrow">'+ok.innerHTML+'</div>':'')+'</section>';
  }
  const nodes=[...t.querySelectorAll('.reveals>.rv:not(.solve)')],n=api.rv.n,len=s.reveals.length,allShown=n>=len;
  const sk=allShown?Math.max(0,s.reveals.findIndex(r=>r.seat===s.turn)):Math.max(0,n-1);
  const big=nodes[sk],deck=!allShown&&n>0?nodes[n]:null;
  const trail=s.reveals.map((r,k)=>k===sk||k>=(allShown?len:n)?'':'<span class="c-chip" style="--c:'+color(s.ps[r.seat].f)+'" title="'+esc(nm(r.seat))+'">'+logo(s.ps[r.seat].f)+die(r.roll)+'<span class="cap">'+ic('bolt')+'+'+r.gain+'</span><span class="sf">'+ic('shield')+'+'+r.align+'</span></span>').join('')+
    (s.solves||[]).map(x=>'<span class="c-chip" style="--c:'+color(s.ps[x.seat].f)+'" title="'+esc(api.pname(x.pid))+'">'+logo(s.ps[x.seat].f)+ic('atom')+'<span class="ag">'+ic('crown')+'+'+x.agi+'</span></span>').join('');
  const stamps=t.querySelector('.stamps'),dec=t.querySelector('.decide,.wait');
  return '<section class="c-deploy"><div class="c-spotrow"><div class="c-spot">'+(big?big.outerHTML:'')+'</div>'+(deck?'<div class="c-deck" aria-hidden="true">'+deck.outerHTML+'</div>':'')+'</div>'+
    (trail?'<div class="c-trail">'+trail+'</div>':'')+(stamps?stamps.outerHTML:'')+(dec?'<div class="c-decide">'+dec.outerHTML+'</div>':'')+'</section>';
}

// ---------- 结算：每家结果行依次聚光，再是完整榜单 + 大 D20 ----------
function sSettle(){
  const s=api.s,r=s.report;cand=-1;
  const html=api.orig.sSettle(),key=String(r.round);
  if(spotRound===r.round||api.still||window.__fast){want=null;return html.replace('class="scene settle"','class="scene settle c-settle"')}
  if(spotKey!==key){spotKey=key;spotK=0;spotAt=0}
  const rows=[...tpl(html).querySelectorAll('.board>.brow:not(.hd)')].reverse().map(row=>{
    row.querySelector('.bst')?.remove();
    const c=row.style.getPropertyValue('--c').trim();return {html:row.outerHTML,c,seat:Math.max(0,s.ps.findIndex(p=>color(p.f)===c))}});
  const k=Math.min(spotK,rows.length-1),row=rows[k];
  want={spot:true,n:rows.length,seat:row.seat,rows};
  const el=spotAt&&spotAtK===k?Math.max(0,Math.round(performance.now()-spotAt)):0;
  return '<section class="c-spotlight" data-act="c-spotend" role="button" tabindex="0" style="--c:'+row.c+';--sp:'+api.speed+';--el:'+el+'ms" aria-label="'+esc(L('ui.skip'))+'" title="'+esc(L('ui.skip'))+'"><div class="c-srow">'+row.html+'</div><span class="c-dots">'+rows.map((_,i)=>'<i class="'+(i<=k?'on':'')+'"></i>').join('')+'</span></section>';
}

// ---------- 节奏：大动作多停，小动作一拍快过；尾部 ~450ms 留给卡退场 ----------
const beatDur=(x,fx)=>D(bigAction(x)?3300+(fx.length?1000:0):1000);

// 对手行动落地：公司墙上从他拉一条弧到目标（我 / 另一家），命中时数完数字后闪我的墙卡。
function clearTether(){clearTimeout(tetherT);if(tether){tether.remove();tether=null}}
function animateAction(x,fx){
  clearTether();
  const beat=api.beat;if(!beat||window.__fast)return;
  const a=$('.c-co[data-seat="'+x.seat+'"]'),tg=fx.length?$('.c-co[data-seat="'+ME+'"]'):x.target!=null?$('.c-co[data-seat="'+x.target+'"]'):null;
  if(a&&tg&&a!==tg){
    const A=a.getBoundingClientRect(),B=tg.getBoundingClientRect(),ax=A.left+A.width/2,ay=A.bottom,bx=B.left+B.width/2,by=B.bottom;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('class','c-tether');svg.setAttribute('aria-hidden','true');svg.style.color=color(api.s.ps[x.seat].f);
    svg.innerHTML='<path pathLength="1" d="M'+ax+' '+ay+' Q'+(ax+bx)/2+' '+(Math.max(ay,by)+70)+' '+bx+' '+by+'"/><circle cx="'+bx+'" cy="'+by+'" r="5"/>';
    document.body.append(svg);tether=svg;tetherT=setTimeout(clearTether,beat.dur);
  }
  if(fx.length)setTimeout(()=>{
    if(!api.beat||api.beat.k!==beat.k)return;
    fx.forEach(highlightHit);if(tg){tg.classList.add('hitflash');setTimeout(()=>tg.classList.remove('hitflash'),D(900))}
  },Math.max(0,beat.t0+D(1700)-performance.now()));
}

// ---------- 每次渲染之后 ----------
// 打到我身上的数字：从前数到后（以 beat 起点为准，重绘后接着数，不会重来）。
function counters(){
  cancelAnimationFrame(cntRaf);
  const els=[...document.querySelectorAll('.c-count[data-to]')];if(!els.length)return;
  const set=k=>els.forEach(e=>{const a=+e.dataset.from,b=+e.dataset.to;e.textContent=Math.round(a+(b-a)*k)}),beat=api.beat;
  if(!beat||api.still||window.__fast){set(1);return}
  const t0=beat.t0+D(900),dur=D(800);
  const step=()=>{const k=Math.max(0,Math.min(1,(performance.now()-t0)/dur));set(1-Math.pow(1-k,3));if(k<1)cntRaf=requestAnimationFrame(step)};
  step();
}
function after(){
  const s=api.s,st=$('#stage');
  // 舞台底色：渐变网格染成行动公司的颜色（--act 注册成 <color>，换人时慢慢渐变）。
  if(st&&s&&api.view==='game'){const L0=lit(),seat=L0.seat>=0?L0.seat:s.phase==='ops'?ME:-1;st.style.setProperty('--act',seat>=0?color(s.ps[seat].f):'#cdbfb0')}
  const c=cand;requestAnimationFrame(()=>{lastSeat=c;if(introSeat!==c)introSeat=-1;requestAnimationFrame(syncLit)});
  counters();
  SCROLLS.forEach(q=>{const e=$(q);if(e&&saved[q])e.scrollTop=saved[q]});saved={};
  if(!api.beat)clearTether();
  clearTimeout(spotTimer);
  if(want&&want.spot&&s.phase==='settle'){
    if(!spotAt||spotAtK!==spotK){spotAt=performance.now();spotAtK=spotK}
    spotTimer=setTimeout(spotStep,Math.max(0,spotAt+D(560)-performance.now()));
  }
}
function spotStep(){
  const s=api.s,sec=$('.c-spotlight');
  if(!want||!want.spot||!sec||s.phase!=='settle')return;
  spotK++;spotAt=performance.now();spotAtK=spotK;
  if(spotK>=want.n){spotRound=s.report.round;spotK=0;want=null;api.render();return}
  const r=want.rows[spotK];want.seat=r.seat;
  sec.style.setProperty('--c',r.c);sec.style.setProperty('--el','0ms');
  sec.querySelector('.c-srow').innerHTML=r.html;
  sec.querySelectorAll('.c-dots i').forEach((e,i)=>e.classList.toggle('on',i<=spotK));
  syncLit();$('#stage').style.setProperty('--act',r.c);
  spotTimer=setTimeout(spotStep,D(560));
}
const onAct=a=>{
  if(a==='c-spotend'){spotRound=api.s.report.round;spotK=0;want=null;api.render();return true}
  return false;
};

return {opps,turnStatus:()=>'',me:()=>'',hitChips:()=>'',turnStage:()=>'',sOps,dock,sDeploy,sSettle,beatDur,animateAction,after,onAct};
};

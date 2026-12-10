// style-seed: 690775810
// 变体 B「战报」：左 60% 是我的驾驶舱，右 40% 是牌桌栏（对手账本 + 战报流 + 市场 / 合同 / 难题 / 融资页签）。
// 对手动手时没有飞行物：战报流顶端出现展开的当前条目，打到我的条目钉在「对我」块里，我的状态条上对应数字带红色增减标签，留到我的回合结束。
window.__variants.b=api=>{
const {R,ME,L,$,esc,ic,btn,kv,logo,flag,color,nm,mname,natOf,capSafe,sotaSeat,sotaTag,stageTag,recentIcon,playTitle,playLine,bigAction,actBody,jobBadges,obligations,projLines,D}=api;
// 新增的少量文字（只有 4 个词，其余全部用图标、数字和现成的 L() 词条）。
const W={me:['我','Me'],table:['牌桌','Table'],feed:['战报','Feed'],hit:['对我','At me']};
const w=k=>W[k][api.lang==='zh'?0:1];
const phone=()=>matchMedia('(max-width:700px),(max-height:520px),(max-width:900px) and (orientation:portrait)').matches;
let pane='me',pinned=[],wasMine=false,lastS=null,keep={};
const KEEP=['.bmid','.bhandw .hand','.bfeed .flist','.btp .tbody','.bdeploy-r'];
const FXI={cash:'coin',share:'share',agi:'crown',stars:'db',data:'db',compute:'chip',cloud:'chip',cap:'bolt',safe:'shield',hand:'cards',promo:'rocket',left:'clock',red:'shield',fin:'sign'};
const sign=n=>(n>0?'+':'−')+Math.abs(n);
const fxs=x=>(x.fx||[]).filter(f=>f.k!=='ap');
const hitFx=x=>x.seat!==ME?fxs(x).filter(f=>f.seat===ME):[];

// 钉住的「对我」条目：每个回合从对手的动作里收集，直到我自己的回合结束才清空（引擎自己的 reviewHits 在我第一次出手时就清了）。
function sync(){
  const s=api.s;if(!s||api.view!=='game')return;
  if(s!==lastS){lastS=s;pinned=[];wasMine=false;pane='me';api.tab='market'}
  const mine=s.phase==='ops'&&s.turn===ME;
  if(wasMine&&!mine||s.phase!=='ops')pinned=[];
  wasMine=mine;
  for(const h of [...api.reviewHits,...api.hits])if(!pinned.some(p=>p.x===h.x))pinned.push({x:h.x,fx:h.fx,k:s.plays.indexOf(h.x),round:s.round});
}
const agg=()=>{const m={};for(const p of pinned)for(const f of p.fx){const d=f.to-f.from;if(Number.isFinite(d))m[f.k]=(m[f.k]||0)+d}return m};
const dt=(A,k)=>A[k]?'<i class="bdt '+(A[k]>0?'up':'dn')+'" title="'+esc(L('fx.'+k))+'">'+sign(A[k])+'</i>':'';

// ---------- 我的状态条 ----------
function strip(){
  sync();
  const s=api.s,p=s.ps[ME],rk=R.ranks(s)[ME],lim=R.serveCap(p),inc=R.incomeLines(s,p),A=agg();
  const acting=['auction','ops','deploy'].includes(s.phase)&&s.turn===ME;
  const extra=Object.keys(A).filter(k=>!['cash','share','agi','cap','safe'].includes(k)).map(k=>'<i class="bdt x '+(A[k]>0?'up':'dn')+'" title="'+esc(L('fx.'+k))+'">'+ic(FXI[k]||'flag')+sign(A[k])+'</i>').join('');
  return '<section class="bme'+(acting?' turn':'')+(pinned.length?' hit':'')+'" aria-label="'+esc(L('ui.me'))+'" style="--c:'+color(p.f)+'">'+
    '<div class="bwho">'+logo(p.f)+'<b class="disp">'+esc(nm(ME))+'</b>'+flag(natOf(p.f))+'</div>'+
    '<div class="cashbig" title="'+esc(L('ui.cash'))+'">'+ic('coin')+'<b>'+p.cash+'</b>'+dt(A,'cash')+'</div>'+
    '<div class="ms'+(p.share>lim?' bad':'')+'" title="'+esc(L('ui.share')+' / '+L('ui.limit'))+'">'+ic('share')+'<b>'+p.share+'%</b><small>/'+lim+'%</small>'+dt(A,'share')+'</div>'+
    '<div class="ms agi" title="'+esc('AGI / '+R.C.goal+' · #'+rk)+'">'+ic('crown')+'<b>'+p.agi+'</b><small>#'+rk+'</small>'+dt(A,'agi')+'</div>'+
    '<button class="ms inc'+(inc.lost?' bad':'')+'" data-act="proj" title="'+esc(L('ui.proj')+': '+projLines(p))+'" aria-label="'+esc(L('ui.proj')+' +'+inc.total)+'">'+ic('trend')+'<em>'+L('ui.income')+'</em><b>+'+inc.total+'</b></button>'+
    '<div class="bmodel" style="--c:'+color(p.f)+'">'+(p.model?'<b>'+esc(mname(p.model))+'</b>':'<b class="none">'+L('ui.noModel')+'</b>')+(sotaSeat()===ME?sotaTag('mini'):'')+capSafe(p.model)+dt(A,'cap')+dt(A,'safe')+'</div>'+
    (extra?'<div class="bxs">'+extra+'</div>':'')+
    '<div class="bsub">'+stageTag(p)+jobBadges(ME)+(p.contracts.length?'<span class="obl" aria-label="'+esc(L('ui.obligations'))+'">'+obligations(p)+'</span>':'')+'</div></section>';
}

// ---------- 对手账本：一家一行，包括我自己 ----------
function ledger(){
  const s=api.s,order=s.order||R.turnOrder(s),acting=api.shownSeat(),so=sotaSeat(),pend=api.pending;
  const h=(i,t)=>'<span title="'+esc(t)+'">'+ic(i)+'</span>';
  const head='<div class="lrow lh"><span title="'+esc(L('ui.order'))+'">#</span><span></span>'+h('coin',L('ui.cash'))+h('share',L('ui.share')+' / '+L('ui.limit'))+h('crown','AGI')+h('bolt',L('ui.cap')+' / '+L('ui.safe'))+h('cards',L('ui.hand'))+h('rocket',L('ui.inTrain')+' · '+L('ui.inProb'))+'<span></span></div>';
  const rows=order.map(i=>{
    const p=s.ps[i],cap=R.serveCap(p),short=p.share>cap,m=p.model;
    const pips=p.jobs.filter(j=>j.kind==='train').map(j=>j.plan.rounds>6?'<span class="lp1" title="'+esc(L('ui.inTrain')+' · '+L('ui.left')+' '+j.left)+'">'+ic('rocket')+j.left+'</span>':'<span class="pips" title="'+esc(L('ui.inTrain')+' · '+L('ui.left')+' '+j.left)+'">'+Array.from({length:j.plan.rounds},(_,k)=>'<i class="'+(k<j.plan.rounds-j.left?'on':'')+'"></i>').join('')+'</span>').join('');
    const np=p.jobs.filter(j=>j.kind==='prob').length,prob=np?'<span class="lp1" title="'+esc(L('ui.inProb')+' × '+np)+'">'+ic('atom')+(np>1?np:'')+'</span>':'';
    const think=pend&&pend.seat===i&&!api.beat;
    return '<button class="lrow'+(i===ME?' me':'')+(acting===i?' act':'')+'" data-act="seatinfo" data-seat="'+i+'" style="--c:'+color(p.f)+'" title="'+esc(nm(i))+'">'+
      '<span class="lo">'+(order.indexOf(i)+1)+'</span><span class="ln">'+logo(p.f)+'<b>'+esc(nm(i))+'</b></span>'+
      '<b class="lc">'+p.cash+'</b><span class="ls'+(short?' bad':'')+'"><b>'+p.share+'%</b><small>/'+cap+'</small></span><b class="la">'+p.agi+'</b>'+
      '<span class="lm">'+(m?'<i class="cap">'+m.cap+'</i><i class="sf">'+m.safe+'</i>':'<i>–</i>')+'</span><span class="lh1">'+p.hand.length+'</span>'+
      '<span class="lp">'+pips+prob+'</span><span class="lb">'+(so===i?sotaTag('mini'):'')+stageTag(p)+(think?'<span class="bthink" title="…">···</span>':'')+'</span></button>';
  }).join('');
  return '<div class="lgr" role="table">'+head+rows+'</div>';
}

// ---------- 战报流 ----------
function chips(x,mine,max=4){
  const s=api.s,l=mine?hitFx(x):fxs(x),sh=l.slice(0,max);
  return sh.map(f=>'<span class="bf'+(f.seat===ME&&x.seat!==ME?' me':'')+'">'+logo(s.ps[f.seat].f)+'<em>'+L('fx.'+f.k)+'</em><s>'+f.from+'</s>'+ic('right')+'<b class="'+(f.to>f.from?'up':'dn')+'">'+f.to+'</b></span>').join('')+(l.length>max?'<span class="bf more">+'+(l.length-max)+'</span>':'');
}
const head1=x=>{const s=api.s;return logo(s.ps[x.seat].f)+'<span class="ft">'+ic(recentIcon(x))+'<b>'+esc(playTitle(x))+'</b>'+(x.target!=null?ic('right')+logo(s.ps[x.target].f):'')+'</span>'};
function entry(x,k){
  const hit=hitFx(x).length>0;
  return '<button class="fe'+(hit?' hit':'')+(x.t==='end'?' end':'')+'" data-act="playinfo" data-k="'+k+'" style="--c:'+color(api.s.ps[x.seat].f)+'" title="'+esc(playTitle(x)+' · '+playLine(x))+'">'+
    '<span class="fh">'+head1(x)+'</span>'+(x.t==='end'?'':'<span class="fd">'+chips(x,false)+'</span>')+'</button>';
}
function pinBlock(){
  if(!pinned.length)return '';
  return '<section class="bpin" aria-label="'+esc(w('hit'))+'"><h3>'+ic('bolt')+'<span>'+w('hit')+'</span><b class="cnt">'+pinned.length+'</b></h3>'+
    pinned.map((p,i)=>'<button class="fe hit" data-act="bhit" data-i="'+i+'" style="--c:'+color(api.s.ps[p.x.seat].f)+'" title="'+esc(playTitle(p.x)+' · '+playLine(p.x))+'"><span class="fh">'+head1(p.x)+'</span><span class="fd">'+chips({...p.x,fx:p.fx},true,3)+'</span></button>').join('')+'</section>';
}
function current(){
  const s=api.s,b=api.beat,x=b&&s.plays[b.k];
  if(x){
    const hit=hitFx(x).length>0;
    return '<article class="bcur'+(hit?' hit':'')+'" data-beat data-k="'+b.k+'" style="--c:'+color(s.ps[x.seat].f)+'"><button class="bch" data-act="playinfo" data-k="'+b.k+'" title="'+esc(playTitle(x))+'" aria-label="'+esc(playTitle(x))+'">'+
      logo(s.ps[x.seat].f)+'<h2>'+esc(playTitle(x))+'</h2>'+(x.target!=null?ic('right')+logo(s.ps[x.target].f):'')+'</button><div class="bcb">'+actBody(x)+'</div></article>';
  }
  const pd=api.pending;
  if(pd&&s.phase==='ops')return '<article class="bcur think" data-think style="--c:'+color(s.ps[pd.seat].f)+'">'+logo(s.ps[pd.seat].f)+'<b class="bthink">···</b></article>';
  return '';
}
function feed(){
  const s=api.s,beatK=api.beat?api.beat.k:-1;
  const list=s.plays.map((x,k)=>k===beatK?'':entry(x,k)).reverse().join('');
  const ctl=api.evChip()+btn('ff',api.speed<1?'3×':'1×','ff',{cls:'sm',tip:L('ui.ff')})+btn('next',L('ui.skip'),'skip',{cls:'sm',off:s.turn===ME&&!api.beat&&!api.pending||!!s.mini});
  return '<div class="fhd"><h3 title="'+esc(L('ui.plays'))+'">'+ic('flag')+'<span class="n">'+s.plays.length+'</span></h3><span class="fctl">'+ctl+'</span></div>'+pinBlock()+current()+'<div class="flist" aria-live="polite">'+(list||'<small class="none">—</small>')+'</div>';
}
function ticker(){
  const s=api.s;if(s.phase!=='ops')return '';
  const b=api.beat,x=b&&s.plays[b.k];
  if(x)return '<button class="btick'+(hitFx(x).length?' hit':'')+'" data-act="playinfo" data-k="'+b.k+'" style="--c:'+color(s.ps[x.seat].f)+'"><span class="fh">'+head1(x)+'</span><span class="fd">'+chips(x,false,2)+'</span></button>';
  if(api.pending)return '<div class="btick think" style="--c:'+color(s.ps[api.pending.seat].f)+'">'+logo(s.ps[api.pending.seat].f)+'<b class="bthink">···</b></div>';
  return '';
}

// ---------- 右栏下方页签：市场 / 合同 / 难题 / 融资 ----------
function tabsPanel(){
  const s=api.s,p=s.ps[ME],tab=api.tab;
  const tabs=[['market','pie'],['contracts','sign'],['problems','atom'],['funding','coin']];
  const held=p.contracts.filter(c=>c.src==='offer'),taken=s.offers.filter(k=>!k).length;
  const body=tab==='contracts'?held.map(k=>api.offerCard(k,-1-p.contracts.indexOf(k),true)).join('')+s.offers.map((k,i)=>k?api.offerCard(k,i,false):'').join('')+(taken?'<p class="lbl">'+ic('x')+taken+'</p>':''):
    tab==='funding'?api.fundingPanel(p):tab==='problems'?api.probList():api.board();
  return '<div class="tabs" role="tablist">'+tabs.map(([k,icn])=>btn(icn,L('tab.'+k),'tab',{cls:'sm tab',attrs:'data-t="'+k+'" role="tab" aria-selected="'+(tab===k)+'"'})).join('')+'</div><div class="tbody t-'+tab+'">'+body+'</div>';
}

// 资源库：自己被打到的资源类别挂一个红色增减标签（CSS 读 data-hit）。
function libsB(hl,live,market){
  let h=api.orig.libs(hl,live,market);const A=agg();
  const mark=(lib,keys)=>{const d=keys.reduce((n,k)=>n+(A[k]||0),0);if(d)h=h.replace('data-lib="'+lib+'"','data-lib="'+lib+'" data-hit="'+sign(d)+'"')};
  mark('data',['stars','data']);mark('compute',['compute','cloud']);mark('talent',['talent']);
  return h;
}

// ---------- 外壳：左 = 我，右 = 牌桌栏；手机上按页签只显示一块 ----------
function paneTabs(){
  const mk=(p,icn)=>'<button class="bpt" data-act="bpane" data-p="'+p+'" role="tab" aria-selected="'+(pane===p)+'" title="'+esc(w(p))+'">'+ic(icn)+'<span>'+w(p)+'</span>'+(p==='feed'&&pinned.length?'<b class="cnt">'+pinned.length+'</b>':'')+'</button>';
  return '<div class="btabs" role="tablist">'+mk('me','user')+mk('table','ledger')+mk('feed','flag')+'</div>';
}
function shell(ph,left,right){
  keepSave();
  return '<section class="bsc" data-ph="'+ph+'" data-pane="'+pane+'">'+ticker()+paneTabs()+'<div class="bleft p-me">'+left+'</div><div class="bright">'+right+'</div></section>';
}
function keepSave(){keep={};KEEP.forEach(q=>{const e=document.querySelector(q);if(e)keep[q]=[e.scrollTop,e.scrollLeft]})}

function sOps(){
  sync();
  const s=api.s,p=s.ps[ME],sel=api.sel,bn=api.bench;
  const ft=R.freeTalents(p),fc=R.freeCompute(p).map(c=>c.id);
  sel.team=sel.team.filter(t=>ft.includes(t));sel.compute=sel.compute.filter(c=>fc.includes(c));sel.data=sel.data.filter(id=>p.data.some(d=>d.id===id));
  if(bn.mode==='prob'&&bn.pid&&!s.problems.includes(bn.pid))bn.pid=null;
  const live=s.turn===ME&&!api.beat&&!api.pending;
  const left=strip()+'<div class="bmid">'+api.sBench()+libsB(null,live,false)+'</div><div class="bhandw">'+api.orig.handRow()+'</div>'+(s.mini&&s.mini.type==='rent'?api.rentPanel():'');
  const right='<div class="bledger p-table">'+ledger()+'</div><div class="bfeed p-feed">'+feed()+'</div><div class="btp p-table">'+tabsPanel()+'</div>';
  return shell('ops',left,right);
}

// 部署：左边是大环图（部署后重分配时是 .shift），右边是揭示清单：每家 D6、增幅、发布 / 雪藏，然后是市占 旧 → 新。
function sDeploy(after){
  sync();
  const s=api.s,rv=api.rv;
  const t=document.createElement('template');t.innerHTML=api.orig.sDeploy(after);   // 借原版维护 rv 与候选模型状态
  const q=sel=>t.content.querySelector(sel);
  const shift=q('.shift'),mkt=q('.market'),dec=q('.decide,.wait'),ok=q('.bottom .row');
  let shrows='';
  if(shift){const r=shift.querySelector('.shrows');if(r){shrows='<div class="shtab" data-act="shift-finish">'+r.outerHTML+'</div>';r.remove()}}
  const rows=s.reveals.map((r,k)=>{
    const p=s.ps[r.seat];
    if(k>rv.n)return '<div class="drow hid" style="--c:'+color(p.f)+'">'+api.die(0)+logo(p.f)+'<b class="dn1">'+esc(nm(r.seat))+'</b></div>';
    const rolling=k===rv.n&&!after;
    return '<div class="drow" style="--c:'+color(p.f)+'">'+api.die(r.roll,rolling)+logo(p.f)+'<b class="dn1">'+esc(nm(r.seat))+'</b>'+
      (rolling?'<small>…</small>':kv('bolt','','+'+r.gain,'cap',L('ui.cap'))+kv('shield','','+'+r.align,'sf',L('ui.safe'))+'<span class="kvs">'+capSafe(r)+'</span>')+'</div>';
  }).join('')+(s.solves||[]).map(x=>'<div class="drow solve" style="--c:'+color(s.ps[x.seat].f)+'">'+ic('atom')+logo(s.ps[x.seat].f)+'<b class="dn1">'+esc(api.pname(x.pid))+'</b>'+kv('crown','AGI','+'+x.agi,'agi')+'</div>').join('');
  const stamps=(s.launches||[]).map(l=>{const p=s.ps[l.seat];return '<div class="drow stamp'+(l.m?'':' shelved')+'" style="--c:'+color(p.f)+'">'+logo(p.f)+(l.m?'<span class="tag hi">'+ic('rocket')+L('ui.publish')+'</span><b class="dn1">'+esc(mname(l.m))+'</b>'+capSafe(l):'<span class="tag">'+ic('archive')+L('ui.shelve')+'</span>')+'</div>'}).join('');
  const left=strip()+'<div class="bmid"><div class="bdon">'+(shift?shift.outerHTML:mkt?mkt.outerHTML:'')+'</div>'+(dec?'<div class="bdec">'+dec.outerHTML+'</div>':'')+(ok?'<div class="bok">'+ok.outerHTML+'</div>':'')+libsB(null,false,false)+'</div>';
  const right='<div class="bledger p-table">'+ledger()+'</div><div class="bfeed p-feed bdeploy-r"><div class="drows">'+(rows||'<small class="none">—</small>')+stamps+'</div>'+shrows+'</div><div class="btp p-table">'+tabsPanel()+'</div>';
  return shell('deploy',left,right);
}

return {
  opps:()=>'',turnStatus:()=>'',hitChips:()=>'',turnStage:()=>'',
  me:strip,
  libs:libsB,
  sOps,sDeploy,
  dock(){
    const s=api.s;
    if(api.view==='game'&&s&&(s.phase==='deploy'||s.phase==='ops'&&!(s.mini&&s.mini.type==='resale'))){$('#dock').innerHTML='';return}
    api.orig.dock();
  },
  animateAction(){},
  beatDur:(x,fx)=>D(bigAction(x)?2800+(fx.length?900:0):1100),
  after(){
    KEEP.forEach(q=>{const e=document.querySelector(q),k=keep[q];if(e&&k){e.scrollTop=k[0];e.scrollLeft=k[1]}});
  },
  onAct(name,el){
    if(name==='bpane'){pane=el.dataset.p;api.render();return true}
    if(name==='bhit'){
      const p=pinned[+el.dataset.i];if(!p)return true;const x=p.x,s=api.s;
      const fx=p.fx.map(f=>'<li>'+logo(s.ps[f.seat].f)+'<b>'+esc(nm(f.seat))+'</b><em>'+L('fx.'+f.k)+'</em><span>'+f.from+'</span>'+ic('right')+'<b class="'+(f.to>f.from?'up':'dn')+'">'+f.to+'</b></li>').join('');
      api.dlgOpen(esc(playTitle(x)),logo(s.ps[x.seat].f)+'<b class="disp">'+esc(nm(x.seat))+'</b>',(x.t==='card'?'<p><b>'+esc(L('card.'+x.card+'.effect'))+'</b></p>':'')+(x.d?'<p>'+esc(playLine(x))+'</p>':'')+'<ul class="fx">'+fx+'</ul>','');
      return true;
    }
    return false;
  }
};
};

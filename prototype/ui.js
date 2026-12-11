// 阶段舞台界面：顶部是轮次 + AGI 赛道 + 灭世风险 + 设置；中间按阶段换场景；底部左侧常驻「我的状态」。人类玩家固定坐 0 号位。
// 所有文字经 L(key) 从 i18n.js 取中文 / 英文；引擎只给 id 和参数。
(function(){
'use strict';
const R=window.Rules,I=window.I18N,ME=0,SAVE='frontier-stage-v7',LANG='frontier-lang';
const $=q=>document.querySelector(q);
let lang=(()=>{try{const v=localStorage.getItem(LANG);if(v==='zh'||v==='en')return v}catch{}return /^zh/i.test(navigator.language||'')?'zh':'en'})();
const L=(k,p)=>I.t(lang,k,p);
// 公司标识：品牌色 + 单色轮廓。
const BRANDS=[
 ['#167558','M4 20V4h5v9l6-9h5v16h-5v-9l-6 9z'],['#bc5426','M4 4h16v6h-4V8H8v8h8v-2h4v6H4z'],
 ['#6c439e','M2 14l9-10h8l-6 7h8L9 22l3-8z'],['#006994','M2 12Q12 -3 22 12Q12 27 2 12z M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0'],
 ['#374aba','M2 8l5-5 5 5-5 12z M12 8l5-5 5 5-5 12z'],['#963661','M2 18L6 5l6 7 6-7 4 13h-5l-1-5-4 5-4-5-1 5z'],
 ['#976800','M2 5h20l-4 4H2z M5 11h13l-4 4H5z M8 17h7l-4 4H8z'],['#26717d','M2 4h9v4H6v4H2z M13 4h9v8h-4V8h-5z M4 15h7v7H7v-3H4z M14 14h7v4h-3v4h-4z'],
 ['#ad426f','M2 3h7v4H6v6l6 4 6-4V7h-3V3h7v13l-10 7L2 16z'],['#977117','M2 12h8V8a5 5 0 0 1 10 0h3l-3 4v2q-1 7-10 7-7 0-8-9z M15 7h2v2h-2z'],
 ['#76598a','M17 2a10 10 0 1 0 5 16A10 10 0 0 1 17 2z M16 9l5-4-1 6z'],['#427635','M2 2h13v4H6v13H2z M8 8h13v13H8z M12 12v5h5v-5z'],
 ['#b0303a','M3 3h8l-2 7H3z M13 3h8v6l-7 2z M3 13h6l2 8H3z M12 14l9-2v9h-7z'],['#3a5a7a','M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z M12 6a6 6 0 1 1 0 12a6 6 0 1 1 0-12z M8 16q4-5 8 0v2q-4-4-8 0z']
];
const PHASE=['gavel','ops','rocket','ledger'];
const KIND={talent:'user',compute:'chip',data:'db'};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const ic=(n,cls='')=>'<svg class="i '+cls+'" aria-hidden="true"><use href="#i-'+n+'"/></svg>';
// 不能执行的原因：引擎给 {k, n, card}，这里换成当前语言的短句。
const whyText=list=>list.map(w=>w.k==='need'?L('card.'+w.card+'.need'):L('why.'+w.k,{n:w.n}));
// 按钮：图标 + 短标签；o.tip 是完整说明（悬停与读屏）。o.off 置灰，o.why 是原因（数组，引擎格式或字符串）。置灰按钮仍可点，点了只弹原因。
const btn=(icon,text,act,o={})=>{const w=o.off&&o.why&&o.why.length?(typeof o.why[0]==='string'?o.why:whyText(o.why)).join(' · '):'',tip=(o.tip||text)+(w?' — '+w:'');
  return '<button class="ib '+(o.cls||'')+'" data-act="'+act+'" title="'+esc(tip)+'" aria-label="'+esc(tip)+'" '+(o.attrs||'')+(o.off?' aria-disabled="true"':'')+(w?' data-why="'+esc(w)+'"':'')+'>'+ic(icon)+(text?'<span>'+text+'</span>':'')+(o.num!=null?'<b>'+o.num+'</b>':'')+'</button>'};
const whyTags=w=>w.length?'<span class="why">'+(typeof w[0]==='string'?w:whyText(w)).map(x=>'<em>'+esc(x)+'</em>').join('')+'</span>':'';
const lack=need=>{const n=need-s.ps[ME].cash;return n>0?[{k:'cash',n}]:[]};
const kv=(icon,name,val,cls='',tip=name,at='')=>'<span class="kv '+cls+'" title="'+esc(tip)+'"'+(at?' '+at:'')+'>'+ic(icon)+(name?'<em>'+name+'</em>':'')+'<b>'+val+'</b></span>';
const head=(icon,name,extra='')=>'<h3>'+ic(icon)+'<span>'+name+'</span>'+extra+'</h3>';
const color=f=>BRANDS[f][0];
const logo=f=>'<svg class="logo" viewBox="0 0 24 24" aria-hidden="true" style="--c:'+color(f)+'"><path fill-rule="evenodd" d="'+BRANDS[f][1]+'"/></svg>';
const fname=f=>L('firm.'+R.FIRMS[f].id+'.name');
const nm=i=>fname(s.ps[i].f);
// 副标题：另一种语言的名字（主名是中文名时给英文名，反之给中文名）。
const fsub=f=>{const id=R.FIRMS[f].id,cn=L('firm.'+id+'.cn');return fname(f)===cn?L('firm.'+id+'.en'):cn};
// 模型名：玩家改过名就用改的名字，否则按当前语言拼「公司前缀 + 版本号」。
const mname=m=>m.name||L('firm.'+R.FIRMS[m.f].id+'.pre')+' '+m.v;
const natOf=f=>R.FIRMS[f].nat;
const tname=id=>(id===-1?L('talent.res.name'):id>=100?L('talent.gen'+((id-100)%3)+'.name',{n:id-99}):L('talent.'+id+'.name')).replace(/·/g,'\u2060·');
const trole=id=>id===-1?L('talent.res.role'):id>=100?L('talent.gen'+((id-100)%3)+'.role'):L('talent.'+id+'.role');
const pname=pid=>L('prob.'+pid+'.name');
// 国旗：圆形小徽标，贴近真实旗帜，星星换成芯片 / 神经元小图形。
const FLAGS={
  us:'<rect width="20" height="20" fill="#fff"/><rect y="0.00" width="20" height="1.54" fill="#c8323c"/><rect y="3.08" width="20" height="1.54" fill="#c8323c"/><rect y="6.16" width="20" height="1.54" fill="#c8323c"/><rect y="9.24" width="20" height="1.54" fill="#c8323c"/><rect y="12.32" width="20" height="1.54" fill="#c8323c"/><rect y="15.40" width="20" height="1.54" fill="#c8323c"/><rect y="18.48" width="20" height="1.54" fill="#c8323c"/><rect width="9.5" height="10.8" fill="#2a3f7a"/><rect x="1.6" y="1.6" width="1.3" height="1.3" fill="#fff"/><rect x="1.6" y="4.2" width="1.3" height="1.3" fill="#fff"/><rect x="1.6" y="6.8" width="1.3" height="1.3" fill="#fff"/><rect x="4.2" y="1.6" width="1.3" height="1.3" fill="#fff"/><rect x="4.2" y="4.2" width="1.3" height="1.3" fill="#fff"/><rect x="4.2" y="6.8" width="1.3" height="1.3" fill="#fff"/><rect x="6.8" y="1.6" width="1.3" height="1.3" fill="#fff"/><rect x="6.8" y="4.2" width="1.3" height="1.3" fill="#fff"/><rect x="6.8" y="6.8" width="1.3" height="1.3" fill="#fff"/>',
  cn:'<rect width="20" height="20" fill="#de2910"/><path d="M6 2.6l1.05 3.2h3.37l-2.73 1.98 1.04 3.2L6 9 3.27 10.98l1.04-3.2L1.58 5.8h3.37z" fill="#ffde00"/><rect x="11" y="2.2" width="1.7" height="1.7" fill="#ffde00"/><rect x="13" y="4.6" width="1.7" height="1.7" fill="#ffde00"/><rect x="13" y="7.6" width="1.7" height="1.7" fill="#ffde00"/><rect x="11" y="10" width="1.7" height="1.7" fill="#ffde00"/>',
  eu:'<rect width="20" height="20" fill="#003399"/><circle cx="16.00" cy="10.00" r=".95" fill="#f6d04d"/><circle cx="15.20" cy="13.00" r=".95" fill="#f6d04d"/><circle cx="13.00" cy="15.20" r=".95" fill="#f6d04d"/><circle cx="10.00" cy="16.00" r=".95" fill="#f6d04d"/><circle cx="7.00" cy="15.20" r=".95" fill="#f6d04d"/><circle cx="4.80" cy="13.00" r=".95" fill="#f6d04d"/><circle cx="4.00" cy="10.00" r=".95" fill="#f6d04d"/><circle cx="4.80" cy="7.00" r=".95" fill="#f6d04d"/><circle cx="7.00" cy="4.80" r=".95" fill="#f6d04d"/><circle cx="10.00" cy="4.00" r=".95" fill="#f6d04d"/><circle cx="13.00" cy="4.80" r=".95" fill="#f6d04d"/><circle cx="15.20" cy="7.00" r=".95" fill="#f6d04d"/>'
};
const flag=n=>'<svg class="flag" viewBox="0 0 20 20" role="img" aria-label="'+esc(L('nat.'+n+'.name'))+'"><title>'+esc(L('nat.'+n+'.name'))+'</title>'+FLAGS[n]+'</svg>';
const touch=matchMedia('(hover: none)').matches,still=matchMedia('(prefers-reduced-motion: reduce)').matches;

let sellArm=null,sellT=0,dieShown=-1,dieT=0,rollFocus=-1;
let tabSide=null;
let s=null,view='setup',pick={firm:1,opp:3},sel={team:[],compute:[],data:[]},bench={mode:'train',pid:null},tab=innerWidth<=700?'market':'contracts',pending=null,timer=null,speed=(()=>{try{return +localStorage.getItem('frontier-speed')||1}catch{return 1}})();
// beat：对手刚做完的一步，在桌面中央停一拍（k = s.plays 下标）；lotShow：刚成交 / 流拍的拍品；aucSeen / depSeen：哪一轮的阶段小结已看过；dsel：弃牌选择。
let passKind={round:0,kinds:[]},beat=null,beatT=0,lotShow=null,aucSeen=0,depSeen=0,dsel=[];
let rv={key:'',n:0,st:'',t0:0},shareSeen=-1,names={},cand=null,evSeen=0,warnSeen=0,shortOK=false,picker=null,counter=0,replay=null;
const D=ms=>window.__fast?5:ms*speed;
if(speed<1&&speed!==0.5)speed=0.5;

// ---------- 卡面零件 ----------
function face(id){
  const t=R.talent(id);
  if(t.portrait<0)return '<span class="pt gen">'+ic('user')+'</span>';
  const i=t.portrait;
  return '<span class="pt" style="background-image:var(--p'+(Math.floor(i/6)+1)+');background-position:'+(i%3)*50+'% '+((i%6)>=3?100:0)+'%"></span>';
}
const SK=[['eng','eng'],['res','res'],['shield','safe']];
function stats(t,full){
  return '<span class="st">'+SK.map(([icn,k])=>{const v=t[k],l=L('stat.'+k);
    return '<i class="'+(v>=4?'hi':'')+'" title="'+esc(l)+' '+v+'">'+(full?ic(icn)+'<em>'+l+'</em>':'<em>'+L('stat.'+k+'1')+'</em>')+v+'</i>'}).join('')+'</span>';
}
// 算力 / 数据牌：上方方形插图（按点数 / 星级取图集格），下方一条类别色底，上面是实心数值签。数字是界面文字，不画在图里。
const artPos=n=>{const i=Math.min(6,Math.max(1,n))-1;return 'background-position:'+(i%3)*50+'% '+(i>=3?100:0)+'%'};
function poker(c){return '<span class="poker art'+(c.suit==='♥'||c.suit==='♦'?' red':'')+'"><i class="ca" style="'+artPos(c.v)+'"></i><b class="vc">'+c.v+'<small>'+c.suit+'</small></b><small title="'+esc(L('ui.leaseBase'))+'">'+ic('coin')+R.leaseBase(c)+'</small></span>'}
const stars=q=>'<span class="datac art q'+Math.min(5,q)+'"><i class="ca" style="'+artPos(Math.min(5,q))+'"></i><b class="vc">'+q+'<small>★</small></b></span>';
const talentTip=id=>{const t=R.talent(id);return tname(id)+' · '+trole(id)+' · '+L('stat.eng')+' '+t.eng+' / '+L('stat.res')+' '+t.res+' / '+L('stat.safe')+' '+t.safe+' · '+L('ui.wage')+' '+t.wage}
const USE={talent:t=>L('use.talent',{w:t.wage}),compute:v=>L('use.compute',{work:R.C.work,n:v*R.C.serve}),data:q=>L('use.data',{n:R.C.slot})+' '+(q>1?L('use.dataAfter',{q:q-1}):L('use.dataGone'))};
function die(n,rolling){
  const on={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]}[n]||[];
  return '<span class="die '+(rolling?'rolling':'')+'" role="img" aria-label="D6 '+(rolling?'':n)+'">'+Array.from({length:9},(_,k)=>'<i style="'+(on.includes(k)?'visibility:visible':'')+'"></i>').join('')+'</span>';
}
function faces(fr,hit){
  return '<div class="faces">'+Array.from({length:20},(_,k)=>{const f=k+1;const c=f<=fr.faces?'d':fr.seat>=0&&f<=fr.faces+3?'c':f>=19?'s':'';
    return '<i class="'+c+(hit===f?' hit':'')+'"></i>'}).join('')+'</div>';
}
// i 给出时数值挂上 data-cq，变化队列据此高亮那一格。
const capSafe=(m,i)=>kv('bolt',L('ui.cap'),m?m.cap:'–','cap',L('ui.cap'),i!=null?cqa(i,'cap'):'')+kv('shield',L('ui.safe'),m?m.safe:'–','sf',L('ui.safe'),i!=null?cqa(i,'safe'):'');
function gauge(p,cap=R.capacity(p)){
  const lim=cap*R.C.serve,bad=p.share>lim,max=Math.max(lim,p.share,20);
  return '<div class="gauge '+(bad?'bad':'')+'" title="'+esc(L('tip.gauge',{c:cap,l:lim,s:p.share}))+'">'+
    '<div class="gbar"><i class="lim" style="width:'+Math.min(100,lim/max*100)+'%"></i><i class="cur" style="left:'+Math.min(100,p.share/max*100)+'%"></i></div>'+
    '<div class="gtx">'+kv('chip',L('ui.limit'),lim+'%','cap')+kv('share',L('ui.share'),p.share+'%')+(bad?'<span class="tag warn">'+ic('skull')+L('ui.short')+' · '+L('ui.lose',{n:p.share-lim})+'</span>':'')+'</div></div>';
}
const evName=id=>L('ev.'+id+'.name');
const evChip=()=>s.ev?'<button class="evchip" data-act="evinfo" title="'+esc(evName(s.ev)+' — '+L('ev.'+s.ev+'.effect'))+'">'+ic('flag')+'<em>'+L('ui.event')+'</em><b>'+esc(evName(s.ev))+'</b></button>':'';
const orderName=c=>L('client.'+c.client);
const orderReq=c=>[L('req.computePoints',{n:c.minCompute}),c.minCap?L('req.cap',{n:c.minCap}):''].filter(Boolean).join(' · ');
const contractCfg=()=>({t:'contract',i:s.offers.findIndex(c=>c&&c.id===bench.order),team:sel.team,compute:sel.compute});
const rewText=r=>r?L('rew.'+r.k,{n:r.n}):'';
const penText=p=>L('pen.'+p.k,{n:p.n});
const left=c=>c.due-s.round+1;
// AGI 账目一条：来源 + 数值，结算榜与回看共用。
function agiLabel(x){
  const a=x.a==null?'':x.src==='problem'?pname(x.a):x.src==='contract'||x.src==='contractPen'?L('client.'+x.a):x.src==='finPen'?L('stage.'+x.a):x.src==='deploy'?mname(x.a):x.a;
  return L('agi.'+x.src,{a});
}
// SOTA：能力最高的已部署模型（也是掷 D20 的公司）。
const sotaSeat=()=>s.phase==='settle'||s.phase==='end'?(s.report?s.report.sota:-1):s.sota==null?-1:s.sota;
const sotaTag=(cls='')=>'<span class="sota '+cls+'" title="'+esc(L('ui.sota')+' — '+L('tip.sota'))+'">'+ic('sota')+'<b>SOTA</b></span>';
// 融资阶段徽章（公开）。
const stageId=p=>p.stage?R.STAGES[p.stage-1].id:null;
const stageTag=p=>p.stage?'<span class="stg" title="'+esc(L('ui.stage')+' · '+L('stage.'+stageId(p)))+'">'+ic('coin')+'<b>'+esc(L('stage.'+stageId(p)+'.s'))+'</b></span>':'';
// 正在「亮相」的公司：对手这一拍的主角，否则轮到谁。顶栏小条和赛道标记跟着它高亮。
const shownSeat=()=>s.phase==='ops'&&beat?beat.seat:s.phase==='ops'&&pending?pending.seat:['auction','ops','deploy'].includes(s.phase)?s.turn:-1;
const cardEff=c=>L('card.'+c+'.effect');
// 收支明细：本轮资金流水按类别逐行，收入在前、支出在后，最后是净变化（= 资金前后差）。
const INC_ORDER=['base','served','nation','perk','contract','fin','trade','sell','event'];
function statement(p,extra=''){
  const f=p.flow,ks=Object.keys(f).filter(k=>f[k]),pos=ks.filter(k=>f[k]>0).sort((a,b)=>(INC_ORDER.indexOf(a)+99)%99-(INC_ORDER.indexOf(b)+99)%99),neg=ks.filter(k=>f[k]<0);
  const li=k=>'<li><em>'+L('flow.'+k)+'</em><b class="'+(f[k]>0?'up':'dn')+'">'+(f[k]>0?'+':'−')+Math.abs(f[k])+'</b></li>';
  const net=p.cash-p.cash0;
  return '<div class="stmt"><ul><li class="h">'+ic('up')+L('ui.inc')+'</li>'+(pos.map(li).join('')||'<li><em>—</em></li>')+'</ul><ul><li class="h">'+ic('down')+L('ui.exp')+'</li>'+(neg.map(li).join('')||'<li><em>—</em></li>')+'</ul>'+extra+
    '<p class="net">'+ic('coin')+'<em>'+L('ui.net')+'</em><b class="'+(net<0?'dn':'up')+'">'+(net<0?'−':'+')+Math.abs(net)+'</b><small>'+p.cash0+' → '+p.cash+'</small></p></div>';
}
// 本轮预计收入（按当前市占与闲置算力），明细行与结算时入账的一致。
function projLines(p){const x=R.incomeLines(s,p);return Object.entries(x.lines).filter(([,v])=>v).map(([k,v])=>L('flow.'+k)+' '+(v>0?'+':'−')+Math.abs(v)).join(' · ')+(x.lost?' · '+L('ui.lostIncome',{n:x.lost,c:x.lostCash}):'')}
const agiChip=x=>'<span class="ach '+(x.n<0?'neg':'')+'" title="'+esc(agiLabel(x))+'">'+esc(agiLabel(x))+'<b>'+(x.n>0?'+':'−')+Math.abs(x.n)+'</b></span>';

// ---------- 顶部：轮次 · AGI 赛道 · 灭世风险 · 设置 ----------
function track(){
  const g=R.C.goal,rk=R.ranks(s),acting=shownSeat(),so=sotaSeat();
  // 分数接近（差 < 9）的标记归成一簇，簇内横向排开（--dx 是相对真实位置的偏移，单位为标记宽），轨道高度不变。
  // 簇靠近左端（距离 < 簇宽）向右展开，靠近右端向左展开，中间则居中展开。
  // 归簇阈值按像素算：两枚标记中心距小于一枚标记宽（约 52px）就归簇，窄屏和宽屏一样不重叠。
  const tw=($('.race')||{}).clientWidth||600,th=52*g/tw;
  const v=i=>Math.min(g,dv(i,'agi',s.ps[i].agi)),order=s.ps.map((_,i)=>i).sort((a,b)=>v(a)-v(b)),groups=[],dx={};
  for(const i of order){const gr=groups[groups.length-1];if(gr&&v(i)-v(gr[gr.length-1])<th)gr.push(i);else groups.push([i])}
  for(const g of groups){const pos=v(g[0])*100/R.C.goal,k=g.length,base=pos<k*th/2?0:pos>100-k*th/2?-(k-1):-(k-1)/2;g.forEach((i,j)=>{dx[i]=base+j})}
  const ticks=[0,20,40,60,80,100].map(v=>'<i class="tick" style="left:'+v*100/g+'%"><em>'+v+'</em></i>').join('');
  const mk=s.ps.map((p,i)=>{const a=dv(i,'agi',p.agi);return '<button class="mk'+(i===ME?' me':'')+(acting===i?' turn':'')+(rk[i]===1&&a>0?' lead':'')+'" style="--c:'+color(p.f)+';--x:'+Math.min(100,a*100/g)+'%;--dx:'+dx[i]+'" data-act="seatinfo" data-seat="'+i+'" title="'+esc(nm(i)+' · AGI '+a+' · #'+rk[i])+'" aria-label="'+esc(nm(i)+' · AGI '+a)+'" '+cqa(i,'agi')+'>'+
    '<span class="pin">'+logo(p.f)+flag(natOf(p.f))+'</span><b>'+a+'</b>'+(so===i?'<i class="msota" title="'+esc(L('tip.sota'))+'">'+ic('sota')+'</i>':'')+(p.jobs.length?'<i class="jdot" aria-hidden="true"></i>':'')+'</button>'}).join('');
  return '<div class="race" role="group" aria-label="'+esc(s.ps.map((p,i)=>nm(i)+' '+p.agi).join(', '))+'">'+
    '<div class="rail0"><i class="zone" style="left:'+R.C.warn*100/g+'%" title="'+esc(L('tip.zone',{n:R.C.warn}))+'"><em>'+ic('crown')+R.C.warn+'</em></i>'+ticks+'</div>'+mk+'</div>';
}
// 各家常驻小条：行动顺序、资金、市占（超出推理上限标红）、模型能力 / 对齐、在训进度点、攻关标记。点开看详情。
const recentIcon=x=>({train:'rocket',attack:'atom',raise:'coin',lease:'chip',contract:'sign',sell:'coin',end:'flag'})[x.d?.k||x.t]||'cards';
function recentActions(i){
  const groups=[],cur=beat&&!beat.quick?s.plays[beat.k]:null;
  for(const action of (s.plays||[]).filter(x=>x.seat===i&&x.t!=='end')){
    const icon=recentIcon(action),last=groups.at(-1);
    if(last?.icon===icon&&!bigAction(action)&&!bigAction(last.action)){last.count++;last.last=action}
    else groups.push({icon,count:1,action,last:action});
  }
  return groups.slice(-3).map(({icon,count,action,last})=>'<span class="'+(last===cur?'pop':'')+'" title="'+esc(playTitle(action)+(count>1?' ×'+count:''))+'">'+ic(icon)+(count>1?'<b>×'+count+'</b>':'')+'</span>').join('');
}
function turnStatus(){
  const seat=shownSeat(),i=seat<0?s.turn:seat;
  const phase=s.phase;
  const icon={auction:'gavel',ops:'cards',deploy:'rocket',settle:'dice'}[phase]||'ledger';
  return '<div class="table-status">'+(s.ps[i]?logo(s.ps[i].f):'')+ic(icon)+'<b>'+L('status.'+phase)+'</b>'+
    btn('ff',speed<1?'2×':'1×','ff',{cls:'sm'+(speed<1?' on':''),tip:L('ui.ff')})+
    (phase==='ops'?btn('next',L('ui.skip'),'skip',{cls:'sm',off:i===ME&&!beat&&!pending||!!s.mini}):'')+'</div>';
}
function opps(){
  const order=s.order||R.turnOrder(s),acting=shownSeat(),so=sotaSeat(),table=view==='game'&&['ops','deploy','settle'].includes(s.phase);
  return '<div class="opps'+(table?' table-seats':'')+'" aria-label="'+esc(L('ui.order'))+'">'+order.filter(i=>!table||i!==ME).map(i=>{
    const p=s.ps[i],short=p.share>R.serveCap(p);
    // 在训进度点：工期 ≤ 6 轮画点，更长的只写剩余轮数。
    const pips=p.jobs.filter(j=>j.kind==='train').map(j=>j.plan.rounds>6?kv('rocket','',j.left,'',L('ui.inTrain')+' · '+L('ui.left')+' '+j.left):'<span class="pips" title="'+esc(L('ui.inTrain')+' · '+L('ui.left')+' '+j.left)+'">'+Array.from({length:j.plan.rounds},(_,k)=>'<i class="'+(k<j.plan.rounds-j.left?'on':'')+'"></i>').join('')+'</span>').join('');
    const np=p.jobs.filter(j=>j.kind==='prob').length,prob=np?'<span class="pb" title="'+esc(L('ui.inProb')+' × '+np)+'">'+ic('atom')+(np>1?'<b>'+np+'</b>':'')+'</span>':'';
    return '<button class="oc'+(i===ME?' me':'')+(acting===i?' turn':'')+'" data-act="seatinfo" data-seat="'+i+'" style="--c:'+color(p.f)+'" title="'+esc(nm(i))+'">'+
      '<span class="ord" title="'+esc(L('ui.order'))+'">'+(order.indexOf(i)+1)+'</span>'+logo(p.f)+'<b class="ocn">'+esc(nm(i))+'</b>'+kv('coin',L('ui.cash'),rn('s'+i+'.cash',p.cash))+kv('share',L('ui.share'),rn('s'+i+'.share',p.share,'%'),short?'bad':'',short?L('ui.short'):L('ui.share'))+
      (table?kv('crown','AGI',rn('s'+i+'.agi',p.agi))+kv('cards',L('ui.hand'),rn('s'+i+'.hand',p.hand.length)):capSafe(p.model))+(so===i?sotaTag('mini'):'')+stageTag(p)+pips+prob+
      (table?'<span class="recent-actions">'+recentActions(i)+'</span>'+(pending?.seat===i&&s.plays.at(-1)?.seat!==i?'<span class="thinking">···</span>':''):'')+'</button>'}).join('')+'</div>';
}
// ---------- 牌桌：对手坐在左右两列，中间是毡面，我的垫子在底部 ----------
// 座位按座号排：左列放前一半（多出的一位放左边），右列放后一半，各自从上到下。1 位对手只有左列。
// 融资进度：天使 → A → B → C → 上市。指示物停在已到的那一级；本轮已融资时指示物换成勾、发亮。
function fundTrack(p,i){
  const n=i!=null?dv(i,'stage',p.stage||0):p.stage||0,raised=n>0&&p.raisedRound===s.round,cur=n?L('stage.'+R.STAGES[n-1].id):L('stage.none');
  const label=L('ui.ladder')+' · '+cur+(raised?' · '+L('ui.raised'):'');
  return '<ol class="fund'+(raised?' raised':'')+'" title="'+esc(label)+'" aria-label="'+esc(label)+'"'+(i!=null?' '+cqa(i,'stage'):'')+'>'+R.STAGES.map((st,k)=>
    '<li class="'+(k<n-1?'done':k===n-1?'at':'')+'" title="'+esc(L('stage.'+st.id))+'"><span>'+esc(L('stage.'+st.id+'.s'))+'</span>'+(k===n-1?'<i class="pin" aria-hidden="true">'+ic(raised?'check':'coin')+'</i>':'')+'</li>').join('')+'</ol>';
}
const lastPlay=i=>{const p=s.plays||[];for(let k=p.length-1;k>=0;k--)if(p[k].seat===i&&p[k].t!=='end')return {x:p[k],k};return null};
const fan=(i,n)=>{const m=Math.min(n,7);return '<span class="tb-fan" title="'+esc(L('ui.hand')+' '+n)+'" '+cqa(i,'hand')+'>'+Array.from({length:m},(_,k)=>'<i style="--r:'+((k-(m-1)/2)*8).toFixed(1)+'deg;--x:'+k*5+'px"></i>').join('')+'<b>'+rn('s'+i+'.hand',n)+'</b></span>'};
function seatJobs(p){
  const pips=p.jobs.filter(j=>j.kind==='train').map(j=>'<span class="pips" title="'+esc(L('ui.inTrain')+' · '+L('ui.left')+' '+j.left)+'">'+ic('rocket')+
    (j.plan.rounds>6?'<b>'+j.left+'</b>':Array.from({length:j.plan.rounds},(_,k)=>'<i class="'+(k<j.plan.rounds-j.left?'on':'')+'"></i>').join(''))+'</span>').join('');
  const pr=p.jobs.filter(j=>j.kind==='prob').map(j=>'<span class="pb" title="'+esc(pname(j.pid)+' · '+j.progress+'/'+j.work)+'">'+ic('atom')+'<span class="jbar"><i style="width:'+Math.min(100,Math.round(j.progress*100/j.work))+'%"></i></span></span>').join('');
  // 在做的工单：进度条 + 剩余轮数（最后一轮标红）。
  const ko=p.contracts.map(c=>'<span class="ko'+(left(c)<=1?' due':'')+'" title="'+esc(orderName(c)+' · '+c.done+'/'+c.work+' · '+L('ui.due')+' R'+c.due)+'">'+ic('sign')+'<span class="jbar"><i style="width:'+Math.min(100,Math.round(c.done*100/Math.max(1,c.work)))+'%"></i></span><b>'+ic('clock')+left(c)+'</b></span>').join('');
  return pips+pr+ko;
}
// 座位前面：它这轮最后打出的那一手（留到它再次行动）。
function lastCard(i){
  const lp=lastPlay(i);
  if(!lp)return '<span class="tb-last empty" aria-hidden="true"></span>';
  const x=lp.x,c=x.t==='card'?R.CARDS[x.card]:null,fresh=beat&&beat.k===lp.k,onMe=x.seat!==ME&&(x.fx||[]).some(f=>f.seat===ME&&f.k!=='ap');
  return '<button class="tb-last'+(fresh?' fresh':'')+(onMe?' onme':'')+'" data-act="playinfo" data-k="'+lp.k+'" title="'+esc(playTitle(x)+' · '+playLine(x))+'" aria-label="'+esc(playTitle(x)+' · '+playLine(x))+'">'+
    '<span class="h">'+ic(recentIcon(x))+'<b>'+esc(playTitle(x))+'</b>'+(c?'<i>'+ic('coin')+c.cost+'</i>':'')+(x.target!=null?'<i class="t">'+ic('right')+logo(s.ps[x.target].f)+'</i>':'')+'</span>'+
    '<span class="e">'+esc(playLine(x))+'</span></button>';
}
// 拍卖时座位前面是它对这件拍品的状态；结算时是本轮收入 / AGI / 实际服务。
function aucTag(i,a,lot){
  const out=a.out.includes(i),turn=s.turn===i,high=a.high===i,won=s.won[i][lot.kind];
  return high?'<span class="tag hi">'+ic('gavel')+L('ui.high')+'<b>'+a.bid+'</b></span>':won?'<span class="tag out">'+ic('check')+L('ui.won')+'</span>':out?'<span class="tag out">'+ic('x')+L('ui.out')+'</span>':turn?'<span class="tag now">'+ic('hand')+L('ui.bidding')+'</span>':'<span class="tag">'+ic('clock')+L('ui.waiting')+'</span>';
}
function settleChips(i){
  const r=s.report&&s.report.rows.find(x=>x.seat===i);if(!r||setSeq&&setSeq.round===s.round&&!setSeq.free)return '';
  return '<span class="tb-chips"><span class="ch inc" title="'+esc(L('ui.income'))+'">'+ic('coin')+'<b>+'+r.income+'</b></span><span class="ch agi'+(r.agi<0?' neg':'')+'" title="AGI">'+ic('crown')+'<b>'+(r.agi<0?'−':'+')+Math.abs(r.agi)+'</b></span>'+
    '<span class="ch srv" title="'+esc(L('ui.served'))+'">'+ic('share')+'<b>'+r.served+'%</b></span></span>';
}
function seat(i,mode,auc){
  const p=s.ps[i],v=V(i),dm=dmod(i),order=s.order||R.turnOrder(s),so=sotaSeat()===i,cap=R.serveCap(p),short=v.share>cap;
  const acting=mode==='auction'?s.turn===i:shownSeat()===i,think=mode==='ops'&&pending&&pending.seat===i&&!beat;
  const out=mode==='auction'&&auc.a.out.includes(i);
  const dl=mode==='share'&&s.shareBefore?s.shareMid[i]-s.shareBefore[i]:null;
  const front=mode==='auction'?aucTag(i,auc.a,auc.lot):mode==='settle'?settleChips(i):lastCard(i);
  return '<div class="tb-seat'+(acting?' turn':'')+(out?' out':'')+'" data-seat="'+i+'" style="--c:'+color(p.f)+'">'+
    '<button class="tb-who" data-act="seatinfo" data-seat="'+i+'" title="'+esc(nm(i))+'" aria-label="'+esc(nm(i))+'"><span class="av">'+logo(p.f)+flag(natOf(p.f))+'<i class="ord" title="'+esc(L('ui.order'))+'">'+(order.indexOf(i)+1)+'</i></span>'+
      '<b class="nm">'+esc(nm(i))+'</b>'+(so?sotaTag('mini'):'')+(think?'<span class="tb-think" aria-hidden="true"><i></i><i></i><i></i></span>':'')+'</button>'+
    '<div class="tb-st">'+kv('coin',L('ui.cash'),rn('s'+i+'.cash',v.cash),'st-cash',L('ui.cash'),cqa(i,'cash'))+kv('crown','AGI',rn('s'+i+'.agi',v.agi),'st-agi','AGI',cqa(i,'agi'))+
      kv('share',L('ui.share'),rn('s'+i+'.share',v.share,'%')+'<small>/'+cap+'%</small>','st-share'+(short?' bad':''),short?L('ui.short'):L('tip.shareLim',{n:R.C.serve}),cqa(i,'share'))+kv('db','',rn('s'+i+'.stars',v.stars,'★'),'st-data',L('lib.data'),cqa(i,'stars'))+fan(i,v.hand)+'</div>'+
    '<div class="tb-model" title="'+esc(dm?mname(dm)+' · '+L('ui.cap')+' '+dm.cap+' / '+L('ui.safe')+' '+dm.safe:L('ui.noModel'))+'"><b>'+(dm?esc(mname(dm)):'—')+'</b>'+capSafe(dm,i)+'</div>'+
    fundTrack(p,i)+'<div class="tb-jobs">'+seatJobs(p)+'</div>'+
    '<div class="tb-front">'+front+'</div>'+
    (dl!=null&&dl?'<i class="tb-dl '+(dl>0?'up':'dn')+'" title="'+esc(L('ui.share'))+'">'+(dl>0?'+':'−')+Math.abs(dl)+'%</i>':'')+'</div>';
}
function table(mode,felt,auc){
  const ids=s.ps.map((_,i)=>i).filter(i=>i!==ME),n=ids.length,nl=Math.ceil(n/2),cols=[ids.slice(0,nl),ids.slice(nl)];
  const col=(list,side)=>list.length?'<div class="tb-col '+side+' n'+list.length+'">'+list.map(i=>seat(i,mode,auc)).join('')+'</div>':'';
  return '<section class="tb-scene n'+n+(cols[1].length?'':' one')+'" data-mode="'+mode+'">'+col(cols[0],'left')+'<div class="tb-felt tb-felt-'+mode+'">'+felt+'</div>'+col(cols[1],'right')+'</section>';
}

// ---------- 毡面：操作阶段 ----------
const hitsOnMe=()=>s.plays.map((x,k)=>({x,k})).filter(({x})=>x.seat!==ME&&(x.fx||[]).some(f=>f.seat===ME&&f.k!=='ap'));
let playFilter='all';
function playsPanel(){
  const me=hitsOnMe(),list=playFilter==='me'?me:s.plays.map((x,k)=>({x,k})).filter(({x})=>x.t!=='end');
  const row=({x,k})=>{const fx=(x.fx||[]).filter(f=>f.seat===ME&&f.k!=='ap'&&x.seat!==ME);
    return '<button class="play'+(fx.length?' onme':'')+'" data-act="playinfo" data-k="'+k+'" style="--c:'+color(s.ps[x.seat].f)+'" title="'+esc(nm(x.seat)+' · '+playTitle(x)+' · '+playLine(x))+'">'+logo(s.ps[x.seat].f)+'<b>'+esc(playTitle(x))+(x.target!=null?ic('right')+logo(s.ps[x.target].f):'')+'</b>'+
      (fx.length?'<span class="fxm">'+fx.map(f=>'<span>'+ic(FXI[f.k]||'ops')+'<s>'+f.from+'</s>'+ic('right')+'<b>'+f.to+'</b></span>').join('')+'</span>':'<small>'+esc(playLine(x))+'</small>')+'</button>'};
  return '<div class="pfilter" role="group">'+btn('cards',L('ui.all'),'pfilter',{cls:'sm',attrs:'data-v="all" aria-pressed="'+(playFilter==='all')+'"',tip:L('ui.plays')})+
    btn('skull',L('ui.toMe'),'pfilter',{cls:'sm tome',attrs:'data-v="me" aria-pressed="'+(playFilter==='me')+'"',num:me.length||null,tip:L('ui.toMeTip')})+'</div>'+
    '<div class="tb-plays" aria-live="polite">'+(list.map(row).join('')||'<small class="none">—</small>')+'</div>';
}
function tabsPanel(withMarket){
  const p=s.ps[ME],me=hitsOnMe().length,side=s.turn===ME;
  // 轮次交接时换默认页签：对手回合看「记录」，自己回合看市场。
  if(side!==tabSide){tabSide=side;tab=side?(innerWidth<=700?'market':'contracts'):'plays'}
  const list=(withMarket?[['market','pie']]:[]).concat([['contracts','sign'],['problems','atom'],['funding','coin'],['plays','cards']]);
  if(!list.some(x=>x[0]===tab))tab=withMarket?'market':'plays';
  const held=p.contracts.filter(c=>c.src==='offer');
  const body=tab==='contracts'?held.map(k=>offerCard(k,-1-p.contracts.indexOf(k),true)).join('')+s.offers.map((k,i)=>k?offerCard(k,i,false):'').join(''):
    tab==='funding'?fundingPanel(p):tab==='problems'?probList():tab==='market'?board():playsPanel();
  return '<aside class="panel tb-tabs"><div class="tabs" role="tablist">'+list.map(([k,i])=>btn(i,L(k==='plays'?'tab.plays':'tab.'+k),'tab',{cls:'sm tab'+(k==='plays'&&me?' hot':''),num:k==='plays'&&me?me:null,tip:L(k==='plays'?'ui.plays':'tab.'+k),attrs:'data-t="'+k+'" role="tab" aria-selected="'+(tab===k)+'"'})).join('')+'</div><div class="tabbody">'+body+'</div></aside>';
}
function topRow(){
  const won=s.lots.filter(l=>l.result&&l.result.seat>=0);
  return '<div class="tb-fl-top">'+evChip()+(won.length?'<span class="lastlots" title="'+esc(L('ui.lastLots'))+'">'+ic('gavel')+won.map(l=>'<span class="ll" title="'+esc(nm(l.result.seat)+' · '+lotName(l)+' · '+l.result.price)+'">'+logo(s.ps[l.result.seat].f)+'<i>'+(l.kind==='talent'?ic('user'):l.kind==='compute'?l.card.v:l.q+'★')+'</i><b>'+l.result.price+'</b></span>').join('')+'</span>':'')+'</div>';
}
// 行动点时间线：这家本轮已做的动作（可点开）+ 正在做的这一步 + 还没用的空格。
function apLine(i){
  const done=s.plays.map((x,k)=>({x,k})).filter(({x})=>x.seat===i&&x.t!=='end'),total=Math.max(R.C.ap,done.length+s.ps[i].ap),cur=beat&&beat.seat===i?beat.k:-1;
  return '<span class="tb-ap" title="'+esc(L('ui.apLeft')+' '+s.ps[i].ap)+'" aria-label="'+esc(L('ui.apLeft')+' '+s.ps[i].ap)+'">'+Array.from({length:total},(_,k)=>{const d=done[k];
    return d?'<button class="pip done'+(d.k===cur?' now':'')+'" data-act="playinfo" data-k="'+d.k+'" title="'+esc(playTitle(d.x))+'" aria-label="'+esc(playTitle(d.x))+'">'+ic(recentIcon(d.x))+'</button>':'<i class="pip'+(k===done.length&&!beat?' think':'')+'"></i>'}).join('')+'</span>';
}
// 对手回合的毡面中央：谁在行动（大标识 + 行动点），这一手摆在出牌位；打到我时换成对决：他在左，我被改的数字在右从旧值滚到新值。
function spot(){
  const x=beat&&!beat.quick&&s.plays[beat.k],seatI=x?x.seat:pending?pending.seat:s.turn;
  if(seatI<0||seatI===ME&&!x)return '';
  const p=s.ps[seatI],intro=introSeat===seatI&&performance.now()-introAt<D(700);
  const who='<div class="tb-actor'+(intro?' intro':'')+'"><span class="big">'+logo(p.f)+'</span><b class="disp">'+esc(nm(seatI))+'</b>'+apLine(seatI)+(x?'':'<span class="tb-think" aria-hidden="true"><i></i><i></i><i></i></span>')+'</div>';
  if(!x||!bigAction(x)&&!beat.me)return '<div class="tb-spotwrap" style="--c:'+color(p.f)+'">'+who+'</div>';
  const card='<div class="tb-card">'+actBody(x)+'</div>';
  if(!beat.me)return '<div class="tb-spotwrap" style="--c:'+color(p.f)+'">'+who+'<div class="tb-spot table-play" data-act="playinfo" data-k="'+beat.k+'" role="button" tabindex="0" title="'+esc(playTitle(x))+'" aria-label="'+esc(nm(seatI)+' · '+playTitle(x))+'">'+card+'</div></div>';
  const fx=(x.fx||[]).filter(f=>f.seat===ME&&f.k!=='ap').slice(0,2),m=s.ps[ME];
  const mine='<div class="tb-def" title="'+esc(nm(ME))+'"><span class="who">'+logo(m.f)+'<b class="disp">'+esc(nm(ME))+'</b></span>'+fx.map(f=>{const d=f.to-f.from,suf=f.k==='share'||f.k==='promo'?'%':f.k==='stars'?'★':'';
    return '<div class="dstat" aria-label="'+esc(L('fx.'+f.k)+' '+f.from+' → '+f.to)+'"><span class="dic">'+ic(FXI[f.k]||'ops')+'<em>'+L('fx.'+f.k)+'</em></span><b class="dnum" data-from="'+f.from+'" data-to="'+f.to+'" data-s="'+suf+'">'+f.from+suf+'</b>'+(Number.isFinite(d)?'<i class="dd '+(d<0?'dn':'up')+'">'+delta(f)+'</i>':'')+'</div>'}).join('')+'</div>';
  return '<div class="tb-spotwrap duel" style="--c:'+color(p.f)+'">'+who+'<div class="tb-duel table-play" data-act="playinfo" data-k="'+beat.k+'" role="button" tabindex="0" title="'+esc(playTitle(x))+'" aria-label="'+esc(nm(seatI)+' · '+playTitle(x))+'">'+card+'<span class="vs">'+ic('right')+'</span>'+mine+'</div></div>';
}
// 对决里的数字：命中那一刻（beat.hitAt）开始从旧值滚到新值。
let duelRaf=0;
function duelCount(){
  cancelAnimationFrame(duelRaf);
  const els=[...document.querySelectorAll('.dnum[data-to]')];if(!els.length)return;
  const set=k=>els.forEach(e=>{const a=+e.dataset.from,b=+e.dataset.to;e.textContent=(Number.isFinite(a)&&Number.isFinite(b)?Math.round(a+(b-a)*k):k<1?a:b)+e.dataset.s;e.classList.toggle('rolling',k>0&&k<1);e.classList.toggle('landed',k>=1)});
  if(!beat||!beat.me||still||window.__fast){set(1);return}
  const t0=beat.hitAt,dur=D(600);
  const step=()=>{const k=Math.max(0,Math.min(1,(performance.now()-t0)/dur));set(1-Math.pow(1-k,3));if(k<1&&beat)duelRaf=requestAnimationFrame(step)};
  step();
}
// 回合开场：行动的公司换人时，中央的大标识扫入（约 500ms），座位亮起。
let introSeat=-1,introAt=0,introLast=-1;
function introTrack(){
  if(view!=='game'||!s||s.phase!=='ops'){introLast=-1;return}
  const i=shownSeat();if(i!==introLast){introLast=i;introSeat=i;introAt=performance.now()}
}
function opsFelt(){
  const p=s.ps[ME],ph=phoneLayout();
  const ft=R.freeTalents(p),fc=R.freeCompute(p).filter(c=>bench.mode!=='contract'||c.from==null).map(c=>c.id);
  sel.team=sel.team.filter(t=>ft.includes(t));sel.compute=sel.compute.filter(c=>fc.includes(c));sel.data=sel.data.filter(id=>p.data.some(d=>d.id===id));
  if(bench.mode==='prob'&&bench.pid&&!s.problems.includes(bench.pid))bench.pid=null;
  const mine=s.turn===ME&&!pending&&!beat&&!s.mini;
  let mid;
  if(s.mini&&s.mini.type==='rent')mid=rentPanel();
  else if(mine&&!ph)mid=sBench().replace('id="line">','id="line">'+hitChips(reviewHits,true));
  else mid=spot()+(mine?hitChips(reviewHits,true):'');
  const tray=mine&&!ph&&!s.mini;
  return topRow()+(tray||ph?'':'<div class="tb-fl-mkt public-market">'+board()+'</div>')+'<div class="tb-fl-mid'+(tray?' tray':'')+'">'+mid+'</div>'+tabsPanel(tray||ph);
}
const PHONE='(max-width:700px),(max-height:520px),(max-width:900px) and (orientation:portrait)';
const phoneLayout=()=>matchMedia(PHONE).matches;
let sheet=false;
// 回看时顶栏（轮次、赛道、各家小条、灭世风险）显示所选那一轮的快照，而不是终局。
function replayView(){
  const H=s.hist,k=Math.max(1,Math.min(replay.step,H.length)),at=replay.hov&&replay.hov<=k?replay.hov:k,h=H[at-1];if(!h)return s;
  const ps=s.ps.map((p,i)=>{const sn=h.snaps[i];return {...p,agi:sn.agi,share:sn.share,cash:sn.cash,stage:sn.stage||0,jobs:[],contracts:[],
    model:sn.cap?{...(p.model||{f:p.f,v:0,name:null}),cap:sn.cap,safe:sn.safe}:null}});
  return {...s,ps,round:h.round,phase:'settle',turn:-1,report:{sota:h.sota,d20:h.d20},_faces:h.faces,_d20:h.d20,warned:[]};
}
function band(){
  if(view==='setup'){$('#band').innerHTML='';return}
  if(view==='replay'&&replay){const real=s;s=replayView();try{bandIn()}finally{s=real}return}
  bandIn();
}
function bandIn(){
  const fr=s._faces!=null?{...R.frontier(s),faces:s._faces}:R.frontier(s);
  const phase=s._faces!=null||s.phase==='end'?3:s.phase==='settle'&&shareSeen!==s.round?2:R.PHASES.indexOf(s.phase);
  const steps='<ol class="steps" aria-label="'+esc(L('ui.phases'))+'">'+PHASE.map((icon,k)=>'<li class="'+(k===phase?'on':k<phase?'done':'')+'"'+(k===phase?' aria-current="step"':'')+' title="'+esc(L('phase.'+k))+'">'+ic(icon)+'<span>'+L('phase.'+k)+'</span></li>').join('')+'</ol>';
  const doom='<div class="doom '+(fr.faces?'hot':'')+'" title="'+esc(L('tip.doom',{g:fr.gap,n:fr.faces}))+'">'+
    '<span class="sk">'+ic('skull')+'</span><em>'+L('ui.doom')+'</em><b>'+fr.faces+'<small>/20</small></b>'+faces(fr,s._d20!=null?s._d20:s.phase==='settle'&&dieShown===s.round&&s.report?s.report.d20:0)+'</div>';
  $('#band').innerHTML='<div class="clock"><b class="rlabel">'+L('ui.round',{n:s.round})+'</b>'+steps+'</div>'+track()+doom+gearBtn()+(view==='replay'?opps():'')+(view==='game'&&s.phase!=='end'?turnStatus():'');
}
const gearBtn=()=>btn('gear',L('ui.settings'),'settings',{cls:'gear'});

// ---------- 底部左：我的状态 ----------
function obligations(p){
  return p.contracts.map(c=>'<span class="ob '+(left(c)<=1?'due':'')+'" title="'+esc(orderName(c)+' · '+orderReq(c)+' → '+rewText(c.rew)+' · '+penText(c.pen))+'">'+
    ic('sign')+'<b>'+c.done+'/'+c.work+'</b><i>'+ic('clock')+left(c)+'</i></span>').join('');
}
function modelCard(m,f,cls='',sota=false,i){
  return '<div class="mcard0 '+cls+'" style="--c:'+color(f)+'">'+logo(f)+'<b>'+(m?esc(mname(m)):L('ui.noModel'))+'</b>'+(sota?sotaTag('mini'):'')+'<span class="kvs">'+capSafe(m,i)+'</span></div>';
}
// 状态区的「我在做什么」：训练进度点 + 攻关题数，点开看详情。操作阶段的详情在中央训练 / 攻关页签里。
function jobBadges(i){
  const p=s.ps[i],tr=p.jobs.find(j=>j.kind==='train'),np=p.jobs.filter(j=>j.kind==='prob');
  if(!tr&&!np.length)return '';
  const t=tr?'<span class="jb" title="'+esc(L('ui.trainRun')+' · '+L('ui.left')+' '+tr.left)+'">'+ic('rocket')+'<span class="pips">'+Array.from({length:Math.min(6,tr.plan.rounds)},(_,k)=>'<i class="'+(k<tr.plan.rounds-tr.left?'on':'')+'"></i>').join('')+'</span><b>'+tr.left+'</b></span>':'';
  const pr=np.map(j=>'<span class="jb" title="'+esc(pname(j.pid)+' · '+j.progress+'/'+j.work)+'">'+ic('atom')+'<span class="jbar"><i style="width:'+Math.min(100,Math.round(j.progress*100/j.work))+'%"></i></span></span>').join('');
  return '<button class="jbs" data-act="seatinfo" data-seat="'+i+'" title="'+esc(L('ui.jobs'))+'" aria-label="'+esc(L('ui.jobs'))+'">'+t+pr+'</button>';
}
// 在做的项目：训练与攻关。full 为真是自己（全部明细 + 放弃键）；对手只给公开信息：团队、算力总数、剩余轮数、攻关进度（数据星级和预测增幅不公开）。
function jobsView(i,full){
  const p=s.ps[i];if(!p.jobs.length)return '';
  const faces=j=>'<span class="jfaces">'+j.team.map(t=>'<span title="'+esc(tname(t))+'">'+face(t)+'</span>').join('')+'</span>';
  const csum=j=>j.compute.map(id=>p.compute.find(c=>c.id===id)).filter(Boolean).reduce((n,c)=>n+c.v,0);
  const bar=(a,b)=>'<span class="jbar"><i style="width:'+Math.min(100,Math.round(a*100/Math.max(1,b)))+'%"></i></span>';
  return '<div class="jobs" aria-label="'+esc(L('ui.jobs'))+'">'+p.jobs.map(j=>{
    if(j.kind==='prob'){
      const left=Math.ceil((j.work-j.progress)/Math.max(1,j.rate)),myTurn=i===ME&&s.phase==='ops'&&s.turn===ME&&!pending&&!beat&&!s.mini;
      const w=myTurn?R.blockers(s,ME,{t:'abandon'}):[{k:'turn'}];
      return '<div class="job prob" title="'+esc(pname(j.pid)+' · '+j.progress+'/'+j.work)+'"><b class="jt">'+ic('atom')+'<span>'+esc(pname(j.pid))+'</span></b>'+faces(j)+
        kv('chip','',csum(j),'jc',L('lib.compute'))+bar(j.progress,j.work)+kv('ops','',j.progress+'/'+j.work,'',L('ui.progress'))+kv('clock','',left,'',L('ui.left'))+
        (full?btn('x',L('ui.abandon'),'abandon',{cls:'sm',off:!myTurn||w.length>0,why:w,tip:L('act.abandon')}):'')+'</div>';
    }
    const done=j.plan.rounds-j.left;
    return '<div class="job train" title="'+esc(L('ui.train'))+'"><b class="jt">'+ic('rocket')+'<span>'+L('ui.train')+'</span></b>'+faces(j)+
      kv('chip','',csum(j),'jc',L('lib.compute'))+(full?kv('db','',j.plan.q+'★','jc',L('lib.data')):'')+bar(done,j.plan.rounds)+kv('clock','',j.left,'',L('ui.left'))+
      (full?kv('bolt','','+'+j.plan.gains[0]+'–'+j.plan.gains[5],'cap',L('tip.capGain'))+kv('shield','','+'+(j.plan.align+j.red),'sf',L('tip.safeGain')):'')+'</div>';
  }).join('')+'</div>';
}
function seatInfo(i){
  const p=s.ps[i];
  dialog(esc(nm(i)),logo(p.f)+flag(natOf(p.f)),modelCard(p.model,p.f,'',sotaSeat()===i)+'<p class="kvs">'+kv('coin',L('ui.cash'),p.cash)+kv('share',L('ui.share'),p.share+'%')+kv('crown','AGI',p.agi)+stageTag(p)+'</p>'+
    (jobsView(i,i===ME)||'<p class="usage">'+ic('clock')+'—</p>'),'',{kind:'seat',i});
}
function abandonDlg(pid){
  const j=s.ps[ME].jobs.find(j=>j.kind==='prob'&&j.pid===pid);if(!j)return;
  dialog(esc(L('act.abandon')),ic('atom'),'<p><b>'+esc(pname(j.pid))+'</b></p><p class="kvs">'+kv('ops',L('ui.progress'),j.progress+'/'+j.work+' → 0','bad')+kv('ops',L('ui.ap'),'−1')+'</p><p>'+esc(L('ui.lost'))+'</p>',
    btn('x',L('ui.abandon'),'abandonGo',{cls:'sm go',attrs:'data-pid="'+pid+'"'}),{kind:'abandon',pid});
}
function quitDlg(){
  const j=s.ps[ME].jobs.find(j=>j.kind==='train');if(!j)return;
  dialog(esc(L('act.quit')),ic('rocket'),'<p class="kvs">'+kv('clock',L('ui.left'),j.left)+kv('db','',j.plan.qs.map(q=>q+'★→×').join(' '),'bad',L('lib.data'))+'</p><p>'+esc(L('ui.quitLost'))+'</p>',
    btn('x',L('act.quit'),'quitGo',{cls:'sm go'}),{kind:'quit'});
}
function me(){
  const p=s.ps[ME],v=V(ME),rk=R.ranks(s)[ME],lim=R.serveCap(p),inc=R.incomeLines(s,p);
  const acting=['auction','ops','deploy'].includes(s.phase)&&s.turn===ME;
  return '<section class="mystat'+(acting?' turn':'')+'" aria-label="'+esc(L('ui.me'))+'" style="--c:'+color(p.f)+'">'+
    '<div class="who">'+logo(p.f)+'<b class="disp">'+esc(nm(ME))+'</b>'+flag(natOf(p.f))+'</div>'+
    '<div class="cashbig" title="'+esc(L('ui.cash'))+'" '+cqa(ME,'cash')+'>'+ic('coin')+'<em>'+L('ui.cash')+'</em><b>'+rn('me.cash',v.cash)+'</b></div>'+
    '<div class="ms'+(v.share>lim?' bad':'')+'" title="'+esc(L('tip.shareLim',{n:R.C.serve}))+'" '+cqa(ME,'share')+'>'+ic('share')+'<em>'+L('ui.share')+'</em><b>'+rn('me.share',v.share,'%')+'</b><small>/'+lim+'%</small></div>'+
    '<div class="ms agi" title="'+esc('AGI / '+R.C.goal+' · #'+rk)+'" '+cqa(ME,'agi')+'>'+ic('crown')+'<em>AGI</em><b>'+rn('me.agi',v.agi)+'</b><small>#'+rk+'</small></div>'+
    // 一行：本轮预计收入、融资阶段、在做的项目、未完成的合同 / 里程碑。
    '<div class="msx"><button class="ms inc'+(inc.lost?' bad':'')+'" data-act="proj" title="'+esc(L('ui.proj')+': '+projLines(p))+'" aria-label="'+esc(L('ui.proj')+' +'+inc.total)+'">'+ic('trend')+'<em>'+L('ui.income')+'</em><b>+'+inc.total+'</b></button>'+fundTrack(p,ME)+jobBadges(ME)+
    (p.contracts.length?'<span class="obl" aria-label="'+esc(L('ui.obligations'))+'">'+obligations(p)+'</span>':'')+'</div>'+
    modelCard(dmod(ME),p.f,'mine',sotaSeat()===ME,ME)+hitChips(hits,false)+'</section>';
}
// 资源库：人才库 / 算力库 / 数据库 / 市场分析。hl 是正在拍的那一类；live 为真时资源牌可拖进训练台。
function libs(hl,live,market=true){
  const p=s.ps[ME],fc=R.freeCompute(p).map(c=>c.id),ft=R.freeTalents(p),spent=p.spent||[];
  const busyT=t=>!ft.includes(t),busyC=c=>!fc.includes(c.id);
  const jobOfT=t=>p.jobs.find(j=>j.team.includes(t));
  const T=p.talents.map(t=>{
    const b=busyT(t),inL=live&&sel.team.includes(t),full=live&&!b&&!inL&&sel.team.length>=4;
    const j=b&&jobOfT(t),why=b?(j?L(j.kind==='prob'?'ui.inProb':'ui.inTrain'):L('ui.reserved')):full?L('why.teamMax'):'';
    return tok('t',t,face(t)+'<small class="wage" title="'+esc(L('ui.wage'))+'">'+ic('coin')+R.talent(t).wage+'</small>'+stats(R.talent(t)),tokTip('t',t)+(why?' · '+why:''),b?'busy':inL?'in':full?'full':'',live,why);
  }).join('');
  // 每张算力牌都标状态：推理（闲置即在服务市占）/ 训练中 / 攻关中 / 本轮已用 / 租。
  const jobOf=c=>p.jobs.find(j=>j.compute.includes(c.id));
  const cState=c=>{const j=jobOf(c);return p.leased.includes(c.id)?['spent',L('ui.leased')]:p.contracts.some(k=>k.compute.includes(c.id))?['prob',L('ui.reserved')]:j?(j.kind==='prob'?['prob',L('ui.inProb')]:['train',L('ui.inTrain')]):spent.includes(c.id)?['spent',L('ui.spent')]:live&&sel.compute.includes(c.id)?['pick',L('ui.busy')]:['serve',L('ui.serving')]};
  const Cc=p.compute.map(c=>{
    const [k,t]=cState(c),rented=bench.mode==='contract'&&c.from!=null,b=busyC(c)||rented,inL=live&&sel.compute.includes(c.id),full=live&&!b&&!inL&&sel.compute.length>=R.C.slot;
    const why=rented?L('why.ownCompute'):b?t:full?L('why.computeMax',{n:R.C.slot}):'';
    const token=tok('c',c.id,poker(c)+'<small class="badge tr st-'+k+'">'+t+(c.from!=null?' · '+L('ui.rented'):'')+'</small>',tokTip('c',c.id)+' · '+(why||t),b?'busy':inL?'in':full?'full':'',live,why);
    const lease=live?marketLeaseButton(p,c,true):'';
    return lease?'<div class="lease-token">'+token+lease+'</div>':token;
  }).join('');
  // 推理容量：闲置算力（本轮没用过）就是推理；训练台上已放的牌按「开训后」预览。
  const capNow=R.capacity(p),pickV=live?sel.compute.map(id=>p.compute.find(c=>c.id===id)).filter(c=>c&&!spent.includes(c.id)).reduce((n,c)=>n+c.v,0):0,capAfter=Math.max(0,capNow-pickV);
  const inferBox='<div class="infer">'+'<span class="lbl">'+ic('chip')+L('ui.idleHint',{n:capAfter*R.C.serve})+'</span>'+gauge(p,capAfter)+'</div>';
  const Dd=p.data.map(d=>{
    const inL=live&&sel.data.includes(d.id),na=live&&bench.mode!=='train',full=live&&!na&&!inL&&sel.data.length>=R.C.slot;
    const why=na?L(bench.mode==='contract'?'why.contractNoData':'why.probNoData'):full?L('why.dataMax',{n:R.C.slot}):'';
    return tok('d',d.id,stars(d.q),tokTip('d',d.id)+(why?' · '+why:''),na?'na':inL?'in':full?'full':'',live,why);
  }).join('');
  const none='<small class="none">—</small>';
  // 库存 n/上限（项目里的也算）。
  const lim=k=>{const n=k==='data'?R.held[k](p):dv(ME,k,R.held[k](p)),L0=R.LIMIT[k];return '<small class="lim'+(n>=L0?' full':'')+'" title="'+esc(L('ui.limitN',{n:L0}))+'"'+(k==='data'?'':' '+cqa(ME,k))+'>'+n+'/'+L0+'</small>'};
  const mod=(k,icon,title,extra,body,foot='')=>'<section class="lib '+(hl===k?'hl':'')+'" data-lib="'+k+'">'+head(icon,title,extra)+'<div class="tokens">'+(body||none)+'</div>'+foot+'</section>';
  const rivals=s.ps.map((q,i)=>i===ME?'':'<span class="rv0" title="'+esc(nm(i)+' '+q.share+'%')+'">'+logo(q.f)+'<b>'+q.share+'%</b></span>').join('');
  const served=Math.min(p.share,R.serveCap(p));
  const mk=market?'<section class="lib m '+(hl==='market'?'hl':'')+'">'+head('pie',L('lib.market'))+gauge(p)+
    '<div class="kvs">'+kv('chip',L('ui.infer'),R.capacity(p),'cap',L('tip.infer',{n:R.C.serve}))+kv('trend',L('ui.income'),'+'+R.incomeLines(s,p).total,'',L('ui.proj')+': '+projLines(p))+'</div><div class="kvs">'+rivals+'</div></section>':'';
  return '<div class="libs'+(live?' live':'')+'">'+mod('talent','user',L('lib.talent'),lim('talent'),T)+
    mod('compute','chip',L('lib.compute'),lim('compute')+'<small title="'+esc(L('tip.infer',{n:R.C.serve}))+'">'+L('ui.idle')+' '+(pickV?capNow+'→'+capAfter:capNow)+' · '+(capAfter*R.C.serve)+'%</small>',Cc,market?'':inferBox)+mod('data','db',L('lib.data'),lim('data')+'<small '+cqa(ME,'stars')+'>'+dv(ME,'stars',R.stars(p))+'★</small>',Dd)+mk+'</div>';
}
function marketLeaseButton(p,c,compact=false){
  if(s.phase!=='ops'||s.turn!==ME||pending||beat||!R.leaseable(p).includes(c))return '';
  const n=R.leaseCash(s,p,c),w=R.blockers(s,ME,{t:'lease',cid:c.id});
  const tip=L('ui.leaseNow',{n});
  return btn('coin',compact?L('ui.leaseShort'):tip,'lease',{
    cls:compact?'sm market-lease':'sm',num:compact?'+'+n:null,tip,attrs:'data-id="'+c.id+'"',off:w.length>0,why:w
  });
}
const tok=(k,id,inner,tip,state,live,why='')=>{const dis=state==='busy'||state==='full'||state==='na';return '<button class="tok '+state+'" data-act="'+(live?'tok':'tinfo')+'" data-k="'+k+'" data-id="'+id+'" title="'+esc(tip)+'" aria-label="'+esc(tip)+'"'+(live&&!dis?' draggable="true"':'')+(dis?' aria-disabled="true"':'')+(why?' data-why="'+esc(why)+'"':'')+'>'+inner+'</button>'};
const tokTip=(k,id)=>{const p=s.ps[ME];
  if(k==='t')return talentTip(id)+' — '+USE.talent(R.talent(id));
  if(k==='c'){const c=p.compute.find(c=>c.id===id);return L('ui.computeN',{n:c.v})+(c.from!=null?' ('+L('ui.rented')+')':'')+' — '+USE.compute(c.v)}
  const d=p.data.find(d=>d.id===id);return L('ui.dataN',{n:d.q})+' — '+USE.data(d.q)};
function dock(){
  if(view!=='game'||!s||s.phase==='end'||s.phase==='settle'){$('#dock').innerHTML='';return}
  const ph=phoneLayout(),lot=s.phase==='auction'&&s.lots[s.lotIdx];
  const mine=s.phase==='ops'&&s.turn===ME&&!pending&&!beat&&!s.mini;
  if(!mine)sheet=false;
  const hs=document.querySelector('#dock .hand'),hx=hs?hs.scrollLeft:0;
  const lb=libs(lot?lot.kind:null,mine,false);
  let right='<div class="tb-libs">'+lb+'</div>';
  if(s.phase==='ops'){
    // 手机：资源库和训练台收在抽屉里，底部只留「训练 / 攻关」两个键和手牌。
    if(ph)right=(sheet?'<div class="tb-sheet"><div class="tb-sheethd">'+btn('x',L('ui.close'),'sheet',{cls:'sm',attrs:'data-v="0"'})+'</div>'+lb+sBench()+'</div>':'')+
      '<div class="tb-sheetbar">'+btn('rocket',L('ui.train'),'sheet',{cls:'sm',attrs:'data-m="train" data-v="1"',off:!mine,why:[{k:'turn'}]})+btn('atom',L('ui.attack'),'sheet',{cls:'sm',attrs:'data-m="prob" data-v="1"',off:!mine,why:[{k:'turn'}]})+'</div>'+handRow();
    else right+=handRow();
  }
  $('#dock').innerHTML='<div class="tb-dock'+(ph?' ph':'')+(s.phase==='ops'&&s.turn!==ME?' opp':'')+'" data-phase="'+s.phase+'"><div class="tb-mat">'+me()+'</div><div class="tb-right">'+right+'</div></div>';
  // 手牌横向滚动位置跨重绘保留（打出一张后不跳回开头）。
  const hn=document.querySelector('#dock .hand');if(hn&&hx)hn.scrollLeft=hx;
}
// 手牌扇：张数多了就互相叠一点，悬停 / 聚焦时抬起来。
function fanHand(){
  const hand=$('.tb-dock .hand');if(!hand)return;
  const cs=[...hand.querySelectorAll('.hcard')],n=cs.length,cw=152,w=hand.clientWidth-12,ph=phoneLayout();
  hand.style.setProperty('--ov',(n>1&&!ph?Math.max(-(cw-64),Math.min(8,(w-n*cw)/(n-1))):8)+'px');
  cs.forEach((c,i)=>{const m=i-(n-1)/2;c.style.setProperty('--r',(ph?0:m*1.6).toFixed(2)+'deg');c.style.setProperty('--dy',(ph?0:(m*m-((n-1)/2)**2)*.6).toFixed(1)+'px');c.style.setProperty('--z',i)});
}

// ---------- 场景 ----------
function stage(){
  let h;
  // 最后一家的发布拍子（能力跳涨、榜单换位、AGI）放完，才进市占环图。
  const preShare=view==='game'&&s&&s.phase==='settle'&&shareSeen!==s.round&&(!shareSeq||shareSeq.round!==s.round);
  if(preShare&&!cqBusy())shareStart();
  if(view==='setup')h=sSetup();
  else if(view==='replay')h=sReplay();
  else if(s.phase==='auction')h=sAuction(s.lots[s.lotIdx],s.auction);
  else if(s.phase==='ops')h=sOps();
  else if(s.phase==='deploy')h=sDeploy(false);
  else if(s.phase==='settle'&&shareSeen!==s.round)h=sDeploy(!(preShare&&cqBusy()));
  else if(s.phase==='settle')h=sSettle();
  else h=sEnd();
  const key=view+':'+(s?s.round+':'+s.phase+':'+!!s.mini+':'+(shareSeen===s.round):'')+lang;
  const st=$('#stage'),fresh=st.dataset.key!==key;
  st.dataset.key=key;
  // 回看换轮时只换内容，进度条节点留着，拖动不会被打断。
  const rs=!fresh&&view==='replay'&&st.querySelector('.scene.replay');
  if(rs){const t=document.createElement('template');t.innerHTML=h;const n=t.content.firstElementChild,tp=rs.querySelector('.transport'),nt=n.querySelector('.transport');
    [...rs.children].forEach(c=>{if(c!==tp)c.remove()});[...n.children].forEach(c=>{if(c!==nt)rs.insertBefore(c,tp)});
    tp.querySelector('.row').replaceWith(nt.querySelector('.row'));const a=tp.querySelector('.scrub'),b=nt.querySelector('.scrub');a.max=b.max;if(document.activeElement!==a)a.value=b.value;overlay();return}
  if(fresh)fxClear();
  st.innerHTML=h;
  if(view==='game'&&s.phase==='settle'&&shareSeen!==s.round&&shareSeq&&!shareSeq.started&&!shareSeq.done)requestAnimationFrame(shareRun);
  const rl=st.querySelector('.tb-plays');if(rl){rl.scrollTop=rl.scrollHeight;rl.scrollLeft=rl.scrollWidth}
  if(fresh){st.scrollTop=0;if(view!=='replay')scrollTo(0,0)}
  const rb=st.querySelector('[data-act=roll]');if(rb&&rollFocus!==s.round){rollFocus=s.round;rb.focus()}
  const db=st.querySelector('[data-act=droll]');if(db&&document.activeElement!==db&&$('#ov').hidden)db.focus({preventScroll:true});
  document.body.classList.toggle('home',view==='setup');
  if(!fresh)st.querySelectorAll('.scene,.rv,.stamp,.brow,.evcard').forEach(e=>e.style.animation='none');
  st.querySelectorAll('[data-to]').forEach(e=>setTimeout(()=>{e.style.flexGrow=e.dataset.to},60));
  overlay();
}
function overlay(){
  const o=$('#ov');let h='';
  if(view==='game'&&s.phase==='auction'&&evSeen!==s.round&&s.ev){
    const n=R.EV_NAT[s.ev];
    h='<div class="evcard big"><span class="kind">'+ic('flag')+L('ui.round',{n:s.round})+'</span><h2>'+(n?flag(n):'')+esc(evName(s.ev))+'</h2><p class="flavor">'+esc(L('ev.'+s.ev+'.text'))+'</p><p class="eff">'+kv('check','',esc(L('ev.'+s.ev+'.effect')))+'</p>'+btn('check',L('ui.ok'),'evok',{cls:'go'})+'</div>';
  }else if(view==='game'&&s.pend&&s.pend.length&&s.pend[0].seat===ME){h=chooser()}
  else if(view==='game'&&aucDue()){h=aucSummary()}
  else if(view==='game'&&depDue()){
    const done=s.reveals.map(r=>r.seat).concat((s.solves||[]).map(x=>x.seat));
    const last=beat&&s.plays[beat.k]?'<div class="tb">'+logo(s.ps[beat.seat].f)+actBody(s.plays[beat.k])+'</div>':'';
    h='<div class="evcard big phb">'+last+'<span class="kind">'+ic('rocket')+L('ui.round',{n:s.round})+'</span><h2>'+L('ui.phaseTo',{p:L('phase.2')})+'</h2><p class="kvs">'+(done.length?done.map(i=>logo(s.ps[i].f)).join(''):'—')+'</p>'+btn('next',L('ui.continue'),'depok',{cls:'go'})+'</div>';
  }else if(view==='game'&&s.warned.length>warnSeen&&!settleBusy()){
    const i=s.warned[warnSeen],p=s.ps[i];
    h='<div class="evcard big warn" style="--c:'+color(p.f)+'"><span class="kind">'+ic('crown')+'AGI '+p.agi+' / '+R.C.goal+'</span><h2>'+logo(p.f)+esc(nm(i))+'</h2><p class="flavor">'+esc(L('ui.nearWin',{n:R.C.goal}))+'</p>'+btn('check',L('ui.ok'),'warnok',{cls:'go'})+'</div>';
  }
  if(o.dataset.h!==h){o.innerHTML=h;o.dataset.h=h;const t=o.querySelector('h2');o.setAttribute('aria-label',t?t.textContent:'');const b=o.querySelector('.go');if(b)b.focus()}o.hidden=!h;
}
// 拍卖结束 / 进入部署：各一次阶段小结，点「继续」。
const settleBusy=()=>s.phase==='settle'&&(dieShown!==s.round||!(setSeq&&setSeq.round===s.round&&setSeq.free));
const aucDue=()=>s.phase==='ops'&&aucSeen!==s.round&&!(s.pend&&s.pend.length);
const depDue=()=>s.phase==='deploy'&&depSeen!==s.round&&!(s.pend&&s.pend.length);
const blocked=()=>!!(view==='game'&&s&&(s.phase==='auction'&&evSeen!==s.round&&s.ev||s.pend&&s.pend.length&&s.pend[0].seat===ME||aucDue()||depDue()||s.warned.length>warnSeen&&!settleBusy()));
// 弃牌选择：超出上限的那一类全部列出（带属性），新到的标出来；正好选够张数才能确认。
function chooser(){
  const x=s.pend[0],p=s.ps[ME],n=R.over(p,x.kind),ids=R.discardable(p,x.kind),newest=x.kind==='hand'?p.hand.length-1:x.kind==='talent'?p.talents[p.talents.length-1]:x.kind==='compute'?p.compute[p.compute.length-1].id:p.data[p.data.length-1].id;
  dsel=dsel.filter(i=>ids.includes(i));
  const item=id=>{const inner=x.kind==='hand'?'<b class="nm">'+esc(L('card.'+p.hand[id]+'.name'))+'</b><small>'+esc(cardEff(p.hand[id]))+'</small>':x.kind==='talent'?face(id)+'<b>'+esc(tname(id))+'</b>'+stats(R.talent(id))+'<small>'+ic('coin')+R.talent(id).wage+'</small>':x.kind==='compute'?poker(p.compute.find(c=>c.id===id)):stars(p.data.find(d=>d.id===id).q);
    const isNew=id===newest||x.kind==='data'&&p.free&&p.free.id===id;
    return '<button class="dpk '+x.kind+'" data-act="dpk" data-id="'+id+'" aria-pressed="'+dsel.includes(id)+'">'+inner+(isNew?'<span class="tag hi">'+ic('plus')+(x.kind==='data'&&p.free&&p.free.id===id?L('ui.flywheelData',{q:p.free.q}):L('ui.incoming'))+'</span>':'')+'</button>'};
  const kname=x.kind==='hand'?L('kind.hand'):L('lib.'+x.kind);
  return '<div class="evcard big chooser"><span class="kind">'+ic('archive')+R.held[x.kind](p)+'/'+R.LIMIT[x.kind]+'</span><h2>'+esc(L('ui.discardT',{kind:kname}))+'</h2><div class="dpks">'+ids.map(item).join('')+'</div>'+
    btn('archive',L('ui.discardN',{n}),'dgo',{cls:'go',off:dsel.length!==n,why:[dsel.length+'/'+n]})+'</div>';
}

// 开始页：公司按三国分组，组头是圆形国旗 + 国名 + 国家被动。
function sSetup(){
  const groups=R.NATIONS.map(n=>'<section class="natg"><h2 class="nath">'+flag(n)+'<b>'+esc(L('nat.'+n+'.name'))+'</b><small>'+esc(L('nat.'+n+'.perk'))+'</small></h2><div class="firms">'+
    R.FIRMS.map((f,i)=>i).filter(i=>natOf(i)===n).map(i=>{const f=R.FIRMS[i];return '<button class="firm" data-act="firm" data-f="'+i+'" aria-pressed="'+(pick.firm===i)+'" style="--c:'+color(i)+'">'+logo(i)+
      '<b>'+esc(fname(i))+'</b><small>'+esc(fsub(i))+'</small><p>'+ic('plus')+esc(L('firm.'+f.id+'.perk'))+'</p></button>'}).join('')+'</div></section>').join('');
  const opp=Array.from({length:R.MAX_PLAYERS-1},(_,i)=>i+1).map(n=>'<button class="ib" data-act="opp" data-n="'+n+'" aria-pressed="'+(pick.opp===n)+'" title="'+esc(L('ui.oppN',{n}))+'" aria-label="'+esc(L('ui.oppN',{n}))+'">'+ic('bot')+'<b>'+n+'</b></button>').join('');
  return '<section class="scene setup"><div class="sethead"><h1 class="title">'+L('ui.title')+' <small>AGI FRONTIER</small></h1>'+
    '<div class="opp" role="group" aria-label="'+esc(L('ui.opp'))+'"><span class="lbl">'+ic('bot')+L('ui.opp')+'</span>'+opp+'</div>'+btn('play',L('ui.start'),'start',{cls:'go'})+gearBtn()+'</div>'+
    '<div class="natgs">'+groups+'</div></section>';
}

// 插图牌名与引言：拍品大卡和点开小牌时显示，小缩略图上不显示。
const artSub=(k,n)=>{
  const key='art.'+k+'.'+Math.min(k==='data'?5:6,n);
  return '<div class="role">'+esc(L(key+'.name'))+'</div><p class="flavor">'+esc(L(key+'.text'))+'</p>';
};
function lotVisual(lot){return lot.kind==='talent'?face(lot.id):lot.kind==='compute'?poker(lot.card):stars(lot.q)}
const lotName=l=>l.kind==='talent'?tname(l.id):l.kind==='compute'?L('ui.computeN',{n:l.card.v}):L('ui.dataN',{n:l.q});
// 拍卖厅按在场拍品分组；底部资源库高亮当前类别。
function sAuction(lot,a){
  const me=s.ps[ME];
  let sub='',use;
  if(lot.kind==='talent'){const t=R.talent(lot.id);sub='<div class="role">'+esc(trole(lot.id))+'</div>'+stats(t,true)+kv('coin',L('ui.wage'),t.wage,'',L('tip.wage'));use=USE.talent(t)}
  else if(lot.kind==='compute'){use=USE.compute(lot.card.v);sub=artSub('compute',lot.card.v)+'<div class="infwarn">'+billLine(me,R.capacity(me)+lot.card.v)+'</div>'}
  else{use=USE.data(lot.q);sub='<div class="bigstars" aria-label="'+lot.q+'★">'+'<i>★</i>'.repeat(lot.q)+'<i class="off">★</i>'.repeat(R.C.maxStar-lot.q)+'</div>'+artSub('data',lot.q)}
  const myTurn=s.turn===ME&&!blocked()&&!lotShow,min=R.minBid(s);
  // 赢下会超库存上限：提示要弃 1 张（新到的也能弃）。
  const overW=R.held[lot.kind](me)>=R.LIMIT[lot.kind]?'<span class="tag warn" title="'+esc(L('ui.limitN',{n:R.LIMIT[lot.kind]}))+'">'+ic('archive')+L('ui.overWarn')+'</span>':'';
  const high=a.high>=0?'<em>'+L('ui.high')+'</em><span class="big">'+a.bid+'</span>'+logo(s.ps[a.high].f)+'<b class="disp">'+esc(nm(a.high))+'</b>':'<em>'+L('ui.startPrice')+'</em><span class="big start">'+a.cost+'</span>';
  const bids=lotShow?'':s.turn===ME?btn('gavel',L('ui.bid'),'bid',{num:min,tip:L('ui.bid')+' '+min,attrs:'data-amt="'+min+'"',off:!myTurn||me.cash<min,why:lack(min),cls:'turnbtn'})+
    btn('gavel',L('ui.jump'),'bid',{num:min+2,tip:L('ui.jump')+' '+(min+2),attrs:'data-amt="'+(min+2)+'"',off:!myTurn||me.cash<min+2,why:lack(min+2)})+btn('x',L('ui.pass'),'pass',{off:!myTurn})+btn('archive',L('ui.passKind'),'passkind',{off:!myTurn,tip:L('tip.passKind')})+whyTags(lack(min)):
    '<span class="wait">'+logo(s.ps[s.turn].f)+esc(nm(s.turn))+ic('clock')+'</span>';
  const queue=['talent','compute','data'].filter(kind=>s.lots.some(l=>l.kind===kind)).map(kind=>'<div class="qg" title="'+esc(L('lib.'+kind))+'"><span class="qh">'+ic(KIND[kind])+'<b>'+L('kind.'+kind)+'</b></span>'+s.lots.map((l,k)=>{
      if(l.kind!==kind)return '';
      const r=l.result,now=k===s.lotIdx;
      const thumb=l.kind==='talent'?face(l.id):l.kind==='compute'?'<b>'+l.card.v+'</b>':'<b class="star">'+l.q+'★</b>';
      const res=r?(r.seat>=0?logo(s.ps[r.seat].f)+'<b>'+r.price+'</b>':'<small>'+ic('x')+L('ui.unsold')+'</small>'):now?'<small>'+ic('gavel')+L('ui.onBlock')+'</small>':'<small>'+L('ui.startPrice')+'</small><b class="mute">'+l.cost+'</b>';
      return '<div class="q '+(now?'now':r?'done':'')+'" title="'+esc(lotName(l))+'"><span class="ic">'+thumb+'</span><span class="res">'+res+'</span></div>';
    }).join('')+'</div>').join('');
  return table('auction',
    '<div class="lot"><div class="high" aria-live="polite" data-cq="bid">'+high+'</div>'+
    '<article class="lotcard"><div class="vis">'+lotVisual(lot)+'</div><span class="kind">'+ic(KIND[lot.kind])+L('lib.'+lot.kind)+'</span><h2>'+esc(lotName(lot))+'</h2><div>'+sub+'<span class="price">'+ic('coin')+L('ui.startPrice')+' '+a.cost+'</span>'+overW+'</div><p class="usage" title="'+esc(use)+'">'+esc(use)+'</p></article>'+lotResult()+
    '<div class="bids"><span class="mytag">'+aucTag(ME,a,lot)+'</span>'+bids+'</div></div><div class="queue" aria-label="'+esc(L('ui.lots'))+'">'+evChip()+'<span class="lbl qtitle">'+ic('gavel')+L('ui.lots')+'</span>'+queue+'</div>',{a,lot});
}

// 刚结束的拍品：谁拍下、多少钱，或流拍。自己拍下的要点「继续」；只关别人的停一拍自动走，可点掉。
function lotResult(){
  if(!lotShow)return '';
  const list=lotShow.idx.map(k=>s.lots[k]).filter(l=>l&&l.result);
  const it=list.map(l=>{const r=l.result,thumb=l.kind==='talent'?face(l.id):l.kind==='compute'?poker(l.card):stars(l.q);
    return '<div class="lr">'+thumb+'<b>'+esc(lotName(l))+'</b>'+(r.seat>=0?'<span class="tag hi">'+ic('gavel')+L('ui.sold')+'</span>'+logo(s.ps[r.seat].f)+'<b class="disp">'+esc(nm(r.seat))+'</b><span class="big">'+r.price+'</span>':'<span class="tag out">'+ic('x')+L('ui.unsold')+'</span>')+'</div>'}).join('');
  return '<div class="lotres" data-act="lotok" role="button" tabindex="0" aria-live="polite">'+it+btn(lotShow.hold?'check':'next',lotShow.hold?L('ui.continue'):L('ui.skip'),'lotok',{cls:lotShow.hold?'go':'sm'})+'</div>';
}
// 拍卖结束小结：每家拿到了什么、花了多少。
function aucSummary(){
  const rows=s.order.map(i=>{const p=s.ps[i],got=s.lots.filter(l=>l.result&&l.result.seat===i);
    return '<div class="asr" style="--c:'+color(p.f)+'">'+logo(p.f)+'<b class="disp">'+esc(nm(i))+'</b><span class="got">'+(got.map(l=>'<span class="gi" title="'+esc(lotName(l)+' · '+l.result.price)+'">'+(l.kind==='talent'?face(l.id):l.kind==='compute'?poker(l.card):stars(l.q))+'<b>'+ic('coin')+l.result.price+'</b></span>').join('')||'<small>—</small>')+'</span></div>'}).join('');
  return '<div class="evcard big asum"><span class="kind">'+ic('gavel')+L('ui.round',{n:s.round})+'</span><h2>'+L('ui.auctionEnd')+'</h2><div class="asrows">'+rows+'</div>'+btn('next',L('ui.continue'),'aucok',{cls:'go'})+'</div>';
}

// ---------- 操作阶段 ----------
function playLine(x){
  if(x.t==='card'&&!x.d)return L('card.'+x.card+'.effect');
  if(!x.d)return '';
  const d=x.d,p={...d};
  if(d.seat!=null)p.firm=nm(d.seat);
  if(d.pid)p.prob=pname(d.pid);
  if(d.client!=null)p.client=L('client.'+d.client);
  if(d.card)p.cardName=L('card.'+d.card+'.name');
  if(d.k==='fin')p.stage=L('stage.'+d.stage);
  return L('play.'+d.k,p);
}
const playTitle=x=>x.t==='card'?L('card.'+x.card+'.name'):L('act.'+x.t);
function rentPanel(){
  const m=s.mini,mine=s.turn===ME;
  const hist=m.history.map(h=>'<li>'+logo(s.ps[h.seat].f)+'<b>'+esc(nm(h.seat))+'</b>'+(h.t==='offer'?ic('sign')+'<b>'+h.amt+'</b>':h.t==='accept'?ic('check'):ic('x'))+'</li>').join('');
  const buyer=m.renter===ME,tooHigh=buyer&&counter>s.ps[ME].cash;
  const canCounter=m.history.length<3;
  const title=L(m.initiator===m.owner?'card.lend.name':'card.rent.name');
  const acts=mine?btn('check',L('ui.accept'),'raccept',{cls:'go',num:m.amt,off:m.renter===ME&&s.ps[ME].cash<m.amt,why:m.renter===ME?lack(m.amt):[]})+
    '<span class="stepper">'+btn('down','','cdown',{cls:'sm',tip:'−1'})+'<b>'+counter+'</b>'+btn('up','','cup',{cls:'sm',tip:'+1',off:buyer&&counter>=s.ps[ME].cash})+'</span>'+
    btn('sign',L('ui.counter'),'rcounter',{off:!canCounter||tooHigh,why:canCounter?lack(counter):[L('why.offers')]})+btn('x',L('ui.reject'),'rreject'):
    '<span class="wait">'+logo(s.ps[s.turn].f)+esc(nm(s.turn))+ic('clock')+'</span>';
  return '<div class="nego panel" role="dialog" aria-label="'+esc(title)+'"><h3>'+ic('sign')+'<span>'+esc(title)+'</span><small>'+m.history.filter(h=>h.t==='offer').length+'/3</small></h3>'+
    '<div class="negobody">'+poker(m.card)+'<div><p>'+logo(s.ps[m.renter].f)+'<b>'+esc(nm(m.renter))+'</b>'+ic('right')+logo(s.ps[m.owner].f)+'<b>'+esc(nm(m.owner))+'</b></p>'+
    kv('coin',L('ui.offer'),m.amt)+'<ol class="hist">'+hist+'</ol></div></div><div class="row">'+acts+'</div></div>';
}
// 牌堆：最大的一张在最上面，角标是张数，旁边是总数；点开可移出单张。
function pile(k,list,top,total){
  const SL=R.C.slot;
  return '<div class="stackrow" data-drop="'+k+'">'+(list.length?'<button class="stack'+(settle&&settle[0]===k?' landed':'')+'" data-act="stack" data-k="'+k+'" style="--n:'+list.length+'" title="'+esc(total)+'" aria-label="'+esc(L('ui.openPile')+' '+total)+'">'+top+'<span class="cnt">'+list.length+'/'+SL+'</span></button>':'<span class="well">'+ic('plus')+'</span>')+'<span class="total">'+total+'</span></div>';
}
function sBench(){
  const p=s.ps[ME],myTurn=s.turn===ME&&!pending&&!beat&&!s.mini,prob=bench.mode==='prob',order=bench.mode==='contract';
  const pb=prob&&R.PROBLEMS.find(x=>x.id===bench.pid);
  const well='<span class="well">'+ic('plus')+'</span>';
  const team='<div class="wells team" data-drop="t">'+sel.team.map(t=>tok('t',t,face(t)+stats(R.talent(t)),tokTip('t',t),settle==='t'+t?'landed':'',true)).join('')+well.repeat(Math.max(0,4-sel.team.length))+'</div>';
  const cs=sel.compute.map(id=>p.compute.find(c=>c.id===id)).sort((a,b)=>b.v-a.v),ds=sel.data.map(id=>p.data.find(d=>d.id===id)).sort((a,b)=>b.q-a.q);
  const x=order?R.contractBreakdown(s,ME,contractCfg())||{computePoints:0}:prob?R.attackPlan(s,ME,bench.pid,sel.team,sel.compute):R.plan(s,ME,sel.team,sel.compute,sel.data),has=sel.team.length>0;
  const tr=p.jobs.find(j=>j.kind==='train'),atk=p.jobs.filter(j=>j.kind==='prob');
  const modes='<div class="modes" role="tablist">'+btn('rocket',L('ui.train'),'mode',{attrs:'data-m="train" role="tab" aria-selected="'+(bench.mode==='train')+'"',cls:'sm tab',num:tr?tr.left:null,tip:L('ui.train')+(tr?' · '+L('ui.left')+' '+tr.left:'')})+
    btn('atom',L('ui.attack'),'mode',{attrs:'data-m="prob" role="tab" aria-selected="'+prob+'"',cls:'sm tab',num:atk.length||null,tip:L('ui.attack')+(atk.length?' × '+atk.length:'')})+btn('sign',L('tab.contracts'),'mode',{attrs:'data-m="contract" role="tab" aria-selected="'+order+'"',cls:'sm tab',num:p.contracts.length||null,tip:L('ui.contractBench')})+'</div>';
  if(bench.mode==='train'&&tr)return '<section class="panel bench run" id="line">'+modes+trainRun(tr)+'</section>';
  const slots='<div class="slots'+(prob||order?' two':'')+'">'+
    '<div class="slot">'+head('user',L('ui.team'),'<small>'+sel.team.length+'/4</small>')+team+'</div>'+
    '<div class="slot">'+head('chip',L('lib.compute'))+pile('c',cs,cs.length?poker(cs[0]):'',(order?x.computePoints:x.C)+'')+'</div>'+
    (prob||order?'':'<div class="slot">'+head('db',L('lib.data'),sel.data.length?'<b title="'+esc(L('tip.dataQ'))+'">'+x.q+'★</b>':'')+pile('d',ds,ds.length?stars(ds[0].q):'',ds.length?'→ '+x.q+'★':'0★')+'</div>')+'</div>';
  if(order){
    const a=contractCfg(),c=s.offers[a.i],w=c?R.blockers(s,ME,a):[{k:'pickContract'}];
    return '<section class="panel bench" id="line">'+modes+(c?head('sign',esc(orderName(c))):'')+slots+
      (c?orderStats(c,x)+contrib(x,true):'')+'<div class="launch"><span class="lbtn">'+
      btn('x',L('ui.clear'),'clear',{cls:'sm',off:!(sel.team.length||sel.compute.length)})+
      btn('sign',L('ui.sign'),'launch',{cls:'go',off:!myTurn||w.length>0,tip:[L('ui.signContract'),...whyText(w)].join(' · ')})+'</span></div></section>';
  }
  const metric=(icon,name,v,cls,tip)=>'<div class="metric '+cls+'" title="'+esc(tip)+'"><em>'+ic(icon)+name+'</em><span class="v">'+v+'</span></div>';
  const fee='<div class="metric fee" title="'+esc(L('tip.fee',{w:x.wages,s:x.surcharge,d:x.discount}))+'"><em>'+ic('coin')+L('ui.fee')+'</em><span class="v">'+x.cost+'</span><small>'+L('ui.wage')+' '+x.wages+(x.surcharge?' + '+x.surcharge:'')+' − '+L('ui.disc')+' '+x.discount+'</small></div>';
  let fore,lw,rule='';
  if(prob){
    const need=pb?x.need:0,mc=p.model?p.model.cap:0;
    fore=metric('bolt',L('ui.need'),pb?'≥'+need:'–',pb?(mc>=need?'cap':'bad'):'',L('tip.need'))+
      metric('ops',L('ui.rate'),pb&&has?x.rate+'<small>/'+x.work+'</small>':'–','',L('tip.rate'))+
      metric('clock',L('ui.rounds'),pb&&has&&x.rate>0?x.rounds:'–','',L('ui.rounds'))+
      metric('crown','AGI',pb?'+'+x.agi:'–','agi','AGI')+fee;
    lw=s.mini||pending?[{k:'turn'}]:pb?R.blockers(s,ME,{t:'attack',pid:pb.id,team:sel.team,compute:sel.compute}):[{k:'pickProb'}];
  }else{
    const maxG=Math.max(...x.gains,1);
    const dist='<div class="dist" title="'+esc(L('tip.dist'))+'">'+x.gains.map((g,k)=>'<div><b>'+(has?'+'+g:'')+'</b><span style="height:'+(has?Math.round(100*g/Math.max(6,maxG)):4)+'%"></span><i>'+(k+1)+'</i></div>').join('')+'</div>';
    // 一行规则 + 瓶颈：数据定上限，研究和算力定潜力；按 D6 = 4 时卡住增幅的那一项标出来。
    // 数据一条链：原始星级 → 有效星级 → 上限 2q → 公司 / 组合加成 → 显示的增幅区间。
    rule=has&&sel.data.length?contrib(x):
      '<div class="gainrule lim-data" role="img" title="'+esc(L('ui.noDataGain'))+'" aria-label="'+esc(L('ui.noDataGain'))+'">'+ic('db')+ic('x')+'</div>';
    fore=metric('clock',L('ui.rounds'),has?x.rounds:'–','',L('ui.rounds'))+metric('bolt',L('ui.cap'),has?'+'+x.gains[0]+'–'+x.gains[5]:'–','cap',L('tip.capGain'))+dist+
      metric('shield',L('ui.safe'),has?'+'+x.align:'–','sf',L('tip.safeGain'))+fee;
    lw=s.mini||pending?[{k:'turn'}]:R.blockers(s,ME,{t:'train',team:sel.team,compute:sel.compute,data:sel.data});
  }
  // 推理预警：投进去的算力本轮不能做推理。
  const after=prob?Math.max(0,R.capacity(p)-x.C):x.capAfter,short=p.share>after*R.C.serve;
  const warn='<div class="infwarn '+(short?'bad':'')+'" title="'+esc(L('tip.inferAfter',{a:R.capacity(p),b:after,l:after*R.C.serve,s:p.share}))+'">'+ic(short?'skull':'chip')+
    '<span>'+L('ui.inferLine')+' <b>'+R.capacity(p)+' → '+after+'</b></span><span>'+L('ui.serves')+' <b>'+after*R.C.serve+'%</b></span><span>'+L('ui.shareNow')+' <b>'+p.share+'%</b></span>'+
    (short?'<strong>'+L('ui.lose',{n:p.share-after*R.C.serve})+'</strong>':'')+billLine(p,after)+'</div>';
  const combos=prob?'':'<div class="combos">'+[['ER','eng','res','cap'],['RS','res','safe','safe'],['ES','eng','safe','time']].map(([id,a,b,e])=>'<span class="combo '+(x.combos.includes(id)?'on':'off')+'" title="'+esc(L('tip.combo'))+'">'+L('stat.'+a+'1')+'+'+L('stat.'+b+'1')+'<b>'+L('combo.'+id)+'</b></span>').join('')+'</div>';
  const go=prob?btn('atom',L('ui.attackGo'),'launch',{cls:'go',off:!(myTurn&&x.valid),why:lw}):btn('play',L('ui.trainGo'),'launch',{cls:'go',off:!(myTurn&&x.valid),why:lw});
  return '<section class="panel bench" id="line">'+modes+(prob?attempts():'')+(prob?'<h4 class="sub">'+ic('plus')+L('ui.newAttempt')+(pb?' · '+esc(pname(pb.id)):'')+'</h4>':'')+slots+'<div class="fore">'+fore+'</div>'+(prob?'':rule)+warn+
    '<div class="launch">'+combos+'<span class="lbtn">'+btn('x',L('ui.clear'),'clear',{cls:'sm',off:!(sel.team.length+sel.compute.length+sel.data.length),why:[L('why.emptyBench')]})+whyTags(lw)+go+'</span></div></section>';
}
// 本轮经常性收入预估。
function billLine(p,cap){
  const b=R.forecast(s,p,cap),now=R.forecast(s,p,R.capacity(p));
  return '<span class="bill" data-cap="'+cap+'" title="'+esc(L('ui.bill'))+'">'+ic('ledger')+'<b>'+L('ui.billLine',{s:b.served,i:b.income,a:b.agi})+'</b>'+(b.income!==now.income?'<small>('+(b.income-now.income)+')</small>':'')+'</span>';
}
// 增幅构成：能力 =（研究 + ⌊算力÷2⌋ + D6）÷2，数据星级×2 封顶，再加组合 / 特长；对齐 =（安全 + 数据星级）÷2 再加成。
// 每段宽度按它往括号里加的点数画，超过数据上限的部分打斜纹（白费）。
function contrib(x,order=false){
  const sg=(cls,icn,n,lab,txt)=>n>0?'<i class="sg '+cls+'" style="flex:'+n+'" title="'+esc(lab+' '+(txt||n))+'">'+(n>1?ic(icn):'')+'<b>'+(txt||n)+'</b></i>':'';
  const row=(cls,icn,lab,segs,waste,res,tip)=>'<div class="cbrow '+cls+'" title="'+esc(tip)+'"><span class="cl">'+ic(icn)+lab+'</span><div class="ctrack">'+segs+waste+'</div><span class="cres">'+res+'</span></div>';
  if(order)return '<div class="contrib" aria-label="'+esc(L('ui.contrib'))+'">'+
    row('tm','ops',L('ui.rate'),sg('cmp','chip',x.compute,L('lim.compute'))+sg('eng','eng',x.engineering,L('stat.eng'))+sg('res','bolt',x.model,L('ui.cap')),'',
      '<b class="out">'+x.rate+'</b>',L('tip.contractRate'))+'</div>';
  const LIM_IC={data:'db',res:'res',compute:'chip'},h=Math.floor(x.C/2),tot=x.R+h+6,keep=Math.min(100,(2*x.ceil+1)*100/tot);
  const bonus=x.gains[0]-Math.max(1,Math.min(Math.floor((1+x.R+h)/2),x.ceil)),ab=x.align-Math.floor((x.S+x.q)/2);
  return '<div class="contrib lim-'+x.limit+'" aria-label="'+esc(L('ui.contrib'))+'">'+
    row('cap','bolt',L('ui.cap'),sg('res','res',x.R,L('lim.res'))+sg('cmp','chip',h,L('lim.compute')+' '+x.C+'÷2')+sg('d6','dice',1,'D6')+sg('d6 var','dice',5,'D6','–6'),
      keep<100?'<span class="waste" style="left:'+keep.toFixed(1)+'%" title="'+esc(L('tip.waste'))+'"></span>':'',
      '<small>÷2</small><span class="lim" title="'+esc(L('tip.dataCap',{raw:x.qs.map(q=>q+'★').join('+'),q:x.q}))+'">'+ic('db')+L('ui.limit')+' '+x.ceil+'</span>'+(bonus?'<span class="bo" title="'+esc(L('tip.combo'))+'">+'+bonus+'</span>':'')+
      '<b class="out">+'+x.gains[0]+(x.gains[5]>x.gains[0]?'–'+x.gains[5]:'')+'</b><b class="bn">'+ic(LIM_IC[x.limit])+L('ui.bottleneck')+' '+L('lim.'+x.limit)+'</b>',L('tip.contribCap'))+
    row('sf','shield',L('ui.safe'),sg('sfs','shield',x.S,L('stat.safe'))+sg('dat','db',x.q,L('lim.data'),x.q+'★'),'',
      '<small>÷2</small>'+(ab?'<span class="bo" title="'+esc(L('tip.combo'))+'">+'+ab+'</span>':'')+'<b class="out">+'+x.align+'</b>',L('tip.contribSafe'))+
    // 工期 = 工作量 ÷（算力 + 工程 + 3），最少 2 轮；工+安组合再减 1。
    row('tm','clock',L('ui.rounds'),sg('cmp','chip',x.C,L('lim.compute'))+sg('eng','eng',x.E,L('stat.eng'))+sg('d6','ops',3,L('ui.baseRate')),'',
      '<small>'+L('ui.work')+' '+x.work+' ÷ '+(x.C+x.E+3)+'</small>'+(x.combos.includes('ES')?'<span class="bo" title="'+esc(L('tip.combo'))+'">−1</span>':'')+'<b class="out">'+L('ui.nRounds',{n:x.rounds})+'</b>',L('tip.contribTime'))+'</div>';
}
// 部署后的市占变化：一张居中的大环图从旧份额转到新份额，旁边逐家列 旧 → 新 和增减。
function shareShift(a,b){
  // 弧段从 shareSeq.view（演到哪一步的市占）画起，JS 逐家把它推到新值；榜单在重排那一步之前按旧市占排。
  const seq=shareSeq&&shareSeq.round===s.round?shareSeq:null,v=seq?seq.view:b,vs=v.reduce((x,y)=>x+y,0),k=vs>100?100/vs:1;
  let o=0;const so=sotaSeat(),sum=b.reduce((x,y)=>x+y,0);
  const arcs=s.ps.map((p,i)=>{const l=v[i]*k,h='<circle class="arc" data-seat="'+i+'" pathLength="100" cx="50" cy="50" r="36" style="--c:'+color(p.f)+';stroke-dasharray:'+l+' 100;stroke-dashoffset:'+(-o)+'" data-l="'+l+'" data-o="'+o+'"><title>'+esc(nm(i)+' '+a[i]+'% → '+b[i]+'%')+'</title></circle>';o+=l;return h}).join('');
  const by=seq&&!seq.ranked?a:b;
  const rows=s.ps.map((_,i)=>i).sort((x,y)=>by[y]-by[x]||x-y).map((i,k)=>{const p=s.ps[i],d=b[i]-a[i],cut=s.shareRaw[i]-p.share;
    return '<div class="shrow'+(i===ME?' me':'')+'" data-seat="'+i+'" style="--c:'+color(p.f)+';animation-delay:'+(.1+k*.06)+'s">'+logo(p.f)+'<b class="nm">'+(p.model?esc(mname(p.model)):esc(nm(i)))+'</b><span class="so">'+(so===i?sotaTag('mini'):'')+'</span><span class="kvs">'+capSafe(p.model)+'</span>'+
      '<span class="fromto">'+a[i]+'%'+ic('right')+'<b>'+rn((i===ME?'me':'s'+i)+'.share',b[i],'%')+'</b></span><span class="dl '+(d>0?'up':d<0?'dn':'')+'">'+(seq&&!seq.done?'':d?ic(d>0?'up':'down')+Math.abs(d)+'%':'–')+'</span>'+
      (cut>0?'<span class="tag warn" title="'+esc(L('tip.capped'))+'">'+ic('chip')+'−'+cut+'%</span>':'')+'</div>'}).join('');
  return '<div class="shift" data-act="shift-finish" title="'+esc(L('ui.skip'))+'" aria-label="'+esc(L('ui.share'))+'"><div class="donut" style="--arc-time:'+D(800)+'ms"><svg viewBox="0 0 100 100" role="img" aria-label="'+esc(s.ps.map((p,i)=>nm(i)+' '+b[i]+'%').join(', '))+'"><circle class="ring" cx="50" cy="50" r="36"/>'+arcs+'</svg>'+
    '<span class="mid" title="'+esc(L('ui.share'))+'">'+ic('pie')+'<b>'+sum+'%</b></span></div><div class="shrows">'+rows+'</div></div>';
}
// 正在跑的训练：团队、算力、数据、进度、剩余轮数、预计能力 / 对齐、何时完工、放弃训练。
function trainRun(j){
  const p=s.ps[ME],csum=j.compute.map(id=>p.compute.find(c=>c.id===id)).filter(Boolean).reduce((n,c)=>n+c.v,0),done=j.plan.rounds-j.left;
  const base=[p.model,...p.shelf].filter(Boolean).reduce((b,m)=>!b||m.cap>b.cap?m:b,null),bc=base?base.cap:0,bs=base?base.safe:0;
  const myTurn=s.phase==='ops'&&s.turn===ME&&!pending&&!beat&&!s.mini,w=myTurn?R.blockers(s,ME,{t:'quit'}):[{k:'turn'}];
  return '<div class="trun"><div class="jfaces big">'+j.team.map(t=>'<span title="'+esc(talentTip(t))+'">'+face(t)+stats(R.talent(t))+'</span>').join('')+'</div>'+
    '<div class="kvs">'+kv('chip',L('lib.compute'),csum,'cap')+kv('db',L('lib.data'),j.plan.qs.map(q=>q+'★').join(' ')+' → '+j.plan.q+'★')+'</div>'+
    '<div class="tprog"><span class="jbar"><i style="width:'+Math.round(done*100/j.plan.rounds)+'%"></i></span>'+kv('clock',L('ui.left'),L('ui.nRounds',{n:j.left}))+'</div>'+
    '<div class="kvs">'+kv('bolt',L('ui.predCap'),bc+' → '+(bc+j.plan.gains[0])+(j.plan.gains[5]>j.plan.gains[0]?'–'+(bc+j.plan.gains[5]):''),'cap',L('tip.capGain'))+kv('shield',L('ui.predSafe'),bs+' → '+(bs+j.plan.align+j.red),'sf',L('tip.safeGain'))+'</div>'+
    contrib(j.plan)+'<p class="when" title="'+esc(L('ui.doneAt',{r:s.round+j.left-1}))+'">'+ic('rocket')+'<b>'+(s.round+j.left-1)+'</b></p>'+
    '<div class="row">'+btn('x',L('act.quit'),'quit',{cls:'sm',off:w.length>0,why:w})+'</div></div>';
}
// 攻关中的各道题：题目、团队、算力、进度 / 工作量、预计轮数、同题对手进度、放弃。
function attempts(){
  const p=s.ps[ME],list=p.jobs.filter(j=>j.kind==='prob');if(!list.length)return '';
  const myTurn=s.phase==='ops'&&s.turn===ME&&!pending&&!beat&&!s.mini;
  return '<div class="atts">'+list.map(j=>{
    const csum=j.compute.map(id=>p.compute.find(c=>c.id===id)).filter(Boolean).reduce((n,c)=>n+c.v,0),left=Math.ceil((j.work-j.progress)/Math.max(1,j.rate));
    const w=myTurn?R.blockers(s,ME,{t:'abandon',pid:j.pid}):[{k:'turn'}];
    const riv=s.ps.map((q,i)=>i===ME?'':q.jobs.filter(x=>x.kind==='prob'&&x.pid===j.pid).map(x=>'<span class="atk" title="'+esc(nm(i)+' '+x.progress+'/'+x.work)+'">'+logo(q.f)+'<i style="width:'+Math.min(100,x.progress*100/x.work)+'%"></i></span>').join('')).join('');
    return '<div class="att"><b class="jt">'+ic('atom')+'<span>'+esc(pname(j.pid))+'</span></b><span class="jfaces">'+j.team.map(t=>'<span title="'+esc(tname(t))+'">'+face(t)+'</span>').join('')+'</span>'+
      kv('chip','',csum,'jc',L('lib.compute'))+'<span class="jbar"><i style="width:'+Math.min(100,Math.round(j.progress*100/j.work))+'%"></i></span>'+kv('ops','',j.progress+'/'+j.work,'',L('ui.progress'))+kv('clock','',left,'',L('ui.rounds'))+
      (riv?'<span class="riv" title="'+esc(L('ui.rivalProg'))+'">'+riv+'</span>':'')+btn('x','','abandon',{cls:'sm',attrs:'data-pid="'+j.pid+'"',off:w.length>0,why:w,tip:L('act.abandon')})+'</div>'}).join('')+'</div>';
}
// 市场：每家已部署模型 + 市占饼图（含未占领）。
function pie(shares){
  const sum=shares.reduce((a,b)=>a+b,0),seg=shares.map((v,i)=>({v,i,c:color(s.ps[i].f),t:nm(i)+' '+v+'%'})).concat([{v:Math.max(0,100-sum),c:'var(--bg2)',t:L('ui.unserved')+' '+Math.max(0,100-sum)+'%'}]);
  let a=-Math.PI/2;const r=40,P=(t)=>[50+r*Math.cos(t),50+r*Math.sin(t)].map(n=>n.toFixed(2)).join(' ');
  const paths=seg.filter(x=>x.v>0).map(x=>{const b=a+x.v/100*Math.PI*2,big=b-a>Math.PI?1:0;
    const d=x.v>=100?'M50 10a40 40 0 1 1 0 80a40 40 0 1 1 0-80z':'M50 50L'+P(a)+'A40 40 0 '+big+' 1 '+P(b)+'z';a=b;
    return '<path d="'+d+'" fill="'+x.c+'"'+(x.i!=null?' data-seat="'+x.i+'"':'')+'><title>'+esc(x.t)+'</title></path>'}).join('');
  return '<svg class="pie" viewBox="0 0 100 100" role="img" aria-label="'+esc(seg.map(x=>x.t).join(', '))+'">'+paths+'<circle cx="50" cy="50" r="17" fill="var(--card)"/></svg>';
}
// 常驻市场块：模型榜（按能力排名；模型名、能力、对齐、市占、可服务上限）+ 市占饼图。
// 模型榜按显示中的能力排（capR 跟着变化队列走，换名次那一拍行会滑到新位置，见 flipRun）。
function board(shares=s.ps.map((p,i)=>dv(i,'share',p.share))){
  const so=sotaSeat(),cr=i=>dv(i,'capR',s.ps[i].model?s.ps[i].model.cap:-1),sf=i=>dv(i,'safe',s.ps[i].model?s.ps[i].model.safe:0);
  const order=s.ps.map((_,i)=>i).sort((a,b)=>cr(b)-cr(a)||sf(a)-sf(b)||a-b),cur=cqCur&&cqCur.seat;
  const rows=order.map((i,k)=>{const p=s.ps[i],dm=dmod(i),cap=R.serveCap(p),short=shares[i]>cap,mv=cqCur&&cur===i&&(cqCur.kind==='rank'?' mover':cqCur.kind==='model'?' big':'');
    return '<div class="lbrow'+(i===ME?' me':'')+(mv||'')+'" data-seat="'+i+'" style="--c:'+color(p.f)+'" title="'+esc(nm(i))+'"><span class="rk">'+(cr(i)>=0?k+1:'–')+'</span>'+logo(p.f)+'<b>'+(dm?esc(mname(dm)):'—')+'</b>'+(so===i?sotaTag('mini'):'')+
      '<span class="kvs">'+capSafe(dm,i)+'</span><span class="pct'+(short?' bad':'')+'" title="'+esc(L('ui.share')+' / '+L('ui.serves'))+'">'+shares[i]+'%<small>/'+cap+'%</small></span></div>'}).join('');
  return '<section class="mkt" aria-label="'+esc(L('ui.leader'))+'">'+pie(shares)+'<div class="lbrows">'+rows+'</div></section>';
}
function market(shares=s.ps.map(p=>p.share)){
  const rows=s.ps.map((p,i)=>'<div class="mrow" style="--c:'+color(p.f)+'">'+logo(p.f)+'<b>'+(p.model?esc(mname(p.model)):'—')+'</b><span class="pct">'+shares[i]+'%</span><span class="kvs">'+capSafe(p.model)+'</span></div>').join('');
  return '<div class="market">'+pie(shares)+'<div class="mrows">'+rows+'<div class="mrow rest"><i></i><b>'+L('ui.unserved')+'</b><span class="pct">'+Math.max(0,100-shares.reduce((a,b)=>a+b,0))+'%</span></div></div></div>';
}
const rewardIcon=k=>({cash:'coin',agi:'crown',data:'db',compute:'chip'})[k];
function orderStats(c,x){
  return '<div class="kvs">'+kv('ops','',x.done+'/'+x.work,'',L('ui.progress'))+kv('chip','',x.computePoints+'/≥'+x.minCompute,x.computeMet?'':'bad',L('req.computePoints',{n:x.minCompute}))+
    (x.minCap?kv('bolt','','≥'+x.minCap,x.modelMet?'':'bad',L('ui.cap')):'')+kv('clock','',x.rounds??'–',x.rounds!=null&&s.round+x.rounds-1>x.deadline?'bad':'',L('ui.rounds'))+
    kv('flag','','R'+x.deadline,'',L('ui.due'))+kv(rewardIcon(c.rew.k),'',esc(rewText(c.rew)),'',L('ui.rew'))+kv('skull','',esc(penText(c.pen)),'bad',L('ui.pen'))+'</div>';
}
function offerCard(k,i,held){
  const myTurn=s.turn===ME&&!pending&&!beat&&!s.mini;
  return '<div class="offer '+(held?'mine':'')+'" data-act="kinfo" data-i="'+i+'" role="button" tabindex="0" title="'+esc(orderName(k))+'" aria-label="'+esc(orderName(k))+'">'+
    '<b class="kc">'+(held?ic('check'):'')+esc(orderName(k))+'</b>'+
    '<span class="kreq">'+ic('chip')+esc(orderReq(k))+'</span>'+
    '<span class="krew">'+ic(rewardIcon(k.rew.k))+esc(rewText(k.rew))+'</span>'+
    '<span class="kcl">'+kv('ops','',held?k.done+'/'+k.work:k.work,'',L('ui.work'))+kv('clock','',held?left(k):k.term,'',L('ui.term'))+kv('skull','',esc(penText(k.pen)),'bad',L('ui.pen'))+'</span>'+
    (held?'':btn('sign',L('ui.selectOrder'),'kselect',{cls:'sm',tip:L('tip.selectOrder',{name:orderName(k)}),attrs:'data-i="'+i+'"',off:!myTurn}))+'</div>';
}
// 难题门槛按公司特长算（智不谱 −3）；被特长改过时原门槛划掉。
const needOf=pb=>R.attackPlan(s,ME,pb.id,[],[]).need;
const needTag=(pb,mc)=>{const n=needOf(pb);return kv('bolt','',(n!==pb.cap?'<s>≥'+pb.cap+'</s> ':'')+'≥'+n,mc>=n?'cap':'bad',L('tip.need'))};
function probList(){
  const p=s.ps[ME],mc=p.model?p.model.cap:0;
  return '<div class="probs">'+R.PROBLEMS.map(pb=>{
    const by=s.solved[pb.id],open=s.problems.includes(pb.id);
    const atk=s.ps.map((q,i)=>q.jobs.filter(j=>j.kind==='prob'&&j.pid===pb.id).map(j=>'<span class="atk" title="'+esc(nm(i)+' '+j.progress+'/'+j.work)+'">'+logo(q.f)+'<i style="width:'+Math.min(100,j.progress*100/j.work)+'%"></i></span>').join('')).join('');
    return '<div class="prob '+(open?'':'done ')+(bench.pid===pb.id?'sel ':'')+(mc>=needOf(pb)?'ok':'')+'" data-act="pinfo" data-pid="'+pb.id+'" data-need="'+needOf(pb)+'" role="button" tabindex="0" title="'+esc(pname(pb.id))+'">'+
      '<b>'+esc(pname(pb.id))+'</b><span class="kvs">'+needTag(pb,mc)+kv('ops','',pb.work,'',L('tip.work'))+kv('crown','','+'+R.attackPlan(s,ME,pb.id,[],[]).agi,'agi','AGI')+'</span>'+
      (by!=null?'<span class="tag out">'+logo(s.ps[by].f)+ic('check')+'</span>':atk)+'</div>'}).join('')+'</div>';
}
function sOps(){return table('ops',opsFelt())}
// 对手回合的桌面中央：谁在行动（标识、名字、剩余行动），以及这一步做了什么（卡面 / 团队 / 目标 / 前 → 后）。点它看详情；可跳过、可快进。
function actBody(x){
  const p=s.ps[x.seat],d=x.d||{},team=d.team?'<span class="jfaces big">'+d.team.map(t=>'<span title="'+esc(tname(t))+'">'+face(t)+'</span>').join('')+'</span>':'';
  const fx=(x.fx||[]).filter(f=>f.k!=='ap').map(f=>'<li>'+logo(s.ps[f.seat].f)+'<em>'+L('fx.'+f.k)+'</em><span>'+f.from+'</span>'+ic('right')+'<b class="'+(f.to>f.from?'up':'dn')+'">'+f.to+'</b></li>').join('');
  let main='';
  if(x.t==='card'||x.t==='sell'){const c=x.card,k=R.CARDS[c];
    main='<div class="card hcard big'+(k.fin?' fin':'')+'"><div class="hd"><b class="nm">'+esc(L('card.'+c+'.name'))+'</b><span class="cost">'+ic('coin')+k.cost+'</span></div><p class="eff">'+esc(x.t==='sell'?L('ui.sell')+' +'+R.C.sell:L('card.'+c+'.effect'))+'</p></div>'+
      (x.target!=null?'<span class="tgt">'+ic('right')+logo(s.ps[x.target].f)+'<b>'+esc(nm(x.target))+'</b></span>':'');
  }else if(d.k==='train')main=team+'<span class="kvs">'+kv('chip',L('lib.compute'),d.c,'cap')+kv('db',L('lib.data'),d.q+'★')+kv('clock',L('ui.rounds'),d.r)+'</span>';
  else if(d.k==='attack'||d.k==='abandon')main='<b class="pn">'+ic('atom')+esc(pname(d.pid))+'</b>'+team+'<span class="kvs">'+(d.k==='attack'?kv('chip',L('lib.compute'),d.c,'cap')+kv('ops',L('ui.rate'),d.rate+'/'+d.work):kv('ops',L('ui.progress'),d.n+'/'+d.work+' → 0','bad'))+'</span>';
  else if(d.k==='quit')main='<b class="pn">'+ic('rocket')+L('act.quit')+'</b>'+team;
  else if(d.k==='contract'){const c=s.ps[x.seat].contracts.find(c=>c.id===d.id);main='<b class="pn">'+ic('sign')+esc(L('client.'+d.client))+'</b>'+(c?'<span class="kvs">'+kv('check',L('ui.req'),esc(orderReq(c)))+kv('coin',L('ui.rew'),esc(rewText(c.rew)))+'</span>':'')}
  else if(x.t==='end')main='<b class="pn">'+ic('flag')+L('act.end')+'</b>';
  return (x.t==='card'||x.t==='sell'?'':'<h3>'+esc(playTitle(x))+'</h3>')+main+(x.d&&x.t!=='end'?'<p class="pl">'+esc(playLine(x))+'</p>':'')+(fx?'<ul class="fx">'+fx+'</ul>':'');
}
// 训练台是否可以直接开训 / 攻关（手机上固定底栏的主键随之变成开训 / 攻关）。
function benchReady(){
  if(!(s.phase==='ops'&&s.turn===ME&&!pending&&!beat&&!s.mini))return false;
  if(bench.mode==='contract')return !R.blockers(s,ME,contractCfg()).length;
  return bench.mode==='prob'?!!bench.pid&&R.attackPlan(s,ME,bench.pid,sel.team,sel.compute).valid&&!R.blockers(s,ME,{t:'attack',pid:bench.pid,team:sel.team,compute:sel.compute}).length:
    R.plan(s,ME,sel.team,sel.compute,sel.data).valid&&!R.blockers(s,ME,{t:'train',team:sel.team,compute:sel.compute,data:sel.data}).length;
}
const WHEN={redteam:'rocket',cloud:'ledger',market:'clock',lend:'clock'};
const needMet=c=>R.canPlay({...s,ps:s.ps.map((q,i)=>i===ME?{...q,cash:1e9}:q)},ME,c);
function needChip(c){
  const need=L('card.'+c+'.need'),none=need===L('card.hunt.need'),ok=none||needMet(c),tip=L('ui.needCond')+'：'+need+(none?'':' · '+(ok?L('ui.met'):L('ui.notMet')));
  return '<span class="mchip need '+(none?'none':ok?'ok':'no')+'" title="'+esc(tip)+'" aria-label="'+esc(tip)+'" role="img">'+ic(ok?'check':'x')+'</span>';
}
// 手牌（底部右）：不能打的牌照样能变卖；打出键置灰并写明原因。
function handRow(){
  const p=s.ps[ME],myTurn=s.turn===ME&&!pending&&!beat&&!s.mini;
  const hand=p.hand.map((c,hi)=>{const k=R.CARDS[c],w=myTurn?R.blockers(s,ME,{t:'card',card:c}):[{k:'turn'}],ok=myTurn&&R.canPlay(s,ME,c)&&!w.some(x=>x.k==='ap');
    // 手牌：固定区块——牌名 + 费用 / 效果（最多 3 行，全文在点开的弹窗里）/ 条件与时机两枚小签 / 不能打的原因（预留一行）/ 打出 + 变卖。
    const need=L('card.'+c+'.need'),when=L('card.'+c+'.when');
    return '<div class="card hcard'+(k.fin?' fin':'')+'" data-act="info" data-card="'+c+'" tabindex="0" role="button" aria-label="'+esc(L('card.'+c+'.name'))+'">'+
      '<div class="hd"><b class="nm">'+esc(L('card.'+c+'.name'))+'</b><span class="cost" title="'+esc(L('ui.cost'))+'">'+ic('coin')+k.cost+'</span></div>'+
      '<p class="eff" title="'+esc(cardEff(c))+'">'+esc(cardEff(c,true))+'</p>'+
      // 条件：一枚图标签——满足是绿勾，不满足是红叉，无条件是灰勾；时机：立即是闪电，其余是钟 / 火箭 / 账本。全文在悬停与读屏里。
      '<div class="meta">'+needChip(c)+'<span class="mchip when" title="'+esc(L('ui.when')+'：'+when)+'" aria-label="'+esc(L('ui.when')+'：'+when)+'" role="img">'+ic(WHEN[c]||'bolt')+'</span></div>'+
      '<div class="whyline">'+(myTurn&&!ok?whyTags(w.slice(0,1)):'')+'</div>'+
      '<div class="acts">'+btn('play',L('ui.play'),'play',{attrs:'data-card="'+c+'"',off:!ok,why:w,cls:'go'})+(sellArm===hi?btn('check',L('ui.confirm'),'sell',{num:'+'+R.C.sell,tip:L('ui.sell')+' +'+R.C.sell,attrs:'data-card="'+c+'" data-hi="'+hi+'"',cls:'sellb arm'}):btn('coin',L('ui.sell'),'sell',{num:'+'+R.C.sell,tip:L('ui.sell')+' +'+R.C.sell,attrs:'data-card="'+c+'" data-hi="'+hi+'"',off:!myTurn,why:[{k:'turn'}],cls:'sellb'}))+'</div></div>'}).join('');
  const turnbox='<div class="turnbox"><span class="kv" title="'+esc(L('ui.ap'))+'"><em>'+L('ui.ap')+'</em><span class="pips">'+Array.from({length:Math.max(R.C.ap,p.ap)},(_,k)=>'<i class="'+(k<p.ap?'on':'')+'"></i>').join('')+'</span></span>'+(benchReady()?btn(bench.mode==='contract'?'sign':bench.mode==='prob'?'atom':'play',L(bench.mode==='contract'?'ui.sign':bench.mode==='prob'?'ui.attackGo':'ui.trainGo'),'launch',{cls:'go tlaunch'}):'')+btn('flag',L('ui.end'),'end',{cls:'turnbtn'+(benchReady()?' second':''),off:!myTurn,why:R.blockers(s,ME,{t:'end'})})+'</div>';
  return '<div class="handrow"><small class="lim hlim'+(p.hand.length>=R.LIMIT.hand?' full':'')+'" title="'+esc(L('ui.hand')+' · '+L('ui.limitN',{n:R.LIMIT.hand}))+'" '+cqa(ME,'hand')+'>'+ic('cards')+dv(ME,'hand',p.hand.length)+'/'+R.LIMIT.hand+'</small><div class="hand" aria-label="'+esc(L('ui.hand'))+'">'+(hand||'<span class="lbl">'+ic('cards')+'—</span>')+'</div>'+turnbox+'</div>';
}

function sDeploy(after){
  const ev=depEvents(),n=after||s.phase!=='deploy'?ev.length:revN(),cur=n<ev.length?ev[n]:null;
  // 已揭晓的完工事件：顶上一排小牌；正在揭晓的那一个：中央大卡（revCard）。
  const reveals=ev.map((r,k)=>{
    if(k>=n)return '';
    const p=s.ps[r.seat],h='<h3>'+logo(p.f)+esc(nm(r.seat))+'</h3>';
    if(r.kind==='solve')return '<div class="rv solve" data-k="'+k+'" style="--c:'+color(p.f)+'">'+ic('atom','big')+h+'<div class="delta"><b>'+esc(pname(r.pid))+'</b>'+kv('crown','AGI','+'+r.agi,'agi')+'</div></div>';
    const mm=p.shelf.find(m=>m.cap===r.cap&&m.safe===r.safe)||(p.model&&p.model.cap===r.cap&&p.model.safe===r.safe?p.model:null);
    return '<div class="rv" data-k="'+k+'" style="--c:'+color(p.f)+'">'+die(r.roll)+h+(mm?'<b class="mn">'+ic('rocket')+esc(mname(mm))+'</b>':'')+'<div class="delta">'+kv('bolt','','+'+r.gain,'cap',L('ui.cap'))+kv('shield','','+'+r.align,'sf',L('ui.safe'))+'</div><div class="res">'+capSafe(r)+'</div></div>';
  }).join(''),solves='';
  const stamps=(s.launches||[]).map(l=>{const p=s.ps[l.seat];return '<div class="stamp '+(l.m?'':'shelved')+'" style="--c:'+color(p.f)+'">'+logo(p.f)+(l.m?'<span class="tag hi">'+ic('rocket')+L('ui.publish')+'</span><b>'+esc(mname(l.m))+'</b>'+capSafe(l):'<span class="tag">'+ic('archive')+L('ui.shelve')+'</span>')+'</div>'}).join('');
  if(cur)return table('deploy','<div class="tb-fl-dep">'+(reveals?'<div class="reveals">'+reveals+'</div>':'')+'<div class="rvstage">'+revCard(cur)+'</div></div>');
  let decide='';
  if(!after&&s.phase==='deploy'){
    if(s.turn===ME){
      const p=s.ps[ME];
      if(cand==null||!p.shelf.some(m=>m.id===cand))cand=p.shelf.reduce((b,m)=>!b||m.cap>b.cap?m:b,null).id;
      decide='<div class="decide">'+(p.model?'<div class="cand cur"><span class="tag">'+ic('rocket')+L('ui.live')+'</span><b>'+esc(mname(p.model))+'</b><span class="kvs">'+capSafe(p.model)+'</span></div>':'')+
        p.shelf.map(m=>'<div class="cand" data-act="cand" data-id="'+m.id+'" aria-pressed="'+(cand===m.id)+'" role="button" tabindex="0"><label><span class="tag">'+ic('sign')+'</span><input data-name="'+m.id+'" value="'+esc(names[m.id]??mname(m))+'" maxlength="18" aria-label="'+esc(L('ui.modelName'))+'"></label><span class="kvs">'+capSafe(m)+kv('skull','',R.doomFaces(s,m.cap-m.safe),R.doomFaces(s,m.cap-m.safe)?'gapw':'',L('tip.doomFaces',{g:m.cap-m.safe}))+'</span></div>').join('')+
        (()=>{const m=p.shelf.find(m=>m.id===cand),now=R.frontier(s),aft=R.frontier({...s,ps:s.ps.map((q,i)=>i===ME?{...q,model:m}:q)});
          // 发布键写明发布哪一个：模型名、能力 / 对齐、灭世面数变化；下面一行说明骰面怎么来的。
          return '<div class="decbtn">'+btn('rocket',L('ui.publishX',{m:names[m.id]??mname(m)}),'publish',{cls:'go',tip:L('ui.publishX',{m:names[m.id]??mname(m)})+' · '+L('ui.cap')+' '+m.cap+' / '+L('ui.safe')+' '+m.safe})+
            '<span class="dooml'+(aft.faces>now.faces?' bad':'')+'" title="'+esc(L('tip.doomRule',{f:[...Array(30).keys()].find(g=>R.doomFaces(s,g)>0)}))+'">'+ic('skull')+now.faces+' → '+aft.faces+'/20<small>'+esc(L('ui.doomWhy',{g:aft.gap,c:3}))+'</small></span>'+
            btn('archive',L('ui.shelveKeep'),'shelve',{tip:L('tip.shelve')})+'</div>'})()+'</div>';
    }else if(s.turn>=0)decide='<span class="wait">'+logo(s.ps[s.turn].f)+esc(nm(s.turn))+ic('clock')+'</span>';
  }
  const before=after?s.shareBefore:s.ps.map(p=>p.share),to=after?s.shareMid:null;
  // 市占：重分配前 → 后两张饼图（与常驻市场块同一个组件）。
  const empty=!reveals&&!solves?'<div class="rv hidden">'+ic('archive')+'<h3>—</h3></div>':'';
  return table(after?'share':'deploy','<div class="tb-fl-dep"><div class="reveals'+(ev.length>4?' many':'')+'">'+reveals+solves+empty+'</div>'+
    '<div class="bottom">'+(stamps?'<div class="stamps">'+stamps+'</div>':'')+decide+(after?shareShift(before,to)+(!shareSeq||shareSeq.done?'<div class="row">'+btn('ledger',L('ui.toSettle'),'share-ok',{cls:'go'})+'</div>':''):board())+'</div></div>');
}

let sTab='dice';
// ---------- 结算：一拍一家一项 ----------
// 发布的最后一家：能力跳涨 → 榜单换位 → 发布 AGI（pubBeats）；然后市占环图；然后按行动顺序逐家入账：
//   收入（资金 旧 → 新，明细：服务市占、基础、国家、事件）· 每份合同（✓ 奖励 / ✗ 罚款）· AGI（服务、特长、SOTA）
// 每拍 1100ms（1×）。全部入账后 D20 才能掷；掷完危机 / 外溢再各一拍；最后结算榜按名次滑到新位置。
let setSeq=null;
function pubBeats(now){
  const l=(s.launches||[]).at(-1);if(!l||!l.m)return;
  const i=l.seat,ch=['cap','safe','capR'].map(k=>({key:i+'.'+k,k,from:seen[i+'.'+k],to:now[i+'.'+k]})).filter(c=>c.from!==c.to);
  const n=cqLines(i).agi.filter(x=>['deploy','aligned','milestone'].includes(x.src)).reduce((a,x)=>a+x.n,0);
  if(n)ch.push({key:i+'.agi',k:'agi',from:seen[i+'.agi'],to:seen[i+'.agi']+n});
  for(const c of ch)seen[c.key]=c.to;
  if(ch.length)cqBeats({[i]:ch},false);
}
function setBuild(){
  const r=s.report,q=setSeq={round:s.round,shown:{},ledger:false,free:false,d20:false},its=[];
  for(const i of s.order){
    const p=s.ps[i],row=r.rows.find(x=>x.seat===i),sh=q.shown[i]={inc:false,ct:0,agi:false},mine=[];
    let c=seen[i+'.cash'],a=seen[i+'.agi'],st=seen[i+'.stars'];
    const inc=Object.entries(row.lines).filter(([k,v])=>k!=='contract'&&v),ni=inc.reduce((n,[,v])=>n+v,0);
    mine.push({seat:i,kind:'set',icon:'coin',title:L('ui.income'),lines:[{icon:'share',t:L('ui.served')+' '+row.served+'%',bad:row.capped>0}].concat(inc.map(([k,n])=>({t:L('flow.'+k),n}))),ch:[{key:i+'.cash',k:'cash',from:c,to:c+ni}],on:()=>{sh.inc=true}});c+=ni;
    row.contracts.forEach((ct,j)=>{const ch=[];
      if(ct.ok){const n=ct.rew&&ct.rew.n;
        if(ct.rew&&ct.rew.k==='cash'){ch.push({key:i+'.cash',k:'cash',from:c,to:c+n});c+=n}
        else if(ct.rew&&ct.rew.k==='agi'){ch.push({key:i+'.agi',k:'agi',from:a,to:a+n});a+=n}
        else if(ct.rew&&ct.rew.k==='data'){ch.push({key:i+'.stars',k:'stars',from:st,to:st+n});st+=n}
        else if(ct.rew&&ct.rew.k==='compute'&&i===ME){const k0=seen[i+'.compute'];ch.push({key:i+'.compute',k:'compute',from:k0,to:k0+1})}}
      else{const n=Math.min(c,ct.pen.n);if(n){ch.push({key:i+'.cash',k:'cash',from:c,to:c-n});c-=n}}
      mine.push({seat:i,kind:'set',icon:ct.ok?'check':'x',ok:ct.ok,title:ct.client!=null?L('client.'+ct.client):L('flow.contract'),lines:[{t:ct.ok?rewText(ct.rew)||L('ui.met'):penText(ct.pen),bad:!ct.ok}],ch,on:()=>{sh.ct=j+1}})});
    const ag=row.items.filter(x=>['serve','perk','sota'].includes(x.src));
    if(ag.length||a!==p.agi)mine.push({seat:i,kind:'set',icon:'crown',title:'AGI',lines:ag.map(x=>({t:agiLabel(x),n:x.n})),ch:[{key:i+'.agi',k:'agi',from:a,to:p.agi}],on:()=>{sh.agi=true}});
    else sh.agi=true;
    // 收尾对齐真值：最后一拍里的资金 / 数据 = 引擎结算后的数。
    for(const [k,real] of [['cash',p.cash],['stars',R.stars(p)]]){const last=mine.filter(it=>it.ch.some(x=>x.k===k)).at(-1);if(last)last.ch.find(x=>x.k===k).to=real}
    for(const k of ['cash','agi','stars','compute'])if(i+'.'+k in seen)seen[i+'.'+k]=k==='cash'?p.cash:k==='agi'?p.agi:k==='stars'?R.stars(p):R.held.compute(p);
    its.push(...mine);
  }
  if(!its.length){q.ledger=true;return}
  its.at(-1).end=()=>{q.ledger=true;if(phoneLayout())sTab='dice'};
  if(phoneLayout())sTab='ledger';
  its.forEach(it=>{it.dur=D(1100);cqPush(it)});
}
function setD20(){
  const q=setSeq,r=s.report,now=watched(),its=[];q.d20=true;
  const ch=(i,ks)=>ks.map(k=>({key:i+'.'+k,k,from:seen[i+'.'+k],to:now[i+'.'+k]})).filter(c=>c.from!==c.to);
  if(r.event==='crisis'&&r.frontier.seat>=0){const c=ch(r.frontier.seat,['cash','share']);if(c.length)its.push({seat:r.frontier.seat,kind:'set',icon:'skull',title:L('frontier.crisis.name'),lines:[],ch:c})}
  if(r.event==='spill'){const c=s.ps.flatMap((_,i)=>ch(i,['cash']));if(c.length)its.push({seat:-1,kind:'set',icon:'share',title:L('frontier.spill.name'),lines:[],ch:c})}
  for(const k in now)seen[k]=now[k];
  if(!its.length){q.free=true;return}
  its.at(-1).end=()=>{q.free=true};
  its.forEach(it=>{it.dur=D(1100);cqPush(it)});
}
// 当前这一拍的大字幕：谁 · 哪一项 · 旧 → 新（跳涨）· 明细。
function setCap(it){
  const p=it.seat>=0?s.ps[it.seat]:null,c=it.ch.find(c=>!c.quiet),k=c?c.k:'cash';
  const lines=(it.lines||[]).map(x=>'<span class="ln'+(x.bad?' bad':x.n<0?' dn':'')+'">'+(x.icon?ic(x.icon):'')+esc(x.t)+(x.n!=null?'<b>'+(x.n<0?'−':'+')+Math.abs(x.n)+'</b>':'')+'</span>').join('');
  const nums=it.seat<0?'':it.ch.filter(c=>!c.quiet).map(c=>'<span class="ft"><s>'+fmtV(c.k,c.from)+'</s>'+ic('right')+'</span>'+cnt(CQI[c.k]||'coin',c.k==='agi'?'AGI':L(CQL[c.k]||'ui.cash'),c.from,c.to,it.t0,D(450),c.to<c.from?'dn':'',c.k==='share'?'%':c.k==='stars'?'★':'')).join('');
  return '<div class="setcap'+(it.ok===false?' bad':'')+'" style="--c:'+(p?color(p.f):'var(--ink)')+'" role="status">'+(p?logo(p.f)+'<b class="nm">'+esc(nm(it.seat))+'</b>':'')+
    '<span class="t">'+ic(it.icon||CQI[k])+'<b>'+esc(it.title||'')+'</b></span>'+nums+(it.seat<0?it.ch.map(c=>'<span class="ln">'+logo(s.ps[+c.key.split('.')[0]].f)+'<b>'+dText(c.k,c.from,c.to)+'</b></span>').join(''):'')+(lines?'<span class="lns">'+lines+'</span>':'')+'</div>';
}
function sSettle(){
  const r=s.report,q=setSeq&&setSeq.round===s.round?setSeq:null,led=!q||q.ledger,free=!q||q.free,cur=cqCur&&cqCur.kind==='set'?cqCur:null;
  const shownOf=i=>q&&q.shown?q.shown[i]||{}:{inc:true,ct:99,agi:true};
  const seats=free?r.rows.slice().sort((a,b)=>r.rankAfter[a.seat]-r.rankAfter[b.seat]).map(x=>x.seat):s.order.slice();
  // 行内小字增量：结算中只给当前这一拍的增量（和顶部字幕一致），全部入账后才显示本轮合计。
  const bd=(i,k,tot)=>{if(free)return tot||'';const c=cur&&cur.seat===i&&cur.ch.find(c=>c.k===k);return c?'<small class="'+(c.to<c.from?'dn':'up')+'">'+dText(k,c.from,c.to)+'</small>':''};
  const rows=seats.map((i,k)=>{
    const x=r.rows.find(y=>y.seat===i),p=s.ps[i],d=r.rankBefore[i]-r.rankAfter[i],sh=shownOf(i),v=V(i);
    const ct=x.contracts.slice(0,sh.ct).map(c=>'<span class="ctag '+(c.ok?'up':'bad')+'" title="'+esc((c.client!=null?L('client.'+c.client):L('flow.contract'))+' · '+(c.ok?rewText(c.rew)||L('ui.met'):penText(c.pen)))+'">'+ic(c.ok?'check':'x')+(c.ok?esc(rewText(c.rew)||L('ui.met')):esc(penText(c.pen)))+'</span>').join('');
    return '<div class="brow'+(cur&&cur.seat===i?' now':'')+(i===ME?' me':'')+'" data-seat="'+i+'" style="--c:'+color(p.f)+'"><span class="rk">'+(free?r.rankAfter[i]+(d>0?ic('up','up'):d<0?ic('down','dn'):''):'')+'</span>'+
      '<span class="nm">'+logo(p.f)+esc(nm(i))+'</span>'+
      '<span class="cell '+(sh.inc&&x.capped?'bad':'')+'" title="'+esc(L('tip.served',{c:x.capacity*R.C.serve}))+'">'+(sh.inc?x.served+'%'+(x.capped?'<small>−'+x.capped+'</small>':''):'…')+'</span>'+
      '<span class="cell cash" title="'+esc(L('ui.cash'))+'" '+cqa(i,'cash')+'>'+rn('b'+i+'.cash',v.cash)+bd(i,'cash',sh.inc&&'<small class="up">+'+x.income+'</small>')+'</span>'+
      '<span class="cts">'+ct+'</span>'+
      '<span class="items">'+(free?x.items.map(agiChip).join(''):'')+'</span>'+
      '<span class="agi" '+cqa(i,'agi')+'>'+rn('b'+i+'.agi',v.agi)+bd(i,'agi',sh.agi&&'<small class="'+(x.agi<0?'dn':'up')+'">'+(x.agi<0?'−':'+')+Math.abs(x.agi)+'</small>')+'</span>'+
      (free?'<details class="bst"'+(i===ME&&phoneLayout()?' open':'')+'><summary title="'+esc(L('ui.statement'))+'">'+ic('ledger')+'<span>'+L('ui.statement')+'</span><b class="'+(p.cash<p.cash0?'dn':'up')+'">'+(p.cash<p.cash0?'−':'+')+Math.abs(p.cash-p.cash0)+'</b></summary>'+
      statement(p,'<p class="chain">'+ic('share')+esc(L('ui.chain',{a:(s.shareBefore||[])[i]??'–',b:x.raw,c:x.share,d:x.served}))+'</p>'+(x.capped?'<p class="lost">'+ic('chip')+esc(L('ui.lostIncome',{n:x.capped,c:x.lostCash}))+'</p>':''))+'</details>':'')+'</div>';
  }).join('');
  const sw=r.sota>=0?'<div class="sotaw" style="--c:'+color(s.ps[r.sota].f)+'">'+sotaTag()+(r.sotaPrev>=0&&r.sotaPrev!==r.sota?logo(s.ps[r.sotaPrev].f)+ic('right'):'')+logo(s.ps[r.sota].f)+'<b>'+esc(mname(r.sotaModel))+'</b><small>'+esc(nm(r.sota))+'</small></div>':'';
  const hd='<div class="brow hd"><span>#</span><span></span><span title="'+esc(L('ui.served'))+'" aria-label="'+esc(L('ui.served'))+'">'+ic('share')+'</span><span>'+ic('coin')+L('ui.cash')+'</span><span>'+ic('sign')+L('tab.contracts')+'</span><span>'+ic('crown')+L('ui.agiItems')+'</span><span class="agi">AGI</span></div>';
  const fr=r.frontier,done=!s.rolling&&dieShown===r.round;
  const who='<div class="roller" title="'+esc(L('tip.frontierRule'))+'">'+logo(s.ps[r.roller].f)+'<b>'+esc(nm(r.roller))+'</b>'+(fr.seat>=0?sotaTag('mini'):'')+'<span class="tag">'+ic('dice')+(fr.seat>=0?L('ui.sotaRoll'):L('ui.firstRoll'))+'</span></div>';
  const why=fr.seat>=0?'<div class="fr">'+capSafe(s.ps[fr.seat].model)+kv('skull','',fr.gap,'',L('tip.gap'))+'</div>':'';
  const legend='<div class="legend"><span><i class="d"></i>'+fr.faces+'</span><span><i class="c"></i>'+(fr.seat>=0?3:0)+'</span><span><i class="s"></i>2</span></div>';
  const eff={doom:L('frontier.doom.eff'),crisis:L('frontier.crisis.eff',{firm:fr.seat>=0?nm(fr.seat):''}),spill:L('frontier.spill.eff'),calm:L('frontier.calm.eff')}[r.event];
  const card='<div class="evcard '+r.event+'"><span class="kind">'+ic('skull')+'D20</span><h2>'+L('frontier.'+r.event+'.name')+'</h2><p class="flavor">'+esc(L('frontier.'+r.event+'.'+r.text))+'</p><p class="eff">'+esc(eff)+'</p></div>';
  const two=!phoneLayout(),stabs=two?'':'<div class="tabs" role="tablist">'+btn('dice','D20','stab',{cls:'sm tab',attrs:'data-t="dice" role="tab" aria-selected="'+(sTab==='dice')+'"'})+btn('ledger',L('ui.statement'),'stab',{cls:'sm tab',attrs:'data-t="ledger" role="tab" aria-selected="'+(sTab==='ledger')+'"'})+'</div>';
  const brd='<div class="board">'+hd+rows+'</div>';
  const skip=cqBusy()&&!free?btn('next',L('ui.skip'),'setskip',{cls:'sm'}):'';
  const top=(cur?setCap(cur):sw)+skip;
  return table('settle','<div class="tb-fl-set"><div class="tb-set-top">'+stabs+top+'</div><div class="tb-set-body '+(two?'both':sTab)+'">'+(two||sTab==='dice'?
    '<div class="panel d20 '+(done?r.event:'')+(led?'':' wait')+'"><h3>'+ic('skull')+'<span>D20</span></h3>'+who+
    (s.rolling?'<div class="poly idle" role="img" aria-label="D20"><span>?</span></div>':'<div class="poly '+(done?'done':'rolling')+'" role="img" aria-label="D20'+(done?' = '+r.d20:'')+'"><span>'+(done?r.d20:'')+'</span></div>')+
    faces(fr,done?r.d20:0)+legend+why+
    (s.rolling?(!led?'':r.roller===ME?btn('dice',L('ui.roll'),'roll',{cls:'go'}):'<span class="wait">'+logo(s.ps[r.roller].f)+ic('clock')+'</span>'):done?card+(free?btn('play',s.end?L('ui.final'):L('ui.next'),'next',{cls:'go'}):''):'')+'</div>':'')+(two||sTab==='ledger'?brd:'')+'</div></div>');
}

function sEnd(){
  const e=s.end,rk=R.ranks(s);
  const standings=s.ps.map((p,i)=>i).sort((a,b)=>rk[a]-rk[b]).map(i=>'<div class="stamp" style="--c:'+color(s.ps[i].f)+'"><b>'+rk[i]+'</b>'+logo(s.ps[i].f)+'<b>'+esc(nm(i))+'</b>'+kv('crown','AGI',s.ps[i].agi)+(s.hist.some(h=>h.sota===i)?'<span class="sota mini" title="'+esc(L('tip.sota'))+'">'+ic('sota')+'<b>'+esc(L('ui.sotaHeld',{n:s.hist.filter(h=>h.sota===i).length}))+'</b></span>':'')+'</div>').join('');
  const hero=e.type==='doom'?'<div class="hero">'+ic('skull')+'<span class="big">'+L('frontier.doom.name')+'</span><span>'+L('ui.round',{n:e.round})+'</span></div>':
    '<div class="hero">'+ic('crown','crown')+logo(s.ps[e.winner].f)+'<span class="big">'+esc(nm(e.winner))+'</span><span>'+(e.type==='win'?L('ui.winGoal',{n:R.C.goal}):L('ui.winTime',{n:R.C.maxRound}))+' · AGI '+s.ps[e.winner].agi+' · '+L('ui.round',{n:e.round})+'</span></div>';
  return '<section class="scene end '+(e.type==='doom'?'doomed':'')+'">'+hero+'<div class="standings">'+standings+'</div><div class="row">'+btn('play',L('ui.replay'),'replay',{cls:'go'})+btn('refresh',L('ui.again'),'again')+'</div></section>';
}

// ---------- 终局回看：AGI 曲线逐轮推进，关键时刻 + 当轮 AGI 账目 ----------
function momentText(m){
  const p={...m.p};
  if(m.seat>=0)p.firm=nm(m.seat);
  if(p.ev)p.ev=evName(p.ev);
  if(p.pid)p.prob=pname(p.pid);
  if(p.client!=null)p.client=L('client.'+p.client);
  if(p.m)p.name=mname(p.m);
  if(p.stage)p.stageName=L('stage.'+p.stage);
  return L('moment.'+m.type,p);
}
function moments(){
  const list=s.moments.filter(m=>m.type!=='event').map(m=>({...m}));
  const b=s.best;
  if(b.jump)list.push({round:b.jump.round,type:'jump',seat:b.jump.seat,p:{n:b.jump.gain,cap:b.jump.cap}});
  if(b.lot)list.push({round:b.lot.round,type:'lot',seat:b.lot.seat,p:{n:b.lot.price,lot:lotName({kind:b.lot.lot.kind,id:b.lot.lot.id,card:{v:b.lot.lot.v},q:b.lot.lot.q})}});
  return list.sort((a,b)=>a.round-b.round);
}
const MICON={sota:'sota',raise:'coin',first:'rocket',contract:'sign',crisis:'skull',spill:'share',doom:'skull',win:'crown',jump:'bolt',lot:'gavel',solve:'atom'};
// 回看：可控的逐轮查看器。数据全部来自 s.hist[r].snaps（每轮结算后的快照）。
const RMET=[['agi','crown','AGI'],['cap','bolt','ui.cap'],['safe','shield','ui.safe'],['share','share','ui.share'],['compute','chip','rm.compute'],['stars','db','rm.stars'],['cash','coin','ui.cash'],['income','up','ui.income'],['spend','down','rm.spend'],['doom','skull','rm.doom']];
const RSUB={compute:[['compute','chip','rs.total'],['infer','bot','ui.infer'],['train','eng','ui.train']],spend:[['all','ledger','rs.all'],['auction','gavel','rs.auction'],['fees','sign','rs.fees'],['card','cards','rs.cards'],['penalty','x','rs.pen']]};
const SPEND={auction:['auction'],fees:['fee','rent'],card:['card'],penalty:['penalty']};
// 收入 = 本轮各类流水里的正项之和，支出 = 负项之和；两者相减正好等于本轮资金变化。
function rval(sn,m,sub){
  const f=sn.flow,ks=m==='spend'&&sub&&sub!=='all'?SPEND[sub]:Object.keys(f);
  if(m==='compute')return sn[sub||'compute'];
  if(m==='income')return ks.reduce((n,k)=>n+Math.max(0,f[k]),0);
  if(m==='spend')return -ks.reduce((n,k)=>n+Math.min(0,f[k]||0),0);
  return sn[m];
}
function sReplay(){
  const H=s.hist,N=H.length,k=Math.max(Math.min(replay.step,N),N?1:0),m=replay.m,sub=replay.sub[m],at=replay.hov&&replay.hov<=k?replay.hov:k;
  const doom=m==='doom',ser=doom?[H.map(h=>h.faces)]:s.ps.map((_,i)=>H.map(h=>rval(h.snaps[i],m,sub)));
  const all=ser.flat().concat(doom?H.map(h=>h.d20):[]),lo=Math.min(0,...all),top=Math.max(1,...all,m==='agi'?R.C.goal:0,doom?20:0);
  const W=innerWidth<900?360:600,Ht=240,X=r=>36+(r-1)*(W-56)/Math.max(1,N-1),Y=v=>Ht-22-(v-lo)*(Ht-40)/(top-lo);
  const col=i=>doom?'var(--doom)':color(s.ps[i].f);
  const lines=ser.map((v,i)=>{const pts=v.slice(0,k).map((y,r)=>X(r+1)+','+Y(y)).join(' ');
    return '<polyline points="'+pts+'" fill="none" stroke="'+col(i)+'" stroke-width="'+(i===ME||doom?4.5:2.5)+'" opacity="'+(i===ME||doom?1:.8)+'" stroke-linejoin="round"/>'+
      (k?'<circle cx="'+X(at)+'" cy="'+Y(v[at-1])+'" r="'+(i===ME?6:4)+'" fill="'+col(i)+'"/>':'')}).join('');
  const rolls=doom?H.slice(0,k).map((h,r)=>'<circle cx="'+X(r+1)+'" cy="'+Y(h.d20)+'" r="5" class="roll '+(h.event==='doom'?'hit':'')+'"/>').join(''):'';
  const ticks=H.map((_,r)=>'<text x="'+X(r+1)+'" y="'+(Ht-4)+'" class="ax" text-anchor="middle">'+(r+1)+'</text>').join('');
  const axis='<line x1="30" y1="'+Y(0)+'" x2="'+(W-14)+'" y2="'+Y(0)+'" class="base"/><text x="2" y="'+(Y(top)+4)+'" class="ax">'+top+'</text>'+(lo<0?'<text x="2" y="'+(Y(lo)+4)+'" class="ax">'+lo+'</text>':'')+
    (m==='agi'?'<line x1="30" y1="'+Y(R.C.goal)+'" x2="'+(W-14)+'" y2="'+Y(R.C.goal)+'" class="goal"/>':'')+ticks;
  const cursor=k?'<line x1="'+X(at)+'" y1="10" x2="'+X(at)+'" y2="'+(Ht-22)+'" class="cur"/>':'';
  const hits=H.slice(0,k).map((_,r)=>'<rect data-act="rhov" data-r="'+(r+1)+'" x="'+(X(r+1)-(W-56)/Math.max(1,N-1)/2)+'" y="0" width="'+(W-56)/Math.max(1,N-1)+'" height="'+Ht+'" fill="transparent"/>').join('');
  const lab=RMET.find(x=>x[0]===m);
  const legend=k?(doom?'<span class="kv" title="'+esc(L('ui.doom'))+'">'+ic('skull')+'<b>'+H[at-1].faces+'<small>/20</small></b></span><span class="kv" title="D20">'+ic('dice')+'<em>D20</em><b>'+H[at-1].d20+'</b></span>':
    ser.map((v,i)=>({i,v:v[at-1]})).sort((a,b)=>b.v-a.v).map(o=>'<span class="lg'+(o.i===ME?' me':'')+'" style="--c:'+col(o.i)+'">'+logo(s.ps[o.i].f)+'<em>'+esc(nm(o.i))+'</em><b>'+o.v+'</b></span>').join('')):'';
  const tabs='<div class="rtabs" role="tablist">'+RMET.map(([id,icn,key])=>btn(icn,key==='AGI'?'AGI':L(key),'rmet',{cls:'sm tab',attrs:'data-m="'+id+'" role="tab" aria-selected="'+(m===id)+'"'})).join('')+'</div>'+
    (RSUB[m]?'<div class="rsub">'+RSUB[m].map(([id,icn,key])=>btn(icn,L(key),'rsub',{cls:'sm tab',attrs:'data-v="'+id+'" role="tab" aria-selected="'+((sub||RSUB[m][0][0])===id)+'"'})).join('')+'</div>':'');
  const chart='<div class="panel chart"><div class="lgd"><span class="tag">R'+at+'</span>'+legend+'</div><svg viewBox="0 0 '+W+' '+Ht+'" role="img" aria-label="'+esc(lab[2]==='AGI'?'AGI':L(lab[2]))+'">'+axis+lines+rolls+cursor+hits+'</svg></div>';
  const tr='<div class="transport"><input type="range" class="scrub" min="'+(N?1:0)+'" max="'+N+'" value="'+k+'" aria-label="'+esc(L('rp.round'))+'">'+
    '<div class="row">'+btn('prev',L('rp.prev'),'rprev',{off:k<=1})+btn(replay.play?'pause':'play',L(replay.play?'rp.pause':'rp.play'),'rtoggle',{cls:'go'})+btn('next',L('rp.next'),'rnext',{off:k>=N})+
    btn('ff',replay.speed+'×','rspeed',{tip:L('ui.speed')})+btn('x',L('ui.back'),'rback')+'</div></div>';
  return '<section class="scene replay"><h2 class="title">'+ic('play')+L('ui.replay')+' · R'+k+'/'+N+'</h2>'+'<div class="rmain">'+tabs+chart+'</div>'+roundPanel(k)+tr+'</section>';
}
// 回看右栏：这一轮发生了什么。
function roundPanel(k){
  const h=s.hist[k-1];if(!h)return '<aside class="panel rpanel"></aside>';
  const who=i=>i>=0?logo(s.ps[i].f):'';
  const sec=(icn,name,body)=>body?'<div class="rsec">'+head(icn,name)+'<div class="rlist">'+body+'</div></div>':'';
  const lots=h.lots.map(l=>'<span class="ri">'+ic(KIND[l.kind])+'<em>'+esc(lotName({kind:l.kind,id:l.id,q:l.q,card:{v:l.v}}))+'</em>'+(l.result&&l.result.seat>=0?who(l.result.seat)+'<b>'+ic('coin')+l.result.price+'</b>':'<small>—</small>')+'</span>').join('');
  const plays=h.plays.map(x=>'<span class="ri" title="'+esc(playTitle(x)+' · '+playLine(x))+'">'+who(x.seat)+'<em>'+esc(playTitle(x))+'</em>'+(x.target!=null?ic('right')+who(x.target):'')+'</span>').join('');
  const dep=h.reveals.map(r=>'<span class="ri">'+who(r.seat)+kv('bolt','','+'+r.gain,'cap',L('ui.cap'))+kv('shield','','+'+r.align,'sf',L('ui.safe'))+'</span>').join('')+
    h.launches.map(l=>'<span class="ri">'+who(l.seat)+(l.m?ic('rocket')+'<em>'+esc(mname(l.m))+'</em>'+capSafe(l):ic('archive')+'<em>'+L('ui.shelve')+'</em>')+'</span>').join('')+
    h.solves.map(x=>'<span class="ri">'+who(x.seat)+ic('atom')+'<em>'+esc(pname(x.pid))+'</em><b>+'+x.agi+'</b></span>').join('');
  const cts=h.snaps.map((sn,i)=>sn.contracts.map(c=>'<span class="ri">'+who(i)+'<span class="ctag '+(c.ok?'up':'bad')+'">'+ic(c.ok?'check':'x')+esc(c.src==='fin'?L('stage.'+c.card):L('client.'+c.client))+'</span></span>').join('')).join('');
  const agi=h.items.map((it,i)=>'<span class="ri">'+who(i)+(it.map(agiChip).join('')||'<small>—</small>')+'</span>').join('');
  const ms=moments().filter(x=>x.round===k).map(x=>'<span class="ri">'+who(x.seat)+ic(MICON[x.type]||'flag')+'<em>'+esc(momentText(x))+'</em></span>').join('');
  const d20='<div class="rd20 '+h.event+'">'+ic('dice')+'<b>'+h.d20+'</b><span class="kv" title="'+esc(L('ui.doom'))+'">'+ic('skull')+'<b>'+h.faces+'<small>/20</small></b></span><em>'+L('frontier.'+h.event+'.name')+'</em></div>';
  const so=h.sota>=0&&h.sotaModel?'<div class="rsec"><span class="ri">'+sotaTag('mini')+who(h.sota)+'<em>'+esc(mname(h.sotaModel))+'</em></span></div>':'';
  return '<aside class="panel rpanel" aria-live="polite"><h3>'+ic('flag')+'<span>R'+k+'</span></h3>'+d20+so+sec('flag',L('ui.moments'),ms)+sec('gavel',L('ui.lots'),lots)+sec('cards',L('ui.plays'),plays)+sec('rocket',L('ui.launch'),dep)+sec('sign',L('tab.contracts'),cts)+sec('crown','AGI',agi)+'</aside>';
}

// ---------- 推进 ----------
let lastCash=null,lastAgi=null,lastRound=null,settle=null;
// Focus key & restore (G5): keep keyboard focus on equivalent control after re-render.
const FATTRS=['k','id','card','f','n','m','t','i','pid','seat','v','r'];
function focusKey(el){
  if(!el||el===document.body||el===document.documentElement)return null;
  if(el.dataset&&el.dataset.name)return {sel:'input[data-name="'+CSS.escape(el.dataset.name)+'"]',ss:el.selectionStart,se:el.selectionEnd};
  if(el.classList&&el.classList.contains('scrub'))return {sel:'.scrub'};
  const act=el.dataset&&el.dataset.act;if(!act)return null;
  const scope=el.closest('#dlg')?'#dlg ':el.closest('#band')?'#band ':el.closest('#dock')?'#dock ':el.closest('.libcol')?'.libcol ':el.closest('.bench')?'.bench ':'#stage ';
  let sel=scope+'[data-act="'+CSS.escape(act)+'"]';
  for(const a of FATTRS)if(el.dataset[a]!=null)sel+='[data-'+a+'="'+CSS.escape(el.dataset[a])+'"]';
  return {sel,fallback:scope+'[data-act="'+CSS.escape(act)+'"]'};
}
function restoreFocus(fk,root=document){
  if(!fk)return;
  const el=root.querySelector(fk.sel)||(fk.fallback&&root.querySelector(fk.fallback));
  if(el&&el.focus){el.focus({preventScroll:true});if(fk.ss!=null&&el.setSelectionRange)try{el.setSelectionRange(fk.ss,fk.se)}catch{}}
}
// Horizontal scroll affordance: toggle .scroll-l / .scroll-r only when overflow exists.
const HSCROLL='.hand,#dock .libs:not(.live),.libcol .lib .tokens,.opps,.rail,.rtabs,.rsub';
function syncScrollEl(el){
  if(!el||!el.classList)return;
  const l=el.scrollLeft>2,r=el.scrollWidth-el.clientWidth-el.scrollLeft>2;
  el.classList.toggle('scroll-l',l);el.classList.toggle('scroll-r',r);
}
function syncScrolls(){document.querySelectorAll(HSCROLL).forEach(syncScrollEl)}
document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.matches&&t.matches(HSCROLL))syncScrollEl(t)},true);
window.addEventListener('resize',syncScrolls);
let lastPhone=phoneLayout(),rsT=0;
window.addEventListener('resize',()=>{clearTimeout(rsT);rsT=setTimeout(()=>{const p=phoneLayout();if(p!==lastPhone){lastPhone=p;if(view==='game')render()}else fanHand()},150)});

function render(){
  const ae=document.activeElement,fk=ae&&!ae.closest('#dlg,#ov')?focusKey(ae):null;
  syncCounter();document.documentElement.lang=lang==='zh'?'zh-Hans':'en';document.title=L('ui.title')+' · AGI Frontier';document.documentElement.classList.toggle('fast',speed<1);
  if(view==='game'&&s&&s.phase==='ops'&&s.turn===ME&&!beat&&!pending&&!s.mini&&hits.length)turnOver();
  cqSync();introTrack();const fb=flipPrep();band();stage();dock();syncDlg();rollNums();duelCount();fanHand();flipRun(fb);cqPaint();revDraw();
  if(fk&&!$('#dlg').open&&$('#ov').hidden&&document.activeElement===document.body)restoreFocus(fk);
  {const m=$('.mystat');document.documentElement.style.setProperty('--msh',(m&&getComputedStyle(m).position==='fixed'?m.offsetHeight:0)+'px')}
  syncScrolls();bump();schedule();save();
  const ms=document.querySelector('.mystat');document.body.style.setProperty('--dockh',(ms?ms.offsetHeight:0)+'px');
  {const d=$('#dock');document.documentElement.style.setProperty('--tbdock',(d?d.offsetHeight:150)+'px')}
}
function bump(){
  const c=s&&view==='game'?s.ps[ME].cash:null,a=s&&view==='game'?s.ps[ME].agi:null;
  lastCash=c;lastAgi=a;
  // 轮初飞轮到账及东方额外数据。
  const r=s&&view==='game'?s.round:null;
  if(r!=null&&lastRound!=null&&r!==lastRound&&!window.__fast){
    const p=s.ps[ME],lib=document.querySelector('.lib[data-lib=data]');
    if(lib&&p.free){
      const e=document.createElement('span');e.className='arrive';
      e.textContent=p.data.filter(d=>d.id>=p.free.id).map(d=>'+'+d.q+'★').join(' ');
      lib.appendChild(e);setTimeout(()=>e.remove(),1400);
    }
  }
  lastRound=r;
}
function save(){try{if(s&&s.phase!=='end')localStorage.setItem(SAVE,JSON.stringify(s));else localStorage.removeItem(SAVE)}catch{}}
function fly(html,from,to,price){
  if(still||window.__fast||!from||!to)return;
  const el=document.createElement('div');el.className='flying';el.innerHTML=html+'<b>'+price+'</b>';
  Object.assign(el.style,{left:from.left+'px',top:from.top+'px',width:Math.min(from.width,160)+'px'});
  document.body.appendChild(el);
  const dx=to.left+to.width/2-(from.left+Math.min(from.width,160)/2),dy=to.top+to.height/2-(from.top+60);
  el.animate([{transform:'none',opacity:1},{transform:'translate('+dx*.6+'px,'+(dy*.6-40)+'px) scale(.7)',opacity:1,offset:.6},{transform:'translate('+dx+'px,'+dy+'px) scale(.35)',opacity:0}],{duration:1100,easing:'cubic-bezier(.3,.1,.2,1)'}).onfinish=()=>el.remove();
}
// 出牌 / 变卖：手牌的影子向上淡出（变卖时飘向资金）。
function cardOut(c,sold){
  const el=document.querySelector('.hand .card[data-card="'+c+'"]');if(!el||still||window.__fast)return;
  const r=el.getBoundingClientRect(),g=el.cloneNode(true),cash=sold&&document.querySelector('.mystat .cashbig');
  Object.assign(g.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',margin:0,zIndex:35,pointerEvents:'none'});
  document.body.appendChild(g);
  const to=cash?cash.getBoundingClientRect():null,dx=to?to.left-r.left:0,dy=to?to.top-r.top:-28;
  g.animate([{transform:'none',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) scale('+(to?.4:.96)+')',opacity:0}],{duration:D(to?380:240),easing:'cubic-bezier(.22,1,.36,1)'}).onfinish=()=>g.remove();
}
function act(a){
  const inAuction=s.phase==='auction';
  const vis=inAuction&&$('.lotcard .vis'),from=vis&&vis.getBoundingClientRect(),seats={};
  if(inAuction){document.querySelectorAll('.tb-seat[data-seat]').forEach(e=>seats[e.dataset.seat]=e.getBoundingClientRect());const m=$('.mystat');if(m)seats[ME]=m.getBoundingClientRect()}
  const lotIdx=s.lotIdx,lot=s.lots[lotIdx];
  let toLog=null;
  if(s.turn===ME&&!s.ps[ME].bot&&a.t!=='discard'){beat=null;marks={};if(reviewHits.length&&s.phase==='ops'){toLog=chipsToLog();reviewHits=[]}}
  try{R.apply(s,a)}catch(e){console.error(e);return}
  // 拍品结果停一拍：自己拍下的（资源变了）在 1× 时等点击，别人的按时自动走。拍卖整段结束时交给小结。
  if(inAuction&&s.phase==='auction'&&s.lotIdx!==lotIdx){
    const idx=[];for(let k=lotIdx;k<s.lotIdx;k++)if(s.lots[k].result)idx.push(k);
    if(idx.length)lotShow={idx,hold:speed>=1&&idx.some(k=>s.lots[k].result.seat===ME),t0:performance.now(),dur:window.__fast?5:Math.max(1000,D(1700))};
  }
  if(a.t==='train'||a.t==='attack'||(a.t==='contract'&&s.plays.at(-1)?.seat===ME))sel={team:[],compute:[],data:[]};
  const html=vis&&vis.innerHTML;
  render();
  if(inAuction&&lot&&lot.result&&lot.result.seat>=0&&s.lotIdx!==lotIdx)fly(html,from,seats[lot.result.seat],lot.result.price);
  if(toLog)toLog();
}
function schedule(){
  clearTimeout(timer);
  // 骰子停下（约 1.2 秒）后才揭晓点数、事件卡和「下一轮」。
  if(view==='game'&&s&&s.phase==='settle'&&!s.rolling&&dieShown!==s.round&&!dieT)dieT=setTimeout(()=>{dieT=0;dieShown=s.round;render()},D(1300));
  if(view!=='game'||!s||blocked())return;
  // 弃牌：电脑自己弃最差的。
  if(lotShow){if(!lotShow.hold)timer=setTimeout(()=>{lotShow=null;render()},Math.max(0,lotShow.t0+lotShow.dur-performance.now()));return}
  if(s.phase==='ops'&&beat){timer=setTimeout(()=>{beat=null;rollFlush();render()},Math.max(0,beat.t0+beat.dur-performance.now()));return}
  // 变化队列还在放：谁都不走下一步（每个变化至少停一拍）。
  if(cqBusy())return;
  if(s.pend&&s.pend.length){if(s.ps[s.pend[0].seat].bot)timer=setTimeout(()=>act(R.bot(s)),D(400));return}
  if(s.phase==='settle'&&s.rolling){if(shareSeen===s.round&&setSeq&&setSeq.ledger&&s.ps[s.turn].bot)timer=setTimeout(()=>act({t:'roll'}),D(800));return}
  if(s.phase==='deploy'&&revN()<depEvents().length){revTick();return}
  const bot=s.turn>=0&&s.ps[s.turn]&&s.ps[s.turn].bot;
  // 「放弃此类」：本轮这一类剩下的拍品自动放弃。
  if(!bot&&s.phase==='auction'&&s.turn===ME&&passKind.round===s.round&&passKind.kinds.includes(s.lots[s.lotIdx].kind)){timer=setTimeout(()=>act({t:'pass'}),D(250));return}
  if(!bot)return;
  // 我已退出这件拍品时，电脑之间的加价快速走完（结果仍停一拍）。
  const meOut=s.phase==='auction'&&s.auction&&!s.auction.active.includes(ME);
  if(s.phase==='auction'||s.mini)timer=setTimeout(()=>act(R.bot(s)),D(s.mini?900:meOut?220:750));
  else if(s.phase==='ops'){
    if(!pending)timer=setTimeout(()=>{pending=Object.assign(R.bot(s),{seat:s.turn});render()},0);
    else timer=setTimeout(()=>{const a=pending;pending=null;act(a);startBeat(a.seat)},s.plays.at(-1)?.seat===s.turn?0:D(600));
  }else if(s.phase==='deploy')timer=setTimeout(()=>act(R.bot(s)),D(900));
}
// ---------- 对手动作演出：舞台 · 指向 · 命中 · 数字滚动 ----------
// 大动作（出牌、开训、攻关、融资、签约）上舞台，1×：飞入 350 · 停留 900 · 指向 250 · 命中 600 · 归位 250 = 2350ms。
// 指向我的大动作把指向 + 命中换成：线从对手座位画到我被动的格子 300 · 面板抖动、格子红闪、低音 300 · 数字滚动、红色变化量 500 · 事件签贴上 400，共 3000ms。
// 小动作（变卖、出租、放弃）不上舞台：座位「近」栏弹入图标，数字滚动，700ms。
let hits=[],reviewHits=[],fxT=[],fxN=[],actx=null;
let muted=(()=>{try{return localStorage.getItem('frontier-mute')==='1'}catch{return false}})();
const FXI={cash:'coin',agi:'crown',share:'share',promo:'share',cloud:'chip',hand:'cards',stars:'db',data:'db',compute:'chip',cap:'bolt',safe:'shield',left:'clock',red:'shield',fin:'sign'};
const ROLLK=['cash','share','agi','hand'];
const later=(f,ms)=>{const t=setTimeout(f,ms);fxT.push(t);return t};
const fxAdd=el=>{document.body.append(el);fxN.push(el);return el};
function fxClear(){fxT.forEach(clearTimeout);fxT=[];fxN.forEach(e=>e.remove());fxN=[];document.querySelectorAll('.hit-flash,.hit-ring').forEach(e=>e.classList.remove('hit-flash','hit-ring'))}
function bigAction(x){return ['card','train','attack','raise','contract'].includes(x.t)}
function delta(f){const n=f.to-f.from;return Number.isFinite(n)?(n>0?'+':'−')+Math.abs(n)+(f.k==='share'||f.k==='promo'?'%':f.k==='stars'?'★':''):String(f.to)}
const deltaHtml=fx=>fx.map(f=>'<span>'+ic(FXI[f.k]||'ops')+delta(f)+'</span>').join('');
// 低音：一个 0.2 秒的下滑正弦波；设置里可静音；总与画面同时出现。
function thud(){
  if(muted||window.__fast)return;
  window.__thuds=(window.__thuds||0)+1;
  try{actx=actx||new AudioContext();if(actx.state==='suspended')actx.resume();
    const t=actx.currentTime,o=actx.createOscillator(),g=actx.createGain();
    o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(52,t+.2);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.4,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.24);
    o.connect(g).connect(actx.destination);o.start(t);o.stop(t+.26)}catch{}
}

// 数字滚动：带 data-roll 的数字跨重绘记住上次的值，变了就从旧值滚到新值；rollHold 让数字停在旧值，等命中那一刻再滚。
const rollTo={},rolls={},rollHold={};let rollRaf=0;
const rn=(k,v,suf='')=>view==='game'?'<span class="rn" data-roll="'+k+'" data-v="'+v+'" data-s="'+suf+'">'+v+suf+'</span>':v+suf;
const rollVal=(a,t)=>t<=a.t0?a.from:t>=a.t0+a.dur?a.to:a.from+(a.to-a.from)*(1-Math.pow(1-(t-a.t0)/a.dur,3));
function rollNums(){
  const now=performance.now();
  document.querySelectorAll('[data-roll]').forEach(e=>{
    const k=e.dataset.roll,v=+e.dataset.v;
    if(rollTo[k]!==undefined&&rollTo[k]!==v&&!still&&!window.__fast){const a=rolls[k];rolls[k]={from:a?rollVal(a,now):rollTo[k],to:v,t0:Math.max(now,rollHold[k]||0),dur:D(500)}}
    rollTo[k]=v;
  });
  rollPaint();
}
function rollPaint(){
  cancelAnimationFrame(rollRaf);
  const now=performance.now();
  document.querySelectorAll('[data-roll]').forEach(e=>{const a=rolls[e.dataset.roll];if(!a)return;
    const on=now>=a.t0&&now<a.t0+a.dur;e.textContent=Math.round(rollVal(a,now))+e.dataset.s;
    e.classList.toggle('up',on&&a.to>a.from);e.classList.toggle('dn',on&&a.to<a.from)});
  let live=false;for(const k in rolls){if(now>=rolls[k].t0+rolls[k].dur)delete rolls[k];else live=true}
  if(live)rollRaf=requestAnimationFrame(rollPaint);
}
// 停住这些数字到 t（Infinity = 等放行）；release 让它们从现在开始滚。
function holdRolls(keys,t){for(const k of keys){rollHold[k]=t;if(rolls[k]&&rolls[k].t0<t)rolls[k].t0=t}}
function releaseRolls(keys){const now=performance.now();for(const k of keys){rollHold[k]=0;if(rolls[k]&&rolls[k].t0>now)rolls[k].t0=now}rollPaint()}
function rollFlush(){const now=performance.now();for(const k in rollHold)rollHold[k]=0;for(const k in rolls)if(rolls[k].t0>now)rolls[k].t0=now;rollPaint()}
const rollKeys=(seat,fx)=>fx.filter(f=>ROLLK.includes(f.k)).map(f=>(seat===ME?'me.':'s'+seat+'.')+f.k);

// ---------- 变化队列：任何数字 / 标记的变化排成一拍一拍地上演 ----------
// 每拍：改动的格子亮框，数字从旧值滚到新值，格子上方贴「旧 → 新 ±变化」签，至少停 HOLD（1× 750ms，2× 减半）。
// 一拍只放同一家、同一原因的变化；还没轮到的格子继续显示旧值（disp）。电脑等队列放完才走下一步。
// 跳过（cqFlush）：剩下的全部立即落地，改过的格子留一枚小签（marks），到我下一次行动或新一轮为止。
const HOLD=750,CQI={cash:'coin',agi:'crown',share:'share',hand:'cards',cap:'bolt',safe:'shield',stage:'coin',rank:'up',talent:'user',compute:'chip',stars:'db',bid:'gavel'};
let seen=null,seenG=null,seenRound=0,disp={},cq=[],cqCur=null,cqT=0,cqN=0,marks={},held=new Set(),cqFlowS=[],pubRound=-1;
window.__cqLog=[];
const cqa=(i,k)=>'data-cq="'+i+'.'+k+'"';
// 显示值：排队中的变化显示旧值；按住（held）的键显示上次记账的值；其余就是真值。
const dv=(i,k,real)=>{if(view!=='game'||!seen||seenG!==s)return real;const key=i+'.'+k;return key in disp?disp[key]:held.has(key)&&key in seen?seen[key]:real};
const V=i=>{const p=s.ps[i];return {cash:dv(i,'cash',p.cash),agi:dv(i,'agi',p.agi),share:dv(i,'share',p.share),hand:dv(i,'hand',p.hand.length),stars:dv(i,'stars',R.stars(p))}};
const dmod=i=>{const m=s.ps[i].model;return m?{...m,cap:dv(i,'cap',m.cap),safe:dv(i,'safe',m.safe)}:null};
function watched(){
  const o={};
  s.ps.forEach((p,i)=>{const cap=p.model?p.model.cap:0;
    const v={cash:p.cash,agi:p.agi,share:p.share,hand:p.hand.length,cap,safe:p.model?p.model.safe:0,capR:p.model?cap:-1,stage:p.stage||0,stars:R.stars(p)};
    if(i===ME)Object.assign(v,{talent:R.held.talent(p),compute:R.held.compute(p)});
    for(const k in v)o[i+'.'+k]=v[k]});
  return o;
}
// 每家资金流水 / AGI 账目在上次记账后的新增，作为这一拍的「原因」。
function cqSnapFlow(){cqFlowS=s.ps.map(p=>({r:s.round,f:{...p.flow},n:p.agiLog.length}))}
function cqLines(i){
  const p=s.ps[i],o=cqFlowS[i]&&cqFlowS[i].r===s.round?cqFlowS[i]:{f:{},n:0};
  return {cash:Object.keys(p.flow).filter(k=>(p.flow[k]||0)!==(o.f[k]||0)).map(k=>({k,n:p.flow[k]-(o.f[k]||0)})),agi:p.agiLog.slice(o.n)};
}
// 按住：部署揭晓前攻克难题的 AGI；结算整段（由 setBuild / setD20 显式排拍）。
function cqHolds(){
  held.clear();
  if(s.phase==='deploy'){const n=revN();depEvents().forEach((e,k)=>{if(k>=n&&e.kind==='solve')held.add(e.seat+'.agi')})}
  if(s.phase==='settle'&&!(setSeq&&setSeq.round===s.round&&setSeq.free))for(const key in seen)if(!(key.endsWith('.share')&&shareLive()))held.add(key);
}
const shareLive=()=>shareSeq&&shareSeq.round===s.round&&shareSeen!==s.round;
function cqSync(silent){
  if(view!=='game'||!s)return;
  const now=watched();
  if(seenG!==s||!seen){seenG=s;seen=now;seenRound=s.round;disp={};cq=[];cqCur=null;clearTimeout(cqT);cqT=0;marks={};cqSnapFlow();
    // 读档：部署中未揭晓的难题 AGI 退回揭晓前；结算中直接视为已入账。
    if(s.phase==='deploy')for(const x of s.solves||[])seen[x.seat+'.agi']-=x.agi;
    if(s.phase==='settle'){pubRound=s.round;setSeq={round:s.round,shown:null,ledger:true,free:!s.rolling,d20:!s.rolling}}
    return}
  if(s.phase==='settle'&&pubRound!==s.round){pubRound=s.round;pubBeats(now)}
  cqHolds();
  if(s.phase==='settle'&&shareSeen===s.round&&!(setSeq&&setSeq.round===s.round))setBuild();
  if(s.phase==='settle'&&setSeq&&setSeq.round===s.round&&!s.rolling&&dieShown===s.round&&!setSeq.d20)setD20();
  const newRound=s.round!==seenRound;seenRound=s.round;if(newRound)marks={};
  const by={};
  for(const key in now){
    if(!(key in seen)){seen[key]=now[key];continue}
    if(now[key]===seen[key])continue;
    if(s.phase==='settle'&&key.endsWith('.share')&&shareLive()){seen[key]=now[key];continue}
    if(held.has(key))continue;
    const k=key.slice(key.indexOf('.')+1),i=+key.slice(0,key.indexOf('.'));
    if(silent){if(k!=='capR'){const m=marks[key];marks[key]={from:m?m.from:seen[key],to:now[key]}}seen[key]=now[key];continue}
    (by[i]=by[i]||[]).push({key,k,from:seen[key],to:now[key]});seen[key]=now[key];
  }
  if(!silent)cqBeats(by,newRound);
  cqBid(silent);
  cqSnapFlow();
}
// 拍卖出价：最高价每变一次就是一拍（出价人座位 + 现价框）。
let bidSeen='';
function cqBid(silent){
  const a=s.phase==='auction'&&s.auction;if(!a||a.high<0){bidSeen='';return}
  const lot=s.round+':'+s.lotIdx,k=lot+':'+a.high+':'+a.bid;if(k===bidSeen)return;
  const prev=bidSeen.startsWith(lot+':')?+bidSeen.split(':')[3]:null;bidSeen=k;
  if(!silent)cqPush({seat:a.high,kind:'bid',ch:[{key:'bid',k:'bid',from:prev==null?a.cost:prev,to:a.bid,first:prev==null}]});
}
// 同一次同步里的变化分拍：先付钱（费用 / 拍卖款 / 卡费），再模型能力（大号计数），再名次变动（模型榜滑动），最后其余。
const COST=['card','fee','auction','rent','penalty'];
function capOrder(i,v){const cr=j=>j===i?v:dv(j,'capR',s.ps[j].model?s.ps[j].model.cap:-1);return s.ps.map((_,j)=>j).sort((a,b)=>cr(b)-cr(a)||a-b).join()}
function cqBeats(by,newRound){
  const seats=Object.keys(by).map(Number);if(!seats.length)return;
  // 新一轮：发牌、飞轮数据、事件资金同一个原因，所有座位一起亮一拍。
  if(newRound){cqPush({seat:-1,kind:'round',ch:seats.flatMap(i=>by[i]).map(c=>c.k==='capR'?{...c,quiet:true}:c),dur:D(1100)});return}
  const actor=(s.plays&&s.plays.length?s.plays.at(-1).seat:s.turn);
  seats.sort((a,b)=>(b===actor)-(a===actor)||a-b);
  for(const i of seats){
    const ch=by[i],lines=cqLines(i),take=ks=>{const a=ch.filter(c=>ks.includes(c.k));a.forEach(c=>ch.splice(ch.indexOf(c),1));return a};
    if(lines.cash.some(x=>x.n<0&&COST.includes(x.k))&&ch.some(c=>!['cash','hand','talent','compute','stars'].includes(c.k)))cqPush({seat:i,kind:'pay',ch:take(['cash','hand']),lines});
    if(ch.some(c=>c.k==='cap'||c.k==='safe')){
      const m=take(['cap','safe','capR']),r=m.find(c=>c.k==='capR');
      if(r&&capOrder(i,r.from)!==capOrder(i,r.to)){m.splice(m.indexOf(r),1);cqPush({seat:i,kind:'model',ch:m,dur:D(1100)});const rk=v=>capOrder(i,v).split(',').indexOf(String(i))+1;cqPush({seat:i,kind:'rank',ch:[{...r,quiet:true}],rk:[rk(r.from),rk(r.to)],dur:D(1000)})}
      else{if(r)r.quiet=true;cqPush({seat:i,kind:'model',ch:m,dur:D(1100)})}
    }
    ch.forEach(c=>{if(c.k==='capR')c.quiet=true});
    if(ch.some(c=>!c.quiet))cqPush({seat:i,kind:'gen',ch,lines});
    else ch.forEach(c=>{seen[c.key]=c.to});
  }
}
function cqPush(it){it.id=++cqN;for(const c of it.ch)if(!(c.key in disp))disp[c.key]=c.from;cq.push(it);cqKick()}
function cqKick(){if(!cqT&&!cqCur&&cq.length)cqT=setTimeout(cqPump,0)}
const cqBusy=()=>!!(cqCur||cq.length);
function cqPump(){
  cqT=0;if(cqCur||!cq.length||view!=='game')return;
  if(!$('#ov').hidden){cqT=setTimeout(cqPump,150);return}
  const it=cq[0],w=(it.at||0)-performance.now();
  if(w>0){cqT=setTimeout(cqPump,w);return}
  cq.shift();cqCur=it;it.t0=performance.now();
  for(const c of it.ch){disp[c.key]=c.to;delete marks[c.key]}
  if(it.on)it.on(it);
  cqSay(it);render();
  cqT=setTimeout(cqEnd,window.__fast?5:it.dur||D(HOLD));
}
function cqEnd(){
  const it=cqCur;cqT=0;if(!it)return;cqCur=null;
  window.__cqLog.push({id:it.id,kind:it.kind,keys:it.ch.filter(c=>!c.quiet).map(c=>c.key),t0:it.t0,t1:performance.now()});
  for(const c of it.ch)if(!cq.some(x=>x.ch.some(y=>y.key===c.key)))delete disp[c.key];
  if(it.end)it.end(it);
  render();cqKick();
}
function cqFlush(){
  clearTimeout(cqT);cqT=0;
  const all=(cqCur?[cqCur]:[]).concat(cq);cq=[];cqCur=null;
  for(const it of all){for(const c of it.ch)if(!c.quiet&&c.key!=='bid'){const m=marks[c.key];marks[c.key]={from:m?m.from:c.from,to:c.to}}if(it.on&&!it.t0)it.on(it);if(it.end)it.end(it)}
  disp={};
}
// 数值格式：融资阶段写阶段名，市占带 %，数据带 ★。
const fmtV=(k,v)=>k==='rank'?'#'+v:k==='stage'?(v?L('stage.'+R.STAGES[v-1].id+'.s'):'—'):k==='share'?v+'%':k==='stars'?v+'★':String(v);
const dText=(k,f,t)=>k==='rank'?(t<f?'▲':'▼')+Math.abs(t-f):k==='stage'?'':(t>=f?'+':'−')+Math.abs(t-f)+(k==='share'?'%':k==='stars'?'★':'');
// 读屏：每拍念一句「谁 · 哪一项 旧 → 新」。
function cqSay(it){
  let el=$('#cqlive');if(!el){el=document.createElement('div');el.id='cqlive';el.className='sr';el.setAttribute('aria-live','polite');document.body.append(el)}
  el.textContent=(it.seat>=0?nm(it.seat)+' · ':'')+it.ch.filter(c=>!c.quiet).map(c=>(c.k==='bid'?L('ui.high'):c.k==='agi'?'AGI':L(CQL[c.k]||'ui.cash'))+' '+fmtV(c.k,c.from)+' → '+fmtV(c.k,c.to)).join(', ');
}
const CQL={cash:'ui.cash',share:'ui.share',hand:'ui.hand',cap:'ui.cap',safe:'ui.safe',stage:'ui.stage',talent:'lib.talent',compute:'lib.compute',stars:'lib.data'};
// 每次重绘后把高亮和变化签重新贴到当前格子上（重绘会换掉节点）；签的入场动画按已过时间接着播。
function cqPaint(){
  document.querySelectorAll('.cq-on,.cq-mark').forEach(e=>{e.classList.remove('cq-on','cq-up','cq-dn','cq-mark');delete e.dataset.cqd});
  document.querySelectorAll('.cqchip').forEach(e=>e.remove());
  if(view!=='game'||!s)return;
  const it=cqCur,placed=[],cap=!!vis('.setcap');
  if(it&&it.kind==='rank'&&it.rk){const row=vis('.lbrows>[data-seat="'+it.seat+'"]');if(row)cqChip(row,{k:'rank',from:it.rk[0],to:it.rk[1],key:'rank'},it,placed)}
  if(it)it.ch.forEach(c=>{if(c.quiet)return;
    const els=[...document.querySelectorAll('[data-cq="'+(c.key==='bid'?'bid':c.key)+'"]')].filter(shown);
    els.forEach(e=>e.classList.add('cq-on',c.to>=c.from?'cq-up':'cq-dn'));
    const e=els.find(e=>!e.closest('#band'))||els[0];if(e&&!cap&&!e.closest('.rvbig'))cqChip(e,c,it,placed)});
  for(const key in marks){const m=marks[key];if(m.from===m.to)continue;
    document.querySelectorAll('[data-cq="'+key+'"]').forEach(e=>{if(e.classList.contains('cq-on'))return;e.classList.add('cq-mark',m.to>=m.from?'cq-up':'cq-dn');e.dataset.cqd=dText(key.slice(key.indexOf('.')+1),m.from,m.to)||'•'})}
}
function cqChip(e,c,it,placed){
  const r=e.getBoundingClientRect(),m=document.createElement('b'),d=c.first?'':dText(c.k,c.from,c.to);
  const up=c.k==='rank'?c.to<=c.from:c.to>=c.from;m.className='cqchip '+(up?'up':'dn');m.dataset.id=it.id+':'+c.key;m.setAttribute('aria-hidden','true');
  m.innerHTML=ic(CQI[c.k]||'ops')+(c.first?'':'<s>'+fmtV(c.k,c.from)+'</s>'+ic('right'))+'<b>'+fmtV(c.k,c.to)+'</b>'+(d?'<em>'+d+'</em>':'');
  document.body.append(m);
  // 同一拍的几枚签互不遮挡：和已贴的签重叠就往上叠一层。
  const w=m.offsetWidth,h=m.offsetHeight,box=e.closest('.lbrows,.tb-seat');let x=Math.max(4,Math.min(innerWidth-w-4,r.left+r.width/2-w/2)),y=r.top-h-3,dy=-(h+3);
  // 榜单行和座位卡里的数：签贴在容器外侧、与该数同一高度，不盖别家的行或公司名；两侧都没地方就贴在容器下沿。
  if(box){const b=box.getBoundingClientRect();y=r.top+r.height/2-h/2;dy=h+3;
    if(b.right+6+w<=innerWidth-4&&(b.left+b.right)/2<innerWidth/2+40)x=b.right+6;else if(b.left-6-w>=4)x=b.left-6-w;else{x=Math.max(4,Math.min(innerWidth-w-4,b.left+b.width/2-w/2));y=b.bottom+3}}
  if(y<2)y=r.bottom+3;
  for(let k=0;k<4&&placed.some(p=>x<p.x+p.w&&p.x<x+w&&y<p.y+p.h&&p.y<y+h);k++)y+=dy;
  placed.push({x,y,w,h});
  Object.assign(m.style,{left:x+'px',top:y+'px'});
  if(!still)m.style.animationDelay=-(performance.now()-it.t0)+'ms';
}
// 模型榜换名次：重绘前记下各行位置，重绘后从旧位置滑到新位置（FLIP）；中途再重绘就按已过时间接着滑。
const FLIPS=['.lbrows','.tb-set-body .board'];let flips={};
function flipPrep(){return FLIPS.map(sel=>{const box=vis(sel);if(!box)return null;const rows=[...box.querySelectorAll(':scope>[data-seat]')];return {order:rows.map(e=>e.dataset.seat).join(),top:Object.fromEntries(rows.map(e=>[e.dataset.seat,e.getBoundingClientRect().top]))}})}
function flipRun(before){
  const now=performance.now();
  FLIPS.forEach((sel,j)=>{const box=vis(sel),b=before[j];if(!box){delete flips[j];return}
    const rows=[...box.querySelectorAll(':scope>[data-seat]')],order=rows.map(e=>e.dataset.seat).join();
    if(b&&b.order!==order&&!still&&!window.__fast){const top=Object.fromEntries(rows.map(e=>[e.dataset.seat,e.getBoundingClientRect().top]));
      flips[j]={t0:now,dy:Object.fromEntries(rows.filter(e=>e.dataset.seat in b.top).map(e=>[e.dataset.seat,b.top[e.dataset.seat]-top[e.dataset.seat]]))}}
    const f=flips[j];if(!f)return;const dur=D(700),el=now-f.t0;if(el>=dur){delete flips[j];return}
    rows.forEach(e=>{const d=f.dy[e.dataset.seat];if(!d)return;const a=e.animate([{transform:'translateY('+d+'px)'},{transform:'none'}],{duration:dur,easing:'cubic-bezier(.22,1,.36,1)'});a.currentTime=el})});
}

// 命中目标：我的哪个格子 / 哪道题 / 市场环图上哪一段 / 哪个座位的哪个数。
const shown=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
const vis=sel=>[...document.querySelectorAll(sel)].find(shown)||null;
const seatEl=i=>vis('.tb-seat[data-seat="'+i+'"]')||vis('#band .opps [data-seat="'+i+'"]');
function slotOf(k){
  const sel={cash:'.mystat .cashbig',share:'.mystat .ms:not(.agi):not(.inc),.shrow.me .fromto b',promo:'.mystat .ms:not(.agi):not(.inc)',cloud:'.lib[data-lib=compute]',agi:'.mystat .ms.agi',hand:'#dock .hand',
    stars:'.lib[data-lib=data]',data:'.lib[data-lib=data]',compute:'.lib[data-lib=compute]',cap:'.mystat .mcard0',safe:'.mystat .mcard0',left:'.mystat .jbs',red:'.mystat .jbs',fin:'.mystat .obl'}[k];
  return (sel&&vis(sel))||homeOf(ME);
}
// 我的面板；结算前的市占场景里底栏收起，由榜单里我的那一行代替。
const homeOf=i=>i===ME?vis('.mystat')||vis('.shrow.me'):seatEl(i);
function seatSlot(i,keys){
  const seat=seatEl(i);if(i===ME)return slotOf(keys[0]);if(!seat)return null;
  if(keys.some(k=>k==='left'||k==='red'))return seat.querySelector('.pips')||seat;
  const k=keys.find(k=>ROLLK.includes(k));
  if(k)return seat.querySelector('[data-roll="s'+i+'.'+k+'"]')?.closest('.kv,.tb-fan')||seat;
  return seat;
}
// 环图上的一段：桌面在左栏常驻市场；窄屏在右栏「市场」页签，看不见就先切过去。
function pieSeg(i){
  const find=()=>vis('.pie path[data-seat="'+i+'"]')||vis('.mkt .lbrow[data-seat="'+i+'"]');
  let el=find();if(!el&&s.phase==='ops'&&tab!=='market'){tab='market';render();el=find()}
  return el;
}
function aim(x){
  const mine=(x.fx||[]).filter(f=>f.seat===ME&&f.k!=='ap'&&!(x.seat===ME));
  if(mine.length)return {me:true,seat:ME,fx:mine,el:()=>slotOf(mine[0].k)};
  const d=x.d||{};
  if(x.t==='attack'&&d.pid)return {seat:x.seat,fx:[],el:()=>{if(tab!=='problems'){tab='problems';render()}return vis('.tb-tabs .prob[data-pid="'+d.pid+'"]')}};
  const t=x.target!=null?x.target:x.seat;
  // 出牌方自己付的费用和打出去的那张牌不算「改动」，只留牌的效果。
  const fx=(x.fx||[]).filter(f=>f.seat===t&&f.k!=='ap'&&!(t===x.seat&&x.t==='card'&&(f.k==='cash'||f.k==='hand'&&f.to<f.from)));
  const keys=fx.map(f=>f.k);
  if(keys.some(k=>['share','promo','cloud','cap','safe'].includes(k)))return {seat:t,fx,el:()=>pieSeg(t)};
  return {seat:t,fx,el:()=>seatSlot(t,keys)};
}
const hitItem=(x,k)=>{const fx=(x.fx||[]).filter(f=>f.seat===ME&&f.k!=='ap');return x.seat!==ME&&fx.length?{k,seat:x.seat,icon:recentIcon(x),title:playTitle(x),fx}:null};
function addHit(it){if(it&&!hits.some(h=>h.k===it.k)&&!reviewHits.some(h=>h.k===it.k)){hits.push(it);redock()}}
function redock(){if(view==='game'&&s&&s.phase!=='settle'&&s.phase!=='end'){dock();rollNums()}}
// 一条对手颜色的线，从 a 的中心画到 b 的中心。
function line(a,b,c,dur){
  if(!a||!b)return;
  // 目标被可滚动的栏（资源库、页签内容）裁掉，或在窄屏的视口外时，先滚到看得见。
  b.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  const o=a.getBoundingClientRect(),e=b.getBoundingClientRect(),xa=o.x+o.width/2,ya=o.y+o.height/2,xb=e.x+e.width/2,yb=e.y+e.height/2;
  const el=fxAdd(document.createElement('i'));el.className='table-line';
  Object.assign(el.style,{left:xa+'px',top:ya+'px',width:Math.hypot(xb-xa,yb-ya)+'px',color:c,transform:'rotate('+Math.atan2(yb-ya,xb-xa)+'rad)'});
  if(!still)el.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],dur);
  later(()=>el.remove(),dur+D(250));
}
// 命中：目标闪两下，变化量从目标上浮起；打到我时面板抖动（减弱动效时换成红框）并响一声低音。
// 电脑的反应：被打的一家冒火，打中我的那家得意。只是座位角上的一个表情气泡，不带文字。
function react(seat,faces){
  if(!seat)return;
  const b=seat.getBoundingClientRect(),m=fxAdd(document.createElement('i'));
  m.className='tb-react';m.setAttribute('aria-hidden','true');m.textContent=faces[Math.floor(Math.random()*faces.length)];
  const band=($('#band')||{getBoundingClientRect:()=>({bottom:0})}).getBoundingClientRect().bottom;
  Object.assign(m.style,{left:Math.min(innerWidth-44,b.right-18)+'px',top:Math.max(band+4,b.top-10)+'px'});
  if(!still&&!matchMedia('(prefers-reduced-motion: reduce)').matches)m.animate([{transform:'scale(.3)',opacity:0},{transform:'scale(1.15)',opacity:1,offset:.15},{transform:'scale(1)',opacity:1,offset:.8},{transform:'scale(1)',opacity:0}],{duration:D(1800),easing:'ease-out',fill:'forwards'});
  later(()=>m.remove(),D(1800));
}
function hitAt(el,fx,onMe,c){
  if(!el)return;
  const calm=still||matchMedia('(prefers-reduced-motion: reduce)').matches,cls=calm?'hit-ring':'hit-flash';
  el.style.setProperty('--hc',onMe?'#e34f59':c);el.classList.remove(cls);void el.getBoundingClientRect();el.classList.add(cls);
  later(()=>el.classList.remove(cls),D(calm?900:700));
  const seatEl=el.closest&&el.closest('.tb-seat');
  if(seatEl&&!onMe&&fx.some(f=>f.to<f.from))react(seatEl,['😠','💢','😤']);
  if(onMe&&beat&&beat.seat!==ME)react(document.querySelector('.tb-seat[data-seat="'+beat.seat+'"]'),['😏','😎']);
  if(onMe){
    thud();
    const panel=homeOf(ME);
    if(panel){if(calm){panel.classList.add('hit-ring');later(()=>panel.classList.remove('hit-ring'),D(900))}
      else panel.animate([0,-6,6,-6,6,-6,6,0].map(n=>({translate:n+'px 0'})),D(300))}
  }
}
// 跳过或阶段已经推过去时，指向我的动作至少演「线 + 命中」：每个 850ms。
function quickHits(list){
  list=list.filter(Boolean);if(!list.length)return 0;
  const t0=performance.now();
  if(window.__fast){list.forEach(addHit);return 0}
  list.forEach((it,j)=>{
    holdRolls(rollKeys(ME,it.fx),t0+D(850*j+300));
    later(()=>{
      const c=color(s.ps[it.seat].f),slot=slotOf(it.fx[0].k);
      line(seatEl(it.seat),slot,c,D(300));
      later(()=>{hitAt(slotOf(it.fx[0].k),it.fx,true,c);releaseRolls(rollKeys(ME,it.fx))},D(300));
      later(()=>addHit(it),D(800));
    },D(850*j));
  });
  return D(850*list.length);
}
function hitChips(items,since){
  if(!items.length)return '';
  return '<div class="table-hits'+(since?' since':'')+'" aria-label="'+esc(L('ui.since'))+'">'+items.slice(0,4).map((it,i)=>{
    const label=nm(it.seat)+' · '+it.title+' · '+it.fx.map(delta).join(' / ');
    return '<button data-act="tablehit" data-hit="'+i+'" data-hk="'+esc(it.k)+'" style="--c:'+color(s.ps[it.seat].f)+'" title="'+esc(label)+'" aria-label="'+esc(label)+'">'+
      logo(s.ps[it.seat].f)+ic(it.icon)+'<b>'+deltaHtml(it.fx)+'</b></button>';
  }).join('')+(items.length>4?'<b class="more" title="'+esc(items.slice(4).map(it=>nm(it.seat)+' · '+it.title).join(' · '))+'">+'+(items.length-4)+'</b>':'')+'</div>';
}
function highlightHit(f){
  const t=slotOf(f.k);if(!t)return;
  t.classList.add('hit-ring');setTimeout(()=>t.classList.remove('hit-ring'),D(800));
}
// 回合开始时排在舞台上方的事件签，在我做出第一个动作后飞进出牌记录。
function chipsToLog(){
  if(still||window.__fast)return;
  const chips=[...document.querySelectorAll('.table-hits.since button')].map(b=>({b,r:b.getBoundingClientRect(),k:b.dataset.hk}));
  return ()=>chips.forEach(({b,r,k})=>{
    const to=vis('.tb-plays .play[data-k="'+k+'"]')||vis('.tb-tabs [data-t=plays]');if(!to)return;
    const e=to.getBoundingClientRect(),g=b.cloneNode(true);g.removeAttribute('data-act');
    Object.assign(g.style,{position:'fixed',left:r.left+'px',top:r.top+'px',margin:0,zIndex:42,pointerEvents:'none'});
    fxAdd(g).animate([{transform:'none',opacity:1},{transform:'translate('+(e.left+Math.min(e.width,40)/2-r.left)+'px,'+(e.top+e.height/2-r.top)+'px) scale(.4)',opacity:0}],{duration:D(450),easing:'cubic-bezier(.3,.1,.2,1)',fill:'forwards'}).onfinish=()=>g.remove();
  });
}
// 一个大动作的舞台演出。牌节点和目标每一步都重新查找（期间可能重绘）。
function animateAction(x,T,k){
  const seat=seatEl(x.seat),card=$('.table-play');
  if(!seat||!card||window.__fast)return false;
  // 手机上舞台在可滚动区里：先把出牌位滚进视野。
  if(phoneLayout())card.scrollIntoView({block:'nearest',behavior:'instant'});
  const c=color(s.ps[x.seat].f),from=seat.getBoundingClientRect(),to=card.getBoundingClientRect();
  if(!still){
    const flight=card.cloneNode(true);flight.removeAttribute('data-act');flight.setAttribute('aria-hidden','true');flight.tabIndex=-1;
    Object.assign(flight.style,{position:'fixed',left:to.left+'px',top:to.top+'px',width:to.width+'px',height:to.height+'px',margin:0,zIndex:42,pointerEvents:'none'});
    fxAdd(flight);card.style.opacity='0';
    flight.animate([{transform:'translate('+(from.x+from.width/2-to.x-to.width/2)+'px,'+(from.y+from.height/2-to.y-to.height/2)+'px) scale(.25) rotateY(180deg)',opacity:.45},{transform:'none',opacity:1}],{duration:D(350),easing:'ease-out'})
      .finished.then(()=>{flight.remove();const k=$('.table-play');if(k)k.style.opacity=''}).catch(()=>{});
  }
  later(()=>{
    const el=T.el(),src=T.me?seatEl(x.seat):$('.table-play');if(!el)return;
    const dl=D(T.me?300:250);line(src,el,c,dl);
    later(()=>{
      const tgt=T.el();hitAt(tgt,T.fx,T.me,c);
      if(T.me)later(()=>releaseRolls(rollKeys(ME,T.fx)),D(300));else releaseRolls(rollKeys(T.seat,T.fx));
      if(T.me)later(()=>addHit(hitItem(x,k)),D(1200));
    },dl);
  },D(1700));
  if(!still)later(()=>{
    const k=$('.table-play'),home=seatEl(x.seat);if(!k||!home)return;
    const a=k.getBoundingClientRect(),r=(home.querySelector('.tb-front')||home).getBoundingClientRect();
    k.animate([{transform:'none',opacity:1},{transform:'translate('+(r.x+r.width/2-a.x-a.width/2)+'px,'+(r.y+r.height/2-a.y-a.height/2)+'px) scale(.15)',opacity:0}],{duration:D(250),fill:'forwards'});
  },(beat?beat.dur:D(3300))-D(250));
  return true;
}
function turnOver(){if(s.turn===ME&&s.phase==='ops'&&!s.mini){reviewHits=reviewHits.concat(hits);hits=[]}}
function startBeat(seat){
  const k=s.plays.length-1,x=s.plays[k];
  if(!x||x.seat!==seat||x.t==='end'||s.mini){turnOver();render();return}
  if(s.phase!=='ops'){render();quickHits([hitItem(x,k)]);return}
  const T=aim(x),big=bigAction(x)||T.me,t0=performance.now();
  beat={k,seat,t0,big,me:!!T.me,hitAt:t0+D(T.me?2000:1950),dur:D(big?3300+(T.me?1000:0):1000)};
  // 被改的一方要等命中那一刻才上演（出牌方付的钱马上演）。
  for(const it of cq)if(big&&it.seat===T.seat&&it.kind!=='pay'&&it.ch.some(c=>T.fx.some(f=>f.k===c.k||f.k==='promo'&&c.k==='share')))it.at=beat.hitAt;
  render();
  if(big&&!animateAction(x,T,k))rollFlush();
}
// 跳过：对手剩下的动作立刻结算；指向我的动作（含正在演、还没命中的那一个）逐个补演线 + 命中。
function skipAll(){
  if(beat&&beat.quick)return; // 正在补演指向我的命中：不能再跳
  clearTimeout(timer);
  const cur=beat&&!beat.quick&&beat.me?s.plays[beat.k]:null,curK=beat&&beat.k,seen=beat&&performance.now()>=beat.hitAt;
  fxClear();rollFlush();cqFlush();
  const q=[];if(cur){const it=hitItem(cur,curK);if(seen)addHit(it);else q.push(it)}
  beat=null;pending=null;
  // 电脑的弃牌也在这里一起结算，否则会停在等它弃牌上。
  while(s.phase==='ops'&&!s.mini&&(s.pend?.length?s.ps[s.pend[0].seat].bot:s.turn>=0&&s.ps[s.turn].bot)){
    const i=s.plays.length;R.apply(s,R.bot(s));
    s.plays.slice(i).forEach((x,j)=>q.push(hitItem(x,i+j)));
  }
  cqSync(true);
  const list=q.filter(Boolean);
  if(list.length&&!window.__fast){
    list.forEach((it,j)=>holdRolls(rollKeys(ME,it.fx),performance.now()+D(850*j+300)));
    if(s.phase==='ops')beat={quick:true,k:-1,seat:-1,t0:performance.now(),dur:D(850*list.length)+D(100),hitAt:0};
    render();quickHits(list);
  }else{list.forEach(addHit);if(!beat)turnOver();render()}
}

// ---------- 部署：完工事件逐个揭晓 ----------
// 顺序 = 到期训练（掷 D6）再到攻克的难题。每个事件的拍子（1×）：
//   电脑训练：座位上掷骰 1000 · 骰面落到对应增幅格 500 · 能力 / 对齐逐格跳涨 1600
//   我的训练：中央大卡等我点「掷 D6」· 骰子翻滚 1100 · 落格 500 · 跳涨 1600
//   难题：题目 + AGI 跳涨（变化队列的一拍）1200
// 点数早在完工时由引擎的种子随机数抽好（s.reveals[k].roll），这里只是把揭晓挡在点击之后、动画落到那一面。
const depEvents=()=>s.reveals.map(r=>({...r,kind:'train'})).concat((s.solves||[]).map(x=>({...x,kind:'solve'})));
const revKey=()=>s.round+':'+depEvents().length;
const revN=()=>s.phase!=='deploy'?1e9:rv.key===revKey()?rv.n:0;
const REVD={seat:1000,tumble:1100,land:500};
function revTick(){
  if(rv.key!==revKey())rv={key:revKey(),n:0,st:'',t0:0};
  const e=depEvents()[rv.n];if(!e)return;
  if(!rv.st){revGo(e.kind==='solve'?'count':e.seat===ME?'await':'seat');return}
  if(rv.st==='await')return;
  const nx={seat:'land',tumble:'land',land:'count'}[rv.st],dur=REVD[rv.st]||(e.kind==='solve'?1200:1600);
  timer=setTimeout(()=>{if(nx)revGo(nx);else{rv.n++;rv.st='';render()}},Math.max(0,rv.t0+D(dur)-performance.now()));
}
function revGo(st){
  const e=depEvents()[rv.n];if(!e)return;rv.st=st;rv.t0=performance.now();
  if(e.kind==='solve'&&st==='count'){const key=e.seat+'.agi',a=seen&&key in seen?seen[key]:s.ps[e.seat].agi-e.agi;rv.from=a;seen[key]=a+e.agi;cqPush({seat:e.seat,kind:'gen',ch:[{key,k:'agi',from:a,to:a+e.agi}],dur:D(900)})}
  render();
  if(st==='seat')seatRoll(e);
  if(st==='land')landFly(e);
}
const ROT={1:[0,0],2:[90,0],3:[0,-90],4:[0,90],5:[-90,0],6:[0,180]},PIP={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
// 3D 骰子：六个面按 1 前 / 6 后 / 3 右 / 4 左 / 5 上 / 2 下摆，转到 ROT[n] 时 n 朝前。
const cube=n=>'<span class="cube" role="img" aria-label="D6 '+n+'"><span class="cb" style="transform:rotateX('+ROT[n][0]+'deg) rotateY('+ROT[n][1]+'deg)">'+[1,2,3,4,5,6].map(f=>'<i class="f f'+f+'">'+Array.from({length:9},(_,k)=>'<b'+(PIP[f].includes(k)?' class="on"':'')+'></b>').join('')+'</i>').join('')+'</span></span>';
function spin(cb,n,t0,dur){
  if(still||window.__fast||!cb)return;const [x,y]=ROT[n],T=(tx,ty,a,b)=>({transform:'translateY('+tx+') rotateX('+(x+a)+'deg) rotateY('+(y+b)+'deg)',offset:ty});
  const a=cb.animate([T('-60%',0,1080,720),T('0%',.48,450,300),T('-24%',.68,170,110),T('0%',.84,30,20),T('-4%',.92,8,6),T('0%',1,0,0)],{duration:dur,easing:'linear'});
  a.currentTime=Math.max(0,Math.min(dur,performance.now()-t0));
}
// 电脑掷骰：骰子在它座位的模型格上翻滚落定。
function seatRoll(e){
  if(window.__fast)return;const seat=seatEl(e.seat);if(!seat)return;
  const r=(seat.querySelector('.tb-model')||seat).getBoundingClientRect(),d=fxAdd(document.createElement('div'));
  d.className='seat-die cube3';d.innerHTML=cube(e.roll);Object.assign(d.style,{left:(r.left+r.width/2)+'px',top:(r.top+r.height/2)+'px'});
  spin(d.querySelector('.cb'),e.roll,rv.t0,D(950));rv.sd=d;
}
// 落格：骰面（座位上的骰子，或中央大骰子的一枚小副本）飞到对应的增幅格，那一格亮起。
function landFly(e){
  const slot=vis('.rvbig .gslots li.hit'),d=rv.sd;rv.sd=null;
  if(window.__fast||still||!slot){if(d)d.remove();return}
  const from=d||vis('.rvbig .cube');if(!from)return;
  const a=from.getBoundingClientRect(),b=slot.getBoundingClientRect(),g=fxAdd(document.createElement('div'));
  g.className='landtok';g.innerHTML=die(e.roll);Object.assign(g.style,{left:(a.left+a.width/2)+'px',top:(a.top+a.height/2)+'px'});if(d)d.remove();
  g.animate([{transform:'translate(-50%,-50%) scale(1)'},{transform:'translate(calc(-50% + '+(b.left+b.width/2-a.left-a.width/2)+'px),calc(-50% + '+(b.top+b.height/2-a.top-a.height/2)+'px)) scale(.6)',opacity:.3}],{duration:D(420),easing:'cubic-bezier(.4,0,.8,.6)',fill:'forwards'});
  later(()=>g.remove(),D(440));
}
// 计数器：从 a 一格一格跳到 b（at 之前停在 a，at = 0 表示还没开始）。
const cntV=(a,b,at,dur)=>!at||performance.now()<at?a:still||window.__fast?b:Math.round(a+(b-a)*Math.min(1,(performance.now()-at)/dur));
const cnt=(icon,label,a,b,at,dur,cls='',suf='')=>'<div class="cnt '+cls+(at&&performance.now()>=at?' on':'')+'" title="'+esc(label+' '+a+' → '+b)+'" aria-label="'+esc(label+' '+a+' → '+b)+'">'+ic(icon)+'<em>'+label+'</em><b class="cnum" data-from="'+a+'" data-to="'+b+'" data-at="'+at+'" data-dur="'+dur+'" data-s="'+suf+'">'+cntV(a,b,at,dur)+suf+'</b><i class="cd">'+(b>=a?'+':'−')+Math.abs(b-a)+suf+'</i></div>';
function revCard(e){
  const p=s.ps[e.seat],st=rv.st,me=e.seat===ME,hd='<h3>'+logo(p.f)+'<b class="disp">'+esc(nm(e.seat))+'</b></h3>';
  if(e.kind==='solve'){const a=rv.from??s.ps[e.seat].agi-e.agi;
    return '<div class="rvbig solve" style="--c:'+color(p.f)+'">'+hd+'<div class="rvt">'+ic('atom')+'<b>'+esc(pname(e.pid))+'</b></div><div class="cnts">'+cnt('crown','AGI',a,a+e.agi,rv.t0,D(500))+'</div></div>'}
  const m=p.shelf.find(m=>m.cap===e.cap&&m.safe===e.safe),name=m?mname(m):L('firm.'+R.FIRMS[p.f].id+'.pre');
  const landed=st==='land'||st==='count',t0=st==='count'?rv.t0:0;
  const slots=e.gains?'<ol class="gslots" title="'+esc(L('tip.dist'))+'" aria-label="'+esc(L('tip.dist'))+'">'+e.gains.map((g,j)=>'<li class="'+(landed&&j+1===e.roll?'hit':'')+'">'+die(j+1)+'<b>+'+g+'</b></li>').join('')+'</ol>':'';
  const dieH=st==='await'||st==='seat'?'<span class="cube q" role="img" aria-label="D6 ?"><b>?</b></span>':cube(e.roll);
  return '<div class="rvbig'+(me?' mine':'')+'" data-st="'+st+'" style="--c:'+color(p.f)+'">'+hd+'<div class="rvt">'+ic('rocket')+'<b>'+esc(name)+'</b></div>'+
    '<div class="rvdie">'+dieH+(me&&st==='await'?btn('dice',L('ui.rollD6'),'droll',{cls:'go',tip:L('ui.rollD6')}):'')+'</div>'+slots+
    '<div class="cnts">'+cnt('bolt',L('ui.cap'),e.cap-e.gain,e.cap,t0,D(700),'cap')+cnt('shield',L('ui.safe'),e.safe-e.align,e.safe,t0&&t0+D(750),D(400),'sf')+'</div></div>';
}
// 每次重绘后：中央骰子按已过时间接着翻滚；计数器逐格跳（每跳一格「噔」一声，可静音）。
let revRaf=0;
function revDraw(){
  cancelAnimationFrame(revRaf);
  if(view==='game'&&s&&s.phase==='deploy'&&rv.st==='tumble'){const e=depEvents()[rv.n];if(e)spin(vis('.rvbig .cube .cb'),e.roll,rv.t0,D(1100))}
  const els=[...document.querySelectorAll('.cnum[data-at]')].filter(e=>+e.dataset.at);if(!els.length)return;
  const step=()=>{const now=performance.now();let live=false;
    els.forEach(e=>{const a=+e.dataset.from,b=+e.dataset.to,at=+e.dataset.at,dur=+e.dataset.dur,v=cntV(a,b,at,dur)+(e.dataset.s||'');
      if(e.textContent!==v){e.textContent=v;e.classList.remove('tick');void e.offsetWidth;e.classList.add('tick');tick()}
      e.parentElement.classList.toggle('on',now>=at);if(now<at+dur+30)live=true});
    if(live)revRaf=requestAnimationFrame(step)};
  step();
}
let tickAt=0;
function tick(){
  if(muted||window.__fast||performance.now()-tickAt<40)return;tickAt=performance.now();
  try{actx=actx||new AudioContext();if(actx.state==='suspended')return;const t=actx.currentTime,o=actx.createOscillator(),g=actx.createGain();
    o.type='triangle';o.frequency.setValueAtTime(660,t);o.frequency.exponentialRampToValueAtTime(990,t+.05);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.1,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+.08);
    o.connect(g).connect(actx.destination);o.start(t);o.stop(t+.09)}catch{}
}

// ---------- 部署后的市占：各家依次掷骰 · 模型标签飞入 · 弧段变化 · 榜单重排 · 我的结果 ----------
let shareSeq=null;
const arcOld=i=>{const c=vis('.donut .arc[data-seat="'+i+'"]');return c?{l:+c.dataset.l,o:+c.dataset.o}:null};
function arcPaint(v){
  const sum=v.reduce((a,b)=>a+b,0),k=sum>100?100/sum:1;let o=0;
  document.querySelectorAll('.donut .arc').forEach(c=>{const i=+c.dataset.seat,l=v[i]*k;c.style.strokeDasharray=l+' 100';c.style.strokeDashoffset=-o;c.dataset.l=l;c.dataset.o=o;o+=l});
}
// 变化量贴在弧段外侧：跌的贴在旧弧段中点，涨的贴在新弧段中点。old = 变化前的 {l, o}。
function arcLabel(i,d,old){
  const c=vis('.donut .arc[data-seat="'+i+'"]'),box=vis('.donut');if(!c||!box||!d)return;
  const l=d<0&&old?old.l:+c.dataset.l,o=d<0&&old?old.o:+c.dataset.o,phi=2*Math.PI*(o+l/2)/100,r=box.getBoundingClientRect(),R0=r.width*.56;
  const m=fxAdd(document.createElement('b'));m.className='arcd '+(d>0?'up':'dn');m.textContent=(d>0?'+':'−')+Math.abs(d)+'%';
  Object.assign(m.style,{left:(r.left+r.width/2+R0*Math.sin(phi))+'px',top:(r.top+r.height/2-R0*Math.cos(phi))+'px'});
  if(!still)m.animate([{opacity:0,scale:.6},{opacity:1,scale:1}],D(250));
  later(()=>m.remove(),D(1400));
}
function shareStart(){
  const a=s.shareBefore,b=s.shareMid,round=s.round;
  const drop=b[ME]<a[ME],gainer=s.ps.map((_,i)=>i).filter(i=>i!==ME).sort((x,y)=>(b[y]-a[y])-(b[x]-a[x]))[0];
  const hit=drop?{k:'dep'+round,seat:gainer,icon:'rocket',title:L('ui.launch'),fx:[{k:'share',from:a[ME],to:b[ME]}]}:null;
  shareSeq={round,view:a.slice(),ranked:false,done:false,hit,hitShown:false,started:false};
  if(window.__fast||still){shareSeq.view=b.slice();shareSeq.ranked=shareSeq.done=true;if(hit)hits.push(hit);return}
  holdRolls(s.ps.map((_,i)=>(i===ME?'me':'s'+i)+'.share'),Infinity);
}
function shareRun(){
  if(!shareSeq||shareSeq.started||shareSeq.done)return;
  shareSeq.started=true;
  const dn=vis('.donut');if(dn){const r=dn.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)dn.scrollIntoView({block:'center',behavior:'instant'})}
  const a=s.shareBefore,b=s.shareMid,round=s.round,hit=shareSeq.hit;
  const launched=(s.launches||[]).filter(l=>l.m),shelved=(s.launches||[]).filter(l=>!l.m);
  const v=a.slice();let t=D(400);
  const step=(f,at)=>later(()=>{if(shareSeq&&shareSeq.round===round)f()},at);
  for(const l of launched){
    const i=l.seat,rev=s.reveals.find(r=>r.seat===i),at=t;
    step(()=>{const seat=homeOf(i);if(!seat)return;const r=seat.getBoundingClientRect(),d=fxAdd(document.createElement('div'));d.className='seat-die';d.innerHTML=rev?die(rev.roll,true):ic('rocket');
      Object.assign(d.style,{left:(r.right-34)+'px',top:(r.top+r.height/2)+'px'});later(()=>{if(rev)d.innerHTML=die(rev.roll,false)},D(500));later(()=>d.remove(),D(1300))},at);
    step(()=>{const seat=homeOf(i),box=vis('.donut');if(!seat||!box)return;const a0=seat.getBoundingClientRect(),b0=box.getBoundingClientRect(),g=fxAdd(document.createElement('span'));
      g.className='mtag';g.style.setProperty('--c',color(s.ps[i].f));g.innerHTML=logo(s.ps[i].f)+'<b>'+esc(mname(l.m))+'</b>';Object.assign(g.style,{left:(a0.left+a0.width/2)+'px',top:(a0.top+a0.height/2)+'px'});
      g.animate([{transform:'translate(-50%,-50%) scale(.6)',opacity:.6},{transform:'translate('+(b0.left+b0.width/2-a0.left-a0.width/2)+'px,'+(b0.top+b0.height/2-a0.top-a0.height/2)+'px) translate(-50%,-50%)',opacity:1}],{duration:D(350),easing:'ease-out',fill:'forwards'});
      later(()=>g.remove(),D(700))},at+D(700));
    step(()=>{const old=arcOld(i);v[i]=b[i];shareSeq.view=v.slice();arcPaint(v);arcLabel(i,b[i]-a[i],old);releaseRolls([(i===ME?'me':'s'+i)+'.share'].filter(k=>i!==ME))},at+D(1050));
    t+=D(2450);
  }
  for(const l of shelved){const i=l.seat,at=t;
    step(()=>{const seat=homeOf(i);if(!seat)return;const r=seat.getBoundingClientRect(),d=fxAdd(document.createElement('div'));d.className='seat-die shelf';d.innerHTML=ic('archive');d.title=L('ui.shelve');
      Object.assign(d.style,{left:(r.right-34)+'px',top:(r.top+r.height/2)+'px'});later(()=>d.remove(),D(900))},at);t+=D(300)}
  if(b.some((x,i)=>x!==v[i])){step(()=>{const olds=s.ps.map((_,i)=>arcOld(i)),ch=s.ps.map((_,i)=>b[i]-v[i]);s.ps.forEach((_,i)=>v[i]=b[i]);shareSeq.view=v.slice();arcPaint(v);ch.forEach((d,i)=>arcLabel(i,d,olds[i]));releaseRolls(s.ps.map((_,i)=>'s'+i+'.share').filter(k=>k!=='s'+ME+'.share'))},t);t+=D(1000)}
  step(()=>{releaseRolls(s.ps.map((_,i)=>'s'+i+'.share'));rankRows(true)},t);t+=D(400);
  step(()=>{
    const row=vis('.shrow.me');if(row){row.classList.add('mine-now');}
    if(hit){shareSeq.hitShown=true;holdRolls(['me.share'],performance.now()+D(600));const c=color(s.ps[hit.seat].f);line(seatEl(hit.seat),slotOf('share'),c,D(300));
      later(()=>{hitAt(slotOf('share'),hit.fx,true,c);const arc=vis('.donut .arc[data-seat="'+ME+'"]');if(arc){arc.classList.add('lose');later(()=>arc.classList.remove('lose'),D(900))}releaseRolls(['me.share'])},D(300));
      later(()=>addHit(hit),D(800))}
    else releaseRolls(['me.share']);
  },t);t+=D(hit?900:600);
  step(()=>{shareSeq.done=true;render()},t);
}
// 榜单重排：行按新市占滑到新名次（FLIP）。
function rankRows(anim){
  shareSeq&&(shareSeq.ranked=true);
  const box=vis('.shrows');if(!box)return;
  const b=s.shareMid,rows=[...box.children],r0=new Map(rows.map(e=>[e,e.getBoundingClientRect().top]));
  rows.sort((x,y)=>b[+y.dataset.seat]-b[+x.dataset.seat]||+x.dataset.seat-+y.dataset.seat).forEach(e=>box.append(e));
  if(!anim||still)return;
  rows.forEach(e=>{const d=r0.get(e)-e.getBoundingClientRect().top;if(d)e.animate([{transform:'translateY('+d+'px)'},{transform:'none'}],{duration:D(400),easing:'cubic-bezier(.22,1,.36,1)'})});
}
// 点一下跳到终态；我的市占跌了而命中还没演过，照样补演线 + 命中。
function shareFinish(quiet){
  if(!shareSeq)return;
  fxClear();shareSeq.view=s.shareMid.slice();shareSeq.done=true;
  arcPaint(shareSeq.view);rankRows(false);
  const keys=s.ps.map((_,i)=>(i===ME?'me':'s'+i)+'.share');
  if(shareSeq.hit&&!shareSeq.hitShown&&!quiet&&!window.__fast){shareSeq.hitShown=true;releaseRolls(keys.filter(k=>k!=='me.share'));quickHits([shareSeq.hit])}
  else{releaseRolls(keys);if(shareSeq.hit)addHit(shareSeq.hit)}
}
function reset(){hits=[];reviewHits=[];fxClear();shareSeq=null;for(const o of [rollTo,rolls,rollHold])for(const k in o)delete o[k];sel={team:[],compute:[],data:[]};bench={mode:'train',pid:null};tab=innerWidth<=700?'market':'contracts';beat=null;lotShow=null;aucSeen=0;depSeen=0;dsel=[];pending=null;shareSeen=-1;names={};cand=null;rv={key:'',n:0,st:'',t0:0};evSeen=0;warnSeen=0;shortOK=false;replay=null}
function start(){
  const seed=+new URLSearchParams(location.search).get('seed')||(Date.now()%1e9);
  let x=seed;const firms=[pick.firm];
  while(firms.length<pick.opp+1){x=(Math.imul(x,1103515245)+12345)>>>0;const f=x%R.FIRMS.length;if(!firms.includes(f))firms.push(f)}
  s=R.create(firms,seed,{humans:[ME]});
  view='game';reset();render();
}
// 放进 / 移出训练台；每类有上限（团队 4 人，算力、数据各 4 张）。
function toggle(k,id){
  const flip=(a,v)=>a.includes(v)?a.filter(x=>x!==v):a.concat(v);
  if(k==='t'){if(sel.team.includes(id)||sel.team.length<4)sel.team=flip(sel.team,id)}
  else if(k==='c'){if(bench.mode==='contract'&&s.ps[ME].compute.find(c=>c.id===id)?.from!=null)return;if(sel.compute.includes(id)||sel.compute.length<R.C.slot)sel.compute=flip(sel.compute,id)}
  else if(bench.mode==='train'&&(sel.data.includes(id)||sel.data.length<R.C.slot))sel.data=flip(sel.data,id);
  settle=inLine(k,id)?k+id:null;render();settle=null;
}
const inLine=(k,id)=>(k==='t'?sel.team:k==='c'?sel.compute:sel.data).includes(id);
function toast(el,msg){
  document.querySelectorAll('.toast').forEach(e=>e.remove());
  const r=el.getBoundingClientRect(),d=document.createElement('div');
  d.className='toast';d.setAttribute('role','status');d.textContent=msg;document.body.appendChild(d);
  d.style.left=Math.max(8,Math.min(innerWidth-d.offsetWidth-8,r.left+r.width/2-d.offsetWidth/2))+'px';d.style.top=Math.max(8,r.top-d.offsetHeight-6)+'px';
  setTimeout(()=>d.remove(),2200);
}
// 弹窗收起：先播 160ms 退场再关；快进 / 减弱动效时立即关。
let dlgT=0,dlgFrom=null,dlgFromKey=null,dlgMeta=null,dlgStateKey='';
const curDlgKey=()=>s?view+':'+s.round+':'+s.phase+':'+s.turn+':'+(s.mini?s.mini.type:'')+':'+!!pending+':'+s.ps[ME].ap+':'+s.ps[ME].cash+':'+s.ps[ME].hand.length+':'+(s.ps[ME].model?s.ps[ME].model.cap:'')+':'+bench.mode+':'+sel.team.length+':'+sel.compute.length+':'+sel.data.length+':'+lang:view+':'+lang;
const dlgBack=()=>{const f=dlgFrom,fk=dlgFromKey;dlgFrom=null;dlgFromKey=null;if(f&&f.isConnected&&f.focus)f.focus();else if(fk)restoreFocus(fk)};
function closeDlg(){
  const d=$('#dlg');dlgMeta=null;dlgStateKey='';if(!d.open)return;clearTimeout(dlgT);
  d.classList.remove('nointro');
  if(still||window.__fast){d.close();dlgBack();return}
  d.classList.add('closing');dlgT=setTimeout(()=>{d.classList.remove('closing');d.close();dlgBack()},D(160));
}
function dialog(title,side,body,acts,meta=null){
  const d=$('#dlg'),wasOpen=d.open,inFk=wasOpen&&document.activeElement&&document.activeElement.closest('#dlg')?focusKey(document.activeElement):null;
  clearTimeout(dlgT);d.classList.remove('closing');
  if(wasOpen)d.classList.add('nointro');else d.classList.remove('nointro');
  delete d.dataset.stack;
  dlgMeta=meta;dlgStateKey=curDlgKey();
  d.innerHTML='<div class="dc"><div class="hd"><h2>'+title+'</h2>'+side+'</div>'+body+'<div class="row">'+btn('x',L('ui.close'),'close',{cls:'sm'})+acts+'</div></div>';
  if(!wasOpen){dlgFrom=document.activeElement;dlgFromKey=focusKey(dlgFrom);d.showModal()}
  else if(inFk)restoreFocus(inFk,d);
}
function syncDlg(){
  const d=$('#dlg');if(!d.open||!dlgMeta)return;
  const k=curDlgKey();if(k===dlgStateKey)return;
  const m=dlgMeta;
  const opsOnly=['card','kinfo','pinfo','tok','stack','pick','abandon','quit','short'].includes(m.kind);
  if(opsOnly&&(view!=='game'||!s||s.phase!=='ops')){closeDlg();return}
  if(m.kind==='card'){if(!s.ps[ME].hand.includes(m.card))closeDlg();else info(m.card)}
  else if(m.kind==='kinfo'){const ok=m.i<0?!!s.ps[ME].contracts[-1-m.i]:!!s.offers[m.i];if(!ok)closeDlg();else kinfo(m.i)}
  else if(m.kind==='pinfo')pinfo(m.pid);
  else if(m.kind==='tok'){
    const p=s.ps[ME],has=m.k==='t'?p.talents.includes(m.id):m.k==='c'?p.compute.some(c=>c.id===m.id):p.data.some(x=>x.id===m.id);
    if(!has)closeDlg();else tokInfo(m.k,m.id,m.live);
  }
  else if(m.kind==='stack')stackDialog(m.k);
  else if(m.kind==='pick'){if(!picker||s.turn!==ME||!s.ps[ME].hand.includes(picker.card))closeDlg();else pickDialog()}
  else if(m.kind==='abandon'){if(!s.ps[ME].jobs.some(j=>j.kind==='prob'&&j.pid===m.pid)||s.turn!==ME)closeDlg();else abandonDlg(m.pid)}
  else if(m.kind==='quit'){if(!s.ps[ME].jobs.some(j=>j.kind==='train')||s.turn!==ME)closeDlg();else quitDlg()}
  else if(m.kind==='seat'){if(view!=='game'||!s||!s.ps[m.i])closeDlg();else seatInfo(m.i)}
  else if(m.kind==='short'){if(s.turn!==ME)closeDlg()}
}
function stackDialog(k){
  const p=s.ps[ME],list=k==='c'?sel.compute.map(id=>p.compute.find(c=>c.id===id)).sort((a,b)=>b.v-a.v):sel.data.map(id=>p.data.find(d=>d.id===id)).sort((a,b)=>b.q-a.q);
  if(!list.length){closeDlg();render();return}
  dialog(k==='c'?L('lib.compute'):L('lib.data'),'<span class="price">'+(k==='c'?'Σ'+list.reduce((n,c)=>n+c.v,0):list.reduce((n,d)=>n+d.q,0)+'★')+' · '+list.length+'/'+R.C.slot+'</span>',
    '<div class="picks">'+list.map(x=>'<div class="pk">'+(k==='c'?poker(x):stars(x.q))+btn('x',L('ui.remove'),'tokset',{cls:'sm',attrs:'data-k="'+k+'" data-id="'+x.id+'"'})+'</div>').join('')+'</div>','',{kind:'stack',k});
  $('#dlg').dataset.stack=k;
}
function tokInfo(k,id,live){
  const p=s.ps[ME],busy=k==='t'?!R.freeTalents(p).includes(id):k==='c'?!R.freeCompute(p).some(c=>c.id===id):false;
  const inL=inLine(k,id),na=live&&bench.mode!=='train'&&k==='d',rented=live&&bench.mode==='contract'&&k==='c'&&p.compute.find(c=>c.id===id)?.from!=null;
  const full=live&&!busy&&!na&&!inL&&(k==='t'?sel.team.length>=4:k==='c'?sel.compute.length>=R.C.slot:sel.data.length>=R.C.slot);
  const why=rented?L('why.ownCompute'):busy?L('ui.busy'):na?L(bench.mode==='contract'?'why.contractNoData':'why.probNoData'):full?(k==='t'?L('why.teamMax'):k==='c'?L('why.computeMax',{n:R.C.slot}):L('why.dataMax',{n:R.C.slot})):'';
  const [title,vis]=k==='t'?[tname(id),face(id)+stats(R.talent(id),true)]:k==='c'?[L('lib.compute'),poker(p.compute.find(c=>c.id===id))+artSub('compute',p.compute.find(c=>c.id===id).v)]:[L('lib.data'),stars(p.data.find(d=>d.id===id).q)+artSub('data',p.data.find(d=>d.id===id).q)];
  const compute=k==='c'?p.compute.find(c=>c.id===id):null;
  const lease=compute&&live?marketLeaseButton(p,compute):'';
  dialog(esc(title),'','<div class="tokinfo">'+vis+'</div><p>'+esc(tokTip(k,id))+(why?' ('+esc(why)+')':'')+'</p>',
    !live?'':lease+btn(inL?'x':'plus',inL?L('ui.remove'):L('ui.add'),'tokset',{cls:'sm go',attrs:'data-k="'+k+'" data-id="'+id+'"',off:!!why,why:why?[why]:[]}),{kind:'tok',k,id,live});
}
function kinfo(i){
  const p=s.ps[ME],k=i<0?p.contracts[-1-i]:s.offers[i];if(!k)return;
  const x=R.contractBreakdown(s,ME,i<0?{id:k.id}:{i,team:[],compute:[]});
  const w=i<0?R.blockers(s,ME,{t:'abandonContract',id:k.id}):[];
  const myTurn=s.turn===ME&&!pending&&!beat&&!s.mini;
  const acts=i<0?btn('x',L('ui.abandon'),'kabandon',{cls:'sm',attrs:'data-id="'+k.id+'"',off:!myTurn||w.length>0,tip:[L('act.abandonContract'),penText(k.pen),...whyText(w)].join(' · ')}):
    btn('sign',L('ui.selectOrder'),'kselect',{cls:'sm go',attrs:'data-i="'+i+'"',off:!myTurn,tip:L('tip.selectOrder',{name:orderName(k)})});
  dialog(esc(orderName(k)),ic('sign'),orderStats(k,x)+(i<0?contrib(x,true):''),acts,{kind:'kinfo',i});
}
function pinfo(pid){
  const pb=R.PROBLEMS.find(x=>x.id===pid),by=s.solved[pid],p=s.ps[ME];
  dialog(esc(pname(pid)),ic('atom'),'<p class="flavor">'+esc(L('prob.'+pid+'.text'))+'</p><p class="kvs">'+needTag(pb,p.model?p.model.cap:0)+kv('ops',L('ui.work'),pb.work,'',L('tip.work'))+kv('crown','AGI','+'+R.attackPlan(s,ME,pb.id,[],[]).agi,'agi')+'</p>'+
    (by!=null?'<p>'+logo(s.ps[by].f)+ic('check')+esc(nm(by))+'</p>':'')+'<p class="usage">'+esc(L('tip.problem'))+'</p>',
    by==null?btn('atom',L('ui.target'),'psel',{cls:'sm go',attrs:'data-pid="'+pid+'"'}):'',{kind:'pinfo',pid});
}
function info(card){
  const k=R.CARDS[card],mine=s.turn===ME&&!pending&&!beat&&!s.mini,w=mine?R.blockers(s,ME,{t:'card',card}):[{k:'turn'}],ok=mine&&R.canPlay(s,ME,card)&&!w.some(x=>x.k==='ap');
  dialog(esc(L('card.'+card+'.name')),'<span class="price">'+ic('coin')+k.cost+'</span>',
    '<p><b>'+esc(cardEff(card))+'</b></p>'+'<p>'+kv('check',L('ui.needCond'),esc(L('card.'+card+'.need')))+'</p><p>'+kv('clock',L('ui.when'),esc(L('card.'+card+'.when')))+'</p>',
    btn('coin',L('ui.sell'),'sell',{num:'+'+R.C.sell,cls:'sm',attrs:'data-card="'+card+'"',off:!mine,why:[{k:'turn'}]})+btn('play',L('ui.play'),'play',{cls:'sm go',attrs:'data-card="'+card+'"',off:!ok,why:w}),{kind:'card',card});
}
// 融资阶梯：五级，已融的打勾，下一级高亮。
function fundingPanel(p){
  const w=R.blockers(s,ME,{t:'raise'}),n=R.raiseCash(s,p);
  return '<ol class="ladder" aria-label="'+esc(L('ui.ladder'))+'">'+R.STAGES.map((st,k)=>
    '<li class="'+(k<p.stage?'done':k===p.stage?'next':'')+'">'+ic(k<p.stage?'check':'coin')+
    '<b>'+esc(L('stage.'+st.id+'.s'))+'</b><small>'+esc(L('req.cap',{n:st.cap}))+' · +'+st.cash+'</small></li>').join('')+'</ol>'+
    '<div class="fundall">'+s.ps.map((q,i)=>'<div class="fa" title="'+esc(nm(i))+'">'+logo(q.f)+fundTrack(q)+'</div>').join('')+'</div>'+
    btn('coin',L('ui.raiseNow',{n}),'raise',{cls:'sm go',off:!!pending||w.length>0,why:w});
}
// 对手出的牌：完整效果 + 改动了谁的什么（前 → 后）。
function playInfo(k){
  const x=s.plays[k];if(!x)return;
  const fx=(x.fx||[]).map(f=>'<li>'+logo(s.ps[f.seat].f)+'<b>'+esc(nm(f.seat))+'</b><em>'+L('fx.'+f.k)+'</em><span>'+f.from+'</span>'+ic('right')+'<b class="'+(f.to>f.from?'up':'dn')+'">'+f.to+'</b></li>').join('');
  dialog(esc(playTitle(x)),logo(s.ps[x.seat].f)+'<b class="disp">'+esc(nm(x.seat))+'</b>',
    (x.t==='card'?'<p><b>'+esc(L('card.'+x.card+'.effect'))+'</b></p>':'')+(x.d?'<p>'+esc(playLine(x))+'</p>':'')+(fx?'<ul class="fx">'+fx+'</ul>':'<p class="usage">'+L('ui.noChange')+'</p>'),'');
}
const tokTipForCompute=(seat,c)=>nm(seat)+' · '+L('ui.computeN',{n:c.v});
function pickDialog(){
  const c=picker.card,p=s.ps[ME];let body='',acts='';
  if(c==='lend'||c==='rent'){
    const lend=c==='lend',choices=(seat,pc)=>R.rentable(pc).map(x=>{
      const tip=tokTipForCompute(seat,x);
      return '<button class="pk" data-act="pk" data-cid="'+x.id+'"'+(lend?'':' data-t="'+seat+'"')+
        ' aria-pressed="'+(picker.cid===x.id)+'" title="'+esc(tip)+'" aria-label="'+esc(tip)+'">'+logo(pc.f)+poker(x)+
        (lend?'':'<span>'+esc(nm(seat))+'</span>')+'</button>';
    }).join('');
    const rivals=s.ps.map((q,i)=>i===ME?'':lend?btn('user',esc(nm(i)),'pk',{
      cls:'sm lease-rival',attrs:'data-t="'+i+'" aria-pressed="'+(picker.target===i)+'"'
    }):choices(i,q)).join('');
    body=(lend?'<div class="picks">'+choices(ME,p)+'</div>':'')+'<div class="picks">'+rivals+'</div>'+
      '<div class="stepper">'+btn('down','−1','pdown',{cls:'sm',tip:L('ui.offerDown'),off:picker.amt===0})+
      '<b aria-label="'+esc(L('ui.offer'))+'">'+picker.amt+'</b>'+btn('up','+1','pup',{cls:'sm',tip:L('ui.offerUp'),off:!lend&&picker.amt>=p.cash})+'</div>';
    acts=btn('sign',L('ui.offer'),'pkgo',{cls:'sm go',off:picker.cid==null||picker.target==null,why:[L('why.pick')]});
  }else{
    // 所有对手都列出；没有可投毒数据的置灰并写明原因（不再悄悄省略）。
    body='<div class="picks">'+s.ps.map((q,i)=>i===ME?'':q.data.length?'<button class="pk" data-act="pk" data-t="'+i+'" aria-pressed="'+(picker.target===i)+'">'+logo(q.f)+'<span>'+esc(nm(i))+'</span><b class="star">'+Math.max(...q.data.map(d=>d.q))+'★</b></button>':
      '<button class="pk off" aria-disabled="true" data-why="'+esc(L('why.noIdleData'))+'" title="'+esc(nm(i)+' — '+L('why.noIdleData'))+'">'+logo(q.f)+'<span>'+esc(nm(i))+'</span></button>').join('')+'</div>';
    acts=btn('skull',L('card.poison.name'),'pkgo',{cls:'sm go',off:picker.target==null,why:[L('why.pick')]});
  }
  dialog(esc(L('card.'+c+'.name')),'<span class="price">'+ic('coin')+R.CARDS[c].cost+'</span>',(c==='lend'?'':'<p class="usage">'+esc(L('card.'+c+'.effect'))+'</p>')+body,acts,{kind:'pick'});
}
function settings(){
  const seg=(act,opts,cur)=>'<div class="seg" role="group">'+opts.map(([v,t])=>'<button class="ib sm" data-act="'+act+'" data-v="'+v+'" aria-pressed="'+(cur===v)+'">'+t+'</button>').join('')+'</div>';
  dialog(L('ui.settings'),ic('gear'),'<div class="set"><span class="lbl">'+ic('globe')+L('ui.lang')+'</span>'+seg('lang',[['zh','中文'],['en','English']],lang)+
    '<span class="lbl">'+ic('ff')+L('ui.speed')+'</span>'+seg('speed',[['1','1×'],['0.5','2×']],String(speed))+
    '<span class="lbl">'+ic(muted?'mute':'sound')+L('ui.sound')+'</span>'+seg('mute',[['0',ic('sound')+L('ui.on')],['1',ic('mute')+L('ui.off')]],muted?'1':'0')+'</div>'+(view==='game'?'<div class="danger">'+btn('home',L('ui.newGame'),'newask',{cls:'sm'})+'</div>':''),'');
}
function launch(){
  if(bench.mode==='contract'){act(contractCfg());return}
  if(bench.mode==='prob'){if(bench.pid)act({t:'attack',pid:bench.pid,team:sel.team,compute:sel.compute});return}
  const x=R.plan(s,ME,sel.team,sel.compute,sel.data);
  if(x.short&&!shortOK){
    dialog(L('ui.short'),ic('skull'),'<p class="kvs">'+kv('chip',L('ui.infer'),R.capacity(s.ps[ME])+' → '+x.capAfter,'bad')+kv('share',L('ui.limit'),x.serveAfter+'%','bad')+kv('share',L('ui.share'),s.ps[ME].share+'%')+'</p>',
      btn('play',L('ui.trainAnyway'),'shortgo',{cls:'sm go'}),{kind:'short'});
    return;
  }
  act({t:'train',team:sel.team,compute:sel.compute,data:sel.data});
}

document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el||el.disabled)return;
  if(el.getAttribute('aria-disabled')==='true'&&el.classList.contains('ib')){if(el.dataset.why)toast(el,el.dataset.why);return}
  if(e.target.closest('input'))return;
  const A=el.dataset.act,dlg=$('#dlg');
  if(dlg.open&&!['info','kinfo','tok','tinfo','pk','pup','pdown','tokset','lang','speed','pinfo','playinfo','settings','seatinfo','abandon','quit','proj'].includes(A))closeDlg();
  switch(A){
    case 'firm':pick.firm=+el.dataset.f;render();break;
    case 'opp':pick.opp=+el.dataset.n;render();break;
    case 'start':start();break;
    case 'bid':act({t:'bid',amt:+el.dataset.amt});break;
    case 'pass':act({t:'pass'});break;
    case 'passkind':{const k=s.lots[s.lotIdx].kind;if(passKind.round!==s.round)passKind={round:s.round,kinds:[]};passKind.kinds.push(k);act({t:'pass'});break}
    // 点一下直接放进 / 移出训练台（触屏也一样）；长按或右键看详情。
    case 'tok':{const k=el.dataset.k,id=+el.dataset.id;if(el.getAttribute('aria-disabled')==='true'){if(el.dataset.why)toast(el,el.dataset.why)}else toggle(k,id);break}
    case 'tinfo':tokInfo(el.dataset.k,+el.dataset.id,false);break;
    case 'tokset':toggle(el.dataset.k,+el.dataset.id);if(dlg.open&&dlg.dataset.stack)stackDialog(dlg.dataset.stack);else closeDlg();break;
    case 'stack':stackDialog(el.dataset.k);break;
    case 'clear':sel={team:[],compute:[],data:[]};render();break;
    case 'mode':if(!(s.phase==='ops'&&s.turn===ME&&!pending&&!beat&&!s.mini)){seatInfo(ME);break}bench.mode=el.dataset.m;if(bench.mode!=='train')sel.data=[];if(bench.mode==='prob'&&!bench.pid)tab='problems';if(bench.mode==='contract')tab='contracts';render();break;
    case 'tab':tab=el.dataset.t;render();break;
    case 'pfilter':playFilter=el.dataset.v;render();break;
    case 'stab':sTab=el.dataset.t;render();break;
    case 'sheet':if(el.dataset.m)bench.mode=el.dataset.m;sheet=el.dataset.v==='1';render();break;
    case 'pinfo':pinfo(el.dataset.pid);break;
    case 'psel':bench={mode:'prob',pid:el.dataset.pid};sel.data=[];render();break;
    case 'launch':launch();break;
    case 'shortgo':shortOK=true;launch();break;
    case 'play':{const c=el.dataset.card;if(R.CARDS[c].pick){picker={card:c,cid:null,target:null,amt:c==='lend'?2:Math.min(2,s.ps[ME].cash)};pickDialog()}else{cardOut(c);act({t:'card',card:c})}break}
    case 'pk':if(el.dataset.cid)picker.cid=+el.dataset.cid;if(el.dataset.t)picker.target=+el.dataset.t;pickDialog();break;
    case 'pup':picker.amt++;pickDialog();break;
    case 'pdown':picker.amt=Math.max(0,picker.amt-1);pickDialog();break;
    case 'pkgo':{const {card,target,cid,amt}=picker;picker=null;act({t:'card',card,target,cid,amt});break}
    case 'raccept':act({t:'accept'});break;
    case 'rreject':act({t:'reject'});break;
    case 'rcounter':act({t:'counter',amt:counter});break;
    case 'cup':counter++;render();break;
    case 'cdown':counter=Math.max(0,counter-1);render();break;
    // 变卖要点两次，按手牌位置（同名的两张互不影响）；弹窗里的变卖用 -1。
    case 'sell':{const hi=el.dataset.hi!=null?+el.dataset.hi:-1-s.ps[ME].hand.indexOf(el.dataset.card);
      if(sellArm!==hi){sellArm=hi;clearTimeout(sellT);sellT=setTimeout(()=>{sellArm=null;render()},3000);render();break}
      sellArm=null;cardOut(el.dataset.card,true);act({t:'sell',card:el.dataset.card});break}
    case 'info':info(el.dataset.card);break;
    case 'kinfo':kinfo(+el.dataset.i);break;
    case 'playinfo':playInfo(+el.dataset.k);break;
    case 'raise':act({t:'raise'});break;
    case 'lease':act({t:'lease',cid:+el.dataset.id});break;
    case 'kselect':{
      const k=s.offers[+el.dataset.i];if(k){bench={mode:'contract',pid:null,order:k.id};sel.data=[];tab='contracts';render()}
      break;
    }
    case 'kabandon':act({t:'abandonContract',id:el.dataset.id});break;
    case 'end':act({t:'end'});break;
    case 'seatinfo':seatInfo(+el.dataset.seat);break;
    case 'abandon':abandonDlg(el.dataset.pid);break;
    case 'abandonGo':act({t:'abandon',pid:el.dataset.pid});break;
    case 'quit':quitDlg();break;
    case 'quitGo':act({t:'quit'});break;
    case 'proj':{const p=s.ps[ME],x=R.incomeLines(s,p);dialog(L('ui.proj'),ic('trend'),'<ul class="fx">'+Object.entries(x.lines).filter(([,v])=>v).map(([k,v])=>'<li><em>'+L('flow.'+k)+'</em><b class="'+(v>0?'up':'dn')+'">'+(v>0?'+':'−')+Math.abs(v)+'</b></li>').join('')+'</ul>'+
      '<p class="kvs">'+kv('chip',L('ui.infer'),R.capacity(p),'cap')+kv('share',L('ui.serves'),R.serveCap(p)+'%')+kv('share',L('ui.share'),p.share+'%',x.lost?'bad':'')+'</p>'+(x.lost?'<p class="lost">'+esc(L('ui.lostIncome',{n:x.lost,c:x.lostCash}))+'</p>':'')+
      '<p class="net">'+ic('coin')+'<em>'+L('ui.income')+'</em><b class="up">+'+x.total+'</b></p>'+(s.phase!=='settle'&&Object.keys(p.flow).length?'<h4>'+L('ui.statement')+'</h4>'+statement(p):''),'');break}
    case 'skip':skipAll();break;
    case 'shift-finish':if(shareSeq&&!shareSeq.done){shareFinish(false);render()}break;
    case 'tablehit':{
      const it=hits.concat(reviewHits).find(h=>String(h.k)===el.dataset.hk);
      if(it)highlightHit(it.fx[0]);
      break;
    }
    case 'ff':speed=speed<1?1:0.5;try{localStorage.setItem('frontier-speed',speed)}catch{}render();break;
    case 'lotok':lotShow=null;render();break;
    case 'aucok':aucSeen=s.round;render();break;
    case 'depok':depSeen=s.round;beat=null;render();break;
    case 'dpk':{const id=+el.dataset.id,n=R.over(s.ps[ME],s.pend[0].kind);dsel=dsel.includes(id)?dsel.filter(x=>x!==id):dsel.concat(id).slice(-n);overlay();break}
    case 'dgo':{const k=s.pend[0].kind,ids=dsel;dsel=[];act({t:'discard',kind:k,ids});break}
    case 'cand':if(cand!==+el.dataset.id){cand=+el.dataset.id;render()}break;
    case 'publish':act({t:'deploy',pick:cand,names});break;
    case 'shelve':act({t:'deploy',pick:null,names});break;
    case 'setskip':cqFlush();render();break;
    case 'droll':if(s.phase==='deploy'&&rv.st==='await'){try{actx=actx||new AudioContext();actx.resume()}catch{}revGo('tumble')}break;
    case 'share-ok':if(shareSeq&&shareSeq.hit)addHit(shareSeq.hit);fxClear();rollFlush();shareSeen=s.round;render();break;
    case 'next':act({t:'next'});break;
    case 'roll':if(s.rolling&&s.turn===ME)act({t:'roll'});break;
    case 'again':view='setup';s=null;render();break;
    case 'settings':if(!blocked())settings();break;
    case 'lang':lang=el.dataset.v;try{localStorage.setItem(LANG,lang)}catch{}render();settings();break;
    case 'mute':muted=el.dataset.v==='1';try{localStorage.setItem('frontier-mute',muted?'1':'0')}catch{}if(!muted)thud();settings();break;
    case 'speed':speed=+el.dataset.v;try{localStorage.setItem('frontier-speed',speed)}catch{}render();settings();break;
    case 'newask':dialog(L('ui.newGame'),ic('home'),'<p>'+kv('skull','',L('ui.newWarn'))+'</p>',btn('home',L('ui.newGame'),'again',{cls:'sm bad'}));break;
    case 'evok':evSeen=s.round;render();break;
    case 'warnok':warnSeen++;render();break;
    case 'evinfo':dialog(esc(evName(s.ev)),ic('flag'),'<p class="flavor">'+esc(L('ev.'+s.ev+'.text'))+'</p><p>'+kv('check','',esc(L('ev.'+s.ev+'.effect')))+'</p>','');break;
    case 'replay':view='replay';replay={step:1,play:true,speed:1,m:'agi',sub:{},hov:0};render();stepReplay();break;
    case 'rtoggle':replay.play=!replay.play;if(replay.play&&replay.step>=s.hist.length)replay.step=1;render();stepReplay();break;
    case 'rprev':rgo(replay.step-1);break;
    case 'rnext':rgo(replay.step+1);break;
    case 'rspeed':replay.speed=replay.speed>=4?1:replay.speed*2;render();stepReplay();break;
    case 'rmet':replay.m=el.dataset.m;render();break;
    case 'rsub':replay.sub[replay.m]=el.dataset.v;render();break;
    case 'rhov':replay.hov=+el.dataset.r;render();break;
    case 'rback':view='game';replay=null;render();break;
  }
});
// 自动播放；玩家一碰前后轮 / 拖动进度条就停下，由玩家接管。
function stepReplay(){
  clearTimeout(timer);
  if(view!=='replay'||!replay.play)return;
  if(replay.step>=s.hist.length){replay.play=false;stage();band();return}
  timer=setTimeout(()=>{if(view!=='replay')return;replay.step++;replay.hov=0;stage();band();stepReplay()},(window.__fast?60:still?200:1100)/replay.speed);
}
function rgo(n){replay.step=Math.max(1,Math.min(s.hist.length,n));replay.play=false;replay.hov=0;clearTimeout(timer);render()}
let counterMini=null,counterOffers=0;
const syncCounter=()=>{
  const m=s?.mini;
  if(m&&(m!==counterMini||m.history.length!==counterOffers)){
    counter=Math.min(m.amt,m.renter===ME?s.ps[ME].cash:Infinity);
    counterOffers=m.history.length;
  }
  counterMini=m;
};
// 弹窗是模态的（showModal）：Esc 走 cancel，点遮罩关闭。
$('#dlg').addEventListener('cancel',e=>{e.preventDefault();closeDlg()});
$('#dlg').addEventListener('click',e=>{if(e.target===$('#dlg')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDlg()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('dragon')){clearDrag();return}
  if(e.key==='Escape'&&$('#dlg').open)closeDlg();
  if(e.key==='Escape'&&!$('#ov').hidden&&!$('#dlg').open){const b=$('#ov .go');if(b)b.click();return}
  if(view==='replay'&&!$('#dlg').open&&!/INPUT|TEXTAREA/.test(e.target.tagName)){if(e.key==='ArrowLeft'){e.preventDefault();rgo(replay.step-1)}else if(e.key==='ArrowRight'){e.preventDefault();rgo(replay.step+1)}else if(e.key===' '){e.preventDefault();$('[data-act=rtoggle]').click()}}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role=button][data-act]')){e.preventDefault();e.target.click()}});
// 点进候选模型的名字框 = 同时选中这个候选（不会出现「改的是这个、发布的是那个」）。
document.addEventListener('contextmenu',e=>{const t=e.target.closest&&e.target.closest('.tok[data-act=tok]');if(t){e.preventDefault();tokInfo(t.dataset.k,+t.dataset.id,true)}});
document.addEventListener('focusin',e=>{const n=e.target.dataset&&e.target.dataset.name;if(n&&cand!==+n&&s&&s.phase==='deploy'){cand=+n;const fk=focusKey(e.target);render();restoreFocus(fk)}});
document.addEventListener('input',e=>{if(e.target.dataset.name){names[e.target.dataset.name]=e.target.value;const b=$('.decbtn [data-act=publish] span');if(b&&+e.target.dataset.name===cand)b.textContent=L('ui.publishX',{m:e.target.value})}if(e.target.classList.contains('scrub'))rgo(+e.target.value)});
// 回看图：悬停某一轮就显示那一轮的数值（触屏用点按）。
document.addEventListener('pointerover',e=>{const t=e.target.closest&&e.target.closest('.chart [data-r]');if(t&&view==='replay'&&replay.hov!==+t.dataset.r){replay.hov=+t.dataset.r;stage();band()}});
document.addEventListener('pointerout',e=>{const t=e.relatedTarget;if(view==='replay'&&replay.hov&&e.target.closest&&e.target.closest('.chart svg')&&!(t&&t.closest&&t.closest('.chart svg'))){replay.hov=0;stage();band()}});
// 拖放：资源库的牌拖到训练台（团队行 / 算力堆 / 数据堆，落在台面任意处也行）。
let dragItem=null;
function clearDrag(){dragItem=null;document.querySelectorAll('.dragging,.drop').forEach(x=>x.classList.remove('dragging','drop'));document.body.classList.remove('dragon')}
const dropZone=t=>t.closest&&(t.closest('[data-drop]')||t.closest('#line'));
document.addEventListener('dragstart',e=>{const t=e.target.closest&&e.target.closest('.tok[draggable=true]');if(t){dragItem={k:t.dataset.k,id:+t.dataset.id};e.dataTransfer.setData('text/plain',t.dataset.k+':'+t.dataset.id);e.dataTransfer.effectAllowed='move';t.classList.add('dragging');document.body.classList.add('dragon')}});
document.addEventListener('dragend',clearDrag);
document.addEventListener('dragover',e=>{const z=dropZone(e.target);if(z){e.preventDefault();document.querySelectorAll('.drop').forEach(x=>x!==z&&x.classList.remove('drop'));z.classList.add('drop')}});
document.addEventListener('dragleave',e=>{const z=dropZone(e.target);if(z&&!z.contains(e.relatedTarget))z.classList.remove('drop')});
document.addEventListener('drop',e=>{const z=dropZone(e.target);if(!z)return;e.preventDefault();const raw=(e.dataTransfer&&e.dataTransfer.getData('text/plain'))||(dragItem?dragItem.k+':'+dragItem.id:'');clearDrag();const [k,id]=raw.split(':');
  if(k==='d'&&bench.mode!=='train'){if(bench.mode==='prob')toast(z,L('why.probNoData'));return}
  if(k&&!inLine(k,+id))toggle(k,+id);else render()});

try{const saved=JSON.parse(localStorage.getItem(SAVE));if(saved&&saved.ps&&saved.phase!=='end'&&(saved.hist||[]).every(h=>h.snaps)){s=saved;view='game';evSeen=s.round;aucSeen=s.phase==='auction'?0:s.round;depSeen=['auction','ops'].includes(s.phase)?0:s.round;warnSeen=s.warned.length;if(s.phase==='settle'){shareSeen=s.round;if(!s.rolling)dieShown=s.round}}}catch{}
window.__state=()=>s;window.__render=()=>render();
window.__lang=v=>{lang=v;render()};
smokeBg($('#bg'),still);
render();
})();

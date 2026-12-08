// 前沿竞局规则引擎。无 DOM，状态全为可序列化数据（含随机数种子）：
// 同一种子 + 同一行动序列 = 同一局。网页内联加载（window.Rules），node 用 require。
(function(){
'use strict';

// k 是规则里引用公司特长的键；prefix 是模型默认名前缀。
const FIRMS=[
  {k:'align',  en:'Inhumane',      cn:'非人研究所',perk:'每次训练完工对齐额外 +1',prefix:'Clod'},
  {k:'cash',   en:'CloseAI',       cn:'闭源会',   perk:'初始资金 +2',prefix:'GPT'},
  {k:'compute',en:'gRot',          cn:'烂梗云',   perk:'开局多一张 2 点算力',prefix:'Rot'},
  {k:'work',   en:'DeepPeek',      cn:'深窥科技', perk:'训练工作量 12 → 9',prefix:'Peek'},
  {k:'model',  en:'GemInEye',      cn:'双子眼',   perk:'开局已部署能力 1 / 对齐 1 的模型，资金 +2',prefix:'Gem'},
  {k:'data',   en:'MetaMates',     cn:'元友会',   perk:'开局自带一份 3★ 数据',prefix:'Llamb'},
  {k:'safe',   en:'Mistrial',      cn:'风审所',   perk:'结算时已部署模型 能力−对齐 ≤2 则 AGI +4',prefix:'Mistrial'},
  {k:'gain',   en:'PerpleXed',     cn:'困惑搜索', perk:'每次训练完工能力额外 +1',prefix:'Perp'},
  {k:'ap',     en:'Hugging Fiasco',cn:'抱抱翻车社',perk:'每轮多 1 次行动',prefix:'Hug'},
  {k:'users',  en:'Qwack',         cn:'千问鸭',   perk:'服务市占换 AGI：每 4 点 +1（原 10 点）',prefix:'Qwack'},
  {k:'eng',    en:'Moonshort',     cn:'月之近面', perk:'每次训练工程 +1',prefix:'Kimmy'},
  {k:'chips',  en:'NVIDEA',        cn:'英伟点子', perk:'拍下算力牌少付 1',prefix:'Nemo'}
];
const perk=(p,k)=>FIRMS[p.f].k===k;

// portrait 0–5 在 talent-comics.jpg，6–11 在 talent-comics-2.jpg（3×2 网格）
const TALENTS=[
  {name:'黄任算',role:'首席工程师',eng:5,res:1,safe:1,cost:6},
  {name:'杰弗里·辛算',role:'首席研究员',eng:1,res:5,safe:1,cost:7},
  {name:'达莉娅·安可控',role:'首席安全官',eng:1,res:1,safe:5,cost:5},
  {name:'林纳斯·托管兹',role:'集群架构师',eng:4,res:2,safe:1,cost:5},
  {name:'李非非',role:'推理研究员',eng:1,res:4,safe:2,cost:5},
  {name:'简·莱核',role:'可靠性工程师',eng:3,res:1,safe:3,cost:4},
  {name:'梁文算',role:'并行系统专家',eng:4,res:3,safe:0,cost:6},
  {name:'艾达·调参斯',role:'编译器工程师',eng:3,res:2,safe:1,cost:4},
  {name:'辛格·有解',role:'优化理论研究员',eng:2,res:4,safe:1,cost:5},
  {name:'凯文·缓存',role:'推理加速工程师',eng:3,res:3,safe:1,cost:5},
  {name:'诺拉·验真',role:'评测科学家',eng:1,res:3,safe:3,cost:5},
  {name:'图灵·有界',role:'形式验证专家',eng:1,res:2,safe:4,cost:5}
].map((t,i)=>({...t,portrait:i}));
// 驻场团队 id = -1；人才牌堆抽空后补外聘人才，id ≥ 100。
const RESIDENT={name:'驻场团队',role:'通才',eng:1,res:1,safe:1,cost:0,portrait:-1};
const GENERIC=[[3,2,1,'外聘工程师'],[1,3,2,'外聘研究员'],[2,1,3,'外聘安全员']];
function talent(id){
  if(id===-1)return RESIDENT;
  if(id<100)return TALENTS[id];
  const [eng,res,safe,role]=GENERIC[(id-100)%3];
  return {name:role+' '+(id-99),role,eng,res,safe,cost:4,portrait:-1};
}

// 每张行动牌：费用、条件、效果、结算时机，界面原样展示。
const CARDS={
  align:  {name:'对齐评测',cost:1,need:'有已部署模型',effect:'已部署模型对齐 +2',when:'立即'},
  redteam:{name:'红队演练',cost:2,need:'有在训项目',effect:'最早完工的在训项目完工时对齐 +3',when:'完工时'},
  market: {name:'产品发布会',cost:2,need:'有已部署模型',effect:'本轮市占重算时 +4',when:'部署后'},
  fund:   {name:'融资路演',cost:0,need:'无',effect:'资金 +4',when:'立即'},
  hunt:   {name:'猎头名单',cost:0,need:'无',effect:'抽 2 张牌',when:'立即'},
  review: {name:'战略复盘',cost:1,need:'无',effect:'抽 1 张牌，并多 1 次行动',when:'立即'},
  crunch: {name:'加班冲刺',cost:1,need:'有剩余工期 ≥2 的项目',effect:'剩余工期最长的项目工期 −1',when:'立即'},
  cloud:  {name:'云端扩容',cost:2,need:'无',effect:'本轮推理容量 +3 算力',when:'结算时'},
  paper:  {name:'安全白皮书',cost:1,need:'已部署模型 能力−对齐 ≤2',effect:'AGI +4',when:'立即'},
  clean:  {name:'数据清洗',cost:1,need:'有 3★ 以下的数据',effect:'星级最低的一份数据 +1★',when:'立即'}
};
const DECK=['align','align','align','redteam','market','market','fund','fund','hunt','hunt','review','crunch','cloud','cloud','paper','clean'];
// 平衡参数。simulate.cjs 可用 JSON 覆盖。doomFrom：前沿模型能力−对齐达到该值起，灭世占 1 个 D20 面（2 人局提前 1）。
const C={goal:100,maxRound:12,ap:3,cash:12,work:12,serve:5,trainFee:2,sell:2,hand:8,publish:4,milestone:5,doomFrom:4,income:3};
const PHASES=['auction','ops','deploy','settle'];
const SUITS='♠♥♦♣';
const EVENTS={doom:'灭世',crisis:'信任危机',spill:'科研外溢',calm:'平稳运行'};

function rnd(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function ri(s,n){return Math.floor(rnd(s)*n)}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=ri(s,i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function note(s,msg){s.log.unshift('R'+s.round+' · '+msg);if(s.log.length>80)s.log.length=80}
const who=(s,i)=>FIRMS[s.ps[i].f].en;

// 算力牌是一副 1–6 × 四花色的扑克，抽空重洗；v 给定时直接造一张。
function computeCard(s,v){
  if(v)return {id:s.uid++,v,suit:SUITS[0]};
  if(!s.computeDeck.length){for(let v=1;v<=6;v++)for(const su of SUITS)s.computeDeck.push([v,su]);shuffle(s,s.computeDeck)}
  const [cv,su]=s.computeDeck.pop();return {id:s.uid++,v:cv,suit:su};
}
function draw(s,p,n){
  for(let i=0;i<n&&p.hand.length<C.hand;i++){
    if(!p.deck.length)p.deck=shuffle(s,p.discard.splice(0));
    if(!p.deck.length)break;
    p.hand.push(p.deck.pop());
  }
}

function create(firms=[1,0,2,3],seed=1,opts={}){
  if(firms.length<2||firms.length>4||new Set(firms).size!==firms.length||firms.some(f=>!FIRMS[f]))throw Error('请选择 2–4 家不同公司');
  const humans=opts.humans||[0];
  const s={seed,rng:(seed>>>0)||1,uid:1,round:0,phase:'auction',turn:0,ps:[],talentDeck:[],computeDeck:[],
    lots:[],lotIdx:-1,auction:null,reveals:[],launches:[],offers:[],offerSeq:0,milestones:[],log:[],plays:[],end:null,report:null,generic:100};
  s.talentDeck=shuffle(s,TALENTS.map((_,i)=>i));
  s.ps=firms.map((f,i)=>{
    const p={f,bot:!humans.includes(i),cash:C.cash,agi:0,share:0,talents:[-1],compute:[computeCard(s,2)],data:[],
      hand:[],deck:shuffle(s,DECK.slice()),discard:[],jobs:[],model:null,shelf:[],contract:null,promo:0,cloud:0,ap:0,ver:0};
    if(perk(p,'cash'))p.cash+=2;
    if(perk(p,'compute'))p.compute.push(computeCard(s,2));
    if(perk(p,'model')){p.model={id:s.uid++,name:'Gem 1',cap:1,safe:1};p.ver=1;p.cash+=2}
    if(perk(p,'data'))p.data.push({id:s.uid++,q:3});
    draw(s,p,3);
    return p;
  });
  startRound(s);
  return s;
}

// ---------- 查询 ----------
const freeTalents=p=>p.talents.filter(t=>!p.jobs.some(j=>j.team.includes(t)));
const freeCompute=p=>p.compute.filter(c=>!p.jobs.some(j=>j.compute.includes(c.id)));
// 推理容量 = 未投入训练的算力 + 本轮云端扩容。
const capacity=p=>freeCompute(p).reduce((n,c)=>n+c.v,0)+p.cloud;
const doomFaces=(s,gap)=>Math.max(0,Math.min(8,gap-C.doomFrom+(s.ps.length===2?2:1)));
// 前沿模型：能力最高的已部署模型，并列取对齐更低者。它决定全桌的 D20 事件。
function frontier(s){
  let best=-1;
  s.ps.forEach((p,i)=>{if(!p.model)return;const b=best<0?null:s.ps[best].model;
    if(!b||p.model.cap>b.cap||p.model.cap===b.cap&&p.model.safe<b.safe)best=i});
  if(best<0)return {seat:-1,gap:0,faces:0};
  const m=s.ps[best].model,gap=Math.max(0,m.cap-m.safe);
  return {seat:best,gap,faces:doomFaces(s,gap)};
}
function ranks(s){ // 1 = 领先；按 AGI，平局看市占
  return s.ps.map(p=>1+s.ps.filter(q=>q.agi>p.agi||q.agi===p.agi&&q.share>p.share).length);
}
function minBid(s){const a=s.auction;return a.high<0?s.lots[s.lotIdx].cost:a.bid+1}

// 训练预测：团队（1–4 人）+ 任意算力 + 一份数据。why 是不能开训的原因。
function plan(s,seat,team,computeIds,dataId){
  const p=s.ps[seat],out={valid:false,why:'',cost:C.trainFee*team.length};
  const tal=team.map(talent);
  const comp=computeIds.map(id=>p.compute.find(c=>c.id===id)).filter(Boolean);
  const data=p.data.find(d=>d.id===dataId);
  const E=tal.reduce((n,t)=>n+t.eng,0)+(perk(p,'eng')?1:0);
  const R=tal.reduce((n,t)=>n+t.res,0);
  const S=tal.reduce((n,t)=>n+t.safe,0);
  const Cm=comp.reduce((n,c)=>n+c.v,0);
  const q=data?data.q:0;
  const pair=(a,b)=>tal.some((x,i)=>x[a]>=3&&tal.some((y,j)=>j!==i&&y[b]>=3));
  const combos=[];
  if(pair('eng','res'))combos.push('ER');
  if(pair('res','safe'))combos.push('RS');
  if(pair('eng','safe'))combos.push('ES');
  const work=perk(p,'work')?9:C.work;
  const rounds=Math.max(1,Math.ceil(work/Math.max(1,Cm+E))-(combos.includes('ES')?1:0));
  const bonus=(combos.includes('ER')?1:0)+(perk(p,'gain')?1:0);
  const gain=roll=>Math.max(1,Math.floor((roll+R+2*q+Math.floor(Cm/2))/3))+bonus;
  const align=Math.floor((S+q)/2)+(combos.includes('RS')?2:0)+(perk(p,'align')?1:0);
  Object.assign(out,{E,R,S,C:Cm,q,work,rounds,gains:[1,2,3,4,5,6].map(gain),align,combos});
  if(!team.length||team.length>4||new Set(team).size!==team.length||team.some(t=>!freeTalents(p).includes(t)))out.why='team';
  else if(!data)out.why='data';
  else if(p.cash<out.cost)out.why='cash';
  else if(comp.length!==computeIds.length||comp.some(c=>!freeCompute(p).includes(c)))out.why='compute';
  else out.valid=true;
  return out;
}
function canPlay(s,seat,card){
  const p=s.ps[seat];
  if(!CARDS[card]||!p.hand.includes(card)||p.cash<CARDS[card].cost)return false;
  switch(card){
    case 'align':case 'market':return !!p.model;
    case 'redteam':return p.jobs.length>0;
    case 'crunch':return p.jobs.some(j=>j.left>=2);
    case 'paper':return !!p.model&&p.model.cap-p.model.safe<=2;
    case 'clean':return p.data.some(d=>d.q<3);
  }
  return true;
}

// ---------- 轮次推进 ----------
// 合同交替出两类：性能型（能力门槛高）和可信型（对齐门槛高），门槛随轮次上涨。
function newOffer(s){
  const n=s.offerSeq++,r=s.round,perf=n%2===0;
  const names=perf?['算力公社 · 推理采购','回声电台 · 语音检索','无人书局 · 知识索引','离线银行 · 文档识别']:['北岸医院 · 可信部署','港务局 · 安全验收','公共档案馆 · 隐私审查','云上学堂 · 可靠评测'];
  return perf?{id:'k'+n,name:names[(n>>1)%4],cap:3+2*r,safe:Math.max(1,r),term:2,pay:6,agi:8}
             :{id:'k'+n,name:names[(n>>1)%4],cap:2+r,safe:2+r,term:2,pay:8,agi:6};
}
function startRound(s){
  s.round++;s.phase='auction';s.plays=[];s.report=null;
  const n=s.ps.length;
  // AGI 落后者先手，平局按轮次轮换。
  s.order=s.ps.map((_,i)=>i).sort((a,b)=>s.ps[a].agi-s.ps[b].agi||(a-s.round+99*n)%n-(b-s.round+99*n)%n);
  for(const p of s.ps){p.agi0=p.agi;p.data.push({id:s.uid++,q:1});draw(s,p,2);p.promo=0;p.cloud=0;p.ap=0}
  s.offers=[newOffer(s),newOffer(s)];
  const lots=[];
  for(let i=0;i<2;i++){
    if(!s.talentDeck.length)s.talentDeck.push(s.generic++);
    const id=s.talentDeck.shift();lots.push({kind:'talent',id,cost:talent(id).cost});
  }
  for(let i=0;i<(n>=3?3:2);i++){const c=computeCard(s);lots.push({kind:'compute',card:c,cost:c.v})}
  for(let i=0;i<2;i++){const x=rnd(s),q=x<.4?1:x<.8?2:3;lots.push({kind:'data',q,cost:2*q-1})}
  const order={talent:0,compute:1,data:2};
  lots.sort((a,b)=>order[a.kind]-order[b.kind]||a.cost-b.cost);
  s.lots=lots;s.lotIdx=-1;
  note(s,'第 '+s.round+' 轮开始');
  nextLot(s);
}
function nextSeat(s,from,ok){const n=s.ps.length;for(let k=1;k<=n;k++){const i=((from+k)%n+n)%n;if(ok(i))return i}return -1}
// 逐件拍卖：起拍价 = 牌面价，每次至少加 1；付不起的自动退出，只剩最高价者即成交。
function nextLot(s){
  const n=s.ps.length;
  while(true){
    s.lotIdx++;
    if(s.lotIdx>=s.lots.length){s.auction=null;startOps(s);return}
    const lot=s.lots[s.lotIdx],first=s.order[s.lotIdx%n];
    const active=s.ps.map((_,i)=>i).filter(i=>s.ps[i].cash>=lot.cost);
    s.auction={high:-1,bid:0,active,out:s.ps.map((_,i)=>i).filter(i=>!active.includes(i))};
    if(!active.length){unsold(s,lot);continue}
    s.turn=nextSeat(s,first-1,i=>active.includes(i));
    return;
  }
}
function unsold(s,lot){lot.result={seat:-1};if(lot.kind==='talent')s.talentDeck.push(lot.id);note(s,lotName(lot)+' 流拍')}
function lotName(lot){return lot.kind==='talent'?talent(lot.id).name:lot.kind==='compute'?'算力 '+lot.card.v:'数据 '+lot.q+'★'}
function advanceAuction(s){
  const a=s.auction,lot=s.lots[s.lotIdx],need=minBid(s);
  for(const i of a.active.slice())if(i!==a.high&&s.ps[i].cash<need){a.active=a.active.filter(x=>x!==i);a.out.push(i)}
  const rivals=a.active.filter(i=>i!==a.high);
  if(a.high>=0&&!rivals.length){
    const p=s.ps[a.high],price=lot.kind==='compute'&&perk(p,'chips')?Math.max(0,a.bid-1):a.bid;
    p.cash-=price;lot.result={seat:a.high,price};
    if(lot.kind==='talent')p.talents.push(lot.id);
    else if(lot.kind==='compute')p.compute.push(lot.card);
    else p.data.push({id:s.uid++,q:lot.q});
    note(s,who(s,a.high)+' 以 '+price+' 拍得 '+lotName(lot));
    nextLot(s);return;
  }
  if(a.high<0&&!a.active.length){unsold(s,lot);nextLot(s);return}
  s.turn=nextSeat(s,s.turn,i=>rivals.includes(i));
}
function startOps(s){
  s.phase='ops';s.plays=[];
  for(const p of s.ps)p.ap=C.ap+(perk(p,'ap')?1:0);
  s.turn=s.order[0];
}
function endAction(s,seat){
  const n=s.ps.length,start=s.order.indexOf(seat);
  for(let k=1;k<=n;k++){const i=s.order[(start+k)%n];if(s.ps[i].ap>0){s.turn=i;return}}
  startDeploy(s);
}
// 部署阶段开头，到期项目逐个掷 D6 完工，新模型进入各自的候选架，再按顺序决定发布或雪藏。
function startDeploy(s){
  s.phase='deploy';s.reveals=[];s.launches=[];
  for(const seat of s.order){
    const p=s.ps[seat];
    for(const j of p.jobs.slice()){
      j.left--;
      if(j.left>0)continue;
      const roll=1+ri(s,6),gain=j.plan.gains[roll-1],align=j.plan.align+j.red;
      const base=[p.model,...p.shelf].filter(Boolean).reduce((b,m)=>!b||m.cap>b.cap?m:b,null);
      const m={id:s.uid++,name:FIRMS[p.f].prefix+' '+(p.ver+1+p.shelf.length),cap:(base?base.cap:0)+gain,safe:(base?base.safe:0)+align};
      p.shelf.push(m);p.jobs.splice(p.jobs.indexOf(j),1);
      s.reveals.push({seat,roll,gain,align,cap:m.cap,safe:m.safe});
      note(s,who(s,seat)+' 完工：D6='+roll+'，能力 +'+gain+' → '+m.cap+'，对齐 '+m.safe);
    }
  }
  s.deployQueue=s.order.filter(i=>s.ps[i].shelf.length);
  nextDeploy(s);
}
function nextDeploy(s){
  if(s.deployQueue.length){s.turn=s.deployQueue.shift();return}
  // 市占重算：能力排名 +5/3/2/1，对齐排名 +3/2/1/0，营销直接加点；合计超过 100 时按比例缩减。
  s.shareBefore=s.ps.map(p=>p.share);
  const live=s.ps.filter(p=>p.model);
  const reward=(p,key,vals)=>vals[live.filter(q=>q.model[key]>p.model[key]).length]||0;
  const raw=s.ps.map(p=>p.model?p.share+reward(p,'cap',[5,3,2,1])+reward(p,'safe',[3,2,1,0])+p.promo:p.share);
  const sum=raw.reduce((a,b)=>a+b,0);
  if(sum>100){
    const exact=raw.map(v=>v*100/sum),whole=exact.map(Math.floor);
    let left=100-whole.reduce((a,b)=>a+b,0);
    const idx=exact.map((_,i)=>i).sort((a,b)=>(exact[b]-whole[b])-(exact[a]-whole[a])||a-b);
    for(const i of idx){if(left<=0)break;whole[i]++;left--}
    s.ps.forEach((p,i)=>p.share=whole[i]);
  }else s.ps.forEach((p,i)=>p.share=raw[i]);
  s.shareMid=s.ps.map(p=>p.share);
  settle(s);
}
function publish(s,seat,m){
  const p=s.ps[seat],prev=p.model?p.model.cap:0;
  p.model={id:m.id,name:m.name,cap:m.cap,safe:m.safe};p.ver++;
  p.shelf.splice(p.shelf.indexOf(m),1);
  p.agi+=Math.max(0,m.cap-prev)*C.publish;
  for(let t=5;t<=m.cap;t+=5)if(!s.milestones.includes(t)){s.milestones.push(t);p.agi+=C.milestone;note(s,who(s,seat)+' 首达能力 '+t+'，AGI +'+C.milestone)}
  note(s,who(s,seat)+' 发布「'+m.name+'」能力 '+m.cap+' / 对齐 '+m.safe);
}
// 结算：推理容量服务市占 → 收入与 AGI；没服务到的市占流失一半；兑现合同；最后掷前沿 D20。
function settle(s){
  const before=ranks(s);
  const rows=s.ps.map((p,i)=>{
    const cap=capacity(p),served=Math.min(p.share,cap*C.serve);
    const income=C.income+Math.floor(served/5),lost=Math.ceil((p.share-served)/2);
    p.cash+=income;p.share-=lost;p.agi+=Math.floor(served/(perk(p,'users')?4:10));
    if(perk(p,'safe')&&p.model&&p.model.cap-p.model.safe<=2)p.agi+=4;
    let contract=null;
    if(p.contract){
      const k=p.contract;
      if(p.model&&p.model.cap>=k.cap&&p.model.safe>=k.safe){p.cash+=k.pay;p.agi+=k.agi;contract={ok:true,pay:k.pay,agi:k.agi};p.contract=null;note(s,who(s,i)+' 兑现合同 '+k.name)}
      else if(k.due<=s.round){contract={ok:false};p.contract=null;note(s,who(s,i)+' 合同到期作废')}
    }
    return {seat:i,capacity:cap,served,share:p.share,lost,income,contract};
  });
  const fr=frontier(s),d20=1+ri(s,20);
  let event='calm';
  if(d20<=fr.faces)event='doom';
  else if(fr.seat>=0&&d20<=fr.faces+3){event='crisis';const p=s.ps[fr.seat];p.cash=Math.max(0,p.cash-3);p.share=Math.max(0,p.share-5)}
  else if(d20>=19){event='spill';for(const p of s.ps)p.cash+=2}
  note(s,'前沿事件 D20='+d20+' · '+EVENTS[event]);
  rows.forEach(r=>r.agi=s.ps[r.seat].agi-s.ps[r.seat].agi0);
  const after=ranks(s);
  s.report={round:s.round,rows,d20,event,frontier:fr,rankBefore:before,rankAfter:after};
  s.phase='settle';s.turn=-1;
  if(event==='doom'){s.end={type:'doom',round:s.round};return}
  const top=Math.max(...s.ps.map(p=>p.agi));
  if(top>=C.goal||s.round>=C.maxRound)s.end={type:top>=C.goal?'win':'time',winner:after.indexOf(1),round:s.round};
}

// ---------- 行动 ----------
function apply(s,a){
  if(s.phase==='settle'){
    if(a.t!=='next')throw Error('结算阶段只能继续');
    if(s.end)s.phase='end';else startRound(s);
    return s;
  }
  const seat=s.turn,p=s.ps[seat];
  if(s.phase==='auction'){
    const au=s.auction;
    if(a.t==='bid'){
      const amt=a.amt==null?minBid(s):a.amt;
      if(amt<minBid(s)||amt>p.cash)throw Error('出价无效');
      au.high=seat;au.bid=amt;
    }else if(a.t==='pass'){au.active=au.active.filter(i=>i!==seat);au.out.push(seat)}
    else throw Error('拍卖阶段只能出价或放弃');
    advanceAuction(s);return s;
  }
  if(s.phase==='ops'){
    let title,detail='',extra=0;
    if(a.t==='train'){
      const x=plan(s,seat,a.team||[],a.compute||[],a.data);
      if(!x.valid)throw Error('训练配置无效：'+x.why);
      p.cash-=x.cost;p.data=p.data.filter(d=>d.id!==a.data);
      p.jobs.push({team:a.team.slice(),compute:a.compute.slice(),plan:x,left:x.rounds,red:0});
      title='开训';detail=a.team.length+' 人 · 算力 '+x.C+' · '+x.q+'★ · '+x.rounds+' 轮';
    }else if(a.t==='card'){
      if(!canPlay(s,seat,a.card))throw Error('不能打出 '+a.card);
      p.cash-=CARDS[a.card].cost;p.hand.splice(p.hand.indexOf(a.card),1);p.discard.push(a.card);
      title=CARDS[a.card].name;
      switch(a.card){
        case 'align':p.model.safe+=2;break;
        case 'redteam':p.jobs.reduce((b,j)=>j.left<b.left?j:b).red+=3;break;
        case 'market':p.promo+=4;break;
        case 'fund':p.cash+=4;break;
        case 'hunt':draw(s,p,2);break;
        case 'review':draw(s,p,1);extra=1;break;
        case 'crunch':p.jobs.reduce((b,j)=>j.left>b.left?j:b).left--;break;
        case 'cloud':p.cloud+=3;break;
        case 'paper':p.agi+=4;break;
        case 'clean':p.data.reduce((b,d)=>d.q<b.q?d:b).q++;break;
      }
    }else if(a.t==='sell'){
      const k=p.hand.indexOf(a.card);if(k<0)throw Error('手里没有这张牌');
      p.hand.splice(k,1);p.discard.push(a.card);p.cash+=C.sell;title='变卖';detail=CARDS[a.card].name;
    }else if(a.t==='contract'){
      const k=s.offers[a.i];if(!k||p.contract)throw Error('不能签约');
      p.contract={...k,due:s.round+k.term-1};s.offers[a.i]=null;title='签约';detail=k.name;
    }else if(a.t==='end'){title='收手'}
    else throw Error('操作阶段无此行动');
    s.plays.push({seat,t:a.t,card:a.card,title,detail});
    note(s,who(s,seat)+' · '+title+(detail?' · '+detail:''));
    p.ap=a.t==='end'?0:Math.max(0,p.ap-1+extra);
    endAction(s,seat);return s;
  }
  if(s.phase==='deploy'){
    if(a.t!=='deploy')throw Error('部署阶段只能发布或雪藏');
    for(const [id,name] of Object.entries(a.names||{})){
      const m=p.shelf.find(m=>m.id===+id),clean=String(name||'').trim().slice(0,18);if(m&&clean)m.name=clean;
    }
    if(a.pick!=null){const m=p.shelf.find(m=>m.id===a.pick);if(!m)throw Error('没有这个模型');publish(s,seat,m);s.launches.push({seat,name:m.name,cap:m.cap,safe:m.safe})}
    else s.launches.push({seat,name:null});
    // 候选架最多留 3 个能力最高的模型。
    p.shelf.sort((x,y)=>y.cap-x.cap);p.shelf.length=Math.min(p.shelf.length,3);
    nextDeploy(s);return s;
  }
  throw Error('对局已结束');
}

// ---------- 电脑对手 ----------

function lotValue(p,lot){
  let v=lot.cost;
  if(lot.kind==='talent'){const t=talent(lot.id);v+=(p.talents.length<3?2:0)+(Math.max(t.eng,t.res,t.safe)>=4?1:0)}
  else if(lot.kind==='compute'){const tot=p.compute.reduce((n,c)=>n+c.v,0);v+=tot<6+p.share/5?2:0}
  else v+=p.data.filter(d=>d.q>1).length<1?2:0;
  return Math.min(v,p.cash-3);
}
function bot(s){
  if(s.phase==='settle')return {t:'next'};
  const seat=s.turn,p=s.ps[seat];
  if(s.phase==='auction'){
    const need=minBid(s);
    return need<=lotValue(p,s.lots[s.lotIdx])?{t:'bid',amt:need}:{t:'pass'};
  }
  if(s.phase==='deploy'){
    const best=p.shelf.reduce((b,m)=>!b||m.cap>b.cap?m:b,null),cur=p.model;
    if(!cur||best.cap>cur.cap)return {t:'deploy',pick:best.id};
    const safer=p.shelf.find(m=>m.cap>=cur.cap&&m.safe>cur.safe);
    return {t:'deploy',pick:safer?safer.id:null};
  }
  const can=c=>canPlay(s,seat,c);
  const gap=p.model?p.model.cap-p.model.safe:0;
  if(can('align')&&gap>=3)return {t:'card',card:'align'};
  if(can('paper'))return {t:'card',card:'paper'};
  const ft=freeTalents(p);
  if(ft.length&&p.data.length&&p.cash>=C.trainFee&&p.jobs.length<2){
    const sum=t=>{const x=talent(t);return x.eng+x.res+x.safe};
    const team=ft.slice().sort((a,b)=>sum(b)-sum(a)).slice(0,Math.min(4,Math.floor(p.cash/C.trainFee)));
    const data=p.data.reduce((b,d)=>d.q>b.q?d:b);
    // 留够服务当前市占的推理算力，其余投入训练。
    const fc=freeCompute(p).sort((a,b)=>a.v-b.v),need=Math.ceil(p.share/C.serve);
    let kept=0;const train=[];
    for(const c of fc){if(kept<need&&kept+c.v<=need+2)kept+=c.v;else train.push(c.id)}
    if(!train.length&&fc.length&&!p.model)train.push(fc[fc.length-1].id);
    return {t:'train',team,compute:train,data:data.id};
  }
  if(!p.contract&&p.model){
    const i=s.offers.findIndex(k=>k&&k.cap<=p.model.cap+(p.jobs.length?3:0)&&k.safe<=p.model.safe+1);
    if(i>=0)return {t:'contract',i};
  }
  const want={fund:p.cash<7,cloud:p.share>capacity(p)*C.serve,align:gap>=2};
  for(const c of ['fund','crunch','redteam','market','cloud','hunt','review','clean','align'])if(can(c)&&want[c]!==false)return {t:'card',card:c};
  if(p.cash<4&&p.hand.length)return {t:'sell',card:p.hand[0]};
  return {t:'end'};
}

const Rules={create,apply,bot,plan,canPlay,minBid,frontier,ranks,freeTalents,freeCompute,capacity,doomFaces,talent,lotName,
  FIRMS,TALENTS,CARDS,C,PHASES,EVENTS};
if(typeof module!=='undefined'&&module.exports)module.exports=Rules;else this.Rules=Rules;
}).call(typeof window!=='undefined'?window:globalThis);

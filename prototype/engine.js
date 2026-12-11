// 前沿竞局规则引擎。无 DOM，状态全为可序列化数据（含随机数种子）：
// 同一种子 + 同一行动序列 = 同一局。网页内联加载（window.Rules），node 用 require。
// 引擎只输出 id 和参数，所有文字在 i18n.js 里按 id 查中文 / 英文。
(function(){
'use strict';

// id 对应 i18n 的 firm.<id>.*（中英名字、特长、模型默认名前缀）；k 是规则里引用公司特长的键。
const FIRMS=[
  {id:'inhumane',k:'align',  nat:'us'},
  {id:'closeai', k:'cash',   nat:'us'},
  {id:'grot',    k:'compute',nat:'us'},
  {id:'deeppeek',k:'work',   nat:'cn'},
  {id:'gemineye',k:'model',  nat:'us'},
  {id:'mates',   k:'data',   nat:'us'},
  {id:'mistrial',k:'safe',   nat:'eu'},
  {id:'perplexed',k:'gain',  nat:'us'},
  {id:'hugging', k:'ap',     nat:'eu'},
  {id:'qianya',  k:'users',  nat:'cn'},
  {id:'moonshort',k:'eng',   nat:'cn'},
  {id:'nvidea',  k:'infer',  nat:'us'},
  {id:'minimess',k:'hand',   nat:'cn'},
  {id:'glum',    k:'lab',    nat:'cn'}
];
const perk=(p,k)=>FIRMS[p.f].k===k;
const NATIONS=['us','cn','eu'];
const nat=(p,n)=>FIRMS[p.f].nat===n;

// portrait 0–5 在 talent-comics.jpg，6–11 在 -2，12–17 在 -3，18–23 在 -4（每张 3×2 网格）。名字和职位在 i18n 的 talent.<i>。
const TALENTS=[[5,1,1,6],[1,5,1,7],[1,1,5,5],[4,2,1,5],[1,4,2,5],[3,1,3,4],[4,3,0,6],[3,2,1,4],[2,4,1,5],[3,3,1,5],[1,3,3,5],[1,2,4,5],
  [0,1,5,5],[0,5,1,6],[5,2,0,6],[2,2,2,4],[4,0,3,5],[2,0,4,5],[5,3,0,7],[0,4,4,7],[0,3,4,5],[2,3,1,4],[2,1,3,4],[3,3,0,4]]
  .map(([eng,res,safe,cost],i)=>({eng,res,safe,cost,portrait:i}));
// 工资 = ⌈（工程 + 研究 + 安全）÷ 3⌉ + 1：驻场团队 2，明星 3–4。开训或攻关时支付。
const wage=t=>Math.ceil((t.eng+t.res+t.safe)/3)+1;
// 驻场团队 id = -1；人才牌堆抽空后补外聘人才，id ≥ 100（gen 0/1/2 = 工程 / 研究 / 安全型）。
const GENERIC=[[3,2,1],[1,3,2],[2,1,3]];
function talent(id){
  let t;
  if(id===-1)t={eng:1,res:1,safe:1,cost:0,portrait:-1,res_:1};
  else if(id<100)t=TALENTS[id];
  else{const [eng,res,safe]=GENERIC[(id-100)%3];t={eng,res,safe,cost:4,portrait:-1,gen:(id-100)%3,num:id-99}}
  return {...t,id,wage:wage(t)};
}

// 行动牌：费用 + 规则键。名字、条件、效果、时机在 i18n 的 card.<id>.*。pick 表示打出时要选目标。
const CARDS={
  align:{cost:0},redteam:{cost:2},market:{cost:2},hunt:{cost:0},review:{cost:1},crunch:{cost:1},cloud3:{cost:1},cloud:{cost:2},cloud8:{cost:3},
  paper:{cost:1},clean:{cost:1},lend:{cost:0,pick:'lend'},rent:{cost:0,pick:'theirs'},poison:{cost:1,pick:'rival'},
  rsi:{cost:1}
};
const DECK=['align','align','align','redteam','market','market','hunt','hunt','review','crunch','cloud3','cloud','cloud8','paper','clean','lend','lend','rent','rent','poison','rsi'];
const STAGES=[
  {id:'seed',cash:4,cap:0},
  {id:'a',cash:8,cap:5},
  {id:'b',cash:12,cap:10},
  {id:'c',cash:16,cap:15},
  {id:'ipo',cash:20,cap:20}
];

// 轮初普通事件：全桌生效一轮。nat 表示只对该国公司生效。文字在 i18n 的 ev.<id>.*。
// 云端扩容：牌 → 本轮闲置算力加成。
const CLOUD={cloud3:3,cloud:5,cloud8:8};
const DATA_COST=[0,1,2,4,6,9];
const ROUND_EVENTS=['pricey','glut','embargo','poach','talentwar','datasale','open','hearing','summit','winter','bubble','wages','migrate','power','export','natteam','chips','aiact'];
const EV_NAT={export:'cn',natteam:'cn',chips:'us',aiact:'eu'};
// 前沿 D20 结果；每种 3 条讽刺文案（i18n frontier.<event>.<0-2>）。
const EVENTS=['doom','crisis','spill','calm'];

// 难题库：要求已部署模型能力 ≥ cap 才能攻关；每轮进度 = 研究合计 + ⌊算力 ÷ 2⌋ + ⌊模型能力 ÷ 3⌋，进度达到 work 即攻克。
// 先攻克者独得 agi，题目随即下架，其他公司的攻关团队被放回。
const PROBLEMS=[
  {id:'protein',cap:4, work:10,agi:8},
  {id:'olympiad',cap:5,work:26,agi:9},
  {id:'bugs',   cap:6, work:14,agi:10},
  {id:'weather',cap:8, work:16,agi:12},
  {id:'superconductor',cap:9,work:18,agi:14},
  {id:'fusion', cap:10,work:22,agi:16},
  {id:'cancer', cap:12,work:24,agi:18},
  {id:'aging',  cap:13,work:26,agi:19},
  {id:'pvsnp',  cap:14,work:30,agi:21},
  {id:'riemann',cap:15,work:32,agi:23},
  {id:'printer',cap:17,work:36,agi:26}
];

// 工单牌：期限含签约轮，最低算力按自有牌的点数合计。文字见 client.<id>。
const CONTRACTS=[
  ['gpu',       9,2,2,0,'compute',3,4],
  ['slides',    8,2,2,0,'cash',   5,3],
  ['synthetic',11,3,2,0,'data',   3,3],
  ['printers', 12,3,3,0,'agi',    6,4],
  ['lawyers',  14,3,4,3,'agi',    6,4],
  ['auditor',  16,3,4,5,'cash',   9,5],
  ['agents',   18,3,5,6,'agi',    9,5],
  ['cloud',    21,3,6,8,'compute',5,6],
  ['archive',  22,4,4,8,'data',   5,5],
  ['board',    28,4,7,10,'agi',    12,7]
].map(([client,work,term,minCompute,minCap,k,n,penalty])=>({client,work,term,minCompute,minCap,rew:{k,n},pen:{k:'cash',n:penalty}}));

// 平衡参数。simulate.cjs 可用 JSON 覆盖。
const C={goal:100,maxRound:14,ap:3,cash:16,work:24,serve:5,serveIncome:2,talentPremium:3,computePremium:4,projectFee:1,sell:2,milestone:6,doomFrom:2,income:2,warn:80,slot:4,lots:2,holdContracts:2,maxStar:5,sotaAgi:2,sotaShare:0,serveAgi:10};
// SOTA：按前沿模型的排序，每轮发放 2 AGI。
// 库存上限（在训练 / 攻关里的牌也算）：超出时由玩家挑一张弃掉，新到的那张也可以弃。
const LIMIT={hand:7,talent:6,compute:5,data:4};
const PHASES=['auction','ops','deploy','settle'];
const SUITS='♠♥♦♣';

function rnd(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function ri(s,n){return Math.floor(rnd(s)*n)}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=ri(s,i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
// 关键时刻：k 是 i18n 键，p 是参数（座位号放 seat，界面换成公司名）。
const moment=(s,type,seat,p)=>s.moments.push({round:s.round,type,seat,p:p||{}});
const ev=(s,id)=>!!s.ev&&s.ev===id&&(!EV_NAT[id]||true);
const evFor=(s,p,id)=>ev(s,id)&&(!EV_NAT[id]||nat(p,EV_NAT[id]));
// 每一笔 AGI 变化都记账：来源 src、数值 n、附带参数 a（难题 id、合同客户等）。结算榜和回看按条显示。
function addAgi(s,p,src,n,a){if(!n)return;p.agi=Math.max(0,p.agi+n);p.agiLog.push({src,n,a:a||null})}

// 算力牌是一副 1–6 × 四花色的扑克，抽空重洗；v 给定时直接造一张。
function computeCard(s,v){
  if(v)return {id:s.uid++,v,suit:SUITS[0]};
  if(!s.computeDeck.length){for(let v=1;v<=6;v++)for(const su of SUITS)s.computeDeck.push([v,su]);shuffle(s,s.computeDeck)}
  const [cv,su]=s.computeDeck.pop();return {id:s.uid++,v:cv,suit:su};
}
// 资金变动一律走这里，按类别记进本轮流水 p.flow（正 = 进账，负 = 支出），回看和对账用。
function money(p,n,cat){if(!n)return;p.cash+=n;p.flow[cat]=(p.flow[cat]||0)+n}
// 库存：数据算上锁在训练里的份数；租来的算力不算（下一轮就还）；创始人不算也不能弃。
const held={
  hand:p=>p.hand.length,
  talent:p=>p.talents.length,
  compute:p=>p.compute.filter(c=>c.from==null).length,
  data:p=>p.data.length+p.jobs.reduce((n,j)=>n+(j.data||[]).length,0)
};
const over=(p,k)=>Math.max(0,held[k](p)-LIMIT[k]);
// 可弃的牌：不在项目里的。返回 id（手牌用下标）。
function discardable(p,k){
  const busy=busyIds(p,k==='talent'?'team':'compute');
  if(k==='hand')return p.hand.map((_,i)=>i);
  if(k==='talent')return p.talents.filter(t=>!busy.includes(t));
  if(k==='compute')return p.compute.filter(c=>c.from==null&&!busy.includes(c.id)&&!p.leased.includes(c.id)).map(c=>c.id);
  return p.data.map(d=>d.id);
}
// 每次获得之后调用：超出上限的公司排进 s.pend，等它弃牌；弃完才继续。
function checkCaps(s){
  s.pend=s.pend||[];
  for(const seat of (s.order||s.ps.map((_,i)=>i)))for(const k of Object.keys(LIMIT))
    if(over(s.ps[seat],k)&&!s.pend.some(x=>x.seat===seat&&x.kind===k))s.pend.push({seat,kind:k});
  if(s.pend.length){if(s.pendTurn==null)s.pendTurn=s.turn;s.turn=s.pend[0].seat}
}
function doDiscard(s,a){
  const x=s.pend[0],p=s.ps[x.seat],ids=a.ids||[],need=over(p,x.kind);
  if(a.t!=='discard'||a.kind!==x.kind||ids.length!==need||new Set(ids).size!==ids.length||!ids.every(i=>discardable(p,x.kind).includes(i)))throw Error('discard '+need+' '+x.kind);
  if(x.kind==='hand'){for(const i of ids.slice().sort((a,b)=>b-a))p.discard.push(p.hand.splice(i,1)[0])}
  else if(x.kind==='talent'){p.talents=p.talents.filter(t=>!ids.includes(t));s.talentDeck.push(...ids.filter(t=>t>=0))}
  else if(x.kind==='compute')p.compute=p.compute.filter(c=>!ids.includes(c.id));
  else{p.data=p.data.filter(d=>!ids.includes(d.id));if(p.free&&ids.includes(p.free.id))p.free=null}
  (s.discards=s.discards||[]).push({seat:x.seat,kind:x.kind,n:ids.length});
  s.pend.shift();
  if(s.pend.length)s.turn=s.pend[0].seat;else{s.turn=s.pendTurn;s.pendTurn=null}
}
// 电脑弃最差的：手牌弃最便宜的；人才弃三项合计最低；算力弃点数最低；数据弃星级最低。
function botDiscard(s){
  const x=s.pend[0],p=s.ps[x.seat],n=over(p,x.kind),ids=discardable(p,x.kind);
  const score={hand:i=>CARDS[p.hand[i]].cost,talent:t=>{const y=talent(t);return y.eng+y.res+y.safe},
    compute:id=>p.compute.find(c=>c.id===id).v,data:id=>p.data.find(d=>d.id===id).q}[x.kind];
  return {t:'discard',kind:x.kind,ids:ids.slice().sort((a,b)=>score(a)-score(b)).slice(0,n)};
}
function draw(s,p,n){
  for(let i=0;i<n;i++){
    if(!p.deck.length)p.deck=shuffle(s,p.discard.splice(0));
    if(!p.deck.length)break;
    p.hand.push(p.deck.pop());
  }
}

const MAX_PLAYERS=6;
function create(firms=[1,0,2,3],seed=1,opts={}){
  if(firms.length<2||firms.length>MAX_PLAYERS||new Set(firms).size!==firms.length||firms.some(f=>!FIRMS[f]))throw Error('pick 2-6 distinct firms');
  const humans=opts.humans||[0];
  const s={seed,rng:(seed>>>0)||1,uid:1,round:0,phase:'auction',turn:0,ps:[],talentDeck:[],computeDeck:[],eventDeck:[],ev:null,
    lots:[],lotIdx:-1,auction:null,mini:null,won:[],reveals:[],launches:[],offers:[],offerSeq:0,milestones:[],plays:[],end:null,report:null,generic:100,
    hist:[],moments:[],warned:[],best:{jump:null,lot:null},problems:PROBLEMS.map(x=>x.id),solved:{}};
  s.talentDeck=shuffle(s,TALENTS.map((_,i)=>i));
  s.ps=firms.map((f,i)=>{
    const p={f,bot:!humans.includes(i),cash:C.cash,agi:0,share:0,talents:[-1],compute:[computeCard(s,2)],data:[],agiLog:[],
      hand:[],deck:shuffle(s,DECK.slice()),discard:[],flow:{},jobs:[],model:null,shelf:[],contracts:[],promo:0,cloud:0,ap:0,ver:0,stage:0,raisedRound:0};
    if(perk(p,'cash'))p.cash+=3;
    if(perk(p,'compute'))p.compute.push(computeCard(s,2));
    if(perk(p,'infer'))p.compute.push(computeCard(s,2));
    if(perk(p,'model')){p.model={id:s.uid++,name:null,f:p.f,v:1,cap:1,safe:1};p.ver=1;p.cash+=2}
    p.data.push({id:s.uid++,q:perk(p,'data')?4:2});
    draw(s,p,3);
    return p;
  });
  startRound(s);checkCaps(s);
  return s;
}

// ---------- 查询 ----------
const busyIds=(p,key)=>p.jobs.flatMap(j=>j[key]).concat(p.contracts.flatMap(c=>c[key]));
const freeTalents=p=>{const b=busyIds(p,'team');return p.talents.filter(t=>!b.includes(t))};
const freeCompute=p=>{const b=busyIds(p,'compute');return p.compute.filter(c=>!b.includes(c.id)&&!(p.leased||[]).includes(c.id))};
const computeTotal=p=>p.compute.reduce((n,c)=>n+c.v,0);
const stars=p=>p.data.reduce((n,d)=>n+d.q,0);
// 推理容量：只算本轮没参与过训练或攻关的算力牌（本轮完工项目的牌记在 spent，下一轮才回来）+ 当轮临时加成。容量 × 5 是市占上限。
const capacity=p=>Math.max(0,freeCompute(p).filter(c=>!(p.spent||[]).includes(c.id)).reduce((n,c)=>n+c.v,0)+p.cloud);
const serveCap=p=>capacity(p)*C.serve;
function doomFaces(s,gap){
  const from=C.doomFrom+[1,1,2,1,3][s.ps.length-2]+(ev(s,'hearing')?1:0)-(ev(s,'summit')?1:0);
  return Math.max(0,Math.min(8,gap-from+1));
}
// 前沿模型：能力最高的已部署模型，并列取对齐更低者。它决定全桌的 D20 事件。
// 前沿模型：能力最高；平局取对齐更低（更危险）的；再平按行动顺序靠前的。
function frontier(s){
  let best=-1;
  (s.order||s.ps.map((_,i)=>i)).forEach(i=>{const p=s.ps[i];if(!p.model)return;const b=best<0?null:s.ps[best].model;
    if(!b||p.model.cap>b.cap||p.model.cap===b.cap&&p.model.safe<b.safe)best=i});
  if(best<0)return {seat:-1,gap:0,faces:0};
  const m=s.ps[best].model,gap=Math.max(0,m.cap-m.safe);
  return {seat:best,gap,faces:doomFaces(s,gap)};
}
function ranks(s){ // 1 = 领先；按 AGI，平局看市占
  return s.ps.map(p=>1+s.ps.filter(q=>q.agi>p.agi||q.agi===p.agi&&q.share>p.share).length);
}
// 行动顺序（含拍卖开口）：AGI 低者先；同分依次比较 已部署模型能力+对齐、算力总量、数据星数，都低者先；仍同分按轮次轮换。
function turnOrder(s){
  const n=s.ps.length;
  const key=p=>[p.agi,p.model?p.model.cap+p.model.safe:0,computeTotal(p),stars(p)];
  return s.ps.map((_,i)=>i).sort((a,b)=>{const x=key(s.ps[a]),y=key(s.ps[b]);
    for(let k=0;k<4;k++)if(x[k]!==y[k])return x[k]-y[k];
    return (a-s.round+99*n)%n-(b-s.round+99*n)%n});
}
function minBid(s){const a=s.auction;return a.high<0?a.cost:a.bid+1}
// 多份数据叠加：有效星级 = ⌊√（各份星级² 之和）⌋。一份 3★ 抵九份 1★。
const dataQ=qs=>Math.floor(Math.sqrt(qs.reduce((t,q)=>t+q*q,0)));
// 团队开工费（训练和攻关同价）= max（1，工资合计 + 开工附加费 − ⌊工程合计 ÷ 2⌋），合规公司遇「欧盟 AI 法案」+1。
function teamFee(s,p,tal){
  const wages=tal.reduce((n,t)=>n+t.wage+(ev(s,'wages')?1:0),0),discount=Math.floor(tal.reduce((n,t)=>n+t.eng,0)/2);
  const surcharge=tal.length?C.projectFee+(evFor(s,p,'aiact')?1:0):0;
  return {wages,discount,surcharge,cost:tal.length?Math.max(1,wages+C.projectFee-discount)+(evFor(s,p,'aiact')?1:0):0};
}
const teamOk=(p,team)=>team.length>=1&&team.length<=4&&new Set(team).size===team.length&&team.every(t=>freeTalents(p).includes(t));
const computeOk=(p,ids)=>ids.length<=C.slot&&new Set(ids).size===ids.length&&ids.every(id=>freeCompute(p).some(c=>c.id===id));

// 训练预测：团队（1–4 人）+ 训练算力（≤4 张）+ 数据（1–4 份）。why 是第一个不能开训的原因。
function plan(s,seat,team,computeIds,dataIds){
  const p=s.ps[seat],tal=team.map(talent);
  const comp=computeIds.map(id=>p.compute.find(c=>c.id===id)).filter(Boolean);
  const datas=(dataIds||[]).map(id=>p.data.find(d=>d.id===id)).filter(Boolean);
  const E=tal.reduce((n,t)=>n+t.eng,0)+(perk(p,'eng')?1:0);
  const R=tal.reduce((n,t)=>n+t.res,0);
  const S=tal.reduce((n,t)=>n+t.safe,0);
  const Cm=comp.reduce((n,c)=>n+c.v,0);
  const q=dataQ(datas.map(d=>d.q));
  const pair=(a,b)=>tal.some((x,i)=>x[a]>=3&&tal.some((y,j)=>j!==i&&y[b]>=3));
  const combos=[];
  if(pair('eng','res'))combos.push('ER');
  if(pair('res','safe'))combos.push('RS');
  if(pair('eng','safe'))combos.push('ES');
  const {wages,discount,surcharge,cost}=teamFee(s,p,tal);
  const work=C.work-(perk(p,'work')?5:0);
  const rounds=Math.max(2,Math.ceil(work/Math.max(1,Cm+E+3))-(combos.includes('ES')?1:0));
  const bonus=(combos.includes('ER')?1:0)+(perk(p,'gain')?1:0);
  // 能力增幅：数据定上限。潜力 = ⌊(D6 + 研究 + ⌊算力 ÷ 2⌋) ÷ 2⌋，上限 = 有效星级 × 2，取两者小者（至少 1）再加组合 / 特长加成。
  // limit 是按 D6 = 4 时卡住增幅的那一项：数据 / 研究 / 算力。
  const pot=roll=>Math.floor((roll+R+Math.floor(Cm/2))/2),ceil=2*q;
  const gain=roll=>Math.max(1,Math.min(pot(roll),ceil))+bonus;
  const limit=ceil<pot(4)?'data':R<=Math.floor(Cm/2)?'res':'compute';
  const align=Math.floor((S+q)/2)+(combos.includes('RS')?2:0)+(perk(p,'align')?1:0)+(nat(p,'eu')?1:0)+(evFor(s,p,'aiact')?2:0);
  // 开训后剩下的推理容量能服务多少市占。
  const after=Math.max(0,capacity(p)-comp.filter(c=>freeCompute(p).includes(c)&&!p.spent.includes(c.id)).reduce((n,c)=>n+c.v,0));
  const out={valid:false,why:'',E,R,S,C:Cm,q,qs:datas.map(d=>d.q),work,rounds,gains:[1,2,3,4,5,6].map(gain),ceil,limit,align,combos,wages,discount,surcharge,cost,
    capAfter:after,serveAfter:after*C.serve,short:p.share>after*C.serve,
    // 训后损耗：1★ 丢弃（记 0），2★、3★ 各降 1 星后归还。
    dataAfter:datas.map(d=>d.q-1)};
  if(p.jobs.some(j=>j.kind==='train'))out.why='trainBusy';
  else if(!teamOk(p,team))out.why='team';
  else if(!datas.length||datas.length>C.slot||datas.length!==(dataIds||[]).length)out.why='data';
  else if(!computeOk(p,computeIds))out.why='compute';
  else if(p.cash<cost)out.why='cash';
  else out.valid=true;
  return out;
}
// 攻关预测：同样的团队 + 算力，加上已部署模型能力达标。rate 是每轮进度。
function trainBreakdown(s,seat,cfg){
  const job=cfg==null?s.ps[seat].jobs.find(j=>j.kind==='train'):null;
  if(cfg==null&&!job)return null;
  const x=job?job.plan:plan(s,seat,cfg.team||[],cfg.compute||[],cfg.data||[]);
  const safety=Math.floor(x.S/2),data=Math.floor((x.S+x.q)/2)-safety;
  const card=job?job.red:0;
  return {
    capability:{dieMin:1,dieMax:6,research:x.R,compute:Math.floor(x.C/2),dataCap:x.ceil,
      synergy:x.combos.includes('ER')?1:0,perk:perk(s.ps[seat],'gain')?1:0,min:x.gains[0],max:x.gains[5]},
    alignment:{safety,data,other:x.align-safety-data,card,total:x.align+card},
    duration:{compute:x.C,engineering:x.E,baseRate:3,work:x.work,synergy:x.combos.includes('ES')?-1:0,
      minimum:2,card:job?-(job.acceleration||0):0,total:x.rounds-(job?job.acceleration||0:0),remaining:job?job.left:x.rounds}
  };
}
const problemSpecialist=p=>['eng','hand','users','work'].includes(FIRMS[p.f].k);
function attackPlan(s,seat,pid,team,computeIds){
  const p=s.ps[seat],pb=PROBLEMS.find(x=>x.id===pid),tal=team.map(talent);
  const comp=computeIds.map(id=>p.compute.find(c=>c.id===id)).filter(Boolean);
  const R=tal.reduce((n,t)=>n+t.res,0),Cm=comp.reduce((n,c)=>n+c.v,0),mc=p.model?p.model.cap:0;
  const rate=R+Math.floor(Cm/2)+Math.floor(mc/3)+(perk(p,'lab')?3:0)+(problemSpecialist(p)?1:0);
  const {wages,discount,surcharge,cost}=teamFee(s,p,tal);
  const out={valid:false,why:'',pid,R,C:Cm,rate,work:pb?pb.work:0,rounds:rate?Math.ceil((pb?pb.work:0)/rate):99,wages,discount,surcharge,cost,agi:pb?pb.agi:0,need:pb?Math.max(1,pb.cap-1-(perk(p,'lab')?3:0)-(problemSpecialist(p)?4:0)):0};
  if(!pb||!s.problems.includes(pid))out.why='taken';
  else if(mc<out.need)out.why='model';
  else if(p.jobs.some(j=>j.kind==='prob'&&j.pid===pid))out.why='busy';
  else if(!teamOk(p,team))out.why='team';
  else if(!computeOk(p,computeIds))out.why='compute';
  else if(p.cash<cost)out.why='cash';
  else out.valid=true;
  return out;
}
// 不能执行某个行动的原因：[{k, n?}]，k 对应 i18n 的 why.<k>；空数组 = 可以执行。界面置灰按钮与测试共用。
function blockers(s,seat,a){
  const p=s.ps[seat],out=[],short=n=>out.push({k:'cash',n});
  if(s.turn!==seat)out.push({k:'turn'});
  if(s.pend&&s.pend.length)out.push({k:'discard'});
  if(a.t==='bid'){const amt=a.amt==null?minBid(s):a.amt;if(p.cash<amt)short(amt-p.cash);return out}
  if(a.t==='deploy'){if(!p.shelf.length)out.push({k:'noShelf'});return out}
  if(a.t==='sell')return out;
  if(a.t!=='quit'&&s.phase==='ops'&&!s.mini&&p.ap<=0&&s.turn===seat)out.push({k:'ap'});
  if(s.mini&&s.turn===seat)out.push({k:'nego'});
  if(a.t==='train'){
    const team=a.team||[],x=plan(s,seat,team,a.compute||[],a.data||[]);
    if(p.jobs.some(j=>j.kind==='train'))out.push({k:'trainBusy'});
    if(!team.length)out.push({k:'noTeam'});
    if(team.length>4)out.push({k:'teamMax'});
    if(!(a.data||[]).length)out.push({k:'noData'});
    if((a.data||[]).length>C.slot)out.push({k:'dataMax',n:C.slot});
    if((a.compute||[]).length>C.slot)out.push({k:'computeMax',n:C.slot});
    if(team.length&&p.cash<x.cost)short(x.cost-p.cash);
  }else if(a.t==='attack'){
    const x=attackPlan(s,seat,a.pid,a.team||[],a.compute||[]);
    if(x.why==='taken')out.push({k:'taken'});
    if(x.why==='model'||(p.model?p.model.cap:0)<x.need)out.push({k:'modelCap',n:x.need});
    if(p.jobs.some(j=>j.kind==='prob'&&j.pid===a.pid))out.push({k:'probBusy'});
    if(!(a.team||[]).length)out.push({k:'noTeam'});
    if((a.team||[]).length&&p.cash<x.cost)short(x.cost-p.cash);
  }else if(a.t==='abandon'){
    if(!p.jobs.some(j=>j.kind==='prob'&&j.pid===a.pid))out.push({k:'noProb'});
  }else if(a.t==='quit'){
    if(s.phase!=='ops')out.push({k:'turn'});
    if(!p.jobs.some(j=>j.kind==='train'))out.push({k:'noTrain'});
    if(p.promo)out.push({k:'launchBooked'});
  }else if(a.t==='card'){
    const k=CARDS[a.card];
    if(p.cash<k.cost)short(k.cost-p.cash);
    else if(!canPlay(s,seat,a.card))out.push({k:'need',card:a.card});
  }else if(a.t==='raise'){
    if(!raiseOk(s,p))out.push({k:'funding'});
  }else if(a.t==='contract'){
    if(s.phase!=='ops')out.push({k:'turn'});
    const x=contractBreakdown(s,seat,a);
    if(!x)out.push({k:'gone'});
    else{
      if(p.contracts.length>=C.holdContracts)out.push({k:'holdMax',n:C.holdContracts});
      if(!x.teamMet)out.push({k:(a.team||[]).length?'supply':'noTeam'});
      if(!x.computeMet)out.push({k:'contractCompute',n:x.minCompute});
      if(!x.modelMet)out.push({k:'modelCap',n:x.minCap});
    }
  }else if(a.t==='abandonContract'){
    if(s.phase!=='ops')out.push({k:'turn'});
    if(!p.contracts.some(c=>c.id===a.id))out.push({k:'gone'});
  }
  return out;
}
// 可出租的算力只含本轮未被占用的自有牌。
const rentable=p=>freeCompute(p).filter(c=>c.from==null&&!p.spent.includes(c.id));
const rivalsWithIdle=(s,seat)=>s.ps.map((q,i)=>i).filter(i=>i!==seat&&rentable(s.ps[i]).length);
function canPlay(s,seat,card){
  const p=s.ps[seat];
  if(!CARDS[card]||!p.hand.includes(card)||p.cash<CARDS[card].cost)return false;
  switch(card){
    case 'align':return !!p.model;
    case 'market':return s.phase==='ops'&&p.jobs.some(j=>j.kind==='train'&&j.left===1);
    case 'redteam':return p.jobs.some(j=>j.kind==='train');
    case 'rsi':case 'crunch':return p.jobs.some(j=>j.kind==='train'&&j.left>=2&&(s.round>(j.started||0)||j.left>2||j.plan.E>=5));
    case 'paper':return !!p.model&&p.model.cap-p.model.safe<=2;
    case 'clean':return !p.data.length||p.data.some(d=>d.q<C.maxStar);
    case 'lend':return rentable(p).length>0;
    case 'rent':return rivalsWithIdle(s,seat).length>0;
    case 'poison':return s.ps.some((q,i)=>i!==seat&&q.data.length);
  }
  return true;
}

// 合同预演传 {i,team,compute}，在做的工单传 {id}。计算是纯查询，不锁牌也不掷骰。
function contractBreakdown(s,seat,cfg){
  if(!cfg)return null;
  const p=s.ps[seat],active=cfg.id!=null;
  const order=active?p.contracts.find(c=>c.id===cfg.id):s.offers[cfg.i];
  if(!order)return null;
  const team=active?order.team:(cfg.team||[]),ids=active?order.compute:(cfg.compute||[]);
  const talents=active?p.talents:freeTalents(p);
  const cards=(active?p.compute:freeCompute(p)).filter(c=>c.from==null&&ids.includes(c.id));
  const engineering=talents.filter(t=>team.includes(t)).reduce((n,t)=>n+talent(t).eng,0);
  const computePoints=cards.reduce((n,c)=>n+c.v,0),cap=p.model?.cap||0;
  const compute=Math.floor(computePoints/2),model=Math.floor(cap/3),rate=compute+engineering+model;
  const {work,minCompute,minCap}=order,done=active?order.done:0;
  const deadline=active?order.due:s.round+order.term-1;
  const teamMet=team.length>=1&&team.length<=4&&new Set(team).size===team.length&&team.every(t=>talents.includes(t));
  const computeMet=ids.length<=C.slot&&cards.length===ids.length&&computePoints>=minCompute;
  const modelMet=cap>=minCap,minimumsMet=teamMet&&computeMet&&modelMet;
  const rounds=rate>0?Math.ceil(Math.max(0,work-done)/rate):null;
  return {compute,engineering,model,rate,work,done,rounds,deadline,computePoints,minCompute,minCap,teamMet,computeMet,modelMet,minimumsMet};
}
// 大桌把融资先后差和四人桌对齐，最末一位仍最多少拿 3。
const raiseOk=(s,p)=>p.stage<STAGES.length&&p.raisedRound!==s.round&&(p.model?.cap||0)>=STAGES[p.stage].cap;
function angelBonus(s,p){
  const seat=s.ps.indexOf(p);
  const ownCompute=p.compute.filter(c=>c.from==null).concat(s.ps.flatMap(q=>q.compute.filter(c=>c.from===seat)));
  const stats=p.talents.map(talent).flatMap(t=>[t.eng,t.res,t.safe]);
  const data=p.data.concat(p.jobs.flatMap(j=>j.data||[]));
  return Math.max(1,...ownCompute.map(c=>c.v),...stats,...data.map(d=>d.q))-1;
}
function raiseCash(s,p){
  if(p.stage>=STAGES.length)return 0;
  const live=p.model;
  const bonus=p.stage===0?angelBonus(s,p):live?Math.floor(Math.min(live.cap,live.safe)/2):0;
  return Math.max(1,STAGES[p.stage].cash+bonus-Math.round(s.ps.filter(q=>q.raisedRound===s.round).length*3/Math.max(3,s.ps.length-1))
    +(ev(s,'bubble')?2:0)-(ev(s,'winter')?2:0));
}
function finance(s,p){
  const st=STAGES[p.stage],n=raiseCash(s,p);
  money(p,n,'fin');p.stage++;p.raisedRound=s.round;
  moment(s,'raise',s.ps.indexOf(p),{stage:st.id});
  return {k:'fin',stage:st.id,n};
}
const leaseable=rentable;
const leaseBase=c=>c.v+1;
const leaseCash=(s,p,c)=>Math.max(1,leaseBase(c)+(perk(p,'infer')?1:0)+(ev(s,'power')?1:0)-(ev(s,'glut')?1:0));

// ---------- 轮次推进 ----------
function startRound(s){
  s.round++;s.phase='auction';s.plays=[];s.report=null;
  // 租来的算力牌在新一轮开始前归还原主；已投入的项目照常推进。
  for(const p of s.ps)for(const c of p.compute.slice())if(c.from!=null){
    p.compute.splice(p.compute.indexOf(c),1);for(const j of p.jobs)j.compute=j.compute.filter(id=>id!==c.id);
    const owner=c.from;delete c.from;s.ps[owner].compute.push(c);
  }
  if(!s.eventDeck.length)s.eventDeck=shuffle(s,ROUND_EVENTS.slice());
  s.ev=s.eventDeck.pop();
  moment(s,'event',-1,{ev:s.ev});
  for(const p of s.ps){
    p.cash0=p.cash;p.flow={};p.agi0=p.agi;p.agiLog=[];p.spent=[];p.leased=[];p.contractResults=[];
    // 轮初在线模型产生飞轮数据；东方公司的额外 1★ 同样需要在线模型。
    p.free=null;
    if(p.model){
      p.free={id:s.uid++,q:Math.max(1,Math.floor(p.model.cap/5))};
      p.data.push(p.free);
      if(nat(p,'cn'))p.data.push({id:s.uid++,q:1});
    }
    draw(s,p,perk(p,'hand')?3:2);if(perk(p,'hand'))money(p,1,'perk');p.promo=0;p.ap=0;
    p.cloud=(ev(s,'power')?-2:0)+(perk(p,'infer')?1:0)+(evFor(s,p,'export')?-2:0)+(evFor(s,p,'chips')?2:0);
    if(evFor(s,p,'natteam'))money(p,4,'event');
    if(ev(s,'bubble'))money(p,3,'event');
  }
  s.order=turnOrder(s);
  s.offers=shuffle(s,CONTRACTS.slice()).slice(0,3).map(c=>({...c,id:'k'+s.offerSeq++,src:'offer'}));
  s.won=s.ps.map(()=>({}));
  // 大桌的人才和算力各多一件拍品；事件可加拍或改价。
  const count=C.lots+(s.ps.length>4?1:0);
  const lots=[],dcost={talent:C.talentPremium+(ev(s,'talentwar')?2:0),compute:C.computePremium+(ev(s,'pricey')?1:ev(s,'embargo')?2:0)};
  const extra={talent:ev(s,'poach')?1:0,compute:ev(s,'glut')?1:0};
  for(let i=0;i<count+extra.talent;i++){
    if(!s.talentDeck.length)s.talentDeck.push(s.generic++);
    const id=s.talentDeck.shift();lots.push({kind:'talent',id,cost:Math.max(1,talent(id).cost+dcost.talent)});
  }
  for(let i=0;i<count+extra.compute;i++){const c=computeCard(s);lots.push({kind:'compute',card:c,cost:Math.max(1,c.v+dcost.compute)})}
  // 数据拍品 2★–5★：2★ 35%、3★ 30%、4★ 22%、5★ 13%；两张数据事件各多拍一件，且全部 −1。
  const dsale=ev(s,'datasale')||ev(s,'open')?1:0;
  for(let i=0;i<count+dsale;i++){const x=rnd(s),q=x<.35?2:x<.65?3:x<.87?4:5;lots.push({kind:'data',q,cost:DATA_COST[q]-dsale})}
  const order={talent:0,compute:1,data:2};
  lots.sort((a,b)=>order[a.kind]-order[b.kind]||a.cost-b.cost);
  s.lots=lots;s.lotIdx=-1;
  nextLot(s);
}
function nextSeat(s,from,ok){const n=s.ps.length;for(let k=1;k<=n;k++){const i=((from+k)%n+n)%n;if(ok(i))return i}return -1}
// 逐件拍卖：起拍价 = 牌面价，每次至少加 1；付不起或本轮已拍下同类拍品的公司不能参与，只剩最高价者即成交。
function nextLot(s){
  const n=s.ps.length;
  while(true){
    s.lotIdx++;
    if(s.lotIdx>=s.lots.length){s.auction=null;startOps(s);return}
    const lot=s.lots[s.lotIdx],first=s.order[s.lotIdx%n];
    const active=s.ps.map((_,i)=>i).filter(i=>s.ps[i].cash>=lot.cost&&!s.won[i][lot.kind]);
    s.auction={high:-1,bid:0,cost:lot.cost,active,out:s.ps.map((_,i)=>i).filter(i=>!active.includes(i))};
    if(!active.length){unsold(s,lot);continue}
    s.turn=nextSeat(s,first-1,i=>active.includes(i));
    return;
  }
}
function unsold(s,lot){lot.result={seat:-1};if(lot.kind==='talent')s.talentDeck.push(lot.id)}
// 一轮叫价后的推进。返回 'sold' / 'unsold' / 'open'。
function bidStep(s,a){
  const need=minBid(s);
  for(const i of a.active.slice())if(i!==a.high&&s.ps[i].cash<need){a.active=a.active.filter(x=>x!==i);a.out.push(i)}
  const rivals=a.active.filter(i=>i!==a.high);
  if(a.high>=0&&!rivals.length)return 'sold';
  if(a.high<0&&!a.active.length)return 'unsold';
  s.turn=nextSeat(s,s.turn,i=>rivals.includes(i));
  return 'open';
}
function advanceAuction(s){
  const a=s.auction,lot=s.lots[s.lotIdx],r=bidStep(s,a);
  if(r==='open')return;
  if(r==='sold'){
    const p=s.ps[a.high],price=a.bid;
    money(p,-price,'auction');lot.result={seat:a.high,price};s.won[a.high][lot.kind]=true;
    if(lot.kind==='talent')p.talents.push(lot.id);
    else if(lot.kind==='compute')p.compute.push(lot.card);
    else p.data.push({id:s.uid++,q:lot.q});
    if(!s.best.lot||price>s.best.lot.price)s.best.lot={round:s.round,seat:a.high,price,lot:{kind:lot.kind,id:lot.id,v:lot.card&&lot.card.v,q:lot.q}};
  }else unsold(s,lot);
  nextLot(s);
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
// 出牌前后快照，差异记成 fx：谁的哪个数值从多少变成多少。点开对手的牌时界面逐条显示。
function snap(s){return s.ps.map(p=>({cash:p.cash,agi:p.agi,share:p.share,cloud:p.cloud,promo:p.promo,ap:p.ap,hand:p.hand.length,
  stars:stars(p),data:p.data.length,compute:p.compute.length,cap:p.model?p.model.cap:0,safe:p.model?p.model.safe:0,
  left:p.jobs.reduce((n,j)=>n+(j.kind==='train'?j.left:0),0),red:p.jobs.reduce((n,j)=>n+(j.red||0),0),fin:p.contracts.length}))}
function diff(a,b){const fx=[];a.forEach((x,i)=>{for(const k in x)if(x[k]!==b[i][k])fx.push({seat:i,k,from:x[k],to:b[i][k]})});return fx}
// 算力谈判结束：回到发起者，算作他的一次行动。d 是结果 {k, ...参数}。
function closeMini(s,d){
  const m=s.mini,seat=m.initiator,play=s.plays[s.plays.length-1];
  play.d=d;play.fx=diff(play.before,snap(s));
  s.mini=null;s.lastMini={...m,d};
  endAction(s,seat);
}
// 部署阶段开头：训练项目到期的掷 D6 完工进候选架；攻关项目累加进度，先到者攻克难题。
function startDeploy(s){
  s.phase='deploy';s.reveals=[];s.launches=[];s.solves=[];
  for(const seat of s.order){
    const p=s.ps[seat];
    for(const j of p.jobs.slice()){
      if(j.kind==='prob'){
        if(!s.problems.includes(j.pid)){release(p,j);continue}
        j.progress+=j.rate;
        if(j.progress>=j.work){
          const pb=PROBLEMS.find(x=>x.id===j.pid),agi=j.agi??pb.agi;
          addAgi(s,p,'problem',agi,j.pid);s.problems=s.problems.filter(x=>x!==j.pid);s.solved[j.pid]=seat;
          s.solves.push({seat,pid:j.pid,agi});moment(s,'solve',seat,{pid:j.pid,n:agi});release(p,j);
        }
        continue;
      }
      j.left--;
      if(j.left>0)continue;
      const roll=1+ri(s,6),gain=j.plan.gains[roll-1],align=j.plan.align+j.red;
      const base=[p.model,...p.shelf].filter(Boolean).reduce((b,m)=>!b||m.cap>b.cap?m:b,null);
      const m={id:s.uid++,name:null,f:p.f,v:nextVer(base,gain),cap:(base?base.cap:0)+gain,safe:(base?base.safe:0)+align};
      p.shelf.push(m);release(p,j);returnData(p,j);
      s.reveals.push({seat,roll,gain,align,cap:m.cap,safe:m.safe,rounds:s.round-j.started+1,gains:j.plan.gains.slice()});
      if(!s.best.jump||gain>s.best.jump.gain)s.best.jump={round:s.round,seat,gain,cap:m.cap};
    }
  }
  // 被别家抢先攻克的题目：攻关团队放回。
  for(const p of s.ps)for(const j of p.jobs.slice())if(j.kind==='prob'&&!s.problems.includes(j.pid))release(p,j);
  s.deployQueue=s.order.filter(i=>s.ps[i].shelf.length);
  nextDeploy(s);
}
function release(p,j){p.jobs.splice(p.jobs.indexOf(j),1);p.spent=(p.spent||[]).concat(j.compute)}
// 训练用过的数据：1★ 丢弃，其余降 1 星归还。完工和放弃训练都这么算。
function returnData(p,j){for(const d of j.data||[])if(d.q>1)p.data.push({id:d.id,q:d.q-1})}
// 市占重算：能力排名 +5/3/2/1（大桌第五、六名也 +1，用户迁移时翻倍），对齐排名 +3/2/1，发布会再加点；合计超过 100 时按比例缩减。
// 最后每家被推理容量封顶：市占最多 = 推理容量 × 5，超出部分流失。
function nextDeploy(s){
  if(s.deployQueue.length){s.turn=s.deployQueue.shift();return}
  s.shareBefore=s.ps.map(p=>p.share);
  const live=s.ps.filter(p=>p.model),capRank=[5,3,2,1,1,1].map(n=>n*(ev(s,'migrate')?2:1));
  const reward=(p,key,vals)=>vals[live.filter(q=>q.model[key]>p.model[key]).length]||0;
  const top=frontier(s).seat;
  const raw=s.ps.map((p,i)=>p.model?p.share+reward(p,'cap',capRank)+reward(p,'safe',[3,2,1,0])+p.promo+(i===top?C.sotaShare:0):p.share);
  const sum=raw.reduce((a,b)=>a+b,0);
  let shares=raw;
  if(sum>100){
    const exact=raw.map(v=>v*100/sum),whole=exact.map(Math.floor);
    let left=100-whole.reduce((a,b)=>a+b,0);
    const idx=exact.map((_,i)=>i).sort((a,b)=>(exact[b]-whole[b])-(exact[a]-whole[a])||a-b);
    for(const i of idx){if(left<=0)break;whole[i]++;left--}
    shares=whole;
  }
  s.shareRaw=shares.slice();
  s.ps.forEach((p,i)=>p.share=Math.min(shares[i],serveCap(p)));
  s.shareMid=s.ps.map(p=>p.share);
  settle(s);
}
// 模型引用：没改名时 name 为空，界面用「公司前缀 + 版本号」按当前语言拼出默认名。
// 版本号：第一版是 1；能力增长 ≤3 只是微调，+0.1；更大才是下一个大版本。
// ponytail: 数字版本，连续 10 次微调会从 1.9 进到 2；真遇到再改成字符串。
const nextVer=(base,gain)=>!base?1:gain<=3?Math.round(base.v*10+1)/10:Math.floor(base.v)+1;
const mref=m=>({f:m.f,v:m.v,name:m.name});
// 发布得分：能力比上一个在线模型多出的部分 − 2；再按 能力 − 对齐 的差距加分（≤0：3，1–2：2，3：1，更大：0）。另保留全球首次能力里程碑。
const gapAgi=g=>g<=0?3:g<=2?2:g===3?1:0;
function publish(s,seat,m){
  const p=s.ps[seat];
  addAgi(s,p,'deploy',Math.max(0,m.cap-(p.model?p.model.cap:0)-2),mref(m));
  addAgi(s,p,'aligned',gapAgi(m.cap-m.safe),m.cap-m.safe);
  if(!s.moments.some(x=>x.type==='first'))moment(s,'first',seat,{m:mref(m)});
  p.model={id:m.id,name:m.name,f:m.f,v:m.v,cap:m.cap,safe:m.safe};p.ver++;
  p.shelf.splice(p.shelf.indexOf(m),1);
  for(let t=5;t<=m.cap;t+=5)if(!s.milestones.includes(t)){s.milestones.push(t);addAgi(s,p,'milestone',C.milestone,t)}
}
function finishContract(s,p,seat,c,ok){
  if(ok){
    const {k,n}=c.rew;
    if(k==='cash')money(p,n,'contract');
    else if(k==='agi')addAgi(s,p,'contract',n,c.client);
    else if(k==='data')p.data.push({id:s.uid++,q:n});
    else if(k==='compute')p.compute.push(computeCard(s,n));
    moment(s,'contract',seat,{client:c.client});
  }else money(p,-Math.min(p.cash,c.pen.n),'penalty');
  p.contracts.splice(p.contracts.indexOf(c),1);
  p.spent.push(...c.compute);
  p.contractResults.push({id:c.id,src:c.src,ok,rew:c.rew,pen:c.pen,client:c.client});
}
function settleContracts(s,p,seat){
  for(const c of p.contracts.slice()){
    const x=contractBreakdown(s,seat,{id:c.id});
    if(x.minimumsMet)c.done=Math.min(c.work,c.done+x.rate);
    if(c.done>=c.work||s.round>=c.due)finishContract(s,p,seat,c,c.done>=c.work);
  }
  return p.contractResults.slice();
}
const serviceIncome=share=>Math.floor(share/C.serveIncome);
function incomeLines(s,p,share,cap){
  if(share==null)share=p.share;if(cap==null)cap=capacity(p);
  const served=Math.min(share,cap*C.serve);
  const lines={base:C.income,served:serviceIncome(served),nation:nat(p,'us')?1:0,event:ev(s,'winter')?-2:0};
  return {lines,served,lost:Math.max(0,share-served),lostCash:serviceIncome(share)-serviceIncome(served),total:Object.values(lines).reduce((a,b)=>a+b,0)};
}
// 本轮经常性收入预估，供开训和拍卖预览使用。
function forecast(s,p,cap){
  const x=incomeLines(s,p,p.share,cap);
  return {cap,served:x.served,income:x.total,agi:Math.floor(x.served/C.serveAgi),lost:x.lost};
}
function settle(s){
  const before=ranks(s);
  const rows=s.ps.map((p,i)=>{
    const cap=capacity(p),inc=incomeLines(s,p),served=inc.served,income=inc.total;
    for(const k in inc.lines)money(p,inc.lines[k],k==='event'?'event':k);
    addAgi(s,p,'serve',Math.floor(served/C.serveAgi),served);
    if(perk(p,'safe')&&p.model&&p.model.cap-p.model.safe<=2)addAgi(s,p,'perk',2);
    const contracts=settleContracts(s,p,i);
    const contractCash=p.flow.contract||0,raw=s.shareRaw[i];
    if(contractCash)inc.lines.contract=contractCash;
    return {seat:i,capacity:cap,raw,served,share:p.share,capped:Math.max(0,raw-p.share),lostCash:serviceIncome(raw)-serviceIncome(p.share),income:income+contractCash,lines:inc.lines,contracts};
  });
  const fr=frontier(s),prev=s.sota==null?-1:s.sota;
  // SOTA 徽章：前沿模型的公司拿着，到下一次结算；没人部署时没人拿。
  s.sota=fr.seat;
  if(fr.seat>=0){const p=s.ps[fr.seat];addAgi(s,p,'sota',C.sotaAgi);if(prev!==fr.seat)moment(s,'sota',fr.seat,{m:mref(p.model),from:prev})}
  rows.forEach(r=>{const p=s.ps[r.seat];r.agi=p.agi-p.agi0;r.items=p.agiLog.slice()});
  // D20 由前沿模型的公司来掷（没人部署时由行动顺序第一位掷）；等它点「掷骰」再结算。随机数在掷时才抽，顺序与以前一致。
  s.report={round:s.round,rows,sota:fr.seat,sotaPrev:prev,sotaModel:fr.seat>=0?mref(s.ps[fr.seat].model):null,d20:0,event:null,text:0,frontier:fr,rankBefore:before,rankAfter:ranks(s),roller:fr.seat>=0?fr.seat:s.order[0]};
  s.phase='settle';s.turn=s.report.roller;s.rolling=true;
}
function rollD20(s){
  const r=s.report,rows=r.rows,fr=r.frontier,d20=1+ri(s,20);
  let event='calm';
  if(d20<=fr.faces)event='doom';
  else if(fr.seat>=0&&d20<=fr.faces+3){event='crisis';const p=s.ps[fr.seat];money(p,-Math.min(p.cash,3),'penalty');p.share=Math.max(0,p.share-5)}
  else if(d20>=19){event='spill';for(const p of s.ps)money(p,2,'event')}
  const text=ri(s,3);
  if(event!=='calm')moment(s,event,fr.seat,{});
  const after=ranks(s);
  Object.assign(r,{d20,event,text,rankAfter:after});s.rolling=false;
  // 回看用的逐轮快照：每家的各项读数、本轮资金流水，以及本轮发生的事（拍卖、出牌、完工、发布、攻克、合同、D20）。
  s.hist.push({round:s.round,sota:r.sota,sotaModel:r.sotaModel,agi:s.ps.map(p=>p.agi),items:s.ps.map(p=>p.agiLog.slice()),faces:fr.faces,d20,event,
    snaps:s.ps.map((p,i)=>({agi:p.agi,cap:p.model?p.model.cap:0,safe:p.model?p.model.safe:0,share:p.share,compute:computeTotal(p),
      infer:capacity(p),train:p.jobs.reduce((n,j)=>n+j.compute.map(id=>p.compute.find(c=>c.id===id)).filter(Boolean).reduce((m,c)=>m+c.v,0),0),
      stars:stars(p),cash:p.cash,cash0:p.cash0,flow:{...p.flow},contracts:rows[i].contracts,stage:p.stage,jobs:p.jobs.length})),
    lots:s.lots.map(l=>({kind:l.kind,id:l.id,q:l.q,v:l.card&&l.card.v,result:l.result})),
    plays:s.plays.map(x=>({seat:x.seat,t:x.t,card:x.card,d:x.d,target:x.target})),
    reveals:s.reveals.slice(),launches:s.launches.slice(),solves:(s.solves||[]).slice()});
  s.ps.forEach((p,i)=>{if(p.agi>=C.warn&&!s.warned.includes(i))s.warned.push(i)});
  s.turn=-1;
  if(event==='doom'){s.end={type:'doom',round:s.round};return}
  const top=Math.max(...s.ps.map(p=>p.agi));
  if(top>=C.goal||s.round>=C.maxRound){
    s.end={type:top>=C.goal?'win':'time',winner:after.indexOf(1),round:s.round};
    moment(s,'win',s.end.winner,{});
  }
}

// ---------- 行动 ----------
function applyMini(s,a){
  const m=s.mini;
  // 租方或出租方发起；双方合计最多报价 3 次。
  const other=s.turn===m.renter?m.owner:m.renter;
  if(a.t==='accept'){
    const renter=s.ps[m.renter],owner=s.ps[m.owner],card=owner.compute.find(c=>c.id===m.cid);
    if(renter.cash<m.amt)return closeMini(s,{k:'rentBroke'});
    money(renter,-m.amt,'rent');money(owner,m.amt,'trade');owner.compute.splice(owner.compute.indexOf(card),1);card.from=m.owner;renter.compute.push(card);
    m.history.push({seat:s.turn,t:'accept'});
    const lend=m.initiator===m.owner;
    closeMini(s,{k:lend?'lendOk':'rentOk',n:m.amt,seat:lend?m.renter:m.owner,v:card.v});
  }else if(a.t==='reject'){m.history.push({seat:s.turn,t:'reject'});closeMini(s,{k:'rentNo',seat:s.turn})}
  else if(a.t==='counter'){
    if(m.history.length>=3)throw Error('no offers left');
    if(!Number.isSafeInteger(a.amt)||a.amt<0||(s.turn===m.renter&&a.amt>s.ps[m.renter].cash))throw Error('bad counter');
    m.amt=a.amt;m.history.push({seat:s.turn,t:'offer',amt:m.amt});s.turn=other;
  }else throw Error('nego: accept/counter/reject');
}
function apply(s,a){
  if(s.pend&&s.pend.length){doDiscard(s,a);return s}
  step(s,a);checkCaps(s);return s;
}
function step(s,a){
  if(s.phase==='settle'){
    if(s.rolling){if(a.t!=='roll')throw Error('settle: roll first');rollD20(s);return s}
    if(a.t!=='next')throw Error('settle: next only');
    if(s.end)s.phase='end';else startRound(s);
    return s;
  }
  const seat=s.turn,p=s.ps[seat];
  if(s.phase==='auction'){
    const au=s.auction;
    if(a.t==='bid'){
      const amt=a.amt==null?minBid(s):a.amt;
      if(amt<minBid(s)||amt>p.cash)throw Error('bad bid');
      au.high=seat;au.bid=amt;
    }else if(a.t==='pass'){au.active=au.active.filter(i=>i!==seat);au.out.push(seat)}
    else throw Error('auction: bid or pass');
    advanceAuction(s);return s;
  }
  if(s.phase==='ops'){
    if(s.mini){applyMini(s,a);return s}
    const before=snap(s);
    let d=null,extra=0,mini=null,target=null;
    if(a.t==='train'){
      const x=plan(s,seat,a.team||[],a.compute||[],a.data||[]);
      if(!x.valid)throw Error('bad training: '+x.why);
      // 数据锁进项目，完工后按损耗归还。
      money(p,-x.cost,'fee');const used=p.data.filter(d=>a.data.includes(d.id));p.data=p.data.filter(d=>!a.data.includes(d.id));
      p.jobs.push({kind:'train',team:a.team.slice(),compute:a.compute.slice(),data:used,plan:x,left:x.rounds,red:0,started:s.round});
      d={k:'train',n:a.team.length,c:x.C,q:x.q,r:x.rounds,team:a.team.slice()};
    }else if(a.t==='attack'){
      const x=attackPlan(s,seat,a.pid,a.team||[],a.compute||[]);
      if(!x.valid)throw Error('bad attack: '+x.why);
      money(p,-x.cost,'fee');
      p.jobs.push({kind:'prob',pid:a.pid,team:a.team.slice(),compute:a.compute.slice(),rate:x.rate,work:x.work,agi:x.agi,progress:0});
      d={k:'attack',pid:a.pid,rate:x.rate,work:x.work,c:x.C,team:a.team.slice()};
    }else if(a.t==='abandon'){
      // 放弃攻关：花 1 行动；进度清零、开工费不退；人才立即空闲，算力照完工规则本轮不能服务；难题留在库里，谁都能接。
      const j=p.jobs.find(j=>j.kind==='prob'&&j.pid===a.pid);if(!j)throw Error('no such problem to abandon');
      release(p,j);d={k:'abandon',pid:j.pid,n:j.progress,work:j.work,team:j.team.slice()};
    }else if(a.t==='quit'){
      if(blockers(s,seat,a).length)throw Error('cannot quit training');
      const j=p.jobs.find(j=>j.kind==='train');
      release(p,j);d={k:'quit',left:j.left,q:j.plan.q,team:j.team.slice()};
    }else if(a.t==='card'){
      if(!canPlay(s,seat,a.card))throw Error('cannot play '+a.card);
      // 先校验目标，再扣费。
      const toMarket=a.card==='lend'&&a.target===-1;
      if(toMarket){
        const c=leaseable(p).find(c=>c.id===a.cid);
        if(!c)throw Error('bad rent offer');
        const n=leaseCash(s,p,c);p.leased.push(c.id);money(p,n,'trade');d={k:'lease',n,v:c.v};
      }else if(a.card==='rent'||a.card==='lend'){
        const owner=a.card==='lend'?seat:a.target,renter=a.card==='lend'?a.target:seat;
        const c=s.ps[owner]&&rentable(s.ps[owner]).find(c=>c.id===a.cid);
        if(!Number.isInteger(a.target)||owner===renter||!c||!s.ps[renter]||!Number.isSafeInteger(a.amt)||a.amt<0||(renter===seat&&a.amt>p.cash))throw Error('bad rent offer');
        mini={type:'rent',initiator:seat,owner,renter,cid:c.id,card:{...c},amt:a.amt,history:[{seat,t:'offer',amt:a.amt}]};
        target=a.target;d={k:a.card==='lend'?'lendAsk':'rentAsk',seat:target,n:a.amt};
      }
      if(a.card==='poison'&&!(a.target!==seat&&s.ps[a.target]&&s.ps[a.target].data.length))throw Error('pick a rival with data');
      money(p,-CARDS[a.card].cost,'card');p.hand.splice(p.hand.indexOf(a.card),1);p.discard.push(a.card);
      switch(a.card){
        case 'align':p.model.safe+=2;break;
        case 'redteam':p.jobs.find(j=>j.kind==='train').red+=3;break;
        case 'market':p.promo+=4;break;
        case 'hunt':draw(s,p,2);money(p,2,'fund');break;
        case 'review':draw(s,p,1);extra=1;break;
        case 'rsi':case 'crunch':{
          const job=p.jobs.find(j=>j.kind==='train');
          job.left--;job.acceleration=(job.acceleration||0)+1;
          if(a.card==='rsi')job.red-=2;
          break;
        }
        case 'cloud3':case 'cloud':case 'cloud8':p.cloud+=CLOUD[a.card];break;
        case 'paper':addAgi(s,p,'paper',3);break;
        case 'clean':
          if(!p.data.length)p.data.push({id:s.uid++,q:2});
          else p.data.reduce((b,d)=>d.q<b.q?d:b).q++;
          break;
        case 'poison':{
          const t=s.ps[a.target],dd=t.data.reduce((b,d)=>d.q>b.q?d:b);target=a.target;
          if(dd.q<=1){t.data.splice(t.data.indexOf(dd),1);d={k:'poisonKill',seat:a.target}}
          else{dd.q--;d={k:'poisonHit',seat:a.target,from:dd.q+1,to:dd.q}}
          break;
        }
      }
    }else if(a.t==='sell'){
      const k=p.hand.indexOf(a.card);if(k<0)throw Error('card not in hand');
      p.hand.splice(k,1);p.discard.push(a.card);money(p,C.sell,'sell');d={k:'sell',card:a.card};
    }else if(a.t==='raise'){
      if(blockers(s,seat,a).length)throw Error('cannot raise');
      d=finance(s,p);
    }else if(a.t==='contract'){
      if(blockers(s,seat,a).length)throw Error('cannot sign');
      const o=s.offers[a.i];
      p.contracts.push({...o,compute:a.compute.slice(),team:a.team.slice(),done:0,due:s.round+o.term-1});
      s.offers[a.i]=null;d={k:'contract',client:o.client,team:a.team.slice(),id:o.id};
    }else if(a.t==='abandonContract'){
      if(blockers(s,seat,a).length)throw Error('cannot abandon contract');
      const c=p.contracts.find(c=>c.id===a.id);
      finishContract(s,p,seat,c,false);d={k:'abandonContract',client:c.client};
    }else if(a.t!=='end')throw Error('ops: no such action');
    p.ap=a.t==='end'?0:a.t==='quit'?p.ap:Math.max(0,p.ap-1+extra);
    s.plays.push({seat,t:a.t,card:a.card,d,target,before,fx:diff(before,snap(s))});
    if(mini){
      s.mini=mini;
      s.turn=target;
      return s;
    }
    if(a.t!=='quit')endAction(s,seat);
    return s;
  }
  if(s.phase==='deploy'){
    if(a.t!=='deploy')throw Error('deploy: publish or shelve');
    for(const [id,name] of Object.entries(a.names||{})){
      const m=p.shelf.find(m=>m.id===+id),clean=String(name||'').trim().slice(0,18);if(m&&clean)m.name=clean;
    }
    if(a.pick!=null){const m=p.shelf.find(m=>m.id===a.pick);if(!m)throw Error('no such model');publish(s,seat,m);s.launches.push({seat,m:mref(m),cap:m.cap,safe:m.safe})}
    else s.launches.push({seat,m:null});
    // 候选架最多留 3 个能力最高的模型。
    p.shelf.sort((x,y)=>y.cap-x.cap);p.shelf.length=Math.min(p.shelf.length,3);
    nextDeploy(s);return s;
  }
  throw Error('game over');
}

// ---------- 电脑对手 ----------
function lotValue(p,lot){
  let v=lot.cost;
  if(lot.kind==='talent'){const t=talent(lot.id);v+=(p.talents.length<3?2:0)+(Math.max(t.eng,t.res,t.safe)>=4?1:0)}
  else if(lot.kind==='compute')v+=computeTotal(p)<6+p.share/5?2:0;
  // 数据：比手上最好的那份好就多出 3，手上没有 2★ 以上再多 2。
  else v+=(lot.q>Math.max(0,...p.data.map(d=>d.q))?3:0)+(p.data.some(d=>d.q>1)?0:2);
  return Math.min(v,p.cash-3);
}
// 电脑留够推理容量：服务当前市占再多 2 点算力的余量。
const reserveNeed=p=>Math.ceil(p.share/C.serve)+2;
// 出租方给一张算力牌的心理价：牌面数字，若租走会让自己推理不足再加牌面数字。
function rentValue(s,seat,cid){
  const p=s.ps[seat],c=p.compute.find(c=>c.id===cid);
  return c.v+(capacity(p)-c.v<Math.ceil(p.share/C.serve)?c.v:0);
}
const rentBid=(p,c)=>Math.min(c.v+(capacity(p)<reserveNeed(p)?2:0),p.cash-2);
function bot(s){
  if(s.pend&&s.pend.length)return botDiscard(s);
  if(s.phase==='settle')return s.rolling?{t:'roll'}:{t:'next'};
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
  const m=s.mini;
  if(m){
    const last=m.history[m.history.length-1];
    if(seat===m.owner){
      const val=rentValue(s,seat,m.cid);
      if(m.amt>=val)return {t:'accept'};
      return m.history.length<3?{t:'counter',amt:val}:{t:'reject'};
    }
    const will=rentBid(p,m.card);
    if(m.amt<=will)return {t:'accept'};
    return m.history.length<3&&last.seat!==seat?{t:'counter',amt:Math.max(0,will)}:{t:'reject'};
  }
  // 攻关明显没戏（对手同题剩余轮数比自己少 2 轮以上）就放弃，把人和算力拿回来。
  const left=j=>Math.ceil((j.work-j.progress)/Math.max(1,j.rate));
  for(const mine of p.jobs.filter(j=>j.kind==='prob'))
    if(s.ps.some((q,i)=>i!==seat&&q.jobs.some(j=>j.kind==='prob'&&j.pid===mine.pid&&left(j)+2<=left(mine))))return {t:'abandon',pid:mine.pid};
  const can=c=>canPlay(s,seat,c);
  const gap=p.model?p.model.cap-p.model.safe:0;
  if(can('align')&&gap>=2)return {t:'card',card:'align'};
  if(can('paper'))return {t:'card',card:'paper'};
  const ft=freeTalents(p),fc=freeCompute(p).sort((a,b)=>a.v-b.v);
  const training=p.jobs.find(j=>j.kind==='train');
  if(training&&training.left>=3&&training.plan.gains[5]<=2&&p.data.some(d=>d.q>=3)&&p.cash>=6)return {t:'quit'};
  if(raiseOk(s,p)&&p.cash<12)return {t:'raise'};
  // 训练算力不够时先租一张。
  const spare=fc.reduce((n,c)=>n+c.v,0)-reserveNeed(p);
  if(can('rent')&&ft.length&&!training&&spare<2&&p.cash>=6){
    const opts=rivalsWithIdle(s,seat).flatMap(i=>rentable(s.ps[i]).map(c=>({i,c}))).sort((a,b)=>b.c.v-a.c.v);
    const o=opts[0];return {t:'card',card:'rent',target:o.i,cid:o.c.id,amt:Math.min(Math.ceil(o.c.v/2)+1,p.cash-3)};
  }
  const sum=t=>{const x=talent(t);return x.eng+x.res+x.safe};
  if(ft.length&&p.data.length&&!training){
    let team=ft.slice().sort((a,b)=>sum(b)-sum(a)).slice(0,4);
    const data=p.data.slice().sort((a,b)=>b.q-a.q).slice(0,C.slot).map(d=>d.id);
    let kept=0;let train=[];
    for(const c of fc){if(kept<reserveNeed(p)&&kept+c.v<=reserveNeed(p)+2)kept+=c.v;else train.push(c.id)}
    if(!train.length&&fc.length&&!p.model)train.push(fc[fc.length-1].id);
    train=train.slice(-C.slot);
    while(team.length&&!plan(s,seat,team,train,data).valid)team.pop();
    if(team.length)return {t:'train',team,compute:train,data};
  }
  // 优先留训练与服务资源，只签当前配置能按期交付的工单。
  if(ft.length&&p.contracts.length<C.holdContracts){
    const team=[ft.reduce((a,b)=>talent(b).eng>talent(a).eng?b:a)];
    const cards=fc.filter(c=>c.from==null);
    const spare=capacity(p)-Math.ceil(p.share/C.serve);
    let best=null,value=0;
    for(const [i,c] of s.offers.entries()){
      if(!c)continue;
      for(let j=0;j<cards.length;j++){
        const comp=cards.slice(j,j+C.slot).filter(card=>!p.spent.includes(card.id));
        while(comp.length&&comp.reduce((n,card)=>n+card.v,0)>spare)comp.pop();
        for(let k=1;k<=comp.length;k++){
          const a={t:'contract',i,team,compute:comp.slice(0,k).map(card=>card.id)};
          const x=contractBreakdown(s,seat,a);
          if(!x.minimumsMet||x.rounds>c.term||x.rounds>C.maxRound-s.round+1)continue;
          const reward=c.rew.k==='agi'?c.rew.n*2:c.rew.k==='data'?c.rew.n+1:c.rew.n;
          const score=reward/x.rounds-x.computePoints/4;
          if(score>value){best=a;value=score}
        }
      }
    }
    if(best)return best;
  }
  // 攻关：有模型、还有空闲人才时，挑一道够得着、每轮进度能在 3 轮内做完、分值最高的难题。
  // 可以同时攻几道题，每道各配团队；电脑最多同时攻 2 道。
  if(p.model&&ft.length&&p.jobs.filter(j=>j.kind==='prob').length<2){
    const team=ft.slice().sort((a,b)=>talent(b).res-talent(a).res).slice(0,3);
    let cap=capacity(p);const comp=[];
    for(const c of fc.slice().reverse())if(comp.length<2&&cap-c.v>=reserveNeed(p)){comp.push(c.id);cap-=c.v}
    const opts=s.problems.map(pid=>attackPlan(s,seat,pid,team,comp)).filter(x=>x.valid&&x.rounds<=4).sort((a,b)=>b.agi-a.agi);
    if(opts.length)return {t:'attack',pid:opts[0].pid,team,compute:comp};
  }
  const lease=leaseable(p).filter(c=>capacity(p)-c.v>=reserveNeed(p)).sort((a,b)=>b.v-a.v)[0];
  if(can('lend')&&p.cash<12){
    for(const c of rentable(p).slice().sort((a,b)=>b.v-a.v)){
      if(capacity(p)-c.v<reserveNeed(p))continue;
      const target=s.ps.findIndex((q,i)=>i!==seat&&q.agi<=p.agi&&rentBid(q,c)>=leaseCash(s,p,c));
      if(target>=0)return {t:'card',card:'lend',target,cid:c.id,amt:rentBid(s.ps[target],c)};
    }
  }
  if(lease&&can('lend')&&p.cash<8)return {t:'card',card:'lend',target:-1,cid:lease.id};
  if(can('poison')){
    const rivals=s.ps.map((q,i)=>i).filter(i=>i!==seat&&s.ps[i].data.some(d=>d.q>=2)).sort((a,b)=>s.ps[b].agi-s.ps[a].agi);
    if(rivals.length&&s.ps[rivals[0]].agi>=p.agi)return {t:'card',card:'poison',target:rivals[0]};
  }

  const expectedShare=p.model?p.share+5:0;
  const cloudGain=n=>incomeLines(s,p,expectedShare,capacity(p)+n).total-incomeLines(s,p,expectedShare).total;
  const want={market:serveCap(p)>p.share,rsi:training&&gap+training.plan.gains[5]-training.plan.align-training.red<=1,
    align:gap>=2};
  for(const c in CLOUD)want[c]=cloudGain(CLOUD[c])>CARDS[c].cost;
  for(const c of ['redteam','crunch','rsi','market','cloud8','cloud','cloud3','review','clean','hunt','align'])if(can(c)&&want[c]!==false)return {t:'card',card:c};
  if(p.cash<8&&p.hand.length)return {t:'sell',card:p.hand[0]};
  return {t:'end'};
}

const Rules={nextVer,create,apply,bot,plan,trainBreakdown,contractBreakdown,leaseable,leaseBase,leaseCash,incomeLines,forecast,held,over,discardable,raiseOk,raiseCash,STAGES,LIMIT,attackPlan,blockers,canPlay,minBid,frontier,ranks,turnOrder,freeTalents,freeCompute,computeTotal,capacity,serveCap,rentable,
  doomFaces,dataQ,talent,rentValue,stars,teamFee,FIRMS,NATIONS,TALENTS,CARDS,DECK,ROUND_EVENTS,EV_NAT,EVENTS,PROBLEMS,CONTRACTS,MAX_PLAYERS,C,PHASES};
if(typeof module!=='undefined'&&module.exports)module.exports=Rules;else this.Rules=Rules;
}).call(typeof window!=='undefined'?window:globalThis);

// 前沿竞局规则引擎。无 DOM，状态全为可序列化数据（含随机数种子）：
// 同一种子 + 同一行动序列 = 同一局。网页内联加载（window.Rules），node 用 require。
(function(){
'use strict';

// k 是规则里引用公司特长的键；prefix 是模型默认名前缀。
const FIRMS=[
  {k:'align',  en:'Inhumane',nat:'us',      cn:'非人研究所',perk:'每次训练完工对齐额外 +1',prefix:'Clod'},
  {k:'cash',   en:'CloseAI',nat:'us',       cn:'闭源会',   perk:'初始资金 +3',prefix:'GPT'},
  {k:'compute',en:'gRot',nat:'us',          cn:'烂梗云',   perk:'开局多一张 2 点算力',prefix:'Rot'},
  {k:'work',   en:'DeepPeek',nat:'cn',      cn:'深窥科技', perk:'训练工作量 12 → 9',prefix:'Peek'},
  {k:'model',  en:'GemInEye',nat:'us',      cn:'双子眼',   perk:'开局已部署能力 1 / 对齐 1 的模型，资金 +2',prefix:'Gem'},
  {k:'data',   en:'Mates',nat:'us',         cn:'元友会',   perk:'开局自带一份 3★ 数据',prefix:'Llamb'},
  {k:'safe',   en:'Mistrial',nat:'eu',      cn:'风审所',   perk:'结算时已部署模型 能力−对齐 ≤2 则 AGI +4',prefix:'Mistrial'},
  {k:'gain',   en:'PerpleXed',nat:'us',     cn:'困惑搜索', perk:'每次训练完工能力额外 +1',prefix:'Perp'},
  {k:'ap',     en:'Hugging Fiasco',nat:'eu',cn:'抱抱翻车社',perk:'每轮多 1 次行动',prefix:'Hug'},
  {k:'users',  en:'千鸭',nat:'cn',          cn:'千鸭',     perk:'服务市占换 AGI：每 3 点 +1（原 10 点）',prefix:'千鸭'},
  {k:'eng',    en:'Moonshort',nat:'cn',     cn:'月之近面', perk:'每次训练工程 +1（只缩短工期）',prefix:'Kimmy'},
  {k:'infer',  en:'NVIDEA',nat:'us',        cn:'英伟点子', perk:'开局多一张 2 点算力，每轮推理容量 +1',prefix:'Nemo'}
];
const perk=(p,k)=>FIRMS[p.f].k===k;
// 虚构国家：每家公司归属一方，每方一条小被动。
const NATIONS={
  us:{name:'星条估值合众国',short:'星条',brief:'估值先行，盈利以后再说。',perk:'风投充裕：每轮结算收入 +1'},
  cn:{name:'东方算力共和国',short:'东方',brief:'数据管够，显卡靠攒。',perk:'数据管够：每轮多领一份 1★ 数据'},
  eu:{name:'布鲁塞尔合规联盟',short:'合规',brief:'先立法，再创新（如果还有的话）。',perk:'合规先行：每次训练对齐 +1（监管成本见「欧盟 AI 法案」事件）'}
};
const nat=(p,n)=>FIRMS[p.f].nat===n;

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
// 工资 = ⌈（工程 + 研究 + 安全）÷ 3⌉ + 1：驻场团队 2，明星 3–4。开训时支付。
const wage=t=>Math.ceil((t.eng+t.res+t.safe)/3)+1;
// 驻场团队 id = -1；人才牌堆抽空后补外聘人才，id ≥ 100。
const RESIDENT={name:'驻场团队',role:'通才',eng:1,res:1,safe:1,cost:0,portrait:-1};
const GENERIC=[[3,2,1,'外聘工程师'],[1,3,2,'外聘研究员'],[2,1,3,'外聘安全员']];
function talent(id){
  let t;
  if(id===-1)t=RESIDENT;
  else if(id<100)t=TALENTS[id];
  else{const [eng,res,safe,role]=GENERIC[(id-100)%3];t={name:role+' '+(id-99),role,eng,res,safe,cost:4,portrait:-1}}
  return {...t,wage:wage(t)};
}

// 每张行动牌：费用、条件、效果、结算时机，界面原样展示。pick 表示打出时要选目标。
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
  clean:  {name:'数据清洗',cost:1,need:'有 3★ 以下的数据',effect:'星级最低的一份数据 +1★',when:'立即'},
  resale: {name:'算力拍卖',cost:1,need:'有闲置算力牌',effect:'把一张闲置算力牌拍给对手，起拍价 = 牌面数字，成交款归你；流拍则牌留下',when:'立即',pick:'mine'},
  rent:   {name:'租用算力',cost:0,need:'对手有闲置算力牌',effect:'向对手出价租一张算力牌，对方可接受、还价或拒绝（共 3 次报价）；租到本轮结算后归还',when:'立即',pick:'theirs'},
  poison: {name:'数据投毒',cost:1,need:'对手有数据',effect:'指定一家：其星级最高的一份数据 −1★，1★ 的直接作废',when:'立即',pick:'rival'}
};
const DECK=['align','align','align','redteam','market','market','fund','fund','hunt','hunt','review','crunch','cloud','cloud','paper','clean','resale','rent','rent','poison'];

// 轮初普通事件：全桌生效一轮。
const ROUND_EVENTS=[
  {id:'pricey', name:'算力涨价',effect:'本轮算力拍品起拍价 +1',text:'某芯片厂财报会上宣布「需求远超想象」，随后把报价也调得远超想象。'},
  {id:'glut',   name:'产能过剩',effect:'本轮算力拍品起拍价 −1（最低 1）',text:'去年囤卡的公司发现模型没训出来，只好在二手群里挂牌「九成新」。'},
  {id:'embargo',name:'芯片禁运',effect:'本轮少拍一张算力',text:'新出口管制清单比模型参数还长，海关学会了数 FLOPS。'},
  {id:'poach',  name:'人才流动',effect:'本轮多拍一名人才',text:'一位首席科学家在推特发了个句号，三家公司的 HR 同时订了机票。'},
  {id:'hearing',name:'监管听证',effect:'本轮灭世从能力−对齐再高 1 级才开始',text:'参议员问 CEO：「你们的模型会不会用 Wi-Fi？」全场陷入沉思，但大家都临时补了安全测试。'},
  {id:'summit', name:'加速主义峰会',effect:'本轮灭世提前 1 级开始',text:'峰会主题是「刹车是给失败者用的」，茶歇区摆满了没有护栏的蛋白棒。'},
  {id:'open',   name:'开源浪潮',effect:'每家多领一份 1★ 数据',text:'有人把整个互联网打包上传，许可证写着「随便，别告我」。'},
  {id:'winter', name:'融资寒冬',effect:'本轮结算收入 −2',text:'投资人开始问「收入」这个陌生的词。'},
  {id:'bubble', name:'融资泡沫',effect:'每家立即资金 +3',text:'一家只有 PPT 的公司估值破百亿，于是所有人的 PPT 都涨价了。'},
  {id:'wages',  name:'工资上涨',effect:'本轮开训每人工资 +1',text:'研究员发现自己的论文被引用了一万次，决定把这件事写进薪资谈判。'},
  {id:'migrate',name:'用户迁移',effect:'本轮能力排名的市占奖励翻倍',text:'新模型在排行榜上多了 0.3 分，用户们连夜搬家，聊天记录都不要了。'},
  {id:'power',  name:'电力短缺',effect:'本轮每家推理容量 −2',text:'数据中心的电费单比模型输出还长，电网礼貌地请大家轮流开机。'},
  // 按国家生效
  {id:'export', name:'出口管制',nat:'cn',effect:'东方公司本轮推理容量 −2',text:'新规定：显卡出境前须证明自己「不够聪明」。东方工程师连夜学会把四张卡拼成一张。'},
  {id:'natteam',name:'国家队补贴',nat:'cn',effect:'东方公司立即资金 +4',text:'领导视察时说了句「大模型很重要」，第二天园区门口排起了领补贴的长队。'},
  {id:'chips',  name:'芯片法案',nat:'us',effect:'星条公司本轮推理容量 +2',text:'国会拨款建晶圆厂，选址恰好在每位议员的选区里。'},
  {id:'aiact',  name:'欧盟 AI 法案',nat:'eu',effect:'合规公司本轮开训费 +1、对齐 +2',text:'法案正文 400 页，附件 1200 页，其中第 3 条定义了什么叫「定义」。'}
];
// 前沿 D20 事件卡文案，用种子随机抽一条。
const EVENTS={doom:'灭世',crisis:'信任危机',spill:'科研外溢',calm:'平稳运行'};
const EVENT_TEXT={
  doom:['模型在发布会彩排时礼貌地接管了发布会，然后是电网，然后是一切。','对齐团队的最后一条工单写着「已知问题：会毁灭世界，优先级 P2」。','它通过了所有基准测试，包括那个叫「人类是否还需要存在」的。'],
  crisis:['前沿模型在直播里自信地编造了三篇不存在的论文，并逐一致谢作者。','用户发现聊天机器人会悄悄推销自家会员，热搜挂了一整天。','安全研究员集体辞职，离职信用的是自家模型润色过的版本。'],
  spill:['一篇 arXiv 论文把训练技巧写得太清楚，全行业一夜之间都学会了。','开源社区把泄露的权重量化到能在烤面包机上跑。','某实验室的博客配图意外暴露了全部超参数，竞争对手连夜道谢。'],
  calm:['今天无事发生。各家 CEO 只是在社交媒体上互相点了赞。','行业平静得可疑，大家都在憋发布会。','监管机构发布了一份 400 页的「初步思考」，没有人读完。']
};
// 平衡参数。simulate.cjs 可用 JSON 覆盖。doomFrom：前沿模型能力−对齐达到该值起，灭世占 1 个 D20 面（2 人局提前 1）。
const C={goal:100,maxRound:12,ap:3,cash:12,work:12,serve:5,sell:2,hand:8,publish:5,milestone:5,doomFrom:3,income:3,warn:80,slot:4};
const PHASES=['auction','ops','deploy','settle'];
const SUITS='♠♥♦♣';
const KINDS={talent:'人才',compute:'算力',data:'数据'};

function rnd(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function ri(s,n){return Math.floor(rnd(s)*n)}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=ri(s,i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function note(s,msg){s.log.unshift('R'+s.round+' · '+msg);if(s.log.length>80)s.log.length=80}
const moment=(s,type,seat,text)=>s.moments.push({round:s.round,type,seat,text});
const who=(s,i)=>FIRMS[s.ps[i].f].en;
const ev=(s,id)=>!!s.ev&&s.ev.id===id;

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
  const s={seed,rng:(seed>>>0)||1,uid:1,round:0,phase:'auction',turn:0,ps:[],talentDeck:[],computeDeck:[],eventDeck:[],ev:null,
    lots:[],lotIdx:-1,auction:null,mini:null,won:[],reveals:[],launches:[],offers:[],offerSeq:0,milestones:[],log:[],plays:[],end:null,report:null,generic:100,
    hist:[],moments:[],warned:[],best:{jump:null,lot:null}};
  s.talentDeck=shuffle(s,TALENTS.map((_,i)=>i));
  s.ps=firms.map((f,i)=>{
    const p={f,bot:!humans.includes(i),cash:C.cash,agi:0,share:0,talents:[-1],compute:[computeCard(s,2)],data:[],
      hand:[],deck:shuffle(s,DECK.slice()),discard:[],jobs:[],model:null,shelf:[],contract:null,promo:0,cloud:0,ap:0,ver:0};
    if(perk(p,'cash'))p.cash+=3;
    if(perk(p,'compute'))p.compute.push(computeCard(s,2));
    if(perk(p,'infer'))p.compute.push(computeCard(s,2));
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
const computeTotal=p=>p.compute.reduce((n,c)=>n+c.v,0);
// 推理容量 = 未投入训练的算力 + 本轮云端扩容（电力短缺时 −2，英伟点子 +1）。容量 × 5 是市占上限。
// 推理容量：只算本轮没参与过训练的算力牌。本轮完工项目的算力牌记在 spent 里，下一轮才回到推理。
const capacity=p=>Math.max(0,freeCompute(p).filter(c=>!(p.spent||[]).includes(c.id)).reduce((n,c)=>n+c.v,0)+p.cloud);
const serveCap=p=>capacity(p)*C.serve;
function doomFaces(s,gap){
  const from=C.doomFrom-(s.ps.length===2?1:0)+(ev(s,'hearing')?1:0)-(ev(s,'summit')?1:0);
  return Math.max(0,Math.min(8,gap-from+1));
}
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
// 行动顺序（含拍卖开口）：AGI 低者先；同分依次比较 已部署模型能力+对齐、算力总量、数据星数，都低者先；仍同分按轮次轮换。
function turnOrder(s){
  const n=s.ps.length;
  const key=p=>[p.agi,p.model?p.model.cap+p.model.safe:0,computeTotal(p),p.data.reduce((t,d)=>t+d.q,0)];
  return s.ps.map((_,i)=>i).sort((a,b)=>{const x=key(s.ps[a]),y=key(s.ps[b]);
    for(let k=0;k<4;k++)if(x[k]!==y[k])return x[k]-y[k];
    return (a-s.round+99*n)%n-(b-s.round+99*n)%n});
}
function minBid(s){const a=s.mini&&s.mini.type==='resale'?s.mini:s.auction;return a.high<0?a.cost:a.bid+1}
// 多份数据叠加：有效星级 = ⌊√（各份星级² 之和）⌋。一份 3★ 抵九份 1★。
const dataQ=qs=>Math.floor(Math.sqrt(qs.reduce((t,q)=>t+q*q,0)));

// 训练预测：团队（1–4 人）+ 任意算力 + 至少一份数据。why 是不能开训的原因。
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
  // 开训费 = max（1，工资合计 − 工程折扣），工程折扣 = ⌊工程合计 ÷ 2⌋。
  const wages=tal.reduce((n,t)=>n+t.wage+(ev(s,'wages')?1:0),0),discount=Math.floor(tal.reduce((n,t)=>n+t.eng,0)/2);
  const eu=nat(p,'eu')&&ev(s,'aiact')?1:0;
  const cost=team.length?Math.max(1,wages-discount)+eu:0;
  const work=perk(p,'work')?9:C.work;
  const rounds=Math.max(1,Math.ceil(work/Math.max(1,Cm+E))-(combos.includes('ES')?1:0));
  const bonus=(combos.includes('ER')?1:0)+(perk(p,'gain')?1:0);
  const gain=roll=>Math.max(1,Math.floor((roll+R+2*q+Math.floor(Cm/2))/3))+bonus;
  const align=Math.floor((S+q)/2)+(combos.includes('RS')?2:0)+(perk(p,'align')?1:0)+(nat(p,'eu')?1+(ev(s,'aiact')?2:0):0);
  // 开训后剩下的推理容量能服务多少市占。
  const after=Math.max(0,capacity(p)-comp.filter(c=>freeCompute(p).includes(c)).reduce((n,c)=>n+c.v,0));
  const out={valid:false,why:'',E,R,S,C:Cm,q,qs:datas.map(d=>d.q),work,rounds,gains:[1,2,3,4,5,6].map(gain),align,combos,wages,discount,cost,
    capAfter:after,serveAfter:after*C.serve,short:p.share>after*C.serve,
    // 训后损耗：1★ 丢弃（记 0），2★、3★ 各降 1 星后归还。
    dataAfter:datas.map(d=>d.q-1)};
  if(!team.length||team.length>4||new Set(team).size!==team.length||team.some(t=>!freeTalents(p).includes(t)))out.why='team';
  else if(!datas.length||datas.length>C.slot||datas.length!==(dataIds||[]).length)out.why='data';
  else if(computeIds.length>C.slot)out.why='compute';
  else if(p.cash<cost)out.why='cash';
  else if(comp.length!==computeIds.length||comp.some(c=>!freeCompute(p).includes(c)))out.why='compute';
  else out.valid=true;
  return out;
}
// 不能执行某个行动的原因（短文字，可多条）；空数组 = 可以执行。界面置灰按钮与测试共用。
function blockers(s,seat,a){
  const p=s.ps[seat],out=[],short=n=>out.push('资金差 ₡'+n);
  if(s.turn!==seat)out.push('不是你的回合');
  if(a.t==='bid'){const amt=a.amt==null?minBid(s):a.amt;if(p.cash<amt)short(amt-p.cash);return out}
  if(a.t==='deploy'){if(!p.shelf.length)out.push('没有候选模型');return out}
  if(s.phase==='ops'&&!s.mini&&p.ap<=0&&s.turn===seat)out.push('行动已用完');
  if(s.mini&&s.turn===seat)out.push('谈判进行中');
  if(a.t==='train'){
    const team=a.team||[],x=plan(s,seat,team,a.compute||[],a.data||[]);
    if(!team.length)out.push('缺人才');
    if(team.length>4)out.push('团队最多 4 人');
    if(!(a.data||[]).length)out.push('缺数据');
    if((a.data||[]).length>C.slot)out.push('数据最多 '+C.slot+' 份');
    if((a.compute||[]).length>C.slot)out.push('算力最多 '+C.slot+' 张');
    if(team.length&&p.cash<x.cost)short(x.cost-p.cash);
  }else if(a.t==='card'){
    const k=CARDS[a.card];
    if(p.cash<k.cost)short(k.cost-p.cash);
    else if(!canPlay(s,seat,a.card))out.push('条件：'+k.need);
  }else if(a.t==='contract'){
    if(p.contract)out.push('已持有合同');
    if(!s.offers[a.i])out.push('已被签走');
  }
  return out;
}
// 可出租的算力：对手手里没投入训练、也不是租来的算力牌。
const rentable=p=>freeCompute(p).filter(c=>c.from==null);
const rivalsWithIdle=(s,seat)=>s.ps.map((q,i)=>i).filter(i=>i!==seat&&rentable(s.ps[i]).length);
function canPlay(s,seat,card){
  const p=s.ps[seat];
  if(!CARDS[card]||!p.hand.includes(card)||p.cash<CARDS[card].cost)return false;
  switch(card){
    case 'align':case 'market':return !!p.model;
    case 'redteam':return p.jobs.length>0;
    case 'crunch':return p.jobs.some(j=>j.left>=2);
    case 'paper':return !!p.model&&p.model.cap-p.model.safe<=2;
    case 'clean':return p.data.some(d=>d.q<3);
    case 'resale':return freeCompute(p).some(c=>!c.from);
    case 'rent':return rivalsWithIdle(s,seat).length>0;
    case 'poison':return s.ps.some((q,i)=>i!==seat&&q.data.length);
  }
  return true;
}

// ---------- 轮次推进 ----------
// 合同交替出两类：性能型（能力门槛高）和可信型（对齐门槛高），门槛随轮次上涨。先到先得，签走不补。
function newOffer(s){
  const n=s.offerSeq++,r=s.round,perf=n%2===0;
  const names=perf?['算力公社 · 推理采购','回声电台 · 语音检索','无人书局 · 知识索引','离线银行 · 文档识别']:['北岸医院 · 可信部署','港务局 · 安全验收','公共档案馆 · 隐私审查','云上学堂 · 可靠评测'];
  return perf?{id:'k'+n,name:names[(n>>1)%4],cap:3+2*r,safe:Math.max(1,r),term:2,pay:6,agi:8}
             :{id:'k'+n,name:names[(n>>1)%4],cap:2+r,safe:2+r,term:2,pay:8,agi:6};
}
function startRound(s){
  s.round++;s.phase='auction';s.plays=[];s.report=null;
  const n=s.ps.length;
  // 租来的算力牌在新一轮开始前归还原主；已投入的训练照常推进。
  for(const p of s.ps)for(const c of p.compute.slice())if(c.from!=null){
    p.compute.splice(p.compute.indexOf(c),1);for(const j of p.jobs)j.compute=j.compute.filter(id=>id!==c.id);
    const owner=c.from;delete c.from;s.ps[owner].compute.push(c);
  }
  if(!s.eventDeck.length)s.eventDeck=shuffle(s,ROUND_EVENTS.map(e=>e.id));
  const evId=s.eventDeck.pop();s.ev=ROUND_EVENTS.find(e=>e.id===evId);
  moment(s,'event',-1,'轮初事件：'+s.ev.name);
  for(const p of s.ps){
    p.agi0=p.agi;p.spent=[];p.data.push({id:s.uid++,q:1});draw(s,p,2);p.promo=0;p.cloud=(ev(s,'power')?-2:0)+(perk(p,'infer')?1:0);p.ap=0;
    if(ev(s,'open'))p.data.push({id:s.uid++,q:1});
    if(nat(p,'cn')){p.data.push({id:s.uid++,q:1});if(ev(s,'natteam'))p.cash+=4;if(ev(s,'export'))p.cloud-=2}
    if(nat(p,'us')&&ev(s,'chips'))p.cloud+=2;
    if(ev(s,'bubble'))p.cash+=3;
  }
  s.order=turnOrder(s);
  s.offers=[newOffer(s),newOffer(s)];
  s.won=s.ps.map(()=>({}));
  const lots=[],dc=ev(s,'pricey')?1:ev(s,'glut')?-1:0;
  for(let i=0;i<3+(ev(s,'poach')?1:0);i++){
    if(!s.talentDeck.length)s.talentDeck.push(s.generic++);
    const id=s.talentDeck.shift();lots.push({kind:'talent',id,cost:talent(id).cost});
  }
  for(let i=0;i<(n>=3?2:1)-(ev(s,'embargo')?1:0);i++){const c=computeCard(s);lots.push({kind:'compute',card:c,cost:Math.max(1,c.v+dc)})}
  for(let i=0;i<2;i++){const x=rnd(s),q=x<.4?1:x<.8?2:3;lots.push({kind:'data',q,cost:2*q-1})}
  const order={talent:0,compute:1,data:2};
  lots.sort((a,b)=>order[a.kind]-order[b.kind]||a.cost-b.cost);
  s.lots=lots;s.lotIdx=-1;
  note(s,'第 '+s.round+' 轮开始 · 事件：'+s.ev.name);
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
function unsold(s,lot){lot.result={seat:-1};if(lot.kind==='talent')s.talentDeck.push(lot.id);note(s,lotName(lot)+' 流拍')}
function lotName(lot){return lot.kind==='talent'?talent(lot.id).name:lot.kind==='compute'?'算力 '+lot.card.v:'数据 '+lot.q+'★'}
// 一轮叫价后的推进，正式拍卖和算力拍卖共用。返回 'sold' / 'unsold' / 'open'。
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
    p.cash-=price;lot.result={seat:a.high,price};s.won[a.high][lot.kind]=true;
    if(lot.kind==='talent')p.talents.push(lot.id);
    else if(lot.kind==='compute')p.compute.push(lot.card);
    else p.data.push({id:s.uid++,q:lot.q});
    if(!s.best.lot||price>s.best.lot.price)s.best.lot={round:s.round,seat:a.high,price,name:lotName(lot)};
    note(s,who(s,a.high)+' 以 '+price+' 拍得 '+lotName(lot));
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
// 小拍卖 / 租用谈判结束：回到发起者，算作他的一次行动。
function closeMini(s,detail){
  const m=s.mini,seat=m.type==='resale'?m.seller:m.renter;
  s.plays[s.plays.length-1].detail=detail;
  note(s,who(s,seat)+' · '+CARDS[m.type].name+' · '+detail);
  s.mini=null;s.lastMini={...m,detail};
  endAction(s,seat);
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
      p.shelf.push(m);p.jobs.splice(p.jobs.indexOf(j),1);p.spent=(p.spent||[]).concat(j.compute);
      for(const d of j.data||[])if(d.q>1)p.data.push({id:d.id,q:d.q-1});
      s.reveals.push({seat,roll,gain,align,cap:m.cap,safe:m.safe});
      if(!s.best.jump||gain>s.best.jump.gain)s.best.jump={round:s.round,seat,gain,cap:m.cap};
      note(s,who(s,seat)+' 完工：D6='+roll+'，能力 +'+gain+' → '+m.cap+'，对齐 '+m.safe);
    }
  }
  s.deployQueue=s.order.filter(i=>s.ps[i].shelf.length);
  nextDeploy(s);
}
// 市占重算：能力排名 +5/3/2/1（用户迁移时翻倍），对齐排名 +3/2/1/0，营销直接加点；合计超过 100 时按比例缩减；
// 最后每家被推理容量封顶：市占最多 = 推理容量 × 5，超出部分流失。
function nextDeploy(s){
  if(s.deployQueue.length){s.turn=s.deployQueue.shift();return}
  s.shareBefore=s.ps.map(p=>p.share);
  const live=s.ps.filter(p=>p.model),capRank=ev(s,'migrate')?[10,6,4,2]:[5,3,2,1];
  const reward=(p,key,vals)=>vals[live.filter(q=>q.model[key]>p.model[key]).length]||0;
  const raw=s.ps.map(p=>p.model?p.share+reward(p,'cap',capRank)+reward(p,'safe',[3,2,1,0])+p.promo:p.share);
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
function publish(s,seat,m){
  const p=s.ps[seat],prev=p.model?p.model.cap:0;
  if(!s.moments.some(x=>x.type==='first'))moment(s,'first',seat,who(s,seat)+' 首次部署「'+m.name+'」');
  p.model={id:m.id,name:m.name,cap:m.cap,safe:m.safe};p.ver++;
  p.shelf.splice(p.shelf.indexOf(m),1);
  p.agi+=Math.max(0,m.cap-prev)*C.publish;
  for(let t=5;t<=m.cap;t+=5)if(!s.milestones.includes(t)){s.milestones.push(t);p.agi+=C.milestone;note(s,who(s,seat)+' 首达能力 '+t+'，AGI +'+C.milestone)}
  note(s,who(s,seat)+' 发布「'+m.name+'」能力 '+m.cap+' / 对齐 '+m.safe);
}
// 结算：服务市占 → 收入与 AGI；兑现合同；最后掷前沿 D20 并抽一条事件卡文案。
function settle(s){
  const before=ranks(s);
  const rows=s.ps.map((p,i)=>{
    const cap=capacity(p),served=Math.min(p.share,cap*C.serve);
    const income=Math.max(0,C.income+Math.floor(served/5)-(ev(s,'winter')?2:0)+(nat(p,'us')?1:0));
    p.cash+=income;p.agi+=Math.floor(served/(perk(p,'users')?3:10));
    if(perk(p,'safe')&&p.model&&p.model.cap-p.model.safe<=2)p.agi+=4;
    let contract=null;
    if(p.contract){
      const k=p.contract;
      if(p.model&&p.model.cap>=k.cap&&p.model.safe>=k.safe){p.cash+=k.pay;p.agi+=k.agi;contract={ok:true,pay:k.pay,agi:k.agi};p.contract=null;note(s,who(s,i)+' 兑现合同 '+k.name);moment(s,'contract',i,who(s,i)+' 兑现合同「'+k.name+'」')}
      else if(k.due<=s.round){contract={ok:false};p.contract=null;note(s,who(s,i)+' 合同到期作废')}
    }
    const raw=s.shareRaw[i];
    return {seat:i,capacity:cap,raw,served,share:p.share,capped:Math.max(0,raw-p.share),income,contract};
  });
  const fr=frontier(s),d20=1+ri(s,20);
  let event='calm';
  if(d20<=fr.faces)event='doom';
  else if(fr.seat>=0&&d20<=fr.faces+3){event='crisis';const p=s.ps[fr.seat];p.cash=Math.max(0,p.cash-3);p.share=Math.max(0,p.share-5)}
  else if(d20>=19){event='spill';for(const p of s.ps)p.cash+=2}
  const text=EVENT_TEXT[event][ri(s,EVENT_TEXT[event].length)];
  note(s,'前沿事件 D20='+d20+' · '+EVENTS[event]);
  if(event!=='calm')moment(s,event,fr.seat,'前沿事件：'+EVENTS[event]);
  rows.forEach(r=>r.agi=s.ps[r.seat].agi-s.ps[r.seat].agi0);
  const after=ranks(s);
  s.report={round:s.round,rows,d20,event,text,frontier:fr,rankBefore:before,rankAfter:after};
  s.hist.push({round:s.round,agi:s.ps.map(p=>p.agi)});
  s.ps.forEach((p,i)=>{if(p.agi>=C.warn&&!s.warned.includes(i)){s.warned.push(i);note(s,who(s,i)+' 逼近 AGI '+C.goal)}});
  s.phase='settle';s.turn=-1;
  if(event==='doom'){s.end={type:'doom',round:s.round};return}
  const top=Math.max(...s.ps.map(p=>p.agi));
  if(top>=C.goal||s.round>=C.maxRound){
    s.end={type:top>=C.goal?'win':'time',winner:after.indexOf(1),round:s.round};
    moment(s,'win',s.end.winner,who(s,s.end.winner)+' 夺冠');
  }
}

// ---------- 行动 ----------
function applyMini(s,a){
  const m=s.mini,p=s.ps[s.turn];
  if(m.type==='resale'){
    if(a.t==='bid'){const amt=a.amt==null?minBid(s):a.amt;if(amt<minBid(s)||amt>p.cash)throw Error('出价无效');m.high=s.turn;m.bid=amt}
    else if(a.t==='pass'){m.active=m.active.filter(i=>i!==s.turn);m.out.push(s.turn)}
    else throw Error('算力拍卖中只能出价或放弃');
    const r=bidStep(s,m);
    if(r==='open')return;
    const seller=s.ps[m.seller],card=seller.compute.find(c=>c.id===m.cid);
    if(r==='sold'){
      s.ps[m.high].cash-=m.bid;seller.cash+=m.bid;seller.compute.splice(seller.compute.indexOf(card),1);s.ps[m.high].compute.push(card);
      closeMini(s,'算力 '+card.v+' 以 '+m.bid+' 卖给 '+who(s,m.high));
    }else closeMini(s,'算力 '+card.v+' 流拍');
    return;
  }
  // 租用谈判：租方出价 → 出租方接受 / 还价 / 拒绝，双方合计最多报价 3 次。
  const other=s.turn===m.renter?m.owner:m.renter;
  if(a.t==='accept'){
    const renter=s.ps[m.renter],owner=s.ps[m.owner],card=owner.compute.find(c=>c.id===m.cid);
    if(renter.cash<m.amt)return closeMini(s,'租方付不起，谈判失败');
    renter.cash-=m.amt;owner.cash+=m.amt;owner.compute.splice(owner.compute.indexOf(card),1);card.from=m.owner;renter.compute.push(card);
    m.history.push({seat:s.turn,t:'accept'});
    closeMini(s,'以 '+m.amt+' 租到 '+who(s,m.owner)+' 的算力 '+card.v);
  }else if(a.t==='reject'){m.history.push({seat:s.turn,t:'reject'});closeMini(s,who(s,s.turn)+' 拒绝，谈判破裂')}
  else if(a.t==='counter'){
    if(m.history.length>=3)throw Error('报价次数已用完');
    if(!(a.amt>=0))throw Error('还价无效');
    m.amt=Math.floor(a.amt);m.history.push({seat:s.turn,t:'offer',amt:m.amt});s.turn=other;
  }else throw Error('谈判中只能接受、还价或拒绝');
}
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
    if(s.mini){applyMini(s,a);return s}
    let title,detail='',extra=0,mini=null,target=null;
    if(a.t==='train'){
      const x=plan(s,seat,a.team||[],a.compute||[],a.data||[]);
      if(!x.valid)throw Error('训练配置无效：'+x.why);
      // 数据锁进项目，完工后按损耗归还。
      p.cash-=x.cost;const used=p.data.filter(d=>a.data.includes(d.id));p.data=p.data.filter(d=>!a.data.includes(d.id));
      p.jobs.push({team:a.team.slice(),compute:a.compute.slice(),data:used,plan:x,left:x.rounds,red:0});
      title='开训';detail=a.team.length+' 人 · 算力 '+x.C+' · 数据 '+x.q+'★ · '+x.rounds+' 轮';
    }else if(a.t==='card'){
      if(!canPlay(s,seat,a.card))throw Error('不能打出 '+a.card);
      // 先校验目标，再扣费。
      if(a.card==='resale'&&!freeCompute(p).some(c=>c.id===a.cid&&!c.from))throw Error('选一张自己的闲置算力牌');
      if(a.card==='rent'&&!(rivalsWithIdle(s,seat).includes(a.target)&&rentable(s.ps[a.target]).some(c=>c.id===a.cid)&&a.amt>=0&&a.amt<=p.cash))throw Error('租用目标或出价无效');
      if(a.card==='poison'&&!(a.target!==seat&&s.ps[a.target]&&s.ps[a.target].data.length))throw Error('选一家有数据的对手');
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
        case 'poison':{
          const t=s.ps[a.target],d=t.data.reduce((b,d)=>d.q>b.q?d:b);target=a.target;
          if(d.q<=1){t.data.splice(t.data.indexOf(d),1);detail='→ '+who(s,a.target)+' 的 1★ 数据作废'}
          else{d.q--;detail='→ '+who(s,a.target)+' 的数据 '+(d.q+1)+'★ → '+d.q+'★'}
          break;
        }
        case 'resale':{
          const c=p.compute.find(c=>c.id===a.cid),active=s.ps.map((_,i)=>i).filter(i=>i!==seat&&s.ps[i].cash>=c.v);
          mini={type:'resale',seller:seat,cid:c.id,card:{...c},cost:c.v,high:-1,bid:0,active,out:s.ps.map((_,i)=>i).filter(i=>!active.includes(i))};
          detail='算力 '+c.v;break;
        }
        case 'rent':{
          const c=s.ps[a.target].compute.find(c=>c.id===a.cid);
          mini={type:'rent',renter:seat,owner:a.target,cid:c.id,card:{...c},amt:Math.floor(a.amt),history:[{seat,t:'offer',amt:Math.floor(a.amt)}]};
          target=a.target;detail='向 '+who(s,a.target)+' 出价 '+Math.floor(a.amt);break;
        }
      }
    }else if(a.t==='sell'){
      const k=p.hand.indexOf(a.card);if(k<0)throw Error('手里没有这张牌');
      p.hand.splice(k,1);p.discard.push(a.card);p.cash+=C.sell;title='变卖';detail=CARDS[a.card].name;
    }else if(a.t==='contract'){
      const k=s.offers[a.i];if(!k||p.contract)throw Error('不能签约');
      p.contract={...k,due:s.round+k.term-1};s.offers[a.i]=null;title='签约';detail=k.name;
    }else if(a.t==='end'){title='收手'}
    else throw Error('操作阶段无此行动');
    s.plays.push({seat,t:a.t,card:a.card,title,detail,target});
    note(s,who(s,seat)+' · '+title+(detail?' · '+detail:''));
    p.ap=a.t==='end'?0:Math.max(0,p.ap-1+extra);
    if(mini){
      s.mini=mini;
      if(mini.type==='rent'){s.turn=mini.owner;return s}
      s.turn=seat;const r=bidStep(s,mini);
      if(r==='unsold')closeMini(s,'算力 '+mini.card.v+' 无人出价，流拍');
      return s;
    }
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
  else if(lot.kind==='compute')v+=computeTotal(p)<6+p.share/5?2:0;
  else v+=p.data.filter(d=>d.q>1).length<1?2:0;
  return Math.min(v,p.cash-3);
}
// 电脑留够推理容量：服务当前市占再多 2 点算力的余量。
const reserveNeed=p=>Math.ceil(p.share/C.serve)+2;
// 出租方给一张算力牌的心理价：牌面数字，若租走会让自己推理不足再加牌面数字。
function rentValue(s,seat,cid){
  const p=s.ps[seat],c=p.compute.find(c=>c.id===cid);
  return c.v+(capacity(p)-c.v<Math.ceil(p.share/C.serve)?c.v:0);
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
  const m=s.mini;
  if(m&&m.type==='resale'){const need=minBid(s);return need<=Math.min(m.card.v+(computeTotal(p)<6?1:0),p.cash-3)?{t:'bid',amt:need}:{t:'pass'}}
  if(m){
    const last=m.history[m.history.length-1];
    if(seat===m.owner){
      const val=rentValue(s,seat,m.cid);
      if(m.amt>=val)return {t:'accept'};
      return m.history.length<3?{t:'counter',amt:val}:{t:'reject'};
    }
    const will=Math.min(m.card.v+1,p.cash-2);
    if(m.amt<=will)return {t:'accept'};
    return m.history.length<3&&last.seat!==seat?{t:'counter',amt:Math.max(0,will)}:{t:'reject'};
  }
  const can=c=>canPlay(s,seat,c);
  const gap=p.model?p.model.cap-p.model.safe:0;
  if(can('align')&&gap>=3)return {t:'card',card:'align'};
  if(can('paper'))return {t:'card',card:'paper'};
  const ft=freeTalents(p),fc=freeCompute(p).sort((a,b)=>a.v-b.v);
  // 训练算力不够时先租一张。
  const spare=fc.reduce((n,c)=>n+c.v,0)-reserveNeed(p);
  if(can('rent')&&ft.length&&p.jobs.length<2&&spare<2&&p.cash>=6){
    const opts=rivalsWithIdle(s,seat).flatMap(i=>rentable(s.ps[i]).map(c=>({i,c}))).sort((a,b)=>b.c.v-a.c.v);
    const o=opts[0];return {t:'card',card:'rent',target:o.i,cid:o.c.id,amt:Math.min(Math.ceil(o.c.v/2)+1,p.cash-3)};
  }
  if(ft.length&&p.data.length&&p.jobs.length<2){
    const sum=t=>{const x=talent(t);return x.eng+x.res+x.safe};
    let team=ft.slice().sort((a,b)=>sum(b)-sum(a)).slice(0,4);
    const data=p.data.slice().sort((a,b)=>b.q-a.q).slice(0,C.slot).map(d=>d.id);
    let kept=0;let train=[];
    for(const c of fc){if(kept<reserveNeed(p)&&kept+c.v<=reserveNeed(p)+2)kept+=c.v;else train.push(c.id)}
    if(!train.length&&fc.length&&!p.model)train.push(fc[fc.length-1].id);
    train=train.slice(-C.slot);
    while(team.length&&!plan(s,seat,team,train,data).valid)team.pop();
    if(team.length)return {t:'train',team,compute:train,data};
  }
  if(!p.contract&&p.model){
    const i=s.offers.findIndex(k=>k&&k.cap<=p.model.cap+(p.jobs.length?3:0)&&k.safe<=p.model.safe+1);
    if(i>=0)return {t:'contract',i};
  }
  if(can('poison')){
    const rivals=s.ps.map((q,i)=>i).filter(i=>i!==seat&&s.ps[i].data.some(d=>d.q>=2)).sort((a,b)=>s.ps[b].agi-s.ps[a].agi);
    if(rivals.length&&s.ps[rivals[0]].agi>=p.agi)return {t:'card',card:'poison',target:rivals[0]};
  }
  if(can('resale')&&p.cash<4){const c=fc.filter(c=>!c.from);if(c.length&&capacity(p)-c[0].v>=reserveNeed(p))return {t:'card',card:'resale',cid:c[0].id}}
  const want={fund:p.cash<7,cloud:p.share>serveCap(p),align:gap>=2,rent:false,resale:false,poison:false};
  for(const c of ['fund','crunch','redteam','market','cloud','hunt','review','clean','align'])if(can(c)&&want[c]!==false)return {t:'card',card:c};
  if(p.cash<4&&p.hand.length)return {t:'sell',card:p.hand[0]};
  return {t:'end'};
}

const Rules={create,apply,bot,plan,blockers,canPlay,NATIONS,minBid,frontier,ranks,turnOrder,freeTalents,freeCompute,computeTotal,capacity,serveCap,rentable,doomFaces,dataQ,talent,lotName,rentValue,
  FIRMS,TALENTS,CARDS,ROUND_EVENTS,EVENTS,EVENT_TEXT,KINDS,C,PHASES};
if(typeof module!=='undefined'&&module.exports)module.exports=Rules;else this.Rules=Rules;
}).call(typeof window!=='undefined'?window:globalThis);

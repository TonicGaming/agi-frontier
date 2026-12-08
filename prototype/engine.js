// The state contains only serializable data, including the random generator.
const Rules = (() => {
  const firms = [
    ['Inhumane','非人研究所','首位顶尖人才减免 3 资金','星'],
    ['CloseAI','闭源会','额外 5 初始资金','潮'],
    ['gRot','烂梗云','永久增加 1 个算力位','北'],
    ['DeepPeek','深窥科技','自带 1 份行业数据','棱'],
    ['GemInEye','双子眼','开局部署能力 2 的模型','双'],
    ['MetaMates','元友会','自带一份 3 星数据','元'],
    ['Mistrial','风审所','开局模型对齐 3','风'],
    ['PerpleXed','困惑搜索','每次训练的研究加值 +1','惑'],
    ['Hugging Fiasco','抱抱翻车社','开源模型被采用时获 6 AGI','抱'],
    ['Qwack','千问鸭','营销牌增加 4 点市占','鸭'],
    ['Moonshort','月之近面','训练团队额外获得 1 工程','月'],
    ['NVIDEA','英伟点子','时租一次获得 2 个算力位','芯']
  ];
  const phases = ['筹备','操作','部署','结算'];
  const defaults = { goal:100, points:3, cash:14, capitalBonus:5, discount:3, breakthrough:18, milestone:8, publication:3, researchTarget:6 };
  const talent=(name,role,cost,eng,res,guard,portrait)=>({name,role,cost,eng,res,guard,portrait,type:'人才'});
  const junior=talent('驻场团队','通才',0,1,1,1,-1);
  const assets=[
    talent('黄任算','首席工程师',4,4,1,1,0),talent('杰弗里·辛算','首席研究员',6,1,4,1,1),
    talent('达莉娅·安可控','首席安全官',5,1,1,4,2),talent('林纳斯·托管兹','集群架构师',4,3,2,1,3),
    talent('李非非','推理研究员',4,1,3,2,4),talent('简·莱核','可靠性工程师',4,2,1,3,5),
    ...[1,2,3,4].map((units,i)=>({type:'算力',name:['边缘节点','并行阵列','计算集群','超算中心'][i],cost:[2,3,5,7][i],units})),
    ...[1,2,3].map((quality,i)=>({type:'数据',name:['公开语料','专家标注集','审校金标准'][i],quality,cost:[1,3,5][i]}))
  ];
  // Alternate lots keep all three markets supplied without duplicating a displayed card.
  assets.push({type:'数据',name:'行业样本库',quality:2,cost:3},
    {type:'数据',name:'检验题库',quality:3,cost:5},
    {type:'算力',name:'推理阵列',units:3,cost:4},{type:'算力',name:'训练机柜',units:4,cost:6});
  // Nonnegative IDs beyond baseCount already identify contractors in saved games.
  // Expansion catalogue IDs descend from -2; -1 is the resident team.
  const expansion=[
    talent('梁文算','并行系统专家',6,4,2,1,6),talent('艾达·调参斯','编译器工程师',4,3,1,2,7),
    talent('辛格·有解','优化理论研究员',6,2,4,1,8),talent('凯文·缓存','推理加速工程师',4,2,3,1,9),
    talent('诺拉·验真','评测科学家',5,1,3,3,10),talent('图灵·有界','形式验证专家',6,1,2,4,11)
  ];
  const catalogue=assets.map((_,i)=>i).concat(expansion.map((_,i)=>-2-i));
  const baseCount=assets.length;
  const marketTypes=['人才','算力','数据'];
  function asset(k){
    if(k<=-2)return expansion[-2-k];
    if(k<baseCount)return assets[k];
    const n=k-baseCount,profile=assets[n%6];
    return {...profile,name:profile.role+' · 外聘 '+(n+1)};
  }
  function fillMarket(s,type,exclude=-1){
    const row=s.stalls[type];
    const owned=type==='人才'?new Set(s.ps.flatMap(p=>p.staff)):new Set();
    while(row.length<4){
      const pool=catalogue.filter(i=>asset(i).type===type&&!row.includes(i)&&!owned.has(i)&&i!==exclude);
      row.push(pool.length?pool[Math.floor(random(s)*pool.length)]:baseCount+s.reserve++);
    }
    row.sort((a,b)=>asset(a).cost-asset(b).cost||a-b);
  }
  const offerNames={contract:['算力公社 · 推理采购','离线银行 · 文档识别','回声电台 · 语音检索','无人书局 · 知识索引'],audit:['北岸医院 · 可信部署','公共档案馆 · 隐私审查','港务局 · 安全验收','云上学堂 · 可靠评测']};
  function nextOffer(s,id){
    const n=s.offerSeq[id]++,audit=id==='audit';
    return {name:offerNames[id][n%4],cap:(audit?Math.ceil(s.round/2):2+s.round)+(n%2),
      safe:audit?2+s.round:Math.ceil(s.round/2),money:(audit?5:7)+n%2,points:audit?4:6,term:audit?2:3};
  }
  const trainingRoutes={train:[5,0],scale:[9,2],hybrid:[8,2],tune:[4,0]};
  const kind=id=>id.split(':')[0];
  const isTraining=id=>Object.hasOwn(trainingRoutes,id)||id.startsWith('reuse');
  function plan(p,route,staff,units,quality){
    const t=asset(staff)||junior;
    const [work,bonus]=trainingRoutes[route]||trainingRoutes.tune;
    const res=t.res+Number(p.f===7);
    const rounds=Math.max(1,Math.ceil(work/(units+t.eng+Number(p.f===10))));
    const gain=roll=>Math.max(1,Math.floor((roll+quality+res+bonus)/3));
    const safety=Math.floor((quality+t.guard)/3);
    return {staff,units,quality,rounds,safety,low:gain(1),high:gain(6),bonus,res};
  }
  function allocateMarket(s){
    const rewards=(key,values,p)=>values[s.ps.filter(q=>q[key]>p[key]).length];
    const raw=s.ps.map(p=>p.share+p.promo+rewards('cap',[5,3,2,1],p)+rewards('safe',[3,2,1,0],p));
    const sum=raw.reduce((a,b)=>a+b,0);
    const exact=raw.map(n=>sum>100?n*100/sum:n);
    const whole=exact.map(Math.floor);
    const order=s.order.slice().sort((a,b)=>(exact[b]-whole[b])-(exact[a]-whole[a]));
    const left=Math.min(sum,100)-whole.reduce((a,b)=>a+b,0);
    for(const seat of order.slice(0,left))whole[seat]++;
    s.ps.forEach((p,i)=>{p.share=whole[i];p.promo=0});
  }
  function random(s){ s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0; return s.rng/4294967296 }
  function note(s,msg){s.log.unshift('R'+s.round+' · '+msg);s.log.length=Math.min(60,s.log.length)}
  function create(ids=[0,1,2,3],seed=1,config={}){
    if(ids.length<2||ids.length>4||new Set(ids).size!==ids.length||ids.some(i=>!firms[i])) throw Error('请选择 2–4 家不同公司');
    const c={...defaults,...config};
    const s={c,edition:3,rng:seed>>>0,round:0,ps:ids.map(f=>({f,cash:c.cash+(f===1?c.capitalBonus:0),data:+(f===3),rep:f===0,talent:0,cap:f===4?2:1,safe:f===6?3:1,purchases:[],staff:[-1],capacity:1+Number(f===2),samples:f===5?[3]:f===3?[2]:[],promo:0,version:0,share:0,score:0,lease:0,jobs:[],ready:[],open:0,contract:null})),milestones:[],science:0,log:[],end:null,first:[],policy:0};
    start(s);return s
  }
  const cardNames = {
    train:'基础架构', align:'安全评测', scale:'规模扩展', hybrid:'联合训练', tune:'行业微调',
    rent:'计算时租', marketing:'产品发布会', finance:'融资路演', contract:'企业委托',
    audit:'可信部署', open:'开放权重', lobby:'采购听证', research:'千禧年攻关'
  };
  function deal(s,p){
    const first=!p.hand;
    if(first){p.hand=['train','align'];p.deck=Object.keys(cardNames).filter(id=>!p.hand.includes(id));p.discard=[]}
    p.deck??=Object.keys(cardNames).filter(id=>!p.hand.includes(id));p.discard??=[];
    for(let i=0;i<(first?3:2);i++){
      if(!p.deck.length)p.deck=p.discard.splice(0);
      if(!p.deck.length)p.deck=Object.keys(cardNames);
      p.hand.push(p.deck.splice(Math.floor(random(s)*p.deck.length),1)[0]);
    }
  }
  function restore(s){
    if(s.edition!==3){
      const ids=[1,8,11,0,7,12];
      s.market=s.market.map(k=>ids[k]);if(s.auction)s.auction.k=ids[s.auction.k];
      const sum=s.ps.reduce((n,p)=>n+p.share,0);
      for(const p of s.ps){
        p.staff=[-1,...[0,1,2,3,4,5].slice(0,p.talent)];
        p.samples=Array(p.data??0).fill(2).concat(1);p.data=p.samples.length;
        p.capacity=1+Number(p.f===2);p.version=0;p.promo=0;
        p.share=sum?Math.floor(100*p.share/sum):0;
        p.ready=p.ready.map(cap=>({cap,safe:p.safe}));
        for(const j of p.jobs)Object.assign(j,{staff:-1,quality:1,res:1,bonus:0,baseSafe:p.safe,safety:0,start:s.round,rounds:Math.max(1,j.due-s.round+1)});
      }
      s.offers={contract:{name:'算力公社 · 推理采购',cap:s.round+2,safe:1,money:7,points:6,term:3},audit:{name:'北岸医院 · 可信部署',cap:1,safe:s.round+2,money:5,points:4,term:2}};
      s.edition=3;
    }
    for(const p of s.ps)if(!Array.isArray(p.hand))deal(s,p);
    s.reserve??=0;
    s.offerSeq??={contract:1,audit:1};
    for(const id of ['contract','audit'])if(!s.offers[id])s.offers[id]=nextOffer(s,id);
    if(!s.stalls){
      s.marketType=s.auction?asset(s.auction.k).type:marketTypes[(s.round-1)%3];
      s.stalls=Object.fromEntries(marketTypes.map(t=>[t,s.market.filter(k=>asset(k).type===t)]));
      for(const type of marketTypes)fillMarket(s,type);
    }
    s.market=s.stalls[s.marketType];
    for(const p of s.ps){p.purchases??=[];p.discard??=[];p.deck??=Object.keys(cardNames).filter(id=>!p.hand.includes(id))}
    s.plays??=[];
    return s;
  }
  function start(s){
    s.round++;s.phase=0;s.auction=null;s.first=[];s.ps.forEach(p=>{p.eligible=true;p.ap=s.c.points;p.lease=0;p.samples.push(1);p.data=p.samples.length;deal(s,p)});
    s.order=s.ps.map((_,i)=>i).sort((a,b)=>s.ps[b].score-s.ps[a].score || ((a+s.ps.length-s.round%s.ps.length)%s.ps.length)-((b+s.ps.length-s.round%s.ps.length)%s.ps.length));
    s.reserve??=0;
    s.stalls??=Object.fromEntries(marketTypes.map(t=>[t,[]]));
    for(const t of marketTypes)fillMarket(s,t);
    s.marketType=marketTypes[0];s.market=s.stalls[s.marketType];
    s.offerSeq??={contract:0,audit:0};
    s.offers??={contract:nextOffer(s,'contract'),audit:nextOffer(s,'audit')};
    s.turn=s.order[0];note(s,'新一轮市场开放')
  }
  const who=(p)=>firms[p.f][0];
  const elite=a=>a.type==='人才'&&Math.max(a.eng,a.res,a.guard)>=4;
  const discount=(s,p,k)=>p.rep&&elite(asset(k))?s.c.discount:0;
  const slots=p=>p.capacity+p.lease-p.jobs.reduce((n,j)=>n+j.units,0);
  function points(s,i,n){const p=s.ps[i];p.score+=n;if(p.score>=s.c.goal&&!s.first.includes(i))s.first.push(i)}
  function risk(p){const gap=Math.max(0,p.cap-p.safe);return {gap,doom:gap>=3?Math.min(4,Math.floor(gap/3)):0,bad:Math.min(12,5+gap),good:4}}
  function frontier(s){return s.ps.reduce((best,p,i)=>p.cap>s.ps[best].cap||p.cap===s.ps[best].cap&&p.safe<s.ps[best].safe?i:best,0)}
  function options(s){
    if(s.end)return [];const p=s.ps[s.turn],a=s.auction,opts=[];
    function add(id,label,detail=''){opts.push({id,label,detail})}
    if(s.phase===0){
      if(a){if(p.cash+discount(s,p,a.k)>a.bid)add('bid','加价至 '+(a.bid+1),'中标后付款');add('pass','退出本场竞价')}
      else {for(const k of s.market)if(p.cash+discount(s,p,k)>=asset(k).cost)add('lot'+k,asset(k).name,asset(k).type+' · '+asset(k).cost+' 起拍');add('skip','结束本市场采购','保留资金')}
    }else if(s.phase===1){
      const routes=[...new Set(p.hand.filter(id=>isTraining(id)))];
      if(p.hand.includes('open'))s.ps.forEach((q,i)=>{if(q.open>p.cap)routes.push('reuse'+i)});
      if(p.cash>=2)for(const route of routes){
        for(const staff of p.staff.filter(t=>!p.jobs.some(j=>j.staff===t))){
          for(let units=1;units<=Math.min(slots(p),4);units++){
            for(const quality of new Set(p.samples)){
              const x=plan(p,route,staff,units,quality);
              add([route,staff,units,quality].join(':'),cardNames[route]||'开源衍生训练',
                (asset(staff)||junior).name+' · '+units+' 算力 · '+quality+'★ · '+x.rounds+' 轮 · 能力 +'+x.low+'–'+x.high+' / 对齐 +'+x.safety);
            }
          }
        }
      }
      if(p.cash>=2)add('rent','租用基础算力','2 资金 · 可开 '+(p.f===11?2:1)+' 个训练位');
      if(p.cash>=1)add('align','模型对齐','1 资金 · 对齐 +2');
      if(p.cash>=2)add('marketing','市场营销','2 资金 · 部署时市占 +'+(p.f===9?4:2)+' 点');
      add('finance','融资','资金 +4');
      if(!p.contract)for(const [id,c] of Object.entries(s.offers)){
        if(c)add(id,c.name,c.term+' 轮内达到能力 '+c.cap+' / 对齐 '+c.safe+' · 资金 +'+c.money+' / AGI +'+c.points);
      }
      if(p.cap>p.open)add('open','开源当前模型','开放能力 '+p.cap+' · 被采用时获得 '+(p.f===8?6:3)+' 分');

      if(!s.policy&&p.cash>=2)add('lobby','游说安全采购','2 资金 · 本轮对齐达标的公司收入 +3');
      if(p.cap>=s.c.researchTarget+s.science&&p.cash>=3)add('research','攻坚科研难题','3 资金 · 首破 +'+s.c.breakthrough+' 分，人才提高成功率');
    }else if(s.phase===2){
      p.ready.forEach((v,i)=>{if(v.cap>p.cap||v.safe>p.safe)add('deploy'+i,'发布能力 '+v.cap+' 的模型','对齐 '+v.safe+' · 取代已部署模型')});
      add('hold',p.ready.length?'保留成果，结束部署':'完成部署','未发布成果可存至下轮')
    }else add('settle','结算本轮','发放收入、兑现合同、掷事件骰');
    if(s.phase!==1)return opts;
    const hand=new Set(p.hand);
    const available=opts.filter(o=>hand.has(o.id.startsWith('reuse')?'open':kind(o.id)));
    for(const card of hand){
      if(card!=='finance')available.push({id:'fund_'+card,label:cardNames[card],detail:'转作融资 · 资金 +4'});
    }
    available.push({id:'skipAction',label:'放弃本次行动',detail:'消耗 1 个行动点，保留手牌'});
    return available;
  }
  function procurement(s){
    const i=s.order.find(i=>s.ps[i].eligible);if(i!==undefined&&s.market.length){s.turn=i;return}
    const next=marketTypes[marketTypes.indexOf(s.marketType)+1];
    if(next){
      s.marketType=next;s.market=s.stalls[next];s.ps.forEach(p=>{p.eligible=true});
      s.turn=s.order[0];note(s,next+'市场开拍');return;
    }
    s.phase=1;s.turn=s.order[0]
  }
  function transfer(s,p,amount,reason){
    if(!amount)return;
    const before=p.cash;
    p.cash+=amount;
    s.events.cash.push({seat:s.ps.indexOf(p),before,after:p.cash,amount,reason});
  }
  function bidTurn(s){
    const a=s.auction;const candidates=a.active.filter(i=>i!==a.high&&s.ps[i].cash+discount(s,s.ps[i],a.k)>a.bid);
    if(candidates.length){s.turn=candidates.sort((a,b)=>((a-s.turn-1+s.ps.length)%s.ps.length)-((b-s.turn-1+s.ps.length)%s.ps.length))[0];return}
    const p=s.ps[a.high],item=asset(a.k),cost=a.bid-discount(s,p,a.k);
    transfer(s,p,-cost,'竞拍付款');
    const sale={seat:a.high,k:a.k,bid:a.bid,paid:cost,round:s.round};
    p.purchases.push({...sale});
    s.events.sale=sale;s.lastSale=sale;p.eligible=false;
    if(item.type==='人才'){p.staff.push(a.k);p.talent++;if(discount(s,p,a.k))p.rep=false}else if(item.type==='算力')p.capacity+=item.units;else {p.samples.push(item.quality);p.data=p.samples.length};
    note(s,who(p)+'以 '+cost+' 拍得'+item.name);s.market.splice(s.market.indexOf(a.k),1);s.stalls[s.marketType]=s.market;fillMarket(s,s.marketType,a.k);s.auction=null;procurement(s)
  }
  function deployPhase(s){
    s.phase=2;s.turn=s.order[0];
    for(const p of s.ps){for(const j of p.jobs.filter(j=>j.due<=s.round)){
      const roll=1+Math.floor(random(s)*6);
      const gain=Math.max(1,Math.floor((roll+j.quality+j.res+j.bonus)/3));
      const model={cap:j.base+gain,safe:j.baseSafe+j.safety,roll,gain};
      p.ready.push(model);
      note(s,who(p)+'完成'+j.name+'：D6='+roll+'，能力 +'+gain+' → '+model.cap+'，对齐 '+model.safe);

    }p.jobs=p.jobs.filter(j=>j.due>s.round)}
  }
  function settle(s){

    s.ps.forEach((p,i)=>{transfer(s,p,2+Math.floor(p.share/8),'经营收入');if(s.policy&&p.safe>=p.cap)transfer(s,p,3,'安全采购补贴');
      if(p.contract){const c=p.contract;if(p.cap>=c.cap&&p.safe>=c.safe){transfer(s,p,c.money,'合同回款');points(s,i,c.points);p.contract=null;note(s,who(p)+'交付企业合同，收入 +'+c.money+'、得分 +'+c.points)}
      else if(c.due<=s.round){p.contract=null;note(s,who(p)+'的合同到期')}}
    });
    const lead=frontier(s),p=s.ps[lead],r=risk(p),d=1+Math.floor(random(s)*20);
    const event=d<=r.doom?'失控 · 全人类灭绝':d<=r.doom+r.bad?'信任危机 · 前沿公司损失 3 资金':d>20-r.good?'科研外溢 · 全体获得 2 资金':'平稳运行';
    note(s,who(p)+'触发事件，D20 = '+d+'，'+event);
    if(d<=r.doom){s.end={type:'doom'};return}
    if(d<=r.doom+r.bad)transfer(s,p,-Math.min(p.cash,3),'信任危机');else if(d>20-r.good)s.ps.forEach(q=>transfer(s,q,2,'科研外溢'));
    if(s.first.length){s.end={type:'win',winner:s.first[0]};return}
    s.policy=0;start(s)
  }
  function resolve(s,id){
    const opt=options(s).find(o=>o.id===id);if(!opt)throw Error('非法行动 '+id);
    const p=s.ps[s.turn],i=s.turn;
    if(s.phase===0){if(id==='skip'){p.eligible=false;procurement(s);return}
      if(id.startsWith('lot')){const k=+id.slice(3);s.auction={k,high:i,bid:asset(k).cost,active:s.order.filter(n=>s.ps[n].eligible)}}
      else if(id==='bid'){s.auction.high=i;s.auction.bid++}else s.auction.active=s.auction.active.filter(n=>n!==i);
      bidTurn(s);return}
    if(s.phase===3){settle(s);return}
    if(s.phase===2){
      if(id!=='hold'){const v=p.ready[+id.slice(6)],delta=Math.max(0,v.cap-p.cap);p.cap=v.cap;p.safe=v.safe;p.version++;p.ready.splice(+id.slice(6),1);points(s,i,delta*s.c.publication);
        for(let m=4;m<=v.cap;m+=4)if(!s.milestones.includes(m)){s.milestones.push(m);points(s,i,s.c.milestone);note(s,who(p)+'首达能力 '+m)}
        note(s,who(p)+'发布能力 '+v.cap+' 的模型')}
      const next=s.order.indexOf(i)+1;if(next===s.order.length){allocateMarket(s);s.phase=3;s.turn=0}else s.turn=s.order[next];return
    }
    const used=id.startsWith('fund_')?id.slice(5):id.startsWith('reuse')?'open':kind(id);
    if(id!=='skipAction'){
      p.hand.splice(p.hand.indexOf(used),1);
      p.discard.push(used);
    }
    note(s,who(p)+' · '+opt.label);
    if(id.startsWith('fund_'))id='finance';
    if(isTraining(kind(id))){
      const [route,t,u,q]=id.split(':');
      const x=plan(p,route,+t,+u,+q);
      const reuse=route.startsWith('reuse'),base=reuse?s.ps[+route.slice(5)].open:p.cap;
      if(reuse){const author=+route.slice(5);points(s,author,s.ps[author].f===8?6:3)}
      p.samples.splice(p.samples.indexOf(+q),1);
      const purchased=p.purchases.find(receipt=>!receipt.used&&asset(receipt.k).quality===+q);
      if(purchased)purchased.used=true;
      p.data=p.samples.length;transfer(s,p,-2,'开训');
      p.jobs.push({...x,name:opt.label,base,baseSafe:p.safe,start:s.round,due:s.round+x.rounds-1});
    }else switch(id){
      case 'rent':transfer(s,p,-2,'算力时租');p.lease+=p.f===11?2:1;break;
      case 'align':transfer(s,p,-1,'安全评测');p.safe+=2;break;
      case 'marketing':transfer(s,p,-2,'市场营销');p.promo+=p.f===9?4:2;break;
      case 'finance':transfer(s,p,4,'融资到账');break;
      case 'contract':case 'audit':p.contract={...s.offers[id],due:s.round+s.offers[id].term-1};s.offers[id]=nextOffer(s,id);break;
      case 'open':p.open=p.cap;break;
      case 'lobby':transfer(s,p,-2,'采购听证');s.policy=1;break;
      case 'research':{transfer(s,p,-3,'科研投入');const roll=1+Math.floor(random(s)*6);if(roll>=Math.max(2,5-Math.max(...p.staff.map(t=>(asset(t)||junior).res)))){points(s,i,s.c.breakthrough);s.science+=2;note(s,'科研首破！+'+s.c.breakthrough+' AGI')}else note(s,'科研未突破，骰 '+roll);break}
    }
    p.ap--;const next=s.order[(s.order.indexOf(i)+1)%s.order.length];if(s.ps[next].ap)s.turn=next;else deployPhase(s)
  }
  function apply(s,id){
    const seat=s.turn,p=s.ps[seat],option=options(s).find(o=>o.id===id);
    if(!option)throw Error('非法行动 '+id);
    const before={cash:p.cash,score:p.score,safe:p.safe,cap:p.cap,share:p.share};
    const round=s.round,phase=s.phase,oldAuction=s.auction?.k;
    s.events={cash:[],sale:null};
    resolve(s,id);
    const changes=[];
    for(const [key,label] of Object.entries({cash:'资金',score:'AGI',safe:'对齐',cap:'能力',share:'市占率'})){
      const delta=p[key]-before[key];
      if(delta)changes.push(label+' '+(delta>0?'+':'')+delta);
    }
    let effect=changes.join(' · ') || option.detail || option.label;
    if(phase===0&&s.auction)effect=who(s.ps[s.auction.high])+' 领价 '+s.auction.bid;
    if(phase===0&&!s.auction&&id!=='skip')effect=s.log.find(v=>v.includes('拍得'))||effect;
    if(isTraining(kind(id)))effect=option.detail;
    if(id==='research')effect=s.log.find(v=>/科研首破|科研未突破/.test(v))||effect;
    if(phase===1&&id.startsWith('fund_'))effect='转作融资 · '+effect;
    if(phase===3)effect=s.log.find(v=>v.includes('触发事件'))||effect;
    const title=phase===1?(id.startsWith('reuse')?option.label:cardNames[kind(id.replace('fund_',''))]||option.label):option.label;
    s.plays??=[];
    s.plays.unshift({seat,round,phase,id,title,effect,detail:option.detail,lot:oldAuction,sale:s.events.sale,transactions:s.events.cash});
    s.plays.length=Math.min(48,s.plays.length);
    return s.events;
  }
  function bot(s){
    const p=s.ps[s.turn],opts=options(s),noise=o=>((Math.imul(s.rng^(s.round*31+p.f*119+o.id.split('').reduce((n,c)=>n*31+c.charCodeAt(0)|0,0)),2654435761)>>>0)%100)/100;
    function weight(o){const id=o.id.startsWith('fund_')?'finance':kind(o.id);if(id==='skipAction')return -10;if(id==='bid')return s.auction.bid<Math.min(p.cash-1,asset(s.auction.k).cost+2)?4:-1;
      if(id.startsWith('lot'))return p.cash<4? -1:2+(asset(+id.slice(3)).type==='人才'&&p.talent<1?2:0);
      if(id.startsWith('deploy'))return 20+p.ready[+id.slice(6)].cap;if(isTraining(id)){
        const [,t,u,q]=o.id.split(':').map(Number);
        const x=plan(p,id,t,u,q);
        return (p.jobs.length?2:8)+x.high*.25-x.rounds*.5+(id.startsWith('reuse')?2:0);
      }
      return ({align:p.cap-p.safe>=2?10:p.contract&&p.safe<p.contract.safe?8:1,hybrid:p.jobs.length?1:8,scale:p.jobs.length?1:6,train:p.jobs.length?0:6,tune:p.jobs.length?1:7,research:8,contract:5,finance:p.cash<3?9:0,marketing:2,open:2,rent:0,lobby:1})[id]??0}
    return opts.reduce((a,b)=>weight(b)+noise(b)>weight(a)+noise(a)?b:a).id
  }
  return {create,restore,apply,options,bot,cardNames,plan,junior,asset,elite,marketTypes,allocateMarket,kind,isTraining,firms,assets,phases,defaults,risk,frontier,slots}
})();
if(typeof module!=='undefined')module.exports=Rules;

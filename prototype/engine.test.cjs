const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('./engine.js');
const I=require('./i18n.js');

// 全员放弃拍卖，直接进入操作阶段；去掉轮初事件，让数值可预期。
function toOps(s){s.ev=null;while(s.phase==='auction')R.apply(s,{t:'pass'});return s}
// 跳到部署阶段末尾：下一次 apply 发布或雪藏后立即结算。
function lastDeploy(s,seat){s.ev=null;s.ps.forEach(p=>p.cloud=0);s.phase='deploy';s.deployQueue=[];s.turn=seat;return s}
const card=(id,v)=>({id,v,suit:'♠'});

test('算力点数不设上限（每槽最多 4 张）：越多工期越短、增幅越高；没投入的算力是推理容量', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const p=s.ps[s.turn];p.cloud=0;
  p.compute=[1,2,3,4,5,6].map(v=>card(900+v,v));p.compute[5].v=9;
  p.data=[{id:950,q:5}];const d=[950];
  const slow=R.plan(s,s.turn,[-1],[901],d), fast=R.plan(s,s.turn,[-1],[903,904,905,906],d);
  assert.ok(fast.valid&&fast.C===21);
  assert.ok(fast.rounds<slow.rounds);
  assert.ok(fast.gains[3]>slow.gains[3]);
  assert.equal(R.capacity(p),24);
  assert.equal(fast.capAfter,3);
  R.apply(s,{t:'train',team:[-1],compute:[904,905,906],data:d});
  assert.equal(R.capacity(p),6);
});

test('推理容量封顶市占：市占最多 = 容量 × 5，超出部分流失，收入按实际服务计', ()=>{
  const s=lastDeploy(R.create([1,0],5,{humans:[0,1]}),0);
  const p=s.ps[0];p.model={id:1,name:'x',cap:1,safe:1};p.share=30;p.compute=[card(1,2)];
  s.ps[1].share=0;
  R.apply(s,{t:'deploy',pick:null});
  const row=s.report.rows[0];
  assert.equal(row.capacity,2);
  assert.equal(p.share,10);
  assert.equal(row.served,10);
  assert.ok(row.capped>=20);
  assert.equal(row.income,R.C.income+5+1); // +1：星条公司风投充裕
});

test('人才工资与工程折扣：开训费含开工附加费和工程折扣', ()=>{
  const s=toOps(R.create([1,0],9,{humans:[0,1]}));
  const p=s.ps[s.turn];p.talents=[-1,0,1,2];p.cash=30;
  const d=[p.data[0].id];
  assert.equal(R.talent(-1).wage,2);
  assert.ok(R.TALENTS.every((_,i)=>R.talent(i).wage>=3));
  const solo=R.plan(s,s.turn,[-1],[],d), duo=R.plan(s,s.turn,[0,-1],[],d);
  assert.equal(solo.cost,2+R.C.projectFee);
  assert.equal(duo.wages,R.talent(0).wage+2);assert.equal(duo.surcharge,R.C.projectFee);
  assert.equal(duo.discount,Math.floor((5+1)/2));
  assert.equal(duo.cost,duo.wages+duo.surcharge-duo.discount);
  assert.ok(R.plan(s,s.turn,[1,0],[],d).combos.includes('ER'));
  assert.equal(R.plan(s,s.turn,[-1,0,1,2,3],[],d).valid,false);
});

test('数据叠加：有效星级 = ⌊√Σ星级²⌋，质量比数量重要', ()=>{
  assert.equal(R.dataQ([3]),3);
  assert.equal(R.dataQ([3,3]),4);
  assert.equal(R.dataQ([1,1,1]),1);
  assert.equal(R.dataQ([2,2,1]),3);
  const s=toOps(R.create([1,0],4,{humans:[0,1]}));
  const p=s.ps[s.turn];p.data=[{id:801,q:3},{id:802,q:3}];
  assert.equal(R.plan(s,s.turn,[-1],[],[801,802]).q,4);
});

test('猎头名单抽 2 张并返佣 2；每张牌有费用，名字、条件、效果、时机在文字表里中英齐全', ()=>{
  const s=toOps(R.create([1,0],3,{humans:[0,1]}));
  const p=s.ps[s.turn];p.hand=['hunt'];const cash=p.cash;
  R.apply(s,{t:'card',card:'hunt'});
  assert.equal(p.hand.length,2);assert.equal(p.cash,cash+2);
  for(const [id,c] of Object.entries(R.CARDS)){assert.equal(typeof c.cost,'number');for(const k of ['name','need','effect','when'])assert.ok(I.has('card.'+id+'.'+k),id+'.'+k)}
});

test('玩家可以给模型起名；发布得分 = 能力增量 − 2，加 能力−对齐 差距分', ()=>{
  const s=lastDeploy(R.create([1,0],2,{humans:[0,1]}),0);
  const p=s.ps[0];p.shelf=[{id:77,name:'GPT 1',cap:5,safe:2}];
  R.apply(s,{t:'deploy',pick:77,names:{77:'百川归海'}});
  assert.equal(p.model.name,'百川归海');
  assert.deepEqual(p.agiLog.map(x=>x.src).sort(),['aligned','deploy','milestone','sota']);
  assert.equal(p.agiLog.find(x=>x.src==='deploy').n,3);assert.equal(p.agiLog.find(x=>x.src==='aligned').n,1);
});

test('拍卖：最高价、出价者、轮到谁、谁已退出都在状态里；同类已中标者不能再拍', ()=>{
  const s=R.create([1,0,2],4,{humans:[0,1,2]});
  s.ps.forEach(p=>p.cash=30);s.auction.active=[0,1,2];s.auction.out=[];
  const first=s.turn,lot=s.lots[s.lotIdx];
  assert.equal(lot.kind,'talent');
  R.apply(s,{t:'bid'});
  assert.equal(s.auction.high,first);assert.equal(s.auction.bid,lot.cost);
  const second=s.turn;R.apply(s,{t:'pass'});
  assert.ok(s.auction.out.includes(second));
  while(!lot.result)R.apply(s,s.turn===first?{t:'bid'}:{t:'pass'});
  assert.equal(lot.result.seat,first);
  assert.equal(s.lots[s.lotIdx].kind,'talent');
  assert.ok(s.auction.out.includes(first)&&!s.auction.active.includes(first));
});

test('行动顺序：AGI → 模型能力+对齐 → 算力总量 → 数据星数，低者先', ()=>{
  const s=R.create([1,0],1,{humans:[0,1]});
  const set=(p,agi,model,comp,data)=>Object.assign(p,{agi,model:model?{cap:model,safe:0}:null,compute:comp.map((v,i)=>card(500+i,v)),data:data.map((q,i)=>({id:600+i,q}))});
  const [a,b]=s.ps;
  set(a,10,2,[2],[1]);set(b,5,9,[9],[3]);assert.deepEqual(R.turnOrder(s),[1,0]);
  set(a,10,2,[2],[1]);set(b,10,4,[1],[1]);assert.deepEqual(R.turnOrder(s),[0,1]);
  set(a,10,2,[5],[1]);set(b,10,2,[3],[3]);assert.deepEqual(R.turnOrder(s),[1,0]);
  set(a,10,2,[3],[1,1]);set(b,10,2,[3],[1]);assert.deepEqual(R.turnOrder(s),[1,0]);
});

test('算力短租：出租方先报价，租方还价，成交后下轮归还且在训项目继续', ()=>{
  const s=toOps(R.create([1,0],6,{humans:[0,1]}));
  const seat=s.turn,buyer=1-seat,p=s.ps[seat],q=s.ps[buyer];
  p.hand=['lend'];p.cash=10;p.ap=3;p.compute=[card(71,4),card(72,3)];p.cloud=q.cloud=0;q.cash=20;
  const lend={t:'card',card:'lend',cid:71,target:buyer,amt:5};
  assert.throws(()=>R.apply(s,{...lend,target:seat}),/bad rent/);
  assert.throws(()=>R.apply(s,{...lend,amt:Infinity}),/bad rent/);
  p.spent=[71];
  assert.throws(()=>R.apply(s,lend),/bad rent/);
  p.spent=[];
  const oldCapacity=R.capacity(q),buyerAP=q.ap;
  R.apply(s,lend);
  assert.equal(s.mini.type,'rent');assert.equal(s.mini.initiator,seat);assert.equal(s.turn,buyer);
  assert.throws(()=>R.apply(s,{t:'counter',amt:21}),/bad counter/);
  R.apply(s,{t:'counter',amt:4});
  assert.equal(s.turn,seat);
  R.apply(s,{t:'accept'});
  assert.equal(s.mini,null);
  assert.equal(s.plays.at(-1).d.k,'lendOk');
  assert.equal(p.cash,14);assert.equal(q.cash,16);
  assert.equal(p.ap,2);assert.equal(q.ap,buyerAP);assert.equal(s.turn,buyer);
  assert.equal(R.capacity(p),3);assert.equal(R.capacity(q),oldCapacity+4);
  assert.equal(q.compute.find(c=>c.id===71).from,seat);
  assert.ok(!R.leaseable(q).some(c=>c.id===71));
  R.apply(s,{t:'train',team:[-1],compute:[71],data:[q.data[0].id]});
  while(s.round===1)R.apply(s,s.phase==='ops'?{t:'end'}:R.bot(s));
  assert.equal(p.compute.find(c=>c.id===71).from,undefined);
  assert.equal(q.compute.some(c=>c.id===71),false);
  assert.equal(q.jobs[0].kind,'train');
  assert.deepEqual(q.jobs[0].compute,[]);
});

test('算力短租：拒绝不会转账或移牌，可继续按正常顺序行动', ()=>{
  const s=toOps(R.create([1,0],6,{humans:[0,1]}));
  const owner=s.turn,renter=1-owner,p=s.ps[owner],q=s.ps[renter],c=p.compute[0];
  const balances=s.ps.map(p=>p.cash),ap=p.ap;
  p.hand=['lend'];
  R.apply(s,{t:'card',card:'lend',cid:c.id,target:renter,amt:3});
  R.apply(s,{t:'reject'});
  assert.equal(s.mini,null);assert.equal(s.turn,renter);assert.equal(p.ap,ap-1);
  assert.deepEqual(s.ps.map(p=>p.cash),balances);
  assert.ok(p.compute.includes(c));assert.ok(!q.compute.includes(c));
});

test('租用谈判：接受则付钱借牌、下一轮归还；拒绝则什么都不发生', ()=>{
  const s=toOps(R.create([1,0],8,{humans:[0,1]}));
  const seat=s.turn,owner=1-seat,p=s.ps[seat],o=s.ps[owner];
  p.hand=['rent'];p.cash=10;o.compute=[card(91,5)];o.cash=0;
  R.apply(s,{t:'card',card:'rent',target:owner,cid:91,amt:2});
  assert.equal(s.turn,owner);
  R.apply(s,{t:'counter',amt:4});
  assert.equal(s.turn,seat);
  R.apply(s,{t:'accept'});
  assert.equal(p.cash,6);assert.equal(o.cash,4);
  assert.equal(p.compute.find(c=>c.id===91).from,owner);
  while(s.phase!=='auction'||s.round<2)R.apply(s,R.bot(s));
  assert.ok(o.compute.some(c=>c.id===91)&&!p.compute.some(c=>c.id===91));
  const t=toOps(R.create([1,0],8,{humans:[0,1]}));
  const q=t.ps[t.turn],w=t.ps[1-t.turn];q.hand=['rent'];q.cash=10;w.compute=[card(92,5)];
  R.apply(t,{t:'card',card:'rent',target:1-t.turn,cid:92,amt:1});
  R.apply(t,{t:'reject'});
  assert.equal(t.mini,null);assert.equal(q.cash,10);assert.ok(w.compute.some(c=>c.id===92));
});

test('数据投毒：目标星级最高的数据 −1★，1★ 直接作废，出牌记录写明目标', ()=>{
  const s=toOps(R.create([1,0],10,{humans:[0,1]}));
  const seat=s.turn,v=s.ps[1-seat];s.ps[seat].hand=['poison','poison'];s.ps[seat].cash=5;s.ps[seat].ap=3;
  v.data=[{id:1,q:3},{id:2,q:1}];
  R.apply(s,{t:'card',card:'poison',target:1-seat});
  assert.deepEqual(v.data.map(d=>d.q),[2,1]);
  assert.equal(s.plays.at(-1).target,1-seat);
  v.data=[{id:3,q:1}];s.turn=seat;
  R.apply(s,{t:'card',card:'poison',target:1-seat});
  assert.equal(v.data.length,0);
});

test('普通事件当轮生效：融资寒冬收入 −2；电力短缺推理容量 −2', ()=>{
  const s=lastDeploy(R.create([1,0],5,{humans:[0,1]}),0);
  s.ev='winter';
  R.apply(s,{t:'deploy',pick:null});
  assert.ok(s.report.rows.every(r=>r.income===Math.max(0,R.C.income+Math.floor(r.served/2)-2+1)));
  assert.ok(R.ROUND_EVENTS.length>=10);
  for(let seed=1;seed<60;seed++){const t=R.create([1,0],seed);if(t.ev==='power'){assert.equal(t.ps[0].cloud,-2);return}}
  assert.fail('没抽到电力短缺');
});

test('灭世骰面按桌人数调整门槛，最多 8 面，灭世优先于胜利', ()=>{
  const gates=[3,3,4,3,5];
  for(let n=2;n<=6;n++){
    const s=R.create([0,1,2,3,4,5].slice(0,n),1);
    s.ev=null;
    const f=gates[n-2];
    assert.deepEqual([f-1,f,f+1,20].map(g=>R.doomFaces(s,g)),[0,1,2,8]);
  }
  const s=lastDeploy(R.create([1,0],1,{humans:[0,1]}),0);
  s.ps[0].agi=150;s.ps[0].model={id:1,name:'x',cap:30,safe:0};
  for(let r=1;;r++){const x=(Math.imul(r,1664525)+1013904223)>>>0;if(Math.floor(x/4294967296*20)===0){s.rng=r;break}}
  R.apply(s,{t:'deploy',pick:null});R.apply(s,{t:'roll'});
  assert.equal(s.end.type,'doom');
});

test('同一种子同一行动序列可确定性重放，电脑对局都能结束并留下回看记录', ()=>{
  const run=()=>{const s=R.create([2,0,3],91,{humans:[]});while(s.phase!=='end')R.apply(s,R.bot(s));return s};
  const a=run();
  assert.equal(JSON.stringify(a),JSON.stringify(run()));
  assert.equal(a.hist.length,a.round);
  assert.ok(a.moments.length>0);
});

test('不能执行的原因（id + 参数）：缺人才、缺数据、资金差、不是你的回合；不能打的牌可以变卖', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const seat=s.turn,p=s.ps[seat];p.cash=0;
  assert.deepEqual(R.blockers(s,seat,{t:'train',team:[],compute:[],data:[]}),[{k:'noTeam'},{k:'noData'}]);
  const x=R.plan(s,seat,[-1],[],[p.data[0].id]);
  assert.deepEqual(R.blockers(s,seat,{t:'train',team:[-1],compute:[],data:[p.data[0].id]}),[{k:'cash',n:x.cost}]);
  assert.ok(R.blockers(s,1-seat,{t:'end'}).some(w=>w.k==='turn'));
  // 不能打的牌照样能变卖
  p.hand=['align'];assert.equal(R.canPlay(s,seat,'align'),false);assert.deepEqual(R.blockers(s,seat,{t:'sell',card:'align'}),[]);
  p.cash=20;assert.deepEqual(R.blockers(s,seat,{t:'train',team:[-1],compute:[],data:[p.data[0].id]}),[]);
});

test('装配线每槽最多 4 张：算力 4 张、数据 4 份（张数上限，不是点数）', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const p=s.ps[s.turn];p.cash=30;
  p.compute=[1,2,3,4,5].map(v=>card(700+v,13));p.data=[1,2,3,4,5].map(i=>({id:710+i,q:1}));
  assert.ok(R.plan(s,s.turn,[-1],[701,702,703,704],[711,712,713,714]).valid);
  assert.equal(R.plan(s,s.turn,[-1],[701,702,703,704,705],[711]).valid,false);
  assert.equal(R.plan(s,s.turn,[-1],[701],[711,712,713,714,715]).valid,false);
});

test('数据训后损耗：训练中锁在项目里；完工后 1★ 丢弃，2★、3★ 降 1 星归还', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const seat=s.turn,p=s.ps[seat];p.cash=30;p.data=[{id:901,q:3},{id:902,q:2},{id:903,q:1}];
  p.compute=[card(950,13)];
  assert.deepEqual(R.plan(s,seat,[-1],[950],[901,902,903]).dataAfter,[2,1,0]);
  R.apply(s,{t:'train',team:[-1],compute:[950],data:[901,902,903]});
  assert.equal(p.data.length,0);
  while(p.jobs.length)R.apply(s,R.bot(s));
  assert.deepEqual(p.data.filter(d=>d.id>900).map(d=>d.q).sort(),[1,2]);
});

test('国家：星条收入 +1；东方有在线模型后每轮额外领 1★；合规训练对齐 +1；出口管制只罚东方', ()=>{
  const us=R.FIRMS.findIndex(f=>f.k==='cash'),cn=R.FIRMS.findIndex(f=>f.nat==='cn'&&f.k==='eng'),eu=R.FIRMS.findIndex(f=>f.nat==='eu'&&f.k==='ap');
  assert.deepEqual(['us','cn','eu'].map(n=>R.FIRMS.filter(f=>f.nat===n).length>=2),[true,true,true]);
  const s=R.create([us,cn,eu],3,{humans:[0,1,2]});
  assert.ok(s.ps.every(p=>p.free===null&&p.data.length===1));
  toOps(s);
  const p=s.ps[2],q=s.ps[0];p.cash=q.cash=30;p.data=[{id:1,q:2}];q.data=[{id:2,q:2}];p.talents=q.talents=[-1];
  const a=R.plan(s,2,[-1],[],[1]),b=R.plan(s,0,[-1],[],[2]);
  assert.equal(a.align-b.align,1);
  for(let seed=1;seed<200;seed++){const t=R.create([us,cn],seed);if(t.ev==='export'){assert.equal(t.ps[1].cloud,-2);assert.equal(t.ps[0].cloud,0);return}}
  assert.fail('没抽到出口管制');
});

test('本轮完工项目的算力牌当轮不计入推理，下一轮才回到推理', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const seat=s.turn,p=s.ps[seat];p.cash=30;p.cloud=0;p.compute=[card(960,13),card(961,2)];
  R.apply(s,{t:'train',team:[-1],compute:[960],data:[p.data[0].id]});
  assert.equal(R.capacity(p),2);
  while(p.jobs.length)R.apply(s,s.phase==='ops'?{t:'end'}:s.phase==='auction'&&!s.pend.length?{t:'pass'}:R.bot(s));
  assert.equal(s.phase,'deploy');
  assert.equal(R.capacity(p),2+p.cloud);
  while(s.phase!=='auction')R.apply(s,R.bot(s));
  assert.equal(R.capacity(p),15+p.cloud);
});

// ---------- 第四轮新规则 ----------
test('数据飞轮在有在线模型的下一轮到账，按能力分档且至少 1★', ()=>{
  const cn=R.FIRMS.findIndex(f=>f.nat==='cn');
  const mates=R.FIRMS.findIndex(f=>f.k==='data');
  for(const [cap,stars] of [[null,null],[0,1],[4,1],[9,1],[10,2],[17,3],[30,6]]){
    const s=lastDeploy(R.create([0,cn,mates],5,{humans:[0,1,2]}),0);
    assert.deepEqual(s.ps.map(p=>p.data.map(d=>d.q)),[[2],[2],[4]]);
    s.ps[0].shelf=[{id:89,cap:30,safe:30}];
    if(cap!=null)s.ps[1].model={id:81,cap,safe:cap};
    R.apply(s,{t:'deploy',pick:null});
    assert.equal(s.ps[1].free,null);
    R.apply(s,{t:'roll'});R.apply(s,{t:'next'});
    assert.equal(s.ps[0].free,null,'雪藏候选模型不产数据');
    assert.equal(s.ps[1].free?.q??null,stars);
    assert.deepEqual(s.ps[1].data.map(d=>d.q),stars==null?[2]:[2,stars,1]);
  }
});

test('拍卖：大桌增加人才和算力拍品；两张数据事件各是唯一一件折价数据拍品', ()=>{
  const count=s=>['talent','compute','data'].map(k=>s.lots.filter(l=>l.kind===k).length);
  const find=(id,n=2)=>{
    for(let seed=1;seed<400;seed++){
      const s=R.create([0,1,2,3,4,5].slice(0,n),seed);
      if(s.ev===id)return s;
    }
    assert.fail(id);
  };
  for(let n=2;n<=6;n++)assert.deepEqual(count(find('hearing',n)),n<=4?[2,2,0]:[3,3,0]);
  assert.deepEqual(count(find('poach')),[3,2,0]);
  assert.deepEqual(count(find('glut')),[2,3,0]);
  for(const id of ['open','datasale']){
    const s=find(id);
    assert.deepEqual(count(s),[2,2,1]);
    const lot=s.lots.find(l=>l.kind==='data');
    assert.equal(lot.cost,[0,0,1,3,5,8][lot.q]);
  }
  assert.ok(find('embargo').lots.filter(l=>l.kind==='compute').every(l=>l.cost===l.card.v+2+R.C.computePremium));
  assert.ok(find('talentwar').lots.filter(l=>l.kind==='talent').every(l=>l.cost===R.talent(l.id).cost+2+R.C.talentPremium));
});

test('天使轮取自有算力、人才单项、数据三者中的最高值，含锁定资源并排除借入算力', ()=>{
  for(const [compute,talents,q,expected] of [
    [[card(71,6)],[-1,0],3,9],
    [[card(72,2)],[-1,0],3,8],
    [[card(73,2)],[-1,5],4,7]
  ]){
    const s=toOps(R.create([1,0],5,{humans:[0,1]})),p=s.ps[s.turn];
    s.ps[1-s.turn].compute.push({...compute[0],from:s.turn});
    p.compute=[{...card(74,9),from:1-s.turn}];
    p.talents=talents;
    p.jobs=[{kind:'train',team:talents,compute:[],data:[{id:75,q}],left:2}];p.data=[];
    assert.equal(R.raiseCash(s,p),expected);
  }
});

test('融资逐级按在线能力解锁，后续阶段按扣除失配后的能力计，每家公司每轮一次', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const seat=s.turn,p=s.ps[seat],rival=s.ps[1-seat];
  assert.ok(!R.DECK.includes('raise')&&!R.DECK.includes('fund'));
  assert.deepEqual(R.STAGES.map(x=>x.cap),[0,5,10,15,20]);
  assert.deepEqual(R.STAGES.map(x=>x.cash),[4,8,12,16,20]);
  const ap=p.ap,cash=p.cash;
  assert.equal(R.raiseCash(s,p),5);
  R.apply(s,{t:'raise'});
  assert.equal(p.ap,ap-1);assert.equal(p.cash,cash+5);assert.equal(p.stage,1);
  assert.equal(R.raiseCash(s,rival),4);
  p.model={cap:30,safe:29};assert.equal(R.raiseOk(s,p),false);
  s.round++;
  for(const [stage,cap,base] of [[1,5,8],[2,10,12],[3,15,16],[4,20,20]]){
    p.stage=stage;p.model={cap:cap-1,safe:cap+5};assert.equal(R.raiseOk(s,p),false);
    p.model.cap=cap;assert.equal(R.raiseOk(s,p),true);
    assert.equal(R.raiseCash(s,p),base+Math.floor(cap/2));
    p.model.safe=cap-3;
    assert.equal(R.raiseCash(s,p),base+Math.floor((cap-3)/2));
  }
  p.stage=5;assert.equal(R.raiseOk(s,p),false);assert.equal(R.raiseCash(s,p),0);
  p.stage=1;p.model={cap:5,safe:3};s.ev='winter';assert.equal(R.raiseCash(s,p),7);
  s.ev='bubble';assert.equal(R.raiseCash(s,p),11);
  p.model.safe=-20;s.ev='winter';assert.equal(R.raiseCash(s,p),1);
  const large=toOps(R.create([0,1,2,3,4,5],5));
  large.ps.slice(1).forEach(p=>{p.raisedRound=large.round});
  assert.equal(R.raiseCash(large,large.ps[0]),2);
});

test('数据清洗有闲置数据时升级最低星，无闲置数据时补一份 2★', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]})),seat=s.turn,p=s.ps[seat];
  p.data=[];p.hand=['clean','clean'];
  R.apply(s,{t:'card',card:'clean'});
  assert.deepEqual(p.data.map(d=>d.q),[2]);
  R.apply(s,{t:'end'});
  R.apply(s,{t:'card',card:'clean'});
  assert.deepEqual(p.data.map(d=>d.q),[3]);
});

function orderFixture(rew={k:'agi',n:4},work=14,term=2){
  const s=toOps(R.create([1,0],5,{humans:[0,1]})),seat=s.turn,p=s.ps[seat];
  p.compute=[card(401,2),card(402,6)];p.data=[{id:403,q:2}];p.talents=[-1,0];
  p.model={id:1,cap:5,safe:5};p.cloud=0;
  s.offers[0]={id:'order',client:'printers',src:'offer',work,term,minCompute:2,minCap:4,rew,pen:{k:'cash',n:6}};
  return {s,seat,p,a:{t:'contract',i:0,team:[0],compute:[401]}};
}

test('工单最低配置、算力和人才互斥、签约轮进度及在截止轮完工', ()=>{
  const {s,seat,p,a}=orderFixture();
  const cash=p.cash,ap=p.ap,old=structuredClone(s);
  assert.deepEqual(R.contractBreakdown(s,seat,a),{
    compute:1,engineering:5,model:1,rate:7,work:14,done:0,rounds:2,deadline:s.round+1,
    computePoints:2,minCompute:2,minCap:4,teamMet:true,computeMet:true,modelMet:true,minimumsMet:true
  });
  assert.deepEqual(s,old);
  assert.throws(()=>R.apply(s,{...a,team:[]}),/cannot sign/);
  assert.throws(()=>R.apply(s,{...a,team:[0,0]}),/cannot sign/);
  assert.throws(()=>R.apply(s,{...a,compute:[401,401]}),/cannot sign/);
  p.compute[0].from=1;assert.throws(()=>R.apply(s,a),/cannot sign/);delete p.compute[0].from;
  p.model.cap=3;assert.throws(()=>R.apply(s,a),/cannot sign/);p.model.cap=5;
  assert.throws(()=>R.apply(s,{...a,compute:[]}),/cannot sign/);
  R.apply(s,a);
  assert.equal(p.cash,cash);assert.equal(p.ap,ap-1);assert.equal(s.offers[0],null);
  assert.deepEqual(p.data,[{id:403,q:2}]);
  assert.deepEqual(R.freeCompute(p).map(c=>c.id),[402]);assert.deepEqual(R.freeTalents(p),[-1]);
  assert.ok(!R.plan(s,seat,[0],[401],[403]).valid);
  assert.deepEqual(R.leaseable(p).map(c=>c.id),[402]);
  assert.equal(R.capacity(p),6);
  lastDeploy(s,seat);R.apply(s,{t:'deploy',pick:null});
  assert.equal(p.contracts[0].done,7);assert.equal(s.report.rows[seat].lines.contract,undefined);
  R.apply(s,{t:'roll'});R.apply(s,{t:'next'});
  assert.equal(R.contractBreakdown(s,seat,{id:'order'}).done,7);
  lastDeploy(s,seat);R.apply(s,{t:'deploy',pick:null});
  assert.equal(p.contracts.length,0);assert.equal(s.report.rows[seat].items.find(x=>x.src==='contract').n,4);
  assert.equal(s.report.rows[seat].contracts[0].ok,true);
  assert.equal(R.capacity(p),6);assert.deepEqual(R.freeTalents(p),[-1,0]);
  R.apply(s,{t:'roll'});R.apply(s,{t:'next'});
  assert.equal(p.spent.length,0);assert.equal(R.freeCompute(p).length,2);
});

for(const [k,n] of [['cash',7],['data',4],['compute',5]]){
  test('工单完成奖励 · '+k, ()=>{
    const {s,seat,p,a}=orderFixture({k,n},7);
    if(k==='data')p.data=[2,2,2,2].map((q,i)=>({id:450+i,q}));
    if(k==='compute')p.compute.push(...[410,411,412].map(id=>card(id,1)));
    R.apply(s,a);lastDeploy(s,seat);R.apply(s,{t:'deploy',pick:null});
    assert.equal(p.contracts.length,0);
    const row=s.report.rows[seat];
    assert.deepEqual(row.contracts[0].rew,{k,n});assert.ok(row.contracts[0].ok);
    if(k==='cash'){assert.equal(p.flow.contract,n);assert.equal(row.lines.contract,n)}
    else{
      assert.equal(p[k].at(-1)[k==='data'?'q':'v'],n);
      assert.equal(s.pend[0].kind,k,'奖励进入库存上限流程');
      const id=p[k].at(-1).id;
      R.apply(s,{t:'discard',kind:k,ids:[id]});
      assert.equal(s.pend.length,0);assert.equal(s.turn,s.report.roller);
    }
  });
}

test('工单每轮读取在线模型，到期违约，罚款不透支', ()=>{
  const {s,seat,p,a}=orderFixture({k:'cash',n:7},15);
  s.offers[0].pen.n=99;
  R.apply(s,a);lastDeploy(s,seat);R.apply(s,{t:'deploy',pick:null});
  assert.equal(p.contracts[0].done,7);
  R.apply(s,{t:'roll'});R.apply(s,{t:'next'});
  p.model.cap=3;p.cash=0;
  assert.equal(R.contractBreakdown(s,seat,{id:'order'}).modelMet,false);
  lastDeploy(s,seat);R.apply(s,{t:'deploy',pick:null});
  assert.equal(p.contracts.length,0);assert.equal(p.cash,0);
  assert.equal(p.flow.penalty,-s.report.rows[seat].income);
  assert.equal(s.report.rows[seat].contracts[0].ok,false);
});

test('两份工单上限，主动放弃立即占行动并扣款，结算保留违约记录', ()=>{
  const {s,seat,p,a}=orderFixture();
  const second={...s.offers[0],id:'second',minCap:0};
  s.offers[1]=second;s.offers[2]={...second,id:'third'};
  R.apply(s,a);s.turn=seat;
  R.apply(s,{t:'contract',i:1,team:[-1],compute:[402]});s.turn=seat;
  assert.ok(R.blockers(s,seat,{...a,i:2}).some(x=>x.k==='holdMax'));
  const cash=p.cash,ap=p.ap;
  R.apply(s,{t:'abandonContract',id:'order'});
  assert.equal(p.ap,ap-1);assert.equal(p.cash,cash-6);
  assert.deepEqual(R.freeTalents(p),[0]);assert.deepEqual(R.freeCompute(p).map(c=>c.id),[401]);assert.equal(R.capacity(p),0);
  lastDeploy(s,seat);R.apply(s,{t:'deploy',pick:null});
  assert.equal(s.report.rows[seat].contracts.find(x=>x.id==='order').ok,false);
});

test('发布会只在本轮即将完工时可打，冲刺后可立即使用', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]})),seat=s.turn,p=s.ps[seat];
  p.ap=4;p.cash=20;p.model={id:4,f:p.f,v:1,cap:1,safe:1};p.hand=['crunch','market'];
  assert.equal(R.canPlay(s,seat,'market'),false);
  p.compute=[card(430,6)];p.data=[{id:431,q:2}];p.talents=[-1,0];
  R.apply(s,{t:'train',team:[0],compute:[430],data:[431]});s.turn=seat;
  assert.equal(p.jobs[0].left,2);assert.equal(R.canPlay(s,seat,'market'),false);
  R.apply(s,{t:'card',card:'crunch'});s.turn=seat;p.model=null;
  assert.equal(R.canPlay(s,seat,'market'),true);
  R.apply(s,{t:'card',card:'market'});s.turn=seat;
  assert.equal(p.promo,4);
  assert.throws(()=>R.apply(s,{t:'quit'}),/cannot quit training/);
  R.apply(s,{t:'end'});while(s.phase==='ops')R.apply(s,{t:'end'});
  assert.equal(R.canPlay(s,seat,'market'),false);assert.equal(s.reveals[0].seat,seat);
  R.apply(s,{t:'deploy',pick:p.shelf[0].id});
  assert.equal(s.shareRaw[seat],12,'能力首位 +5、对齐首位 +3、发布会 +4');
});

test('六家公司可完成可重放对局，三份公开工单和全球里程碑保持唯一', ()=>{
  const run=()=>{
    const s=R.create([0,1,2,3,4,5],100,{humans:[]});
    assert.equal(s.lots.filter(l=>l.kind==='talent').length,3+Number(s.ev==='poach'));
    assert.equal(s.offers.length,3);assert.equal(new Set(s.offers.map(c=>c.client)).size,3);
    for(let i=0;s.phase!=='end'&&i<20000;i++)R.apply(s,R.bot(s));
    assert.equal(s.phase,'end');assert.equal(s.ps.length,6);assert.ok(s.end);
    for(const h of s.hist){
      assert.ok(h.snaps.reduce((n,p)=>n+p.share,0)<=100);
      assert.ok(h.items.flat().filter(x=>x.src==='sota').length<=1);
    }
    const awards=s.hist.flatMap(h=>h.items.flat()).filter(x=>x.src==='milestone').map(x=>x.a);
    assert.deepEqual(awards.slice().sort((a,b)=>a-b),s.milestones);assert.equal(new Set(awards).size,awards.length);
    return s;
  };
  assert.deepEqual(run(),run());
});

test('难题：需要已部署模型能力达标；团队与算力锁在攻关里（不能训练、不能推理）；进度累积，先攻克者独得 AGI，对手攻关被放回', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const a=s.turn,b=1-a,pa=s.ps[a],pb=s.ps[b];
  const pr=R.PROBLEMS[0];
  for(const p of [pa,pb]){p.cash=40;p.ap=5;p.talents=[-1,0];p.compute=[card(p===pa?501:601,6),card(p===pa?502:602,2)];p.cloud=0}
  assert.ok(R.blockers(s,a,{t:'attack',pid:pr.id,team:[0],compute:[501]}).some(w=>w.k==='modelCap'));
  pa.model={id:1,name:'a',cap:pr.cap+2,safe:5};pb.model={id:2,name:'b',cap:pr.cap,safe:5};
  const x=R.attackPlan(s,a,pr.id,[0],[501]);
  assert.ok(x.valid);assert.equal(x.rate,R.talent(0).res+3+Math.floor(pa.model.cap/3));
  R.apply(s,{t:'attack',pid:pr.id,team:[0],compute:[501]});
  assert.ok(!R.freeTalents(pa).includes(0));
  assert.equal(R.capacity(pa),2,'攻关算力不做推理');
  assert.equal(R.plan(s,a,[0],[],[pa.data[0].id]).valid,false,'攻关中的人才不能训练');
  assert.ok(R.blockers(s,a,{t:'attack',pid:pr.id,team:[-1],compute:[]}).some(w=>w.k==='probBusy'),'同一道题不能攻两次');
  s.turn=b;R.apply(s,{t:'attack',pid:pr.id,team:[-1],compute:[602]});
  // 推进到 A 攻克
  let guard=0;while(!s.solved[pr.id]&&guard++<40){if(s.phase==='ops')s.ps.forEach(q=>{q.hand=[];});R.apply(s,s.phase==='ops'?{t:'end'}:s.phase==='deploy'?{t:'deploy',pick:null}:R.bot(s))}
  if(s.rolling)R.apply(s,{t:'roll'});
  assert.equal(s.solved[pr.id],a);
  assert.ok(!s.problems.includes(pr.id));
  assert.equal(pb.jobs.filter(j=>j.kind==='prob').length,0,'对手攻关被放回');
  assert.ok(s.hist.some(h=>h.items[a].some(x=>x.src==='problem'&&x.a===pr.id&&x.n===pr.agi)));
});

test('AGI 逐条记账：结算榜每家的明细之和 = 本轮 AGI 变化，回看记录同样保存', ()=>{
  const s=R.create([2,0,3,9],17,{humans:[]});
  while(s.phase!=='end'){R.apply(s,R.bot(s));if(s.phase==='settle'&&s.report){for(const r of s.report.rows){const sum=r.items.reduce((n,x)=>n+x.n,0);const p=s.ps[r.seat];
    // AGI 下限 0 时扣分可能被截断，此时明细之和 ≤ 实际变化
    if(p.agi>0)assert.equal(sum,r.agi,'seat '+r.seat+' round '+s.round);else assert.ok(sum<=r.agi)}}}
  assert.equal(s.hist.length,s.round);
  assert.ok(s.hist.every(h=>h.items.length===s.ps.length));
});

test('出牌记录 fx：谁的什么数值从多少变成多少（含对手被投毒、租用成交）', ()=>{
  const s=toOps(R.create([1,0],10,{humans:[0,1]}));
  const seat=s.turn,v=1-seat;s.ps[seat].hand=['poison','cloud'];s.ps[seat].cash=5;s.ps[seat].ap=3;
  s.ps[v].data=[{id:1,q:3}];
  R.apply(s,{t:'card',card:'poison',target:v});
  const fx=s.plays.at(-1).fx;
  assert.ok(fx.some(f=>f.seat===v&&f.k==='stars'&&f.from===3&&f.to===2));
  assert.ok(fx.some(f=>f.seat===seat&&f.k==='cash'&&f.from===5&&f.to===4));
  s.turn=seat;R.apply(s,{t:'card',card:'cloud'});
  assert.ok(s.plays.at(-1).fx.some(f=>f.seat===seat&&f.k==='cloud'&&f.to===f.from+5));
});

test('文字表：引擎会输出的每个 id 都有中文和英文；界面里写死的 id 也都在表里', ()=>{
  const keys=[];
  R.FIRMS.forEach(f=>keys.push(...['name','en','cn','pre','perk'].map(k=>'firm.'+f.id+'.'+k)));
  R.NATIONS.forEach(n=>keys.push('nat.'+n+'.name','nat.'+n+'.perk'));
  R.TALENTS.forEach((_,i)=>keys.push('talent.'+i+'.name','talent.'+i+'.role'));
  R.ROUND_EVENTS.forEach(e=>keys.push(...['name','effect','text'].map(k=>'ev.'+e+'.'+k)));
  R.EVENTS.forEach(e=>keys.push('frontier.'+e+'.name','frontier.'+e+'.eff',...[0,1,2].map(i=>'frontier.'+e+'.'+i)));
  R.PROBLEMS.forEach(p=>keys.push('prob.'+p.id+'.name','prob.'+p.id+'.text'));
  R.CONTRACTS.forEach(c=>keys.push('client.'+c.client,'rew.'+c.rew.k,'pen.'+c.pen.k));
  ['cap','safe','share','stars','team'].forEach(k=>keys.push('req.'+k));
  ['cash','income','agi','share'].forEach(k=>keys.push('rew.'+k));
  ['agi','cash'].forEach(k=>keys.push('pen.'+k));
  // 跑几局，收集引擎实际吐出的 why / play / fx / moment / agi 来源
  for(const seed of [3,8,21]){const s=R.create([0,4,9,11],seed,{humans:[]});
    while(s.phase!=='end'){
      if(s.phase==='ops'&&!s.mini)for(const c of Object.keys(R.CARDS))R.blockers(s,s.turn,{t:'card',card:c}).forEach(w=>keys.push(w.k==='need'?'card.'+w.card+'.need':'why.'+w.k));
      R.apply(s,R.bot(s));
      for(const x of s.plays){if(x.d)keys.push('play.'+x.d.k);(x.fx||[]).forEach(f=>keys.push('fx.'+f.k))}
    }
    s.moments.forEach(m=>keys.push('moment.'+m.type));s.hist.forEach(h=>h.items.flat().forEach(x=>keys.push('agi.'+x.src)));
  }
  const ui=require('node:fs').readFileSync(__dirname+'/ui.js','utf8');
  for(const m of ui.matchAll(/L\('([a-zA-Z0-9_.]+)'[,)]/g))keys.push(m[1]);
  const missing=[...new Set(keys)].filter(k=>!I.T[k]||I.T[k].length!==2||I.T[k].some(x=>!x));
  assert.deepEqual(missing,[]);
});

test('稀碎科技每轮多抽 1 张、资金 +1；智不谱攻关进度 +3、门槛 −3；默认模型名不写死前缀', ()=>{
  const mm=R.FIRMS.findIndex(f=>f.id==='minimess'),gl=R.FIRMS.findIndex(f=>f.id==='glum');
  const s=R.create([mm,0],2,{humans:[0,1]});
  assert.equal(s.ps[0].hand.length-s.ps[1].hand.length,1);assert.equal(s.ps[0].cash-R.create([gl,0],2,{humans:[0,1]}).ps[0].cash,1,'同为东方，只差特长');
  const t=R.create([gl,0],2,{humans:[0,1]});
  [0,1].forEach(i=>{t.ps[i].model={id:900+i,name:null,f:t.ps[i].f,v:1,cap:9,safe:9}});
  const pid=t.problems[0],a=R.attackPlan(t,0,pid,[],[]),b=R.attackPlan(t,1,pid,[],[]);
  assert.equal(a.rate-b.rate,3);assert.equal(b.need-a.need,Math.min(3,b.need-1));
  const g=R.FIRMS.findIndex(f=>f.id==='gemineye'),u=R.create([g,0],2,{humans:[0,1]});
  assert.equal(u.ps[0].model.name,null);assert.equal(u.ps[0].model.v,1);
  ['zh','en'].forEach(l=>R.FIRMS.forEach(f=>assert.ok(I.t(l,'firm.'+f.id+'.pre'))));
  assert.equal(I.t('zh','firm.qianya.pre'),'千鸭');
});

test('放弃攻关：花 1 行动；人才释放、算力本轮不做推理、进度清零、费用不退；难题仍可接；攻关中不能换题；没行动不能放弃', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const a=s.turn,p=s.ps[a],pr=R.PROBLEMS[0];
  p.cash=40;p.ap=3;p.talents=[-1,0];p.compute=[card(501,6),card(502,2)];p.cloud=0;
  p.model={id:1,name:null,f:p.f,v:1,cap:pr.cap+2,safe:5};
  R.apply(s,{t:'attack',pid:pr.id,team:[0],compute:[501]});
  const j=p.jobs.find(j=>j.kind==='prob');j.progress=3;
  assert.ok(R.blockers(s,a,{t:'attack',pid:pr.id,team:[-1],compute:[]}).some(w=>w.k==='probBusy'),'同一题不能再开');
  // 轮到 a 再行动（对手先收手）。
  while(s.turn!==a)R.apply(s,{t:'end'});
  const cash=p.cash,ap=p.ap;
  p.ap=0;assert.ok(R.blockers(s,a,{t:'abandon',pid:pr.id}).some(w=>w.k==='ap'));p.ap=ap;
  R.apply(s,{t:'abandon',pid:pr.id});
  assert.equal(p.ap,ap-1);assert.equal(p.cash,cash);
  assert.ok(!p.jobs.some(j=>j.kind==='prob'));
  assert.ok(R.freeTalents(p).includes(0));
  assert.ok(R.freeCompute(p).some(c=>c.id===501));
  assert.equal(R.capacity(p),2,'放回的算力本轮不做推理');
  assert.ok(s.problems.includes(pr.id));
  assert.deepEqual(s.plays[s.plays.length-1].d,{k:'abandon',pid:pr.id,n:3,work:j.work,team:[0]});
  assert.ok(R.blockers(s,a,{t:'abandon',pid:pr.id}).some(w=>w.k==='noProb'));
});

test('训练每家同时只能 1 个；放弃训练：免费、费用不退、数据全部消耗、人才立即空闲、算力本轮不能服务、不涨能力', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const a=s.turn,p=s.ps[a];
  p.cash=40;p.ap=3;p.talents=[-1,0,1];p.compute=[card(501,4),card(502,2)];p.cloud=0;p.data=[{id:801,q:3},{id:802,q:1}];
  R.apply(s,{t:'train',team:[0],compute:[501],data:[801,802]});
  s.turn=a;assert.equal(R.plan(s,a,[1],[],[]).why,'trainBusy');
  assert.ok(R.blockers(s,a,{t:'train',team:[1],compute:[],data:[]}).some(w=>w.k==='trainBusy'));
  const cash=p.cash,ap=p.ap,cap0=p.model?p.model.cap:0;
  R.apply(s,{t:'quit'});
  assert.equal(p.ap,ap);assert.equal(s.turn,a);assert.equal(p.cash,cash);
  assert.ok(!p.jobs.length);assert.ok(R.freeTalents(p).includes(0));
  assert.deepEqual(p.data,[]);
  assert.equal(R.capacity(p),2,'放回的算力本轮不服务');
  assert.equal(p.model?p.model.cap:0,cap0);assert.equal(p.shelf.length,0);
  assert.equal(s.plays[s.plays.length-1].d.k,'quit');
  assert.ok(R.blockers(s,a,{t:'quit'}).some(w=>w.k==='noTrain'));
  // 红队 / 冲刺只作用于这一个训练项目
  p.data=[{id:803,q:2}];p.hand=['crunch'];p.ap=3;while(s.turn!==a)R.apply(s,{t:'end'});
  R.apply(s,{t:'train',team:[0,1],compute:[],data:[p.data[0].id]});
  const j=p.jobs[0];j.left=3;s.turn=a;R.apply(s,{t:'card',card:'crunch'});assert.equal(j.left,2);
  s.turn=a;p.ap=0;
  assert.deepEqual(R.blockers(s,a,{t:'quit'}),[]);
  R.apply(s,{t:'quit'});
  assert.equal(p.ap,0);assert.equal(s.turn,a);assert.equal(p.jobs.length,0);
});

test('同时攻多道题：每道各自团队和算力，同一张牌不能两处用；放弃按题目算，各花 1 行动', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const a=s.turn,p=s.ps[a],[p1,p2]=R.PROBLEMS;
  p.cash=40;p.ap=5;p.talents=[-1,0,1];p.compute=[card(501,4),card(502,2)];p.cloud=0;p.model={id:1,name:null,f:p.f,v:1,cap:12,safe:12};
  R.apply(s,{t:'attack',pid:p1.id,team:[0],compute:[501]});s.turn=a;
  assert.equal(R.attackPlan(s,a,p2.id,[0],[]).why,'team','同一人不能两处');
  assert.equal(R.attackPlan(s,a,p2.id,[1],[501]).why,'compute','同一张算力不能两处');
  R.apply(s,{t:'attack',pid:p2.id,team:[1],compute:[502]});s.turn=a;
  assert.equal(p.jobs.filter(j=>j.kind==='prob').length,2);
  assert.equal(p.ap,3);
  R.apply(s,{t:'abandon',pid:p1.id});
  assert.deepEqual(p.jobs.map(j=>j.pid),[p2.id]);assert.equal(p.ap,2);
});

test('库存上限：手牌 7、人才 6、算力 5、数据 4（项目里的也算）；超出时必须弃牌，新到的也能弃；电脑弃最差的', ()=>{
  assert.deepEqual(R.LIMIT,{hand:7,talent:6,compute:5,data:4});
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const a=s.turn,b=1-a,p=s.ps[a];
  // 数据：训练锁住 3 份 + 手上 1 份 = 4；再得 1 份就要弃
  p.cash=40;p.talents=[-1,0];p.data=[{id:801,q:2},{id:802,q:2},{id:803,q:2},{id:804,q:5}];p.compute=[card(501,2)];
  R.apply(s,{t:'train',team:[0],compute:[],data:[801,802,803]});
  assert.equal(R.held.data(p),4);assert.deepEqual(s.pend||[],[]);
  p.hand=['hunt'];p.ap=3;while(s.turn!==a)R.apply(s,{t:'end'});
  p.hand=['clean'];
  // 手牌：抽到第 8 张要弃
  p.hand=['hunt','align','align','market','market','review','paper'];
  R.apply(s,{t:'card',card:'hunt'});
  assert.equal(p.hand.length,8);assert.deepEqual(s.pend,[{seat:a,kind:'hand'}]);assert.equal(s.turn,a);
  assert.ok(R.blockers(s,a,{t:'end'}).some(w=>w.k==='discard'));
  assert.throws(()=>R.apply(s,{t:'end'}));
  assert.throws(()=>R.apply(s,{t:'discard',kind:'hand',ids:[0,1]}),'正好弃超出的张数');
  R.apply(s,{t:'discard',kind:'hand',ids:[0]});
  assert.equal(p.hand.length,7);assert.deepEqual(s.pend,[]);assert.equal(s.turn,a);
  // 在线模型下一轮产生数据，变 5 份：可以直接弃掉飞轮数据。
  p.model={id:810,cap:4,safe:4};
  while(s.phase!=='settle')R.apply(s,s.pend&&s.pend.length?R.bot(s):s.phase==='ops'?{t:'end'}:R.bot(s));
  R.apply(s,{t:'roll'});s.ps.forEach(q=>{q.hand=[];q.deck=[];q.discard=[]});
  R.apply(s,{t:'next'});
  const mine=s.pend.find(x=>x.seat===a&&x.kind==='data');assert.ok(mine,'数据超上限要弃');
  while(s.pend[0].seat!==a||s.pend[0].kind!=='data')R.apply(s,R.bot(s));
  assert.ok(R.discardable(p,'data').includes(p.free.id));assert.ok(!R.discardable(p,'data').includes(801),'训练里的不能弃');
  R.apply(s,{t:'discard',kind:'data',ids:[p.free.id]});
  assert.equal(p.free,null);assert.equal(R.held.data(p),4);
  // 电脑弃最差：算力 6 张时弃点数最小的
  const q=s.ps[b];q.compute=[card(901,5),card(902,1),card(903,4),card(904,6),card(905,3),card(906,2)];
  s.pend=[{seat:b,kind:'compute'}];s.pendTurn=s.turn;s.turn=b;
  assert.deepEqual(R.bot(s),{t:'discard',kind:'compute',ids:[902]});
  R.apply(s,R.bot(s));assert.equal(q.compute.length,5);
  // 租来的算力不算
  q.compute.push({...card(907,6),from:a});assert.equal(R.over(q,'compute'),0);
});

test('收入明细：基础 + 服务市占 ÷ 2 + 合同 + 国家 + 事件；资金流水各项之和 = 本轮资金变化；超出闲置算力的市占记为流失', ()=>{
  for(const seed of [3,8,21]){const s=R.create([0,4,9,11],seed,{humans:[]});
    while(s.phase!=='end'){
      R.apply(s,R.bot(s));
      if(s.phase==='settle'&&!s.rolling&&s.report&&!s.report._c){s.report._c=1;
        s.ps.forEach((p,i)=>{const sum=Object.values(p.flow).reduce((a,b)=>a+b,0);assert.equal(sum,p.cash-p.cash0,'flow '+seed+' r'+s.round);
          const r=s.report.rows[i];assert.equal(Object.values(r.lines).reduce((a,b)=>a+b,0),r.income);
          for(const k of ['base','served','nation'])assert.equal(p.flow[k]||0,r.lines[k]);
          assert.equal(r.lines.served,Math.floor(r.served/2));
          const h=s.hist[s.hist.length-1].snaps[i];assert.deepEqual(h.flow,p.flow);
        })}
    }}
  // 市占被闲置算力封顶：流失的市占和少拿的收入
  const s=toOps(R.create([1,0],5,{humans:[0,1]})),p=s.ps[0];
  p.compute=[card(900,2)];p.cloud=0;p.jobs=[];
  const x=R.incomeLines(s,p,23);assert.equal(x.served,10);assert.equal(x.lost,13);assert.equal(x.lostCash,11-5);
});

test('24 张人才：新人有 0 项属性也能正常算——工资、折扣、组合、对齐下限；研究 0 且无算力的攻关因进度为 0 被拦下', ()=>{
  assert.equal(R.TALENTS.length,24);
  R.TALENTS.forEach((t,i)=>{assert.equal(t.portrait,i);['name','role'].forEach(k=>['zh','en'].forEach(l=>assert.ok(I.t(l,'talent.'+i+'.'+k))))});
  // 安全 0 的工程队：苔丝（5/2/0）+ 马洛（5/3/0）。
  const s=toOps(R.create([1,0],5,{humans:[0,1]})),a=s.turn,p=s.ps[a];
  p.cash=40;p.ap=3;p.data=[{id:801,q:1}];p.compute=[];p.cloud=0;p.talents=[-1,14,18];
  const x=R.plan(s,a,[14,18],[],[801]);
  assert.equal(x.S,0);assert.ok(x.align>=0);assert.ok(x.gains.every(g=>g>=1),'能力增幅至少 1');
  assert.equal(x.discount,5);assert.equal(x.wages,R.talent(14).wage+R.talent(18).wage);assert.equal(x.cost,Math.max(1,x.wages+x.surcharge-5));
  assert.ok(x.combos.includes('ER'));assert.ok(x.valid);
  // 研究 0 的队：埃米尔（4/0/3）+ 伊莎（2/0/4）。题目门槛最低 4，模型能力 ≥ 4 时 ⌊能力÷3⌋ ≥ 1，智不谱另有 +3，所以研究 0、不投算力也不会出现进度 0 的死项目。
  assert.ok(Math.min(...R.PROBLEMS.map(q=>q.cap))>=4);
  const gl=R.FIRMS.findIndex(f=>f.id==='glum'),t=toOps(R.create([gl,0],5,{humans:[0,1]})),b=t.ps[0];
  t.turn=0;b.cash=40;b.ap=3;b.compute=[];b.talents=[-1,16,17];b.model={id:5,name:null,f:b.f,v:1,cap:1,safe:5};
  const y=R.attackPlan(t,0,R.PROBLEMS[0].id,[16,17],[]);
  assert.equal(y.R,0);assert.equal(y.rate,3);assert.ok(y.valid);
  assert.equal(y.discount,3);
});

test('数据定能力上限：明星团队配 1★ 增幅很低、普通团队配 5★ 增幅高；瓶颈标得出来；拍卖数据只有 2★–5★', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]})),a=s.turn,p=s.ps[a];
  p.cash=60;p.compute=[card(901,6),card(902,6)];p.cloud=0;p.talents=[-1,1,4];
  p.data=[{id:1,q:1},{id:2,q:5}];
  const stars=R.plan(s,a,[1,4],[901,902],[1]),modest=R.plan(s,a,[-1],[901],[2]);
  assert.equal(stars.ceil,2);assert.ok(stars.gains.every(g=>g<=2+1));assert.equal(stars.limit,'data');
  assert.equal(modest.ceil,10);assert.ok(modest.gains[5]>stars.gains[5]);assert.notEqual(modest.limit,'data');
  assert.equal(R.plan(s,a,[1,4],[901,902],[]).valid,false,'没有数据不能开训');
  for(let seed=1;seed<40;seed++){const t=R.create([1,0],seed);for(const l of t.lots)if(l.kind==='data')assert.ok(l.q>=2&&l.q<=5)}
  // 数据损耗链：5★→4★→3★→2★→1★→丢弃。
  assert.equal(R.C.maxStar,5);
});

test('回看快照：打完的局每轮都有每家的快照；本轮资金流水之和 = 资金变化', ()=>{
  for(const n of [2,3,4]){
    const s=R.create([0,1,2,3].slice(0,n),77+n,{humans:[]});
    for(let k=0;s.phase!=='end'&&k<20000;k++)R.apply(s,R.bot(s));
    assert.equal(s.hist.length,s.round);
    s.hist.forEach((h,r)=>{
      assert.equal(h.snaps.length,n);
      h.snaps.forEach((x,i)=>{
        const sum=Object.values(x.flow).reduce((a,b)=>a+b,0);
        const prev=r?s.hist[r-1].snaps[i].cash:x.cash0;
        assert.equal(x.cash0,prev,'轮初资金接上一轮结算后的资金');
        assert.equal(x.cash-x.cash0,sum,'第 '+(r+1)+' 轮 '+i+' 号资金对不上');
      });
    });
  }
});

test('D20：前沿模型的公司来掷；人类不点「掷骰」结算不会往下走；读档仍在等掷；没人部署时行动顺序第一位掷', ()=>{
  const s=lastDeploy(R.create([1,0,2],3,{humans:[0]}),0);
  s.ps[0].model={id:1,name:'x',cap:20,safe:10};s.ps[1].model={id:2,name:'y',cap:12,safe:12};s.ps[2].model=null;
  R.apply(s,{t:'deploy',pick:null});
  assert.equal(s.phase,'settle');assert.ok(s.rolling);assert.equal(s.report.roller,0);assert.equal(s.turn,0);assert.equal(s.report.d20,0);
  assert.throws(()=>R.apply(s,{t:'next'}),/roll first/);
  const n=s.hist.length,copy=JSON.parse(JSON.stringify(s));
  assert.ok(copy.rolling);assert.deepEqual(R.bot(copy),{t:'roll'});
  R.apply(s,{t:'roll'});R.apply(copy,{t:'roll'});
  assert.ok(!s.rolling&&s.report.d20>=1);assert.equal(s.hist.length,n+1);assert.equal(copy.report.d20,s.report.d20,'掷骰结果由种子决定');
  // 平局：能力相同取对齐更低的；完全相同按行动顺序
  const t=R.create([1,0,2],4);t.order=[2,1,0];t.ps.forEach((p,i)=>p.model={id:i,cap:9,safe:3});
  assert.equal(R.frontier(t).seat,2);
  t.ps[0].model.safe=1;assert.equal(R.frontier(t).seat,0);
  const u=lastDeploy(R.create([1,0],5,{humans:[0]}),0);u.ps.forEach(p=>p.model=null);u.ps.forEach(p=>p.shelf=[]);
  R.apply(u,{t:'deploy',pick:null});
  if(u.phase==='settle')assert.equal(u.report.roller,u.order[0]);
});

test('服务市占：收入 ÷2，每 10% 加 1 AGI', ()=>{
  const qy=R.FIRMS.findIndex(f=>f.id==='qianya'),cl=R.FIRMS.findIndex(f=>f.id==='closeai');
  const s=lastDeploy(R.create([qy,cl],5,{humans:[0,1]}),0);
  s.ps.forEach((p,i)=>{p.model={id:10+i,name:'m',cap:3,safe:3};p.share=13;p.compute=[card(80+i,6)]});
  R.apply(s,{t:'deploy',pick:null});
  const qr=s.report.rows[0],cr=s.report.rows[1];
  assert.equal(qr.served,21);assert.equal(cr.served,21);
  for(const row of [qr,cr]){
    assert.equal(row.lines.served,10);
    assert.equal(row.items.find(x=>x.src==='serve').n,2);
  }
});

test('SOTA：每轮结算时能力最高的已部署模型（并列取对齐低者、再按行动顺序）拿徽章，与掷 D20 的公司一致；没人部署时没人拿；每轮奖励 2 AGI；回看记录每轮持有者', ()=>{
  for(const seed of [3,8,21]){const s=R.create([0,4,9,11],seed,{humans:[]});
    while(s.phase!=='end'){R.apply(s,R.bot(s));
      if(s.phase==='settle'&&s.report&&!s.report._s){s.report._s=1;const r=s.report,fr=R.frontier(s);
        assert.equal(r.sota,fr.seat);assert.equal(s.sota,fr.seat);
        if(fr.seat>=0){assert.equal(r.roller,fr.seat);const m=s.ps[fr.seat].model;assert.ok(s.ps.every(p=>!p.model||p.model.cap<=m.cap))}
        else assert.ok(s.ps.every(p=>!p.model));
        assert.deepEqual(r.rows.flatMap(x=>x.items.filter(i=>i.src==='sota').map(i=>[x.seat,i.n])),fr.seat<0?[]:[[fr.seat,2]]);}
    }
    assert.ok(s.hist.every(h=>'sota' in h));
  }
  const s=R.create([0,4],2,{humans:[]});s.ps[0].model={id:1,f:0,v:1,cap:5,safe:5};s.ps[1].model={id:2,f:4,v:1,cap:5,safe:3};
  assert.equal(R.frontier(s).seat,1,'同能力取对齐低者');
});

test('账单预估：闲置算力 = 当前时与结算收入一致；算力少了实际服务被封顶', ()=>{
  const s=R.create([0,4,9,11],5,{humans:[]});const p=s.ps[0];
  p.share=30;
  const cap=R.capacity(p),full=R.forecast(s,p,cap),inc=R.incomeLines(s,p);
  assert.equal(full.income,inc.total);assert.equal(full.served,inc.served);
  const low=R.forecast(s,p,1),hi=R.forecast(s,p,10);
  assert.equal(low.served,R.C.serve);assert.equal(hi.served,30);assert.ok(low.income<hi.income);

});

test('市场租赁按当轮牌价收钱，禁止重复出租及用于训练，下一轮归还', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]})),seat=s.turn,p=s.ps[seat];
  p.compute=[card(470,4)];p.cloud=0;s.ev=null;
  const cash=p.cash;
  assert.equal(R.leaseBase(p.compute[0]),5);
  assert.equal(R.leaseCash(s,p,p.compute[0]),5);
  s.ev='glut';assert.equal(R.leaseCash(s,p,p.compute[0]),4);
  s.ev='power';assert.equal(R.leaseCash(s,p,p.compute[0]),6);
  s.ev=null;
  const lease={t:'lease',cid:470};
  assert.deepEqual(R.blockers(s,seat,lease),[]);
  assert.ok(R.blockers(s,1-seat,lease).some(w=>w.k==='turn'));
  s.phase='auction';assert.ok(R.blockers(s,seat,lease).some(w=>w.k==='turn'));s.phase='ops';
  p.ap=0;assert.ok(R.blockers(s,seat,lease).some(w=>w.k==='ap'));p.ap=3;
  s.pend=[{seat,kind:'hand'}];assert.ok(R.blockers(s,seat,lease).some(w=>w.k==='discard'));s.pend=[];
  R.apply(s,lease);
  assert.equal(p.ap,2);assert.deepEqual(p.leased,[470]);
  assert.equal(p.cash,cash+5);assert.equal(R.capacity(p),0);
  assert.ok(!R.plan(s,seat,[-1],[470],[p.data[0].id]).valid);
  s.turn=seat;assert.throws(()=>R.apply(s,{t:'lease',cid:470}));
  while(s.round===1)R.apply(s,R.bot(s));
  assert.ok(R.freeCompute(p).some(c=>c.id===470));
});

test('训练明细与完工骰一致，高工程搭配 RSI 才能首轮完成', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]})),seat=s.turn,p=s.ps[seat];
  p.talents=[-1,2,14];p.cash=100;p.compute=[card(480,13)];p.data=[{id:481,q:5}];p.hand=['rsi'];
  const cfg={team:[2,14],compute:[480],data:[481]};
  const preview=R.trainBreakdown(s,seat,cfg);
  assert.equal(preview.duration.total,2);
  assert.ok(preview.duration.engineering>=5);
  R.apply(s,{t:'train',...cfg});
  const job=p.jobs[0],engineering=job.plan.E;
  job.plan.E=4;
  assert.equal(R.canPlay(s,seat,'rsi'),false);
  job.plan.E=engineering;
  s.turn=seat;R.apply(s,{t:'card',card:'rsi'});
  const running=R.trainBreakdown(s,seat),a=running.alignment,c=running.capability,d=running.duration;
  assert.equal(d.card,-1);assert.equal(d.total,1);assert.equal(a.card,-2);
  while(s.phase==='ops')R.apply(s,{t:'end'});
  const r=s.reveals.find(x=>x.seat===seat);
  assert.equal(r.gain,Math.max(1,Math.min(c.dataCap,Math.floor((r.roll+c.research+c.compute)/2)))+c.synergy+c.perk);
  assert.equal(r.align,a.safety+a.data+a.other+a.card);
  assert.equal(d.total,Math.max(d.minimum,Math.ceil(d.work/(d.baseRate+d.compute+d.engineering))+d.synergy)+d.card);
});

test('版本号：首版 1，能力增长 ≤3 加 0.1，更大进下一个大版本',()=>{
  assert.equal(R.nextVer(null,2),1);assert.equal(R.nextVer({v:1},3),1.1);assert.equal(R.nextVer({v:1.1},1),1.2);assert.equal(R.nextVer({v:1.2},4),2);
});

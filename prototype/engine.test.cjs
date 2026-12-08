const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('./engine.js');

test('声望抵扣实际付款，公开报价仍需由对手超过', () => {
  const s = rules.create([0, 1], 42);
  s.turn = 0;
  s.market = [0];
  rules.apply(s, 'lot0');
  assert.equal(s.auction.bid, 4);
  rules.apply(s, 'pass');
  assert.equal(s.ps[0].cash, rules.defaults.cash-1);
  assert.equal(s.ps[0].talent, 1);
  assert.equal(s.ps[0].rep, false);
});

test('结算时灭世优先于已经越过的胜利线', () => {
  const s = rules.create([0, 1]);
  s.phase = 3;
  s.first = [0];
  s.ps[0].score = 100;
  s.ps[0].cap = 10;
  s.rng = 1972; // The next D20 rolls 1.
  rules.apply(s, 'settle');
  assert.equal(s.end.type, 'doom');
});

test('序列化恢复后，同一种子产生相同的完整对局', () => {
  const s = rules.create([2, 0, 3], 91);
  for (let i=0; i<10; i++) rules.apply(s, rules.bot(s));
  const copy = JSON.parse(JSON.stringify(s));
  for (const game of [s,copy]) {
    while (!game.end && game.round < 101) {
      rules.apply(game, rules.bot(game));
      for(const player of game.ps) assert.ok(player.cash>=0 && player.data>=0 && player.ap>=0);
    }
    assert.ok(game.end);
  }
  assert.deepEqual(copy,s);
});

test('经营出牌会消耗所选牌并向所有席位公开结果',()=>{
  const s=rules.create([0,2],29);
  while(s.phase===0)rules.apply(s,'skip');
  const p=s.ps[s.turn], seat=s.turn, before=p.cash;
  assert.equal(p.hand.length,5);
  rules.apply(s,'fund_align');
  assert.equal(p.cash,before+4);
  assert.equal(p.hand.length,4);
  assert.ok(!p.hand.includes('align'));
  assert.equal(s.plays[0].seat,seat);
  assert.equal(s.plays[0].title,'安全评测');
  assert.match(s.plays[0].effect,/资金 \+4/);
});

test('同一训练路线锁定三项投入，完工按保存的配置掷骰',()=>{
  const s=rules.create([0,2],51);
  while(s.phase===0)rules.apply(s,'skip');
  const seat=s.turn,p=s.ps[seat];
  p.staff.push(1);p.samples.push(3);p.capacity=4;p.hand=['train','finance','align'];
  const old=p.cash,round=s.round;
  rules.apply(s,'train:1:4:3');
  assert.equal(p.cash,old-2);assert.equal(p.samples.includes(3),false);
  assert.equal(p.jobs[0].due,round);assert.equal(rules.slots(p),0);
  while(s.phase===1)rules.apply(s,rules.bot(s));
  assert.equal(p.jobs.length,0);assert.equal(rules.slots(p),4);
  const model=p.ready[0];
  assert.ok(model.roll>=1&&model.roll<=6);
  assert.equal(model.cap,1+Math.floor((model.roll+3+4)/3));assert.equal(model.safe,2);
});
test('工程缩短工期、安全增加对齐；新公司从零市占开始',()=>{
  const s=rules.create([0,1,2,3],13);
  assert.deepEqual(s.ps.map(p=>p.share),[0,0,0,0]);
  assert.ok(rules.plan(s.ps[0],'scale',0,1,3).rounds<rules.plan(s.ps[0],'scale',1,1,3).rounds);
  assert.ok(rules.plan(s.ps[0],'train',2,1,3).safety>rules.plan(s.ps[0],'train',0,1,3).safety);
  s.ps.forEach((p,i)=>{p.cap=4-i;p.safe=i+1});s.ps[2].promo=2;
  rules.allocateMarket(s);assert.deepEqual(s.ps.map(p=>p.share),[5,4,6,4]);
  for(let n=0;n<40;n++)rules.allocateMarket(s);
  assert.equal(s.ps.reduce((sum,p)=>sum+p.share,0),100);
});
test('部署轮转完毕后才增长市占，营销奖励仅兑现一次',()=>{
  const s=rules.create([0,2],55);
  s.phase=2;s.turn=s.order[0];s.ps[0].promo=2;
  rules.apply(s,'hold');assert.equal(s.ps[0].share,0);
  rules.apply(s,'hold');assert.equal(s.phase,3);
  assert.deepEqual(s.ps.map(p=>p.share),[10,8]);assert.equal(s.ps[0].promo,0);
});
test('每轮三个市场各开一次，中标即时补足四张并重置下一市场资格',()=>{
  const s=rules.create([0,2],301);
  s.ps.forEach(p=>p.cash=100);
  const winner=s.turn;
  for(const type of rules.marketTypes){
    assert.equal(s.marketType,type);assert.equal(s.market.length,4);
    assert.ok(s.ps.every(p=>p.eligible));
    const k=s.market[0],stock=s.market.slice();
    rules.apply(s,'lot'+k);rules.apply(s,'pass');
    assert.equal(s.market.length,4);assert.ok(s.market.every(id=>rules.asset(id).type===type));
    assert.deepEqual(s.market.filter(id=>stock.includes(id)).length,3);
    assert.ok(!s.ps[winner].eligible);rules.apply(s,'skip');
  }
  assert.equal(s.phase,1);
});
test('可以放弃并保留牌，下一轮准确抽二张；签约仅替换选中的合同',()=>{
  const s=rules.create([0,3],13);
  while(s.phase===0)rules.apply(s,'skip');
  const p=s.ps[s.turn],next=p.hand.slice();
  rules.apply(s,'skipAction');assert.deepEqual(p.hand,next);assert.equal(p.ap,2);
  const q=s.ps[s.turn];q.hand[0]='contract';const previous={...s.offers};
  rules.apply(s,'contract');assert.equal(q.contract.name,previous.contract.name);
  assert.notEqual(s.offers.contract.name,previous.contract.name);assert.equal(s.offers.audit,previous.audit);
  while(s.phase===1)rules.apply(s,'skipAction');
  while(s.phase===2)rules.apply(s,'hold');
  rules.apply(s,'settle');assert.deepEqual(p.hand.slice(0,5),next);assert.equal(p.hand.length,7);
});
test('扩展公司可组合开局，加成会进入训练、租赁和市占结算',()=>{
  const s=rules.create([7,9,10,11],17);
  const a=rules.plan(s.ps[0],'train',-1,1,1),b=rules.plan(s.ps[1],'train',-1,1,1);
  assert.equal(a.res,b.res+1);
  assert.ok(rules.plan(s.ps[2],'train',-1,1,1).rounds<b.rounds);
  while(s.phase===0)rules.apply(s,'skip');
  const marketing=s.ps[1],rent=s.ps[3];s.turn=1;marketing.hand[0]='marketing';rules.apply(s,'marketing');assert.equal(marketing.promo,4);
  s.turn=3;rent.hand[0]='rent';rules.apply(s,'rent');assert.equal(rent.lease,2);
});
test('成交事件归属真正赢家，保留原始报价和实付，入库与钱款可恢复',()=>{
  const s=rules.create([0,2],63);
  s.turn=0;s.market=[0];s.stalls['人才']=s.market;
  rules.apply(s,'lot0');
  const ev=rules.apply(s,'pass');
  assert.deepEqual(ev.sale,{seat:0,k:0,bid:4,paid:1,round:1});
  assert.equal(ev.cash[0].seat,0);assert.equal(ev.cash[0].amount,-1);
  assert.deepEqual(s.ps[0].purchases,[ev.sale]);assert.equal(s.ps[1].purchases.length,0);
  assert.deepEqual(rules.restore(JSON.parse(JSON.stringify(s))).lastSale,ev.sale);
});
test('每笔结算独立记账，包括同一公司在一轮中的收入和支出',()=>{
  const s=rules.create([1,0],123);
  s.phase=3;s.turn=0;s.rng=1;
  s.ps[0].contract={cap:1,safe:1,money:7,points:6,due:3};
  const ev=rules.apply(s,'settle');
  const ledger=ev.cash.filter(t=>t.seat===0);
  assert.deepEqual(ledger.map(t=>t.amount),[2,7,-3]);
  assert.equal(ledger.at(-1).after,s.ps[0].cash);
});
test('新六位人才入场、画像和外聘人才编号相互独立',()=>{
 const seen=new Set();
 for(let seed=10;seed<70;seed++){
   const s=rules.create([0,1],seed);
   for(const k of s.market)seen.add(rules.asset(k).portrait);
 }
 assert.equal(seen.size,12);
 assert.match(rules.asset(17).name,/外聘/);
 assert.equal(rules.asset(-1),undefined);
});
test('普通公司首轮可拍人才、算力、数据并用三件资源开启训练',()=>{
  const s=rules.create([0,2],74);
  const seat=s.turn,p=s.ps[seat];
  for(const [type,k] of [['人才',-3],['算力',15],['数据',11]]){
    const stock=s.stalls[type];
    if(!stock.includes(k))stock[0]=k;
    rules.apply(s,'lot'+k);rules.apply(s,'pass');rules.apply(s,'skip');
  }
  assert.equal(p.cash,3);
  const train='train:-3:3:2';
  assert.ok(rules.options(s).some(o=>o.id===train));
  const {cash}=rules.apply(s,train);
  assert.equal(cash[0].reason,'开训');assert.equal(p.cash,1);
  assert.equal(p.purchases[2].used,true);
  assert.deepEqual(p.samples,[1]);assert.equal(p.jobs[0].staff,-3);
  assert.equal(rules.elite(rules.asset(-2)),true);assert.equal(rules.elite(rules.asset(-3)),false);
});

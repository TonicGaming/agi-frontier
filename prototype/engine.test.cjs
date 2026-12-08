const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('./engine.js');

// 全员放弃拍卖，直接进入操作阶段；去掉轮初事件，让数值可预期。
function toOps(s){s.ev=null;while(s.phase==='auction')R.apply(s,{t:'pass'});return s}
// 跳到部署阶段末尾：下一次 apply 发布或雪藏后立即结算。
function lastDeploy(s,seat){s.ev=null;s.ps.forEach(p=>p.cloud=0);s.phase='deploy';s.deployQueue=[];s.turn=seat;return s}
const card=(id,v)=>({id,v,suit:'♠'});

test('算力点数不设上限（每槽最多 4 张）：越多工期越短、增幅越高；没投入的算力是推理容量', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const p=s.ps[s.turn];p.cloud=0;
  p.compute=[1,2,3,4,5,6].map(v=>card(900+v,v));p.compute[5].v=9;
  const d=[p.data[0].id];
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
  assert.equal(row.income,R.C.income+2+1); // +1：星条公司风投充裕
});

test('人才工资与工程折扣：开训费 = max(1, 工资合计 − ⌊工程合计 ÷ 2⌋)', ()=>{
  const s=toOps(R.create([1,0],9,{humans:[0,1]}));
  const p=s.ps[s.turn];p.talents=[-1,0,1,2];p.cash=30;
  const d=[p.data[0].id];
  assert.equal(R.talent(-1).wage,2);
  assert.ok(R.TALENTS.every((_,i)=>R.talent(i).wage>=3));
  const solo=R.plan(s,s.turn,[-1],[],d), duo=R.plan(s,s.turn,[0,-1],[],d);
  assert.equal(solo.cost,2);
  assert.equal(duo.wages,R.talent(0).wage+2);
  assert.equal(duo.discount,Math.floor((5+1)/2));
  assert.equal(duo.cost,duo.wages-duo.discount);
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

test('抽牌牌：猎头名单抽 2 张；每张牌写明费用、条件、效果、时机', ()=>{
  const s=toOps(R.create([1,0],3,{humans:[0,1]}));
  const p=s.ps[s.turn];p.hand=['hunt'];
  R.apply(s,{t:'card',card:'hunt'});
  assert.equal(p.hand.length,2);
  for(const c of Object.values(R.CARDS))for(const k of ['name','cost','need','effect','when'])assert.notEqual(c[k],undefined);
});

test('玩家可以给模型起名，发布后按能力增量得 AGI', ()=>{
  const s=lastDeploy(R.create([1,0],2,{humans:[0,1]}),0);
  const p=s.ps[0];p.shelf=[{id:77,name:'GPT 1',cap:4,safe:2}];
  R.apply(s,{t:'deploy',pick:77,names:{77:'百川归海'}});
  assert.equal(p.model.name,'百川归海');
  assert.ok(p.agi>=4*R.C.publish);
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

test('算力拍卖：成交款归卖家；无人出价则流拍、牌留下', ()=>{
  const s=toOps(R.create([1,0],6,{humans:[0,1]}));
  const seat=s.turn,buyer=1-seat,p=s.ps[seat];
  p.hand=['resale','resale'];p.cash=10;p.ap=3;p.compute=[card(71,4),card(72,3)];s.ps[buyer].cash=20;
  R.apply(s,{t:'card',card:'resale',cid:71});
  assert.equal(s.mini.type,'resale');assert.equal(s.turn,buyer);
  R.apply(s,{t:'bid',amt:5});
  assert.equal(s.mini,null);
  assert.equal(p.cash,10-1+5);
  assert.ok(s.ps[buyer].compute.some(c=>c.id===71));
  // 流拍
  const t=toOps(R.create([1,0],6,{humans:[0,1]}));
  const q=t.ps[t.turn];q.hand=['resale'];q.cash=5;q.compute=[card(81,6)];t.ps[1-t.turn].cash=2;
  R.apply(t,{t:'card',card:'resale',cid:81});
  assert.equal(t.mini,null);
  assert.ok(q.compute.some(c=>c.id===81));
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
  s.ev=R.ROUND_EVENTS.find(e=>e.id==='winter');
  R.apply(s,{t:'deploy',pick:null});
  assert.ok(s.report.rows.every(r=>r.income===Math.max(0,R.C.income+Math.floor(r.served/5)-2+1)));
  assert.ok(R.ROUND_EVENTS.length>=10);
  for(let seed=1;seed<60;seed++){const t=R.create([1,0],seed);if(t.ev.id==='power'){assert.equal(t.ps[0].cloud,-2);return}}
  assert.fail('没抽到电力短缺');
});

test('灭世骰面：2 人局提前 1 级，最多 8 面；灭世优先于胜利', ()=>{
  const two=R.create([1,0],1),four=R.create([1,0,2,3],1);two.ev=four.ev=null;
  const f=R.C.doomFrom;
  assert.deepEqual([f-2,f-1,f,20].map(g=>R.doomFaces(two,g)),[0,1,2,8]);
  assert.deepEqual([f-1,f,f+1,20].map(g=>R.doomFaces(four,g)),[0,1,2,8]);
  const s=lastDeploy(R.create([1,0],1,{humans:[0,1]}),0);
  s.ps[0].agi=150;s.ps[0].model={id:1,name:'x',cap:30,safe:0};
  for(let r=1;;r++){const x=(Math.imul(r,1664525)+1013904223)>>>0;if(Math.floor(x/4294967296*20)===0){s.rng=r;break}}
  R.apply(s,{t:'deploy',pick:null});
  assert.equal(s.end.type,'doom');
});

test('同一种子同一行动序列可确定性重放，电脑对局都能结束并留下回看记录', ()=>{
  const run=()=>{const s=R.create([2,0,3],91,{humans:[]});while(s.phase!=='end')R.apply(s,R.bot(s));return s};
  const a=run();
  assert.equal(JSON.stringify(a),JSON.stringify(run()));
  assert.equal(a.hist.length,a.round);
  assert.ok(a.moments.length>0);
});

test('不能执行的原因：缺人才、缺数据、资金差、不是你的回合', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const seat=s.turn,p=s.ps[seat];p.cash=0;
  assert.deepEqual(R.blockers(s,seat,{t:'train',team:[],compute:[],data:[]}),['缺人才','缺数据']);
  const x=R.plan(s,seat,[-1],[],[p.data[0].id]);
  assert.deepEqual(R.blockers(s,seat,{t:'train',team:[-1],compute:[],data:[p.data[0].id]}),['资金差 ₡'+x.cost]);
  assert.ok(R.blockers(s,1-seat,{t:'end'}).includes('不是你的回合'));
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

test('国家：星条收入 +1；东方每轮多一份 1★ 数据；合规训练对齐 +1；出口管制只罚东方', ()=>{
  const us=R.FIRMS.findIndex(f=>f.k==='cash'),cn=R.FIRMS.findIndex(f=>f.nat==='cn'&&f.k==='eng'),eu=R.FIRMS.findIndex(f=>f.nat==='eu'&&f.k==='ap');
  assert.deepEqual(['us','cn','eu'].map(n=>R.FIRMS.filter(f=>f.nat===n).length>=2),[true,true,true]);
  const s=R.create([us,cn,eu],3,{humans:[0,1,2]});
  // 东方开局：自带 1★ + 国家 1★（+ 开源浪潮时再 1）
  assert.equal(s.ps[1].data.length-s.ps[0].data.length,1);
  toOps(s);
  const p=s.ps[2],q=s.ps[0];p.cash=q.cash=30;p.data=[{id:1,q:2}];q.data=[{id:2,q:2}];p.talents=q.talents=[-1];
  const a=R.plan(s,2,[-1],[],[1]),b=R.plan(s,0,[-1],[],[2]);
  assert.equal(a.align-b.align,1);
  for(let seed=1;seed<200;seed++){const t=R.create([us,cn],seed);if(t.ev.id==='export'){assert.equal(t.ps[1].cloud,-2);assert.equal(t.ps[0].cloud,0);return}}
  assert.fail('没抽到出口管制');
});

test('本轮完工项目的算力牌当轮不计入推理，下一轮才回到推理', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const seat=s.turn,p=s.ps[seat];p.cash=30;p.cloud=0;p.compute=[card(960,13),card(961,2)];
  R.apply(s,{t:'train',team:[-1],compute:[960],data:[p.data[0].id]});
  assert.equal(R.capacity(p),2);
  while(s.phase!=='deploy')R.apply(s,R.bot(s));
  assert.equal(p.jobs.length,0);
  assert.equal(R.capacity(p),2+p.cloud);
  while(s.phase!=='auction')R.apply(s,R.bot(s));
  assert.equal(R.capacity(p),15+p.cloud);
});

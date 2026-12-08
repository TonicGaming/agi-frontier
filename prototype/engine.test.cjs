const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('./engine.js');

// 全员放弃拍卖，直接进入操作阶段。
function toOps(s){while(s.phase==='auction')R.apply(s,{t:'pass'});return s}
// 跳到部署阶段末尾：下一次 apply 发布或雪藏后立即结算。
function lastDeploy(s,seat){s.phase='deploy';s.deployQueue=[];s.turn=seat;return s}

test('算力投入训练不设上限：越多工期越短、增幅越高；没投入的算力是推理容量', ()=>{
  const s=toOps(R.create([1,0],5,{humans:[0,1]}));
  const p=s.ps[s.turn];
  p.compute=[1,2,3,4,5,6].map(v=>({id:900+v,v,suit:'♠'}));
  const d=p.data[0].id;
  const slow=R.plan(s,s.turn,[-1],[901],d), fast=R.plan(s,s.turn,[-1],[901,902,903,904,905,906],d);
  assert.ok(fast.valid&&fast.C===21);
  assert.ok(fast.rounds<slow.rounds);
  assert.ok(fast.gains[3]>slow.gains[3]);
  assert.equal(R.capacity(p),21);
  R.apply(s,{t:'train',team:[-1],compute:[904,905,906],data:d});
  assert.equal(R.capacity(p),6);
});

test('推理容量限制收入：每点服务 5 市占，没服务到的市占流失一半', ()=>{
  const s=lastDeploy(R.create([1,0],5,{humans:[0,1]}),0);
  const p=s.ps[0];p.model={id:1,name:'x',cap:1,safe:1};p.share=30;p.compute=[{id:1,v:2,suit:'♠'}];
  R.apply(s,{t:'deploy',pick:null});
  const row=s.report.rows[0];
  assert.equal(row.capacity,2);
  assert.equal(row.served,10);
  assert.equal(row.income,R.C.income+2);
  assert.ok(row.lost>=10);
});

test('抽牌牌：猎头名单抽 2 张', ()=>{
  const s=toOps(R.create([1,0],3,{humans:[0,1]}));
  const p=s.ps[s.turn];p.hand=['hunt'];
  R.apply(s,{t:'card',card:'hunt'});
  assert.equal(p.hand.length,2);
});

test('每张行动牌都写明费用、条件、效果、时机', ()=>{
  for(const c of Object.values(R.CARDS))for(const k of ['name','cost','need','effect','when'])assert.notEqual(c[k],undefined);
});

test('多人组队：人越多开训越贵，最多 4 人，工程+研究搭配加成', ()=>{
  const s=toOps(R.create([1,0],9,{humans:[0,1]}));
  const p=s.ps[s.turn];p.talents=[-1,0,1,2,3];p.cash=20;
  const d=p.data[0].id;
  const solo=R.plan(s,s.turn,[1],[],d), duo=R.plan(s,s.turn,[0,1],[],d);
  assert.equal(solo.cost,2);assert.equal(duo.cost,4);
  assert.ok(duo.combos.includes('ER'));
  assert.ok(duo.rounds<solo.rounds);
  assert.equal(R.plan(s,s.turn,[-1,0,1,2,3],[],d).valid,false);
});

test('玩家可以给模型起名，发布后按能力增量得 AGI', ()=>{
  const s=lastDeploy(R.create([1,0],2,{humans:[0,1]}),0);
  const p=s.ps[0];p.shelf=[{id:77,name:'GPT 1',cap:4,safe:2}];
  R.apply(s,{t:'deploy',pick:77,names:{77:'百川归海'}});
  assert.equal(p.model.name,'百川归海');
  assert.ok(p.agi>=4*R.C.publish);
});

test('拍卖状态：最高价、出价者、轮到谁、谁已退出都在状态里', ()=>{
  const s=R.create([1,0,2],4,{humans:[0,1,2]});
  const first=s.turn,lot=s.lots[s.lotIdx];
  R.apply(s,{t:'bid'});
  assert.equal(s.auction.high,first);assert.equal(s.auction.bid,lot.cost);
  assert.notEqual(s.turn,first);
  const second=s.turn;R.apply(s,{t:'pass'});
  assert.ok(s.auction.out.includes(second));
});

test('灭世骰面：2 人局从差距 3 起，3–4 人局从差距 4 起，最多 8 面', ()=>{
  const two=R.create([1,0],1),four=R.create([1,0,2,3],1);
  assert.deepEqual([2,3,4,20].map(g=>R.doomFaces(two,g)),[0,1,2,8]);
  assert.deepEqual([3,4,5,20].map(g=>R.doomFaces(four,g)),[0,1,2,8]);
});

test('灭世优先于胜利', ()=>{
  const s=lastDeploy(R.create([1,0],1,{humans:[0,1]}),0);
  s.ps[0].agi=150;s.ps[0].model={id:1,name:'x',cap:30,safe:0};
  // 找一个让下一次 D20 掷出 1 的随机数状态
  for(let r=1;;r++){const x=(Math.imul(r,1664525)+1013904223)>>>0;if(Math.floor(x/4294967296*20)===0){s.rng=r;break}}
  R.apply(s,{t:'deploy',pick:null});
  assert.equal(s.end.type,'doom');
});

test('英伟点子拍下算力少付 1', ()=>{
  const s=R.create([11,9],7,{humans:[0,1]});
  while(s.lots[s.lotIdx].kind!=='compute')R.apply(s,{t:'pass'});
  const lot=s.lots[s.lotIdx],cash=s.ps[0].cash;
  while(!lot.result)R.apply(s,s.turn===0?{t:'bid',amt:lot.cost}:{t:'pass'});
  assert.equal(lot.result.price,lot.cost-1);
  assert.equal(s.ps[0].cash,cash-lot.cost+1);
});

test('千问鸭每 4 点服务市占得 1 AGI', ()=>{
  const s=lastDeploy(R.create([9,1],7,{humans:[0,1]}),0);
  const p=s.ps[0];p.model={id:1,name:'x',cap:1,safe:1};p.share=20;p.compute=[{id:1,v:6,suit:'♠'}];s.ps[1].share=0;
  const agi=p.agi;R.apply(s,{t:'deploy',pick:null});
  assert.equal(p.agi-agi,Math.floor(s.report.rows[0].served/4));
});

test('同一种子同一行动序列可确定性重放，电脑对局都能结束', ()=>{
  const run=()=>{const s=R.create([2,0,3],91,{humans:[]});while(s.phase!=='end')R.apply(s,R.bot(s));return JSON.stringify(s)};
  assert.equal(run(),run());
});

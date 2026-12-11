const R = require('./engine.js');
const [games=200, count=4, seed=1, configFile] = process.argv.slice(2);
if ((!Number.isInteger(+count)||+count<2||+count>(R.MAX_PLAYERS||4)) || !(+games>0 && Number.isInteger(+games))) throw Error('usage: node simulate.cjs games players seed [config.json]');
if (configFile) Object.assign(R.C, JSON.parse(require('node:fs').readFileSync(configFile,'utf8')));
const result = {games:+games, players:+count, seed:+seed, config:{...R.C}, wins:0, extinction:0, timeout:0, unfinished:0, meanRounds:0, medianRounds:0, leaderWins:0, leaderGames:0,
  firms:R.FIRMS.map(f=>({name:f.id,nat:f.nat,appearances:0,wins:0})),nations:{}};
// Rotate a seeded shuffle through every seat, then shuffle the next cohort.
const lengths=[];
const cardKeys=Object.keys(R.CARDS);
const cardTally=()=>Object.fromEntries(cardKeys.map(k=>[k,{played:0,sold:0,discarded:0,held:0}]));
result.cards=Object.fromEntries(cardKeys.map(k=>[k,{played:0,sold:0,discarded:0,held:0,playersPlayed:0,winnersPlayed:0,playersSold:0,winnersSold:0}]));
result.cashSpent={};
result.cashFinalBySeat=0;
result.auction={sold:0,total:0};
result.totalFinishedTrainings=0;
let trainingRounds=0,finishedTrainings=0;
result.actions={raise:0,lease:0,contract:0,abandonContract:0,quit:0,rsi:0,market:0};
result.agiSources={};result.cashSources={};result.contracts={completed:0,breached:0};
const record=(o,k,n)=>{o[k]=(o[k]||0)+n;};
const share=(sources,k)=>+(100*(sources[k]||0)/Math.max(1,Object.values(sources).reduce((a,b)=>a+b,0))).toFixed(2);
let shuffleSeed=Number(seed)>>>0, seats=[];
for(let game=0;game<games;game++){
  if(game%R.FIRMS.length===0){
    seats=R.FIRMS.map((_,i)=>i);
    for(let i=seats.length-1;i>0;i--){
      shuffleSeed=(Math.imul(shuffleSeed,1664525)+1013904223)>>>0;
      const j=Math.floor(shuffleSeed/4294967296*(i+1));
      [seats[i],seats[j]]=[seats[j],seats[i]];
    }
  }
  const ids=Array.from({length:+count},(_,i)=>seats[(game+i)%seats.length]);
  ids.forEach(i=>result.firms[i].appearances++);
  const s=R.create(ids,+seed+game,{humans:[]});
  const cardSeats=ids.map(cardTally);
  for(let steps=0;s.phase!=='end'&&steps<20000;steps++){
    const action=R.bot(s),key=action.t==='card'?action.card:action.t;
    if(Object.hasOwn(result.actions,key))result.actions[key]++;
    const seat=cardSeats[s.turn];
    if(action.t==='card')seat[action.card].played++;
    if(action.t==='sell')seat[action.card].sold++;
    if(action.t==='discard'&&action.kind==='hand')
      for(const i of action.ids)seat[s.ps[s.turn].hand[i]].discarded++;
    R.apply(s,action);
  }
  s.ps.forEach((p,i)=>{
    const tally=cardSeats[i];
    for(const k of p.hand)tally[k].held++;
    for(const k of cardKeys){
      const x=tally[k],n=result.cards[k],won=s.end?.winner===i;
      for(const field of ['played','sold','discarded','held'])n[field]+=x[field];
      if(x.played){n.playersPlayed++;if(won)n.winnersPlayed++}
      if(x.sold){n.playersSold++;if(won)n.winnersSold++}
    }
    result.cashFinalBySeat+=p.cash;
  });
  for(const round of s.hist){
    for(const lot of round.lots){result.auction.total++;if(lot.result?.seat>=0)result.auction.sold++;}
    for(const model of round.reveals)if(model.rounds){trainingRounds+=model.rounds;finishedTrainings++;}
    for(const items of round.items)for(const item of items)if(item.n>0)record(result.agiSources,item.src,item.n);
    for(const snap of round.snaps){
      for(const [k,n] of Object.entries(snap.flow))if(n>0)record(result.cashSources,k,n);else if(n<0)record(result.cashSpent,k,-n);
      for(const c of snap.contracts)result.contracts[c.ok?'completed':'breached']++;
    }
  }
  if(!s.end)result.unfinished++;
  else if(s.end.type==='doom')result.extinction++;
  else {result.wins++; const past=s.hist.at(-4); if(past){result.leaderGames++; const leader=past.snaps.reduce((best,p,i)=>p.agi>past.snaps[best].agi||p.agi===past.snaps[best].agi&&p.share>past.snaps[best].share?i:best,0); if(leader===s.end.winner)result.leaderWins++;}if(s.end.type==='time')result.timeout++;result.firms[s.ps[s.end.winner].f].wins++}
  result.meanRounds+=s.round;lengths.push(s.round);
}
lengths.sort((a,b)=>a-b);result.medianRounds=(lengths[Math.floor((lengths.length-1)/2)]+lengths[Math.floor(lengths.length/2)])/2;
result.meanTrainingRounds=finishedTrainings?+(trainingRounds/finishedTrainings).toFixed(2):null;
result.totalFinishedTrainings=finishedTrainings;
result.cashFinalBySeat=+(result.cashFinalBySeat/(games*count)).toFixed(2);
result.agiSourcePct=Object.fromEntries(Object.keys(result.agiSources).map(k=>[k,share(result.agiSources,k)]));
result.cashSourcePct=Object.fromEntries(Object.keys(result.cashSources).map(k=>[k,share(result.cashSources,k)]));
result.contractAgiPct=share(result.agiSources,'contract');
result.contractCashPct=share(result.cashSources,'contract');
result.meanRounds=+(result.meanRounds/games).toFixed(2);
for(const f of result.firms)f.rate=f.appearances?+(f.wins/f.appearances).toFixed(2):0;
for(const n of R.NATIONS){const fs=result.firms.filter(f=>f.nat===n),a=fs.reduce((x,f)=>x+f.appearances,0),w=fs.reduce((x,f)=>x+f.wins,0);result.nations[n]={appearances:a,wins:w,rate:a?+(w/a).toFixed(2):0}}
console.log(JSON.stringify(result,null,1).replace(/\n\s+(?=[^\[{\n]*[,}\]]?\n)/g,' '))

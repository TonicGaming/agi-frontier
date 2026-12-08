const R = require('./engine.js');
const [games=200, count=4, seed=1, configFile] = process.argv.slice(2);
if (![2,3,4].includes(+count) || !(+games>0 && Number.isInteger(+games))) throw Error('usage: node simulate.cjs games players seed [config.json]');
if (configFile) Object.assign(R.C, JSON.parse(require('node:fs').readFileSync(configFile,'utf8')));
const result = {games:+games, players:+count, seed:+seed, config:{...R.C}, wins:0, extinction:0, timeout:0, unfinished:0, meanRounds:0,
  firms:R.FIRMS.map(f=>({name:f.en,nat:f.nat,appearances:0,wins:0})),nations:{}};
// Rotate a seeded shuffle through every seat, then shuffle the next cohort.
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
  for(let steps=0;s.phase!=='end'&&steps<20000;steps++) R.apply(s,R.bot(s));
  if(!s.end)result.unfinished++;
  else if(s.end.type==='doom')result.extinction++;
  else {result.wins++;if(s.end.type==='time')result.timeout++;result.firms[s.ps[s.end.winner].f].wins++}
  result.meanRounds+=s.round;
}
result.meanRounds=+(result.meanRounds/games).toFixed(2);
for(const f of result.firms)f.rate=f.appearances?+(f.wins/f.appearances).toFixed(2):0;
for(const n of Object.keys(R.NATIONS)){const fs=result.firms.filter(f=>f.nat===n),a=fs.reduce((x,f)=>x+f.appearances,0),w=fs.reduce((x,f)=>x+f.wins,0);result.nations[n]={appearances:a,wins:w,rate:a?+(w/a).toFixed(2):0}}
console.log(JSON.stringify(result,null,1).replace(/\n\s+(?=[^\[{\n]*[,}\]]?\n)/g,' '))

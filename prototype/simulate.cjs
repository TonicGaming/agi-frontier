const R = require('./engine.js');
const [games=200, count=4, seed=1, configFile] = process.argv.slice(2);
if (![2,3,4].includes(+count) || !(+games>0 && Number.isInteger(+games))) throw Error('usage: node simulate.cjs games players seed [config.json]');
const config = configFile ? JSON.parse(require('node:fs').readFileSync(configFile,'utf8')) : {};
const result = {games:+games,players:+count, seed:+seed, config:{...R.defaults,...config}, wins:0, extinction:0, unfinished:0, meanRounds:0,
  firms:R.firms.map(f=>({name:f[0],appearances:0,wins:0}))};
// Rotate a seeded shuffle through every seat, then shuffle the next cohort.
let shuffleSeed=Number(seed)>>>0;
let seats=[];
for(let game=0;game<games;game++){
  if(game%R.firms.length===0){
    seats=R.firms.map((_,i)=>i);
    for(let i=seats.length-1;i>0;i--){
      shuffleSeed=(Math.imul(shuffleSeed,1664525)+1013904223)>>>0;
      const j=Math.floor(shuffleSeed/4294967296*(i+1));
      [seats[i],seats[j]]=[seats[j],seats[i]];
    }
  }
  const ids=Array.from({length:+count},(_,i)=>seats[(game+i)%seats.length]);
  ids.forEach(i=>result.firms[i].appearances++);
  const s=R.create(ids,+seed+game,config);
  while(!s.end && s.round<=100) R.apply(s,R.bot(s));
  if(!s.end)result.unfinished++;
  else if(s.end.type==='doom')result.extinction++;
  else {result.wins++;result.firms[s.ps[s.end.winner].f].wins++}
  result.meanRounds+=Math.min(s.round,100)
}
result.meanRounds=+(result.meanRounds/games).toFixed(2);
console.log(JSON.stringify(result,null,2))

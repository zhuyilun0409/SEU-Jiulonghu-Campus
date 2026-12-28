import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {scoreHand,fans,settle} from '../src/dorm-games/mcr.js';
import {rank} from '../src/dorm-games/deal.js';
import {mahjong,claims,tileAction,tileChoices,tileView,waitsFor} from '../src/dorm-games/mahjong.js';

// Generated legal partitions cross-checked with PyMahjongGB 1.4.0. No
// external library is needed to run these tests or play offline.
// 1–9 characters, a–i dots, A–I bamboo. Winning tile is last. Third
// column encodes seat, round, flower count and special circumstances.
const alphabet='123456789abcdefghiABCDEFGHI东南西北中发白';
function parse(h,exposed='',flags='000'){
  const allocated=Array(34).fill(0);
  const id=r=>{assert(r>=0&&allocated[r]<4);return r*4+allocated[r]++};
  const hand=[...h].map(t=>id(alphabet.indexOf(t)));
  const melds=exposed?exposed.split(' ').map(([kind,s])=>{
    const r=alphabet.indexOf(s);
    const type=({吃:'eat',碰:'peng',明:'exposed',暗:'hidden'})[kind];
    return {type,cards:(type==='eat'?[r-1,r,r+1]:Array(type==='peng'?3:4).fill(r)).map(id)};
  }):[];
  return {hand,melds,win:hand.at(-1),wind:+flags[0],round:+flags[1],flowers:+flags[2],
    self:flags.includes('摸'),fourth:flags.includes('绝'),kong:flags.includes('杠'),last:flags.includes('末')};
}
const fixtures=JSON.parse(readFileSync(new URL('./mcr-cases.json',import.meta.url)));
const seen=new Set();
for(const [h,m,f,points] of fixtures){
  const c=parse(h,m,f),s=scoreHand(c);
  assert.equal(s?.core,points,[h,m,f,JSON.stringify(s)].join(' '));
  assert.equal(s.canWin,points>=8);
  assert.equal(s.total,points+(s.canWin?c.flowers:0));
  assert.equal(s.fan.reduce((v,a)=>v+a.points,0),s.total);
  for(const v of s.fan)seen.add(v.name);
}
assert.equal(Object.keys(fans).length,81);
assert.deepEqual([...Object.keys(fans),'明暗杠'].filter(k=>!seen.has(k)),[]);
const low=parse('567bbbbceee北北a','','328');
assert.equal(scoreHand(low).core,7);
assert(!scoreHand(low).canWin,'flowers cannot raise 7 to 8');
const good=parse('2CDEIIIcdehhh2','','218');
assert.equal(scoreHand(good).core,8);
assert.equal(scoreHand(good).total,16);
assert.deepEqual(settle(8,1,-1),[-16,48,-16,-16]);
assert.deepEqual(settle(8,3,2),[-8,-8,-16,32]);
assert.equal(scoreHand(parse('11223344556677','','010摸')).core,89);
assert.equal(scoreHand(parse('11123456789995')).core,91);
let seed=1218;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const game=(n=0)=>mahjong(['甲','乙','丙','丁'],0,random,n);
for(let j=0;j<4;j++){
  const dealers=new Set();
  for(let n=j*4;n<(j+1)*4;n++){
    const g=game(n);
    dealers.add(g.dealer);
    assert.equal(g.round,j);
    assert.equal(g.order[0],g.turn);
    for(const [i,p] of g.players.entries()){
      assert.equal(p.wind,'东南西北'[g.order.indexOf(i)]);
      assert(p.hand.every(id=>id<136)&&p.flowers.every(id=>id>=136));
      assert.equal(p.hand.length,i===g.turn?14:13);
    }
  }
  assert.equal(dealers.size,4);
}
function setSeat(g,c,self){
  const i=g.order[c.wind];
  const p=g.players[i];
  Object.assign(p,{hand:c.hand.filter(id=>self||id!==c.win),melds:c.melds,
    flowers:Array.from({length:c.flowers},(_,i)=>136+i)});
  g.drawn=self?c.win:null;g.turn=i;g.seq=1;return i;
}
{
  const g=game(8),i=setSeat(g,low,false);
  assert(!claims(g,g.order[2],low.win).some(v=>v.seat===i&&v.choices[0].type==='win'));
  const outs=waitsFor(tileView(g,i),i);
  assert(outs.some(o=>o.r===rank(low.win)&&o.claim===7&&o.draw>=8));
  const preview=waitsFor(tileView(g,i),i,null,true).find(o=>o.r===rank(low.win));
  assert.deepEqual(preview.claimFan,scoreHand({...low,flowers:0}).fan);
  assert.deepEqual(preview.drawFan,scoreHand({...low,flowers:0,self:true}).fan);
  assert(!preview.drawFan.some(v=>v.name==='花牌'));
  g.phase='claim';g.queue=[{seat:i,choices:[]}];
  assert(!tileAction(g,i,{type:'win'}));
}
{
  const g=game(4),i=setSeat(g,good,false);
  assert(claims(g,g.order[1],good.win).some(v=>v.seat===i&&v.choices[0].type==='win'));
}
{
  // A kong followed by a flower and then the winning tile is not a
  // replacement win. Flowers never reach the player's concealed hand.
  const g=game(),c=parse('1111aaabbbccc东');
  const seat=setSeat(g,c,true);
  g.stock=[136,143,109,1];
  assert(tileAction(g,seat,tileChoices(g,seat).find(x=>x.type==='hidden')));
  assert.equal(g.drawn,109);
  assert(!g.extra);
  assert(tileAction(g,seat,{type:'self'}));
  assert(g.scored.fan.some(f=>f.name==='花牌'));
  assert(!g.scored.fan.some(f=>f.name==='杠上开花'));
}
{
  const g=game(),i=setSeat(g,parse('1111aaabbbccc东'),true);
  g.stock=[109,1];
  assert(tileAction(g,i,tileChoices(g,i).find(x=>x.type==='hidden')));
  assert(tileAction(g,i,{type:'self'}));
  assert(g.scored.fan.some(f=>f.name==='杠上开花'));
}
{
  const g=game();g.stock=[143];
  const p=g.players[0];
  for(const v of g.players.slice(1))v.hand=[];
  assert(tileAction(g,0,{type:'discard',id:p.hand[0]}));
  assert.equal(g.winner,-1);assert.equal(g.players[1].river.at(-1),143);
}
console.log('PASS national MCR 81 fans + mixed kongs, 8 before flowers, 16 hands, wait forecast, supplements, last flower and settlement');

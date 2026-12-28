import * as gala from '../gala/model.js';
import {options as galaOptions,validKeys as galaKeys} from '../gala/rules.js';
import * as brawl from '../skybooks/arena/match.js';
import {validKeys,roomRules as brawlRules} from '../skybooks/arena/rules.js';
import * as football from '../football/model.js';
import {routeGame,roomOptions,legal as validThrow,toss,postStep,releaseInputs} from '../post/model.js';
import {dispatch,command as assign,validMove,tick as busTick} from '../dispatch/model.js';
import {match as rally,press as swing,tick as rallyTick,validAction,legal as rallyRules} from '../shuttle/model.js';
import {ascent,advance as ascend,steer as climb,resetHeld as untie,allowed as validStep,legal as climbRules} from '../skybooks/model.js';
import {vigil,steer,advance,packet as lampInput,resetHeld} from '../lantern/model.js';
import {watchRound,enquire,stepWatch} from '../nightwatch/watch.js';
import {validReport} from '../nightwatch/zones.js';
import {newCast,setBearing,stepCast} from '../angling/model.js';
import {newShift,cook,stepShift} from '../canteen/shift.js';
import {roundOf,stepRound,decode,firePacket} from '../putting/round.js';
const uint=(value,max)=>Number.isInteger(value)&&value>=0&&value<=max;
export function optionsFor(kind,v){
 if(kind==='gala')return galaOptions(v,true);
 if(kind==='football'&&football.validRules(v))return {mode:v.mode,level:v.level};
 if(kind==='dispatch'&&uint(v?.mode,2))return {mode:v.mode};
 if(kind==='shuttle'&&rallyRules(v))return {mode:v.mode};
 if(kind==='ascent'&&v?.brawl!==undefined)return brawlRules(v);
 if(kind==='ascent'&&climbRules(v))return {mode:v.mode};
 if(kind==='post'&&roomOptions(v))return {leg:v.leg,mode:v.mode,team:v.team};
 if(kind==='lantern'&&uint(v?.mode,2)&&uint(v.major,2)&&(v.friend===undefined||uint(v.friend,2)))
   return {mode:v.mode,major:v.major,friend:v.friend??v.major};
 if(kind==='nightwatch'&&v?.mode===1)return {mode:1};
 if(kind==='putting'&&uint(v?.course,2))return {course:v.course};
 if(kind==='canteen'&&uint(v?.tool,2))return {tool:v.tool};
 if(kind==='angling'&&uint(v?.bank,3)&&uint(v?.bait,2)&&uint(v?.slot,3))
   return {bank:v.bank,bait:v.bait,slot:v.slot};
 return null;
}
// The room owns a single 60 Hz clock. Only input changes cross the wire.
// No player can propose points, a fish, elapsed time or another player's keys.
export function newMatch(kind,opts,seed){
 const options=optionsFor(kind,opts);
 if(!options||!uint(seed,4294967295))return null;
 const people=options.humans??2;
 const g={kind,tick:0,over:false,countdown:144,held:Array(people).fill(0)};
 if(kind==='gala'){g.countdown=0;g.gala=gala.game(options,seed,people)}
 if(kind==='football')g.football=football.fixture({...options,players:3,first:seed%2,seed});
 if(kind==='dispatch')g.dispatch=dispatch(options.mode,seed,true);
 if(kind==='shuttle')g.rally=rally({players:3,mode:options.mode,seed,first:seed%2});
 if(kind==='ascent')g.ascent=options.brawl?brawl.match(options,seed,people):ascent(options.mode,seed,true);
 if(kind==='post')g.post=routeGame(options.leg,options.mode,seed,options.team);
 if(kind==='lantern')g.vigil=vigil(options.mode,seed,[options.major,options.friend]);
 if(kind==='angling'){
   g.seats=[0,1].map(()=>newCast({...options,race:true,seed}));
 }
 if(kind==='canteen')g.kitchen=newShift({...options,team:true,seed});
 if(kind==='nightwatch')g.watch=watchRound(1,seed,true);
 if(kind==='putting')g.putting=roundOf(options.course,true);
 return g;
}
export function inputOf(kind,m,g){
 if(kind==='gala'&&galaKeys(m?.keys)&&m.x==null)return [m.keys];
 if(kind==='football'&&football.validKeys(m?.keys)&&m.x==null)return [m.keys];
 if(kind==='dispatch'&&validMove(m?.keys,m?.x))return [m.keys,m.x];
 if(kind==='shuttle'&&validAction(m?.keys)&&m.x==null)return [m.keys];
 if(kind==='ascent'&&(g?.ascent?.brawl?validKeys:validStep)(m?.keys)&&m.x==null)return [m.keys];
 if(kind==='post'&&validThrow(m?.keys)&&m.x==null)return [m.keys];
 if(kind==='lantern'&&lampInput(m?.keys,m?.x))return m.x==null?[m.keys]:[m.keys,m.x];
 if(kind==='nightwatch'&&validReport(m?.keys,m?.x))return [m.keys,m.x];
 if(kind==='putting'&&decode(m?.keys,m?.x))return [m.keys,m.x];
 if(kind==='canteen'&&uint(m?.keys,8)&&uint(m.x,511))return [m.keys,m.x];
 if(kind==='angling'&&uint(m?.keys,15)&&(m.x==null||Number.isInteger(m.x)&&Math.abs(m.x)<=520))
   return m.x==null?[m.keys]:[m.keys,m.x];
 return null;
}
function apply(g,side,keys,x){
 if(g.kind==='gala'){gala.input(g.gala,side,keys);return}
 if(g.kind==='football'){football.input(g.football,side,keys);return}
 if(g.kind==='dispatch'){assign(g.dispatch,side,keys,x);return}
 if(g.kind==='shuttle'){swing(g.rally,side,keys);return}
 if(g.kind==='ascent'){(g.ascent.brawl?brawl.input:climb)(g.ascent,side,keys);return}
 if(g.kind==='post'){toss(g.post,side,keys);return}
 if(g.kind==='lantern'){steer(g.vigil,side,keys,x);return}
 if(g.kind==='nightwatch'){enquire(g.watch,side,keys,x);return}
 if(g.kind==='putting'){firePacket(g.putting,side,keys,x);return}
 g.held[side]=keys;
 if(g.kind==='angling'&&x!=null)setBearing(g.seats[side],x/1000);
 if(g.kind==='canteen')cook(g.kitchen,side,keys,x&1,x>>1);
}
function tick(g){
 if(g.over)return;
 g.tick++;
 if(g.countdown>0){g.countdown--;return}
 if(g.kind==='gala'){gala.tick(g.gala);g.over=g.gala.over}
 if(g.kind==='football'){football.tick(g.football);g.over=g.football.over}
 if(g.kind==='dispatch'){busTick(g.dispatch);g.over=g.dispatch.over}
 if(g.kind==='shuttle'){rallyTick(g.rally);g.over=g.rally.over}
 if(g.kind==='ascent'){(g.ascent.brawl?brawl.tick:ascend)(g.ascent);g.over=g.ascent.over}
 if(g.kind==='post'){postStep(g.post);g.over=g.post.over}
 if(g.kind==='lantern'){advance(g.vigil);g.over=g.vigil.over}
 if(g.kind==='angling'){
   for(let i=0;i<2;i++){
     const seat=g.seats[i];seat.live=true;
     stepCast(seat,g.held[i]);
   }
   g.over=g.seats[0].over&&g.seats[1].over;
 }
 if(g.kind==='canteen'){
   stepShift(g.kitchen);
   g.over=g.kitchen.over;
 }
 if(g.kind==='nightwatch'){stepWatch(g.watch);g.over=g.watch.over}
 if(g.kind==='putting'){
   stepRound(g.putting);
   g.over=g.putting.over;
 }
}
export function clearMatch(g){
 if(g.kind==='gala')gala.reset(g.gala);
 if(g.kind==='football')football.reset(g.football);
 if(g.kind==='ascent')(g.ascent.brawl?brawl.reset:untie)(g.ascent);
 if(g.kind==='post')releaseInputs(g.post);
 if(g.kind==='lantern')resetHeld(g.vigil);
 g.held.fill(0);
 if(g.kind==='angling')for(const f of g.seats){
   if(f.phase==='load'){f.phase='ready';f.power=0;f.age=0}
   f.button=false;f.last=0;
 }
}
// Each action edge gets its own tick even if an entire tap arrived in one
// WebSocket turn. A packet covers at most 30 ticks, including server stalls.
export function advanceMatch(g,queues,ticks){
 const start=g.tick,events=[];
 for(let i=0;i<ticks&&!g.over;i++){
   if(!g.countdown)for(let j=0;j<g.held.length;j++){
     const e=queues[j].shift();if(!e)continue;
     events.push([i,j,...e]);apply(g,j,...e);
   }
   tick(g);
 }
 return {start,ticks:g.tick-start,events};
}
export function applyFrame(g,m){
 if(!g||m.start!==g.tick||!uint(m.ticks,30)||!Array.isArray(m.events)||m.events.length>m.ticks*g.held.length)return false;
 let i=0;
 for(let k=0;k<m.ticks;k++){
   while(i<m.events.length&&m.events[i]?.[0]===k){
     const e=m.events[i++];
     if(!Array.isArray(e)||!uint(e[1],g.held.length-1)||e.length>4||!inputOf(g.kind,{keys:e[2],x:e[3]},g))return false;
     apply(g,e[1],e[2],e[3]);
   }
   tick(g);
 }
 return i===m.events.length&&g.tick===m.start+m.ticks;
}
// Only the presentation copy may run slightly ahead of the last packet.
export function predictMatch(g,ticks){
 while(ticks-->0&&!g.over)tick(g);
}

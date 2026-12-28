import {makeTable,act,seats,tableKinds} from './match.js';
import {completed,validHistory} from './series.js';

// A local hand can survive an app restart without saving a mutable copy
// of the wall, private hands, claim queues or generated scores. Replay
// only validated choices through the same rules used during the game.
function pack(action){
  if(action.type==='bid')return -action.n-1;
  if(action.type==='discard')return action.id;
  return [action.type,...(action.cards||[])];
}
export function unpack(entry){
  if(Array.isArray(entry))return {type:entry[0],cards:entry.slice(1)};
  return entry<0?{type:'bid',n:-entry-1}:{type:'discard',id:entry};
}
export const safeMove=a=>Number.isInteger(a)&&a>=-4&&a<136||Array.isArray(a)&&a.length>0&&a.length<=21&&
  ['play','pass','eat','peng','exposed','hidden','add'].includes(a[0])&&
  a.slice(1).every(v=>Number.isInteger(v)&&v>=0&&v<136);
export function restoreHolds(data){
  const out={};
  for(const kind of tableKinds){
    const d=data?.[kind];
    if(![1,2].includes(d?.v)||!Number.isInteger(d.seed)||d.seed<0||d.seed>4294967295||
       !Number.isSafeInteger(d.num)||d.num<1||d.num>1e7||!Array.isArray(d.total)||
       d.total.length!==seats(kind)||!d.total.every(n=>Number.isInteger(n)&&Math.abs(n)<1e8)||
       d.total.reduce((s,v)=>s+v,0)!==0||!Array.isArray(d.moves)||d.moves.length>320||!d.moves.every(safeMove))continue;
    out[kind]={v:d.v,seed:d.seed,num:d.num,total:d.total.slice(),moves:d.moves.slice()};
    if(kind==='mahjong')out[kind].rows=validHistory(d.rows,(d.num-1)%16,d.total);
  }
  return out;
}
export function opening(kind,name,data){
  let state=data.seed;
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const game=makeTable(kind,[name],data.num,random,data.v===1);
  return {game,random};
}
function load(kind,name,data){
  const {game,random}=opening(kind,name,data);
  for(const move of data.moves){
    if(!act(game,game.turn,unpack(move),random)||game.phase==='over')return null;
  }
  return {game,num:data.num,total:data.total,random,data,rows:data.rows||[]};
}
function checkpoint(kind,num,total,rows){
  const data={v:2,num,seed:Math.floor(Math.random()*4294967296),moves:[],total:total.slice()};
  if(kind==='mahjong')data.rows=rows;
  return data;
}
export function seatLocal(held,kind,name,previous=null){
  if(held[kind]&&(!previous||held[kind].num===previous.num+1)){
    const v=load(kind,name,held[kind]);
    if(v)return v;
  }
  const num=previous?previous.num+1:1;
  const carry=previous&&(kind!=='mahjong'||(num-1)%16!==0);
  const total=carry?previous.total.slice():Array(seats(kind)).fill(0);
  const data=held[kind]=checkpoint(kind,num,total,carry?previous.rows:[]);
  return load(kind,name,data);
}
export function playLocal(held,local,choice){
  const {game,data,random}=local;
  if(!act(game,game.turn,choice,random))return false;
  if(game.phase==='over'){
    // Keep a compact, immutable record of the completed deal. The live
    // checkpoint is already pointing at a different hand after this.
    const {v,num,seed,moves}=data;
    local.record={v,num,seed,moves:[...moves,pack(choice)]};
    local.total=local.total.map((v,i)=>v+game.delta[i]);
    local.rows=completed(local.rows,game);
    // Waiting at a result screen is a safe place to leave. Persist the
    // next hand before displaying it so a restart cannot settle twice.
    if(game.kind==='mahjong'&&game.handNo<15)
      held.mahjong=checkpoint('mahjong',local.num+1,local.total,local.rows);
    else delete held[game.kind];
  }else data.moves.push(pack(choice));
  return true;
}

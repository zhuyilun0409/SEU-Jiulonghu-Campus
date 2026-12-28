import {opening,unpack,safeMove} from './checkpoint.js';
import {tableKinds,act,seats} from './match.js';
import {completed} from './series.js';

// Local single-player only. Store exactly one completed deal of each
// kind, using the original shuffled order and actual choices, not AI
// predictions. Even an old deal works after a change to the opponents.
export function restoreRecord(data){
  if(!data||![1,2].includes(data.v)||!Number.isSafeInteger(data.num)||data.num<1||data.num>1e7||
    !Number.isInteger(data.seed)||data.seed<0||data.seed>4294967295||
    !Array.isArray(data.moves)||!data.moves.length||data.moves.length>321)return null;
  const n=data.moves.length;
  for(let j=0;j<n;j++){
    const a=data.moves[j];
    if(j===n-1&&Array.isArray(a)&&a.length===1&&['self','win'].includes(a[0]))continue;
    if(!safeMove(a))return null;
  }
  return {v:data.v,num:data.num,seed:data.seed,moves:data.moves.map(m=>Array.isArray(m)?m.slice():m)};
}

export function playback(kind,name,record){
  const d=restoreRecord(record);
  if(!d||!tableKinds.includes(kind))return null;
  const choices=d.moves.map(unpack),turns=[],n=choices.length;
  const fresh=()=>opening(kind,name,d);
  function apply(state,k){
    const {game,random}=state;
    return game.phase!=='over'&&act(game,game.turn,choices[k],random);
  }
  // Validate the entire deal, including its last move, only on demand.
  // No history imports from rooms and no partial hand can be inspected.
  const original=fresh();
  for(let j=0;j<n;j++){
    turns.push(original.game.turn);
    if(!apply(original,j))return null;
  }
  if(original.game.phase!=='over')return null;
  const final=original.game,own=[];
  turns.forEach((turn,j)=>{if(!turn)own.push(j)});
  let current=fresh(),pos=0;
  function seek(index){
    if(!Number.isInteger(index)||index<0||index>n)return false;
    if(index<pos){current=fresh();pos=0}
    while(pos<index)apply(current,pos++);
    return true;
  }
  function mine(step){
    const k=step<0?own.findLast(i=>i<pos):own.find(i=>i>pos);
    return k??-1;
  }
  function fork(){
    if(pos>=n||turns[pos]!==0)return null;
    // A separate generator, wall, hands, score and transaction scope.
    // The trial cannot advance a match or overwrite a held game.
    const trial=fresh();
    for(let j=0;j<pos;j++)apply(trial,j);
    return {...trial,num:d.num,rows:[],total:Array(seats(kind)).fill(0),trial:true};
  }
  return {seek,mine,fork,kind,turns,choices,n,final,num:d.num,
    get pos(){return pos},get game(){return current.game}};
}
export function playTrial(trial,choice){
  if(!trial?.trial||!act(trial.game,trial.game.turn,choice,trial.random))return false;
  if(trial.game.phase==='over'){
    trial.total=trial.game.delta.slice();
    trial.rows=completed([],trial.game);
  }
  return true;
}

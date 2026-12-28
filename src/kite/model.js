import {validStamp} from '../activity-stamps.js';
import {drawFabric,anchorUV} from './cloth.js';
const patterns={
  lake:{name:'九龙湖晨风',base:'#fff4cf',shape:'diamond',strokes:[
    {color:'#114847',size:6,points:[[.283,.358],[.344,.377],[.392,.342]]},
    {color:'#286c63',size:5,points:[[.35,.27],[.398,.298],[.46,.271]]},
    {color:'#fff1c8',size:5,points:[[.45,.315],[.502,.345],[.55,.309]]}
  ]},
  ginkgo:{name:'银杏叶',base:'#f6d66b',shape:'butterfly',strokes:[
    {color:'#166b5c',size:16,points:[[.16,.55],[.28,.45],[.38,.54],[.5,.43],[.62,.55],[.75,.46]]},
    {color:'#e68d36',size:11,points:[[.5,.15],[.5,.82]]}
  ]},
  star:{name:'星光',base:'#273b72',shape:'diamond',strokes:[
    {color:'#fbe7a7',size:13,points:[[.5,.14],[.56,.43],[.83,.5],[.56,.57],[.5,.86],[.44,.57],[.17,.5],[.44,.43],[.5,.14]]},
    {color:'#e9867b',size:8,points:[[.23,.29],[.31,.36],[.23,.43]]}
  ]},
  swallow:{name:'燕子',base:'#e9f1ed',shape:'swallow',strokes:[
    {color:'#243e72',size:16,points:[[.08,.48],[.32,.42],[.48,.52],[.66,.39],[.91,.46]]},
    {color:'#e06d59',size:9,points:[[.34,.2],[.5,.48],[.66,.2]]}
  ]}
};
const ringPositions=[[.24,.34],[.72,.43],[.48,.68],[.82,.28],[.18,.62],
  [.47,.23],[.76,.58],[.31,.69],[.18,.25],[.62,.47],[.82,.69],[.43,.33]];
// The canvas, the world and the hit test all use this same vertical plane.
export const field={width:30,height:15,depth:10,radius:1.45};
export const flightX=x=>(x-.5)*field.width;
export const flightY=y=>12+(y-.48)*field.height;
export const windLabel=wind=>Math.abs(wind)<.035?'静风':(wind>0?'向右':'向左')+(Math.abs(wind)>.18?'强风':'微风');

const clonePoints=points=>points.map(([x,y])=>[Number(x),Number(y)]);
const cloneStroke=stroke=>({color:String(stroke.color),size:Number(stroke.size),points:clonePoints(stroke.points)});

export function defaultKite(name='lake'){
  const source=patterns[name]??patterns.lake;
  return {name:source.name,pattern:name,motif:name,base:source.base,shape:source.shape,
    strokes:source.strokes.map(cloneStroke),tail:'#e68d36',tailLength:.7};
}

export function kitePatterns(){
  return Object.entries(patterns).map(([id,pattern])=>({id,name:pattern.name,base:pattern.base,shape:pattern.shape}));
}

export function kiteRing(index=0){return ringPositions[(Math.max(0,index)||0)%ringPositions.length]}

export function normalizeKite(value){
  const fallback=defaultKite();
  if(!value||typeof value!=='object')return fallback;
  const strokes=Array.isArray(value.strokes)?value.strokes.map(stroke=>({
    color:/^#[0-9a-f]{6}$/i.test(stroke?.color)?stroke.color:'#0d7667',
    size:Math.max(2,Math.min(38,Number(stroke?.size)||8)),
    points:Array.isArray(stroke?.points)?stroke.points.filter(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))
      .map(([x,y])=>[Math.max(0,Math.min(1,Number(x))),Math.max(0,Math.min(1,Number(y)))]):[]
  })).filter(stroke=>stroke.points.length>1).slice(0,220):[];
  return {
    name:typeof value.name==='string'&&value.name.trim()?value.name.trim().slice(0,24):fallback.name,
    motif:typeof value.motif==='string'&&Object.hasOwn(patterns,value.motif)?value.motif:null,
    pattern:typeof value.pattern==='string'?value.pattern:'custom',
    base:/^#[0-9a-f]{6}$/i.test(value.base)?value.base:fallback.base,
    shape:['diamond','butterfly','swallow'].includes(value.shape)?value.shape:fallback.shape,
    strokes,
    ...(validStamp(value.stamp?.id)&&[1,2,3].includes(value.stamp.tier)?
      {stamp:{id:value.stamp.id,tier:value.stamp.tier,
        layer:Number.isSafeInteger(value.stamp.layer)?Math.max(0,Math.min(strokes.length,value.stamp.layer)):strokes.length}}:{}),
    tail:/^#[0-9a-f]{6}$/i.test(value.tail)?value.tail:fallback.tail,
    tailLength:Math.max(.25,Math.min(1,Number(value.tailLength)||fallback.tailLength))
  };
}

export function drawKite(ctx,design,width,height,{scale=1,shadow=true,cx=width/2,cy=height*.43,rotation=0,time=performance.now(),texture}={}){
  const size=Math.min(width,height)*.28*scale;
  ctx.save();
  ctx.translate(cx,cy);ctx.rotate(rotation);
  const [,[,bottom]]=anchorUV(design.shape);
  const tailY=(bottom-.5)*size*2;
  ctx.lineWidth=Math.max(2,3.5*scale);ctx.lineCap='round';
  for(let i=0;i<3;i++){
    const x=(i-1)*size*.056,tail=size*(.72+design.tailLength*.93)*(i===1?1:.878),wave=Math.sin(time/450+i)*size*.102;
    ctx.strokeStyle=i===1?design.tail:'#e5ad52';ctx.beginPath();ctx.moveTo(0,tailY-.025*size);
    ctx.bezierCurveTo(x-wave,tailY+tail*.3,x+wave,tailY+tail*.7,x+wave*.5,tailY+tail);ctx.stroke();
  }
  if(texture)ctx.drawImage(texture,-size,-size,2*size,2*size);
  else{ctx.translate(-size,-size);drawFabric(ctx,design,size*2,shadow)}
  ctx.restore();return {cx,cy,size};
}
export function createFlight(freestyle=false){
  const free=freestyle===true;
  return {time:0,free,limit:free?Infinity:55,x:.5,y:.48,vx:0,vy:0,altitude:12,line:Math.hypot(field.depth,10.8),
    stability:1,score:0,wind:.11,ringIndex:0,rings:0,ringCooldown:0,chain:0,bestChain:0,
    lastRing:-10,reward:0,finished:false,landed:false,best:false};
}

export function stepFlight(g,input={},dt=1/60){
  if(g.finished)return g;
  // A slow frame must not skip a wind ring or add time beyond the finish.
  dt=Math.max(0,Math.min(dt,g.limit-g.time));
  if(dt>1/60){
    const slices=Math.ceil(dt*60);
    for(let i=0;i<slices;i++)stepFlight(g,input,dt/slices);
    return g;
  }
  const x=Math.max(-1,Math.min(1,Number(input.x)||0)),y=Math.max(-1,Math.min(1,Number(input.y)||0));
  const reel=Boolean(input.reel),boost=Boolean(input.boost);
  g.time+=dt;
  g.wind=.18*Math.sin(g.time*.22)+.11*Math.sin(g.time*.67+1.4);
  const catchUp=1-Math.exp(-10*dt);
  g.vx+=(x*.375+g.wind*.38-g.vx)*catchUp;
  g.vy+=(y*.4+Math.sin(g.time*.53)*.025+(Number(boost)-Number(reel))*.31-g.vy)*catchUp;
  g.x=Math.max(.08,Math.min(.92,g.x+g.vx*dt));
  g.y=Math.max(.12,Math.min(.82,g.y+g.vy*dt));
  g.altitude=flightY(g.y);
  g.line=Math.hypot(field.depth,flightX(g.x),g.altitude-1.2);
  const balance=.98-Math.abs(g.y-(.48+g.wind*.35))*.68-Math.abs(g.vx)*.33-Math.abs(g.vy)*.44;
  g.stability=Math.max(0,Math.min(1,g.stability+(balance-g.stability)*dt*2.5));
  if(g.free)return g;
  g.score+=Math.max(0,g.stability-.35)*dt*10;
  g.ringCooldown=Math.max(0,g.ringCooldown-dt);
  const [rx,ry]=kiteRing(g.ringIndex);
  if(g.time-g.lastRing>4)g.chain=0;
  if(g.ringCooldown===0&&Math.hypot((g.x-rx)*field.width,(g.y-ry)*field.height)<=field.radius){
    g.chain++;g.rings++;g.bestChain=Math.max(g.bestChain,g.chain);
    g.lastRing=g.time;g.reward=75+Math.min(4,g.chain-1)*10;
    g.score+=g.reward;g.ringIndex++;g.ringCooldown=.3;
  }
  if(g.time>=g.limit-1e-8){g.time=g.limit;g.finished=true;g.landed=true}
  return g;
}

export function landKite(g,state){
  g.finished=g.landed=true;
  if(g.free)return '收线完成 · 自由放飞 '+Math.round(g.time)+' 秒';
  const score=Math.round(g.score),prior=Number(state.kiteBest)||0;
  g.best=score>prior;state.kiteBest=Math.max(prior,score);
  state.kiteStamps=Math.max(Number(state.kiteStamps)||0,Math.floor(g.rings/2));
  return (g.best?'新纪录 · ':'')+score+' 分 · 穿圈 '+g.rings+' 次 · 最高连穿 '+g.bestChain+' 次';
}

export {patterns};

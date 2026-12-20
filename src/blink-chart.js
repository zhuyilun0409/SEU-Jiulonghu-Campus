import {mapFont} from './settings/map-font.js';
import {clearPulse,pulse} from './interface-motion.js';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const TAU=2*Math.PI;
// The same offline survey canvas drives both maps. Points are always
// identified in metres, even on retina displays and at fractional zoom.
export function blinkChart(canvas,sheet,read,choose){
  const c=canvas.getContext('2d'),pointers=new Map();
  let x=140,z=90,scale=1,w=1,h=1,res=1,zoom=1,start,gesture,frame;
  let highlight=false;
  const project=(u,v)=>[(u-x)*scale+w/2,(v-z)*scale+h/2];
  const world=([u,v])=>[x+(u-w/2)/scale,z+(v-h/2)/scale];
  const local=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  function dot(u,v,r,fill,edge,width=1.8){
    c.beginPath();c.arc(u,v,r,0,TAU);c.fillStyle=fill;c.fill();
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
  }
  function constrain(){
    const a=Math.max(0,1080-w/scale/2),b=Math.max(0,870-h/scale/2);
    x=clamp(x,140-a,140+a);z=clamp(z,90-b,90+b);
  }
  function paint(){
    frame=null;
    if(!canvas.clientWidth)return;
    const {marks,selected,landing,player,friend,group}=read();
    res=Math.min(window.devicePixelRatio||1,2);w=canvas.clientWidth;h=canvas.clientHeight;
    const cw=Math.round(w*res),ch=Math.round(h*res);
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
    scale=Math.min(w/2160,h/1740)*zoom;constrain();
    c.setTransform(res,0,0,res,0,0);c.fillStyle='#d3dbc7';c.fillRect(0,0,w,h);
    const [left,top]=project(-940,-780);
    c.drawImage(sheet,left,top,2160*scale,1740*scale);
    c.strokeStyle='#36534913';c.lineWidth=1;
    for(let u=left%Math.max(50,scale*200);u<w;u+=Math.max(50,scale*200)){c.beginPath();c.moveTo(u,0);c.lineTo(u,h);c.stroke()}
    for(let v=top%Math.max(50,scale*200);v<h;v+=Math.max(50,scale*200)){c.beginPath();c.moveTo(0,v);c.lineTo(w,v);c.stroke()}
    const compact=w<480||h<365;
    const [px,py]=project(...player),[fx,fy]=friend?project(friend[1],friend[2]):[0,0];
    const boxes=[[w-55,5,w,161],[0,h-31,122,h],[0,0,39,52]];
    const colors={'运动':'#96512f','校门':'#964728','生活':'#915f13','教学':'#365e78','室内':'#844f70'};
    const size=compact?11:13;
    c.font='650 '+size+'px '+mapFont('-apple-system,system-ui,sans-serif');c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    const label=(s,u,v,col)=>{
      const ww=c.measureText(s).width/2+5;
      for(const y of [v-14,v+15,v-29]){
        if(y<13||y>h-14||u<ww||u>w-ww)continue;
        if(boxes.some(([l,t,r,b])=>u+ww>l&&u-ww<r&&y+10>t&&y-10<b))continue;
        c.strokeStyle='#f9faed';c.lineWidth=3.8;c.strokeText(s,u,y);c.fillStyle=col;c.fillText(s,u,y);
        boxes.push([u-ww,y-10,u+ww,y+10]);break;
      }
    };
    const on=(u,v)=>u>=-8&&u<=w+8&&v>=-8&&v<=h+8;
    const pins=marks.filter(p=>!p.room&&!p.partner&&p.key!==selected?.key).map(p=>[...project(...p.pin.slice(1)),p]).filter(([u,v])=>on(u,v));
    for(const [u,v,p] of pins){
      const isMajor=p.group==='地标'||p.group==='校门';
      if(zoom<1.3&&group==='全部'&&!isMajor&&compact)continue;
      dot(u,v,isMajor?3.8:3,colors[p.group]||'#18514b','#fff7dc',1.1);
    }
    const anchors=selected&&project(selected.pin[1],selected.pin[2]);
    if(anchors)boxes.push([anchors[0]-36,anchors[1]-38,anchors[0]+36,anchors[1]+20]);
    if(friend&&on(fx,fy)){dot(fx,fy,5.5,'#a03458','#fff');label(friend[0].split(' · ').at(-1),fx,fy,'#962944')}
    if(on(px,py)){
      dot(px,py,12,'#295fa224');dot(px,py,5.4,'#225d9d','#fff');
      label('我',px,py,'#1c4f88');
    }
    for(const [u,v,p] of pins){
      if(group==='全部'&&zoom<1.72&&p.group!=='地标'&&p.group!=='校门'&&!['健雄书院','教学楼1','桃八C宿舍楼'].includes(p.label))continue;
      label(p.label,u,v,colors[p.group]||'#153d36');
    }
    let target=[px,py];
    if(anchors){
      const [a,b]=anchors;
      let [u,v]=landing&&Number.isFinite(landing.x)?project(landing.x,landing.z):anchors;
      target=[u,v];
      if(Math.hypot(u-a,v-b)>2){
        dot(a,b,4.7,'#884b3c','#fff');
        c.setLineDash([4,3]);c.strokeStyle='#8c5033';c.lineWidth=1.7;
        c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.stroke();c.setLineDash([]);
      }
      const col=landing?.error?'#99446b':'#b45121';
      dot(u,v,15,'#ffd76875','#fff8cf',1.3);dot(u,v,10,'#fbe8af80',col);
      dot(u,v,4.3,col,'white',1.5);
      c.strokeStyle=col;c.lineWidth=1.8;
      for(let i=0;i<4;i++){
        const du=Math.cos(i*TAU/4),dv=Math.sin(i*TAU/4);
        c.beginPath();c.moveTo(u+du*8,v+dv*8);c.lineTo(u+du*18,v+dv*18);c.stroke();
      }
      if(on(u,v)){
        const s=selected.group==='自选'?'选定落点':selected.label;
        const span=c.measureText(s).width+20,rx=clamp(u,span/2+6,w-span/2-6);
        const ry=v>53?v-35:v+35;
        c.fillStyle=col;c.beginPath();c.roundRect(rx-span/2,ry-12,span,24,6);c.fill();
        c.fillStyle='#fff8e4';c.fillText(s,rx,ry+.7);
      }
    }
    const step=[5,10,20,50,100,200,500].find(n=>n*scale>=47)||500;
    const a=14,l=step*scale,y=h-15;
    c.fillStyle='#153b37';c.fillRect(a,y,l,2);c.fillRect(a,y-4,2,5);c.fillRect(a+l,y-4,2,5);
    c.textAlign='left';c.font='600 11px system-ui';c.fillText(step+' m',a+l+7,y-1);
    c.fillText('N',16,17);c.beginPath();c.moveTo(20,25);c.lineTo(25,39);c.lineTo(20,36);c.lineTo(15,39);c.fill();
    canvas.dataset.scale=String(scale);canvas.dataset.center=x+','+z;
    if(highlight){
      highlight=false;
      pulse(canvas,canvas.getBoundingClientRect(),...target,true);
    }
  }
  function request(){if(!frame)frame=requestAnimationFrame(paint)}
  function focus(u,v){x=u;z=v;clearPulse(canvas);request()}
  function reset(){zoom=1;focus(140,90)}
  function magnify(k,where=[w/2,h/2]){
    const [u,v]=world(where),old=zoom;zoom=clamp(zoom*k,1,12);
    scale*=zoom/old;focus(u-(where[0]-w/2)/scale,v-(where[1]-h/2)/scale);
  }
  function reveal(pin){
    const [u,v]=project(pin[1],pin[2]);
    if(u<65||v<58||u>w-60||v>h-40)focus(pin[1],pin[2]);else request();
  }
  canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(clamp(-e.deltaY*.0026,-.69,.69)),local(e))},{passive:false});
  function pair(){
    const [[a,b],[d,e]]=[...pointers.values()];
    return {length:Math.max(1,Math.hypot(d-a,e-b)),mid:[(d+a)/2,(e+b)/2]};
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    const pos=local(e);pointers.set(e.pointerId,pos);canvas.setPointerCapture(e.pointerId);
    if(pointers.size===1)start={pos,x,z};else{start=null;gesture=pair()}
  };
  canvas.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return;
    const pos=local(e);pointers.set(e.pointerId,pos);
    if(pointers.size>1){
      const next=pair();magnify(next.length/gesture.length,gesture.mid);
      x+=(gesture.mid[0]-next.mid[0])/scale;z+=(gesture.mid[1]-next.mid[1])/scale;
      gesture=next;request();
    }else if(start){
      const dx=pos[0]-start.pos[0],dy=pos[1]-start.pos[1];
      if(Math.hypot(dx,dy)>5)start.moved=true;
      if(start.moved){canvas.classList.add('grabbing');focus(start.x-dx/scale,start.z-dy/scale)}
    }
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);if(!pointers.size){start=gesture=null;canvas.classList.remove('grabbing')}};
  canvas.onpointerup=e=>{
    if(!pointers.has(e.pointerId))return;
    if(start&&!start.moved&&pointers.size===1)choose(...world(local(e)));
    canvas.onpointercancel(e);
  };
  new ResizeObserver(()=>{
    if(canvas.clientWidth!==w||canvas.clientHeight!==h)clearPulse(canvas);
    request();
  }).observe(canvas);
  return {request,reset,reveal,highlight(){highlight=true;request()},adjust:factor=>magnify(factor),here(u,v){zoom=3;focus(u,v)}};
}

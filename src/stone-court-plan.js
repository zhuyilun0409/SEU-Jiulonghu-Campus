// The woodland opening west of the bridge appears from both directions in
// 1184 and 1253. Register the round paving and fan of tiers from 2017/2018
// to the two existing path ends. Heights are chosen for the walking capsule.
export const courtCenter=[-337.76,-68.28];
export const courtAngle=-.677;
export const fan=1.052,aisle=.103,rows=6,rise=.402,rim=16.88,depth=1.412;
export const stoneY=.184,crest=rim+depth*rows,back=crest+1.16;
const steps=2*rows,runBack=.36;
const [cx,cz]=courtCenter,cos=Math.cos(courtAngle),sin=Math.sin(courtAngle);
export const fanPoint=(r,a=0)=>[cx+r*Math.cos(courtAngle+a),cz+r*Math.sin(courtAngle+a)];
export const stonePin=['湖畔石坪',...fanPoint(crest+.47),Math.PI/2-courtAngle];

export function onStoneCourt(x,z,pad=0){
  if(x< -364||x> -291||z< -105||z> -40)return false;
  x-=cx;z-=cz;
  const u=x*cos+z*sin,v=z*cos-x*sin;
  const radius=Math.hypot(x,z);
  return radius<rim+pad||u>=0&&(
    (radius<back+pad&&Math.abs(v)*Math.cos(fan)-u*Math.sin(fan)<pad)||
    (u<44.1+pad&&Math.abs(v)<2.54+pad));
}

export function clearStoneTrees(x,z){
  if(x< -368||x> -289||z< -110||z> -38)return false;
  // Leave a gap to the water. The trees to either side frame the view.
  return onStoneCourt(x,z,2.36)||x<cx&&x> -365&&Math.abs(z-cz-3.6)<9.3||
      (x-cx)**2+(z-cz)**2<22.15**2;
}

export function stoneSeats(){
  const seats=[];
  for(let i=0;i<rows;i++){
    const r=rim+depth*i,n=Math.round((fan-aisle)*r/1.93);
    for(let j=0;j<n;j++)for(const side of [-1,1]){
      const a=side*(aisle+(j+.5)*(fan-aisle)/n);
      const [x,z]=fanPoint(r+.18,a);
      const yaw=-Math.PI/2-courtAngle-a;
      seats.push({x,z,y:stoneY+i*rise,yaw,facing:yaw+Math.PI,row:i,side,slot:j});
    }
  }
  return seats;
}

// One layout for the game, the collision surface and the WebGL 1 flyover.
// Each profile goes from the stage to the top row and back to grade.
// At the central opening every seat-height rise becomes two smaller steps.
export function stoneCourtMesh(){
  const p=[],tri=[],kind=[],uv=[];
  function vert(x,y,z,id,u=0,v=0){p.push(x,y,z);kind.push(id);uv.push(u,v);return p.length/3-1}
  function polar(r,h,a,id,u,v){
    const [x,z]=fanPoint(r,a);
    return vert(x,h,z,id,u,v);
  }
  function band(r,y,s,h,a,b,id,n){
    for(let i=0;i<=n;i++){
      const t=a+(b-a)*i/n;
      const j=polar(r,y,t,id,t,0);polar(s,h,t,id,t,1);
      if(i)tri.push(j-2,j,j-1,j-1,j,j+1);
    }
  }
  const arc=[];
  const sectors=[[-fan,-aisle,28],[-aisle,aisle,8],[aisle,fan,28],[fan,Math.PI*2-fan,96]];
  for(const [a,b,n] of sectors){
    for(let j=0;j<n;j++)arc.push(a+(b-a)*j/n);
  }
  const center=vert(cx,stoneY,cz,0);
  for(const a of arc)polar(rim,stoneY,a,0);
  for(let j=0;j<arc.length;j++)tri.push(center,1+(j+1)%arc.length,j+1);
  band(rim,stoneY,rim,-.04,fan,Math.PI*2-fan,2,96);
  const cap=stoneY+rows*rise;
  for(const [a,b,n] of sectors.slice(0,3)){
    const middle=a===-aisle;
    const step=middle?rise/2:rise,run=middle?depth/2:depth;
    const count=middle?rows*2:rows;
    for(let j=0;j<count;j++){
      const r=rim+run*j,y=stoneY+step*j;
      band(r,y,r,y+step,a,b,2,n);
      band(r,y+step,r+run,y+step,a,b,middle?3:1,n);
      if(!middle){
        const angle=a<0?a:b;
        const idx=polar(r,-.031,angle,5,0,0);
        polar(r,y+step,angle,5,0,1);polar(r+run,y+step,angle,5,1,1);polar(r+run,-.031,angle,5,1,0);
        if(a<0)tri.push(idx,idx+1,idx+2,idx,idx+2,idx+3);
        else tri.push(idx,idx+2,idx+1,idx,idx+3,idx+2);
        // Join only the exposed half of each tier to the central stair.
        const q=a<0?b:a;
        const s=polar(r,y+step*.5,q,2,0,0);
        polar(r,y+step,q,2,0,1);polar(r+run*.5,y+step,q,2,1,1);polar(r+run*.5,y+step*.5,q,2,1,0);
        if(a>0)tri.push(s,s+1,s+2,s,s+2,s+3);
        else tri.push(s,s+2,s+1,s,s+3,s+2);
      }
    }
    band(crest,cap,back,cap,a,b,6,n);
    if(!middle){
      band(back,cap,back,-.031,a,b,5,n);
      const q=a<0?a:b;
      const j=polar(crest,-.031,q,5,0,0);
      polar(crest,cap,q,5,0,1);polar(back,cap,q,5,1,1);polar(back,-.031,q,5,1,0);
      if(a<0)tri.push(j,j+1,j+2,j,j+2,j+3);
      else tri.push(j,j+2,j+1,j,j+3,j+2);
    }
  }
  // Taper the earth bank to ground on both sides of the entrance. Leave
  // enough room behind it for the red walk and its pedestrian route.
  for(const side of [-1,1]){
    const n=28,m=4;
    for(let j=0;j<=n;j++){
      const t=side<0?1-j/n:j/n;
      const a=side*(aisle+(fan-aisle)*t);
      const eased=Math.min(1,t*7.5,(1-t)*5.9),weight=eased*eased*(3-2*eased);
      const extent=2.21+Math.min(1,t*2.32)*1.39+.19*Math.sin(23*t);
      for(let k=0;k<=m;k++){
        const f=k/m;
        const height=weight*(1.-f)*(.86+.18*Math.cos(f*3.14))*Math.min(1.88,extent*.612);
        const j0=polar(back-.04+extent*f,height-.06,a,7,t,f),slice=m+1;
        if(j&&k)tri.push(j0-slice-1,j0-1,j0-slice,j0-slice,j0-1,j0);
      }
    }
  }
  // The route from the road rises onto a landing and descends to lake level.
  const half=back*Math.sin(aisle);
  const local=(d,l,y,id,u,v)=>vert(cx+cos*d-sin*l,y,cz+sin*d+cos*l,id,u,v);
  const top=back*Math.cos(aisle),h=rise*.5;
  for(let j=0;j<steps;j++){
    const r=top+j*runBack,s=r+runBack,y=cap-j*h;
    const a=j?local(r,-half,y,3,0,0):polar(back,cap,-aisle,6,0,0);
    if(!j){
      for(let l=1;l<=8;l++)polar(back,cap,-aisle+l*aisle/4,6,l/8,0);
      // Taper the first tread to the chord of the 14 cm arc.
      const far=s;
      for(let k=0;k<=8;k++){
        const t=-aisle+k*aisle/4;
        local(far,back*Math.sin(t),cap,6,k/8,1);
        if(k)tri.push(a+k-1,a+k,a+k+8,a+k+8,a+k,a+k+9);
      }
      continue;
    }
    local(r,half,y,3,1,0);local(s,half,y,3,1,1);local(s,-half,y,3,0,1);
    tri.push(a,a+1,a+3,a+3,a+1,a+2);
  }
  const rampEnd=top+steps*runBack;
  for(let j=0;j<steps;j++){
    const d=top+(j+1)*runBack,y=cap-j*h;
    const k=local(d,-half,y,2,0,0);local(d,half,y,2,1,0);local(d,half,y-h,2,1,1);local(d,-half,y-h,2,0,1);
    tri.push(k,k+1,k+3,k+3,k+1,k+2);
    for(const sign of [-1,1]){
      const x=sign*half;
      const t=local(d-runBack,x,-.04,5,0,0);
      local(d-runBack,x,y,5,0,1);local(d,x,y,5,1,1);local(d,x,-.04,5,1,0);
      if(sign<0)tri.push(t,t+1,t+2,t,t+2,t+3);
      else tri.push(t,t+2,t+1,t,t+3,t+2);
    }
  }
  const j=local(rampEnd,-half,stoneY,4,0,0);
  local(rampEnd,half,stoneY,4,1,0);local(44.1,2.11,.152,4,1,1);local(44.1,-2.11,.152,4,0,1);
  tri.push(j,j+1,j+3,j+3,j+1,j+2);
  return {p:new Float32Array(p),indices:new Uint16Array(tri),kind:new Uint8Array(kind),uv:new Float32Array(uv)};
}

export function drawStoneCourt(ctx){
  ctx.save();
  ctx.translate(...courtCenter);ctx.rotate(courtAngle);
  ctx.fillStyle='#f2eada';ctx.strokeStyle='#9d8f7a';ctx.lineWidth=1.25;
  ctx.beginPath();ctx.arc(0,0,rim,0,2*Math.PI);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,back,-fan,fan);ctx.arc(0,0,rim,fan,-fan,true);
  ctx.closePath();ctx.fillStyle='#e3d6c2';ctx.fill();ctx.stroke();
  for(let i=2;i<rows;i+=2){
    ctx.beginPath();ctx.arc(0,0,rim+depth*i,-fan,fan);ctx.stroke();
  }
  ctx.fillStyle='#fbf4e7';ctx.fillRect(rim,-2.2,44.1-rim,4.4);
  ctx.restore();
}

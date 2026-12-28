import {MathUtils,PerspectiveCamera,Vector3,Quaternion} from 'three';

const {clamp}=MathUtils;
const up=new Vector3(0,1,0),right=new Vector3(1,0,0);
export const freshLens=()=>({yaw:0,tilt:0,panX:0,panY:0,roll:0,zoom:1});
export function frameRatio(crop,aspect){
  return ({wide:16/9,square:1,portrait:4/5,story:9/16})[crop]||aspect;
}
// Preserve the semantic print ratio. Whole pixels and GPU limits are
// applied once, independently of the size of the controls around the print.
export function printSize(ratio,cap,longest){
  const w=Math.min(longest,longest*ratio,Math.sqrt(cap*ratio));
  for(const [x,y] of [[16,9],[9,16],[4,5],[1,1],[3,2],[8,5],[4,3],[3,4]]){
    if(Math.abs(x/y-ratio)>1e-7||w<x)continue;
    const m=Math.floor(w/x);
    return {w:x*m,h:y*m};
  }
  return {w:Math.max(1,Math.floor(w)),h:Math.max(1,Math.floor(w/ratio+1e-6))};
}
export function printArea(w,h,border){
  const d=Math.min(w,h),pad=border==='paper'?.034:border==='film'?.019:0;
  const x=Math.round(d*pad),y=border==='film'?Math.round(d*.046):x;
  const bottom=border==='paper'?Math.round(d*.155):border==='film'?Math.round(d*.091):0;
  return {x,y,width:w-2*x,height:h-y-bottom};
}

// A second camera only. Transform a fixed arm around the point under the
// original crosshair, then pan the lens on the arm. No simulation, bone,
// game-camera or collision state is re-evaluated during a photograph.
export function lensRig(source,depth,room=false,fit=null){
  const base=new PerspectiveCamera().copy(source,false),cam=new PerspectiveCamera().copy(source,false);
  base.clearViewOffset();cam.clearViewOffset();
  const dist=clamp(depth,.3,45),pivot=new Vector3(0,0,-dist).applyQuaternion(base.quaternion).add(base.position);
  const spin=new Quaternion(),pitch=new Quaternion(),offset=new Vector3();
  const rad=Math.PI/180;
  const baseTilt=Math.asin(clamp((base.position.y-pivot.y)/dist,-1,1));
  const low=Math.min(baseTilt,Math.max(-.18,baseTilt-(room?.085:.36)));
  function resolve(lens,aspect){
    const yaw=clamp(lens.yaw,-(room?.25:1.49),room?.25:1.49);
    const tilt=clamp(baseTilt+lens.tilt,low,Math.max(baseTilt,room?.44:1.18))-baseTilt;
    spin.setFromAxisAngle(up,yaw);pitch.setFromAxisAngle(right,-tilt);
    cam.quaternion.copy(spin).multiply(base.quaternion).multiply(pitch);
    offset.set(0,0,dist).applyQuaternion(cam.quaternion);
    cam.position.copy(pivot).add(offset);
    const zoom=clamp(lens.zoom,.72,3);
    cam.aspect=aspect;cam.zoom=base.zoom*zoom;
    if(fit)cam.fov=fit(aspect);
    // Move the horizon independently of orbit and keep vertical lines
    // upright during horizontal panning.
    cam.quaternion.premultiply(spin.setFromAxisAngle(up,clamp(lens.panX,-1.2,1.2)));
    cam.rotateX(clamp(lens.panY,-.75,.75));cam.rotateZ(clamp(lens.roll,-25,25)*rad);
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    return cam;
  }
  function drag(lens,dx,dy,pan){
    if(pan){
      lens.panX=clamp(lens.panX+dx/Math.max(.75,lens.zoom)*1.32,-1.2,1.2);
      lens.panY=clamp(lens.panY+dy/Math.max(.75,lens.zoom),-.75,.75);
    }else{
      const limit=room?.25:1.49;
      lens.yaw=clamp(lens.yaw-dx*2.55,-limit,limit);
      lens.tilt=clamp(lens.tilt+dy*1.15,low-baseTilt,Math.max(0,(room?.44:1.18)-baseTilt));
    }
  }
  return {resolve,drag,aspect:base.aspect};
}

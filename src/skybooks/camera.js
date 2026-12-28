import * as T from 'three';

const {min,max,sin,cos,atan,PI}=Math;
const {damp,clamp}=T.MathUtils;
// Fixed play plane along the spines. A long lens keeps one world metre
// nearly constant across a jump. Reserve the controls' safe area before
// fitting the two climbers and their next landing on a small phone.
export function cameraRig(camera){
 const depth=27,angle=.207,v=new T.Vector3();
 let cx=0,cy=0,scale=1,shift=0,reset=true;
 let w=0,h=0,area=0;
 function resize(before=76,after=103){
   w=innerWidth;h=innerHeight;
   area=max(160,h-before-after);
   shift=(h-area)*.5-before;
   camera.aspect=w/h;reset=true;
 }
 function track(g,dt){
   let low=Infinity,high=-Infinity,left=9,right=-9;
   for(const p of g.seats){
     const spot=g.pages[g.camp],jump=p.on<0;
     const x=(p.return?spot.x:p.x)*.001;
     const from=g.pages[p.book];
     const next=g.pages[min(g.last,g.camp+4,p.book+1)];
     const y=p.return?spot.y*.001:p.y*.001;
     const dest=next.y*.001;
     // Keep the island and its destination in frame without following
     // the apex of every leap. Landing on a lower page is allowed.
     const centre=jump?clamp(y,min(from.y*.001,y+.28),max(dest,from.y*.001)+.16):y;
     high=max(high,centre+2.16,dest+.83);
     low=min(low,y-.84);
     left=min(left,x-.91,next.x*.001-1.28);
     right=max(right,x+.91,next.x*.001+1.28);
   }
   const narrow=w/h<1.04;
   const wantX=narrow?(left+right)*.5:(left+right)*.123;
   const head=g.over&&g.reason==='top'?.6:1.08;
   const wantY=(low+high)*.5+head;
   const required=max(narrow?9.65:15.64,right-left+1.75);
   const cap=min(w/required,area/max(7.25,high-low+1.98));
   const k=dt>0?min(.085,dt):0;
   scale=reset?cap:min(cap*1.075,damp(scale,cap,3.9,k));
   const halfW=w*.5/scale,halfH=area*.5/scale;
   cx=reset?wantX:damp(cx,wantX,5.7,k);
   cx=clamp(cx,right-halfW+.26,left+halfW-.26);
   cy=reset?wantY:damp(cy,wantY,6.2,k);
   cy=clamp(cy,high-halfH+.22,low+halfH-.18);
   camera.position.set(cx,cy+sin(angle)*depth,cos(angle)*depth);
   camera.rotation.set(-angle,0,0);
   camera.fov=360/PI*atan(h/(2*depth*scale));
   camera.updateProjectionMatrix();
   // The camera looks slightly down on the book covers.
   camera.projectionMatrix.elements[9]=-2*shift/h;
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
   camera.updateMatrixWorld();
   reset=false;
 }
 function screen(x,y,z=.36){
   v.set(x,y,z).project(camera);
   return [w*.5*(1+v.x),h*.5*(1-v.y)];
 }
 return {resize,track,screen,get x(){return cx},get y(){return cy},get unit(){return scale},
    get bottom(){return cy-(h-shift*2)*.5/scale-3},get height(){return h/scale+6}};
}

import {watchSet} from './install.js';
import {shot,centers} from './zones.js';
import {spot} from './watch.js';

// Expose two fixed-camera prints and switch between them instantly.
// One WebGL pass per print, no continuous draw and no GPU readPixels loop.
export function lens(ctx,report,live){
 const {$,renderer,state,buffer}=ctx;
 const bezel=$('nwFrame'),film=$('nwFilm'),zoom=$('nwZoom'),reference=$('nwReference'),pin=$('nwMark');
 const stills=[$('nwNow'),$('nwThen')];
 const pins=[$('nwOwn'),$('nwOther')],dots=[...film.querySelectorAll('.nw-dot')];
 const twin=$('nwTop');
 let copied=false;
 function pair(){
   if(!twin.offsetWidth||copied||dirty)return;
   twin.width=stills[1].width;twin.height=stills[1].height;
   twin.getContext('2d',{alpha:false}).drawImage(stills[1],0,0);copied=true;
 }
 const photos=watchSet(),cmp=$('nwCompare');
 let mag=1,dx=0,dy=0,grab=null,mark=false,showing=false,station='',held=null,dirty=true,draws=0;
 function arrange(){
   const w=bezel.clientWidth,h=bezel.clientHeight;
   if(!w||!h)return;
   dx=Math.max(-.5*w*(mag-1),Math.min(dx,.5*w*(mag-1)));
   dy=Math.max(-.5*h*(mag-1),Math.min(dy,.5*h*(mag-1)));
   film.style.transform=`translate(${dx}px,${dy}px) scale(${mag})`;
   twin.style.transform=film.style.transform;pair();
   film.style.setProperty('--nw-inverse',1/mag);
   bezel.classList.toggle('enlarged',mag!==1);
   zoom.setAttribute('aria-pressed',String(mag!==1));
   $('nwZoomText').textContent=mag!==1?'还原':'放大';
 }
 function magnify(next,cx,cy){
   const prev=mag,rect=bezel.getBoundingClientRect();
   const x=cx==null?0:cx-rect.left-rect.width/2,y=cy==null?0:cy-rect.top-rect.height/2;
   mag=next;
   dx=x-(x-dx)*next/prev;dy=y-(y-dy)*next/prev;
   arrange();
 }
 function show(on){
   showing=on;stills[1].hidden=!on;
   film.classList.toggle('reference',on);
   cmp.setAttribute('aria-pressed',String(on));
   reference.textContent=on?'交接照':'巡查中';
   reference.classList.toggle('archive',on);
 }
 function setMark(value){
   mark=value;pin.setAttribute('aria-pressed',String(mark));
   bezel.classList.toggle('pin',mark);
 }
 function release(){
   grab=null;held=null;show(false);setMark(false);
 }
 function reset(){
   release();mag=1;dx=dy=0;arrange();
 }
 function take(game){
   const id=spot(game),mask=game.masks[game.stage],w=ctx.phone?1280:state.quality>1?1920:1536;
   const stamp=id+'-'+mask;
   if(station===stamp&&!dirty)return;
   station=stamp;
   for(const dot of dots)dot.hidden=true;
   reset();
   const auto=renderer.autoClear;
   try{
     renderer.autoClear=true;
     renderer.setDrawingBufferSize(w,w*5/8,1);
     for(let i=0;i<2;i++){
       const canvas=stills[i];
       if(canvas.width!==w){canvas.width=w;canvas.height=w*5/8}
       renderer.info.reset();renderer.setRenderTarget(null);
       photos.draw(renderer,id,i?0:mask);
       canvas.getContext('2d',{alpha:false}).drawImage(renderer.domElement,0,0);
       draws++;
     }
   }finally{
     renderer.autoClear=auto;buffer.resize(state);
   }
   dirty=false;copied=false;pair();
 }
 function place(el,x,y){
   el.style.left=x*100/1280+'%';el.style.top=y*.125+'%';
 }
 function update(g,side){
   take(g);
   for(const [i,dot] of dots.entries()){
     const found=g.found&(1<<i);
     if(!found){dot.hidden=true;continue}
     if(dot.hidden){
       place(dot,...centers[spot(g)][i]);
       dot.textContent=String(g.reports.filter(r=>r.site===spot(g)).findIndex(r=>r.id===spot(g)*4+i)+1);
       dot.hidden=false;
     }
   }
   const miss=$('nwMiss'),a=g.last;
   miss.hidden=!(a?.type==='miss'&&a.x!=null&&g.tick-a.at<35);
   if(!miss.hidden)place(miss,a.x,a.y);
   if(g.team)for(let i=0;i<2;i++){
     const p=g.pins[i?1-side:side],el=pins[i];
     el.hidden=!p||g.tick-p.at>=190;
     if(!el.hidden)place(el,p.x,p.y);
   }
 }
 function toggle(){magnify(mag>1?1:2.25)}
 function keydown(code){
   if(code==='Space'){show(true);return true}
   if(code==='KeyZ'){toggle();return true}
   if(code==='KeyM'&&!pin.hidden){setMark(!mark);return true}
   if(mag>1&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code)){
     dx+=code==='ArrowLeft'?92:code==='ArrowRight'?-92:0;
     dy+=code==='ArrowUp'?92:code==='ArrowDown'?-92:0;
     arrange();return true;
   }
   return false;
 }
 function keyup(code){if(code==='Space')show(false)}
 cmp.onpointerdown=e=>{
   if(e.button!==0)return;
   e.preventDefault();held=e.pointerId;cmp.setPointerCapture(held);show(true);
 };
 cmp.onpointerup=cmp.onpointercancel=cmp.onlostpointercapture=e=>{
   if(held!==e.pointerId)return;
   held=null;show(false);
 };
 cmp.onclick=e=>{if(!e.detail)show(!showing)};
 zoom.onclick=toggle;
 pin.onclick=()=>setMark(!mark);
 bezel.onpointerdown=e=>{
   if(!live()||grab||showing||e.button!==0&&(e.button!==2||pin.hidden))return;
   e.preventDefault();bezel.setPointerCapture(e.pointerId);
   grab={id:e.pointerId,x:e.clientX,y:e.clientY,dx,dy,drag:false,mark:mark||e.button===2};
 };
 bezel.onpointermove=e=>{
   if(!grab||grab.id!==e.pointerId)return;
   const mx=e.clientX-grab.x,my=e.clientY-grab.y;
   if(!grab.drag&&Math.hypot(mx,my)>8)grab.drag=true;
   if(grab.drag&&mag>1){dx=grab.dx+mx;dy=grab.dy+my;arrange()}
 };
 bezel.onpointerup=e=>{
   if(!grab||grab.id!==e.pointerId)return;
   const g=grab;grab=null;
   if(g.drag||showing||!live())return;
   const rect=film.getBoundingClientRect();
   const x=1280*(e.clientX-rect.left)/rect.width,y=800*(e.clientY-rect.top)/rect.height;
   if(x>=0&&x<1280&&y>=0&&y<800){report(shot(x,y,g.mark));setMark(false)}
 };
 bezel.onlostpointercapture=bezel.onpointercancel=e=>{if(grab?.id===e.pointerId)grab=null};
 bezel.oncontextmenu=e=>e.preventDefault();
 bezel.onwheel=e=>{
   e.preventDefault();
   if(!live())return;
   magnify(Math.max(1,Math.min(3,mag*Math.exp(-e.deltaY*.0028))),e.clientX,e.clientY);
 };
 const watcher=new ResizeObserver(arrange);watcher.observe(bezel);
 return {update,keydown,keyup,reset,release,
   restart(){dirty=true;for(const d of dots)d.hidden=true},
   get draws(){return draws},get zoom(){return mag},get twin(){return !!twin.offsetWidth},
   dispose(){
     release();photos.dispose();watcher.disconnect();
     for(const c of [...stills,twin])c.width=c.height=1;
     zoom.onclick=pin.onclick=cmp.onpointerdown=cmp.onpointerup=cmp.onpointercancel=cmp.onlostpointercapture=cmp.onclick=null;
     bezel.onpointerdown=bezel.onpointermove=bezel.onpointerup=bezel.onlostpointercapture=bezel.onpointercancel=bezel.oncontextmenu=bezel.onwheel=null;
   }};
}

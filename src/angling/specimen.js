import * as T from 'three';
import {byId} from './guide.js';
const {PI,sin,cos,pow,sqrt,max}=Math;
const {lerp,clamp}=T.MathUtils;
// Coordinates in fractions of true length. Positive y is up, nose to the left.
// The same spine, flank art and fin fans are used in the guide and in the lake.
const proportions={
 oval:[.155,.092,.41,.128],deep:[.202,.078,.45,.146],
 long:[.113,.082,.40,.123],slim:[.087,.051,.45,.109],
 cat:[.126,.104,.30,.113],eel:[.103,.084,.33,.097]
};
function frame(f,x){
 const [height,width,peak]=proportions[f.shape];
 const t=clamp(x/.84,0,1),back=t>peak;
 const u=back?(1-t)/(1-peak):t/peak;
 const profile=back?.288+.712*(1-cos(PI*u))*.5:pow(sin(.5*PI*u),f.shape==='deep'?.91:.72);
 const a=f.id==='redfin'?.035:f.shape==='cat'?-.019:-.011;
 const rise=(f.shape==='deep'?.018:.006)*sin(PI*t)+a*(1-t);
 return [rise,height*profile+.011*(1-t),width*(.86*profile+.14*(1-t))];
}
export function bellyAt(id,x){
 const [center,h]=frame(byId[id],x);
 return center-h;
}
function fans(f){
 const [h,w,,tail]=proportions[f.shape];
 const broad=f.shape==='eel',spiny=f.mark==='tiger'||f.shape==='cat';
 const back=broad?.26:spiny?.26:.39;
 const fins=[];
 const add=(root,start,end,split=0,rays=11)=>fins.push({root,start,end,split,rays});
 add([.779,0,0],[.984,tail,0],[.993,-tail,0],broad?-.014:.085,22);
 add([back,frame(f,back)[1]*.72,0],[back+.03,h*(spiny?1.5:1.47),.004],
    [broad?.837:spiny?.73:.665,frame(f,broad?.837:.67)[1]*1.2,0],spiny?.008:.016,17);
 add([.559,-frame(f,.56)[1]*.73,0],[.619,-h*1.15,0],[broad?.84:.755,-.049,0],.008);
 for(const sign of [-1,1]){
  add([.239,-h*.16,w*.78*sign],[.424,-h*.69,w*1.55*sign],[.333,-h*1.11,sign*w*1.12],-.019);
  add([.403,-h*.76,w*.38*sign],[.534,-h*1.12,w*.84*sign],[.466,-h*1.25,w*.54*sign],-.008);
 }
 return fins;
}
function finPoint(fan,t,k){
 const {root,start,end,split,rays}=fan;
 const y=lerp(start[1],end[1],t);
 const x=lerp(start[0],end[0],t)-sin(t*PI)*split+(fMod(t*rays)<.01?0:.0022);
 return [lerp(root[0],x,k),lerp(root[1],y,k),lerp(root[2],lerp(start[2],end[2],t),k)];
}
const fMod=x=>Math.abs(x-Math.round(x));
function paintSide(c,f,seed,shimmer){
 // Draw normalized art in a 512 x 320 region, with a second region for fins.
 const [dark,mid,pale,fin]=f.colors,h=proportions[f.shape][0]*512;
 const base=160;
 const gradient=c.createLinearGradient(0,base-h,0,base+h);
 for(const [pos,col] of [[0,dark],[.31,mid],[.55,shimmer?'#ffdd8f':mid],[.85,pale],[1,fin]])gradient.addColorStop(pos,col);
 c.fillStyle=gradient;c.fillRect(0,0,512,320);
 const ellipse=(x,y,w,h,color,a=0)=>{
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,PI*2);c.fill();
 };
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const stroke=(col,w,fn)=>{
   c.beginPath();fn();c.strokeStyle=col;c.lineWidth=w;c.stroke();
 };
 if(f.mark==='koi'||f.mark==='marble'){
   const koi=f.mark==='koi';
   for(let i=0;i<11;i++){
     const x=48+random()*336,y=base+(random()*1.3-.91)*h,tone=koi?(i<8?'#ed5622':'#4b3832'):dark+'a8';
     for(let j=0;j<5;j++)ellipse(x+random()*31,y+random()*12,13+random()*21,6+random()*21,tone,random()*PI);
   }
 }
 if(f.mark==='tiger'||f.mark==='spots'){
   for(let i=0;i<12;i++){
    const x=42+i*34;
    ellipse(x,base-.53*h,11,h*(.56+.36*random()),dark+'d1',-.35);
    for(let j=0;j<6;j++)ellipse(x+random()*30,base+(random()*1.23-.54)*h,3+random()*5,2+random()*6,dark+'c2',-.32);
   }
 }
 if(f.mark==='ribs')for(let i=0;i<31;i++)
  ellipse(95+i*10,base,1.7,h*.87,dark+'54',-.2);
 if(f.mark==='line'||f.mark==='pearl'){
  ellipse(222,base-4,188,6,dark+'af',-.023);
  ellipse(231,base+1,184,3,pale+'bf',-.023);
 }
 if(f.shape!=='cat'){
   const scale=f.shape==='slim'?8:12;
   for(let i=-10;i<=10;i++)for(let j=0;j<29;j++){
     const x=96+(j+(i%2)*.5)*scale,y=base+i*scale*.68;
     if(f.mark==='net'||f.mark==='pearl'||f.mark==='koi'){
       stroke(dark+(f.mark==='net'?'68':'30'),1.25,()=>c.arc(x,y,scale*.5,-.34*PI,.34*PI));
     }
     ellipse(x+3,y-4,scale*.31,.95,pale+(shimmer||random()>.93?'c5':'67'),.29);
   }
 }
 ellipse(159,base-h*.59,145,h*.082,'#fff9e442',-.116);
 // Gill plate, lateral line and mouth.
 for(const s of [4,0]){
   stroke(s?pale+'c4':dark+'cc',s?3.3:2.1,()=>{
    c.moveTo(80+s,base-h*.62);c.bezierCurveTo(125+s,base-h*.055,93+s,base+h*.68,59,base+h*.65);
   });
 }
 const jaw=frame(f,0)[0]*-512;
 stroke(dark,3,()=>{c.moveTo(0,base+jaw);c.quadraticCurveTo(14,base+jaw+9,47,base+jaw+6)});
 stroke(dark+'7f',1.2,()=>{c.moveTo(102,base);c.quadraticCurveTo(238,base-7,434,base+1)});
 const eye=base-h*.19+jaw*.58;
 for(const [r,col] of [[12,dark],[10,pale],[8.8,'#efb451'],[6.8,'#072738']])ellipse(57,eye,r,r,col);
 ellipse(54,eye-3.5,2.8,2.5,'white');
 const radial=c.createLinearGradient(0,322,0,512);
 radial.addColorStop(0,dark);radial.addColorStop(.42,fin);radial.addColorStop(.96,mid);radial.addColorStop(1,pale);
 c.fillStyle=radial;c.fillRect(0,320,512,192);
 for(let j=0;j<=22;j++){
   const x=j*512/22;
   stroke(dark+'aa',3,()=>{c.moveTo(x,322);c.lineTo(x,512)});
   stroke(pale+'7f',2.3,()=>{c.moveTo(x+4,346);c.lineTo(x+4,512)});
 }
}
function atlas(f,seed,bright){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 paintSide(canvas.getContext('2d'),f,seed,bright);return canvas;
}
function whiskers(f){
 if(f.id!=='yellow'&&f.id!=='carp')return [];
 const h=frame(f,0)[0];
 return [-1,1].flatMap(side=>[0,1].map(k=>[
   [.025,h-.011,.016*side],[-.006,h-.015,.038*side],
   [-.023,h-.053,.07*side],[f.id==='yellow'?.096:.01,h-(k?.075:.095),(.097-k*.067)*side]
 ]));
}


// Draw onto a real canvas in the menu. No network requests or PNGs in saves.
export function portrait(canvas,f,entry,silhouette=false){
 const w=canvas.width=320,h=canvas.height=158;
 const ctx=canvas.getContext('2d'),map=atlas(f,entry?.pattern||240,entry?.shimmer);
 ctx.translate(w*.061,h*.5);ctx.scale(w*.886,-w*.886);
 const pieces=fans(f);
 const draw=(piece)=>{
   const {root,rays}=piece;
   const gradient=ctx.createLinearGradient(...root.slice(0,2),...piece.start.slice(0,2));
   gradient.addColorStop(0,f.colors[0]);gradient.addColorStop(.51,f.colors[3]);gradient.addColorStop(1,f.colors[1]);
   ctx.fillStyle=gradient;ctx.strokeStyle=f.colors[0]+'70';ctx.lineWidth=.0024;
   ctx.beginPath();ctx.moveTo(root[0],root[1]);
   for(let i=0;i<=rays*2;i++){const [x,y]=finPoint(piece,i/(rays*2),1);ctx.lineTo(x,y)}
   ctx.closePath();ctx.fill();ctx.stroke();
   ctx.beginPath();
   for(let i=0;i<=rays;i++){const [x,y]=finPoint(piece,i/rays,1);ctx.moveTo(root[0],root[1]);ctx.lineTo(x,y)}
   ctx.stroke();
 };
 pieces.slice(0,5).forEach(draw);
 ctx.beginPath();
 for(const sign of [1,-1])for(let j=0;j<=52;j++){
   const x=(sign>0?j:52-j)/52*.84,[a,b]=frame(f,x);
   ctx.lineTo(x,a+sign*b);
 }
 ctx.closePath();
 ctx.strokeStyle=f.colors[0]+'80';ctx.lineWidth=.003;ctx.stroke();
 ctx.save();ctx.clip();ctx.scale(1,-1);ctx.drawImage(map,0,-160/512,1,1);ctx.restore();
 pieces.slice(5).forEach(draw);
 for(const [a,b,c,d] of whiskers(f)){
   ctx.strokeStyle=f.colors[0];ctx.lineWidth=.005;ctx.beginPath();
   ctx.moveTo(a[0],a[1]);ctx.bezierCurveTo(b[0],b[1],c[0],c[1],d[0],d[1]);ctx.stroke();
 }
 if(silhouette){
   ctx.globalCompositeOperation='source-in';ctx.fillStyle='#84a79b';ctx.fillRect(-1,-1,3,3);
 }
}
export function specimen(entry){
 const f=byId[entry.id],map=new T.CanvasTexture(atlas(f,entry.pattern,entry.shimmer));
 map.colorSpace=T.SRGBColorSpace;
 const geo=new T.BufferGeometry(),v=[],uv=[],indices=[];
 const vertex=(x,y,z,u,t)=>{v.push(x-.5,y,z);uv.push(u,1-t)};
 const grid=(n,m,fn)=>{
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const k=v.length/3;fn(i/n,j/m);
    if(i&&j)indices.push(k-m-2,k-1,k,k-m-2,k,k-m-1);
  }
 };
 grid(42,18,(t,a)=>{
   const x=.84*t,[center,h,w]=frame(f,x),y=center+h*sin(a*PI*2);
   vertex(x,y,w*cos(a*PI*2),x,160/512-y);
 });
 for(const piece of fans(f))grid(piece.rays*2,3,(t,k)=>{
   const [x,y,z]=finPoint(piece,t,k);vertex(x,y,z,.004+.99*t,.635+.36*k);
 });
 for(const path of whiskers(f)){
   const curve=new T.CubicBezierCurve3(...path.map(p=>new T.Vector3(...p)));
   grid(12,4,(t,k)=>{
     const {x,y,z}=curve.getPoint(t),r=.003*(1-.78*t);
     vertex(x+r*cos(k*2*PI),y,z+r*sin(k*2*PI),.13,.662);
   });
 }
 const pos=new T.Float32BufferAttribute(v,3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
 geo.boundingSphere.radius+=.25;
 const mat=new T.MeshPhongMaterial({map,side:T.DoubleSide,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.23,
   shininess:42,specular:entry.shimmer?0xffdc74:0x665540});
 const mesh=new T.Mesh(geo,mat);
 mesh.name='游鱼 · '+f.name;
 const a=pos.array;
 const bend=(time,force)=>{
   const phase=sin(time),sway=sin(time*1.67+1.1);
   // Most of the lateral wave travels through the caudal peduncle.
   for(let k=0;k<v.length;k+=3){
     const x=v[k],u=x+.5,tail=u*u;
     a[k+2]=v[k+2]+force*(.228*tail*sin(time-u*4.8)+.041*phase);
     a[k+1]=v[k+1]+force*(.037*tail*sway-.014*sin(time+u*6));
   }
   pos.needsUpdate=true;
 };
 return {mesh,bend,dispose(){mesh.removeFromParent();geo.dispose();mat.dispose();map.dispose()}};
}

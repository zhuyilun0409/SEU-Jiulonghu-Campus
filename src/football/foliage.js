import * as T from 'three';
import {panelTexture} from '../party/art.js';

// The two short ends of the pitch are always seen from inside the grounds.
// Small clusters of leaves, thin sub-branches and the shadows under their
// crowns share one atlas and one opaque cutout draw, also on the phone.
const {cos,sin,PI}=Math;
let source;
function leaves(lite){
 const cell=lite?222:372;
 return panelTexture(4*cell,cell,(c,w,h)=>{
   if(source?.width===w){c.drawImage(source,0,0);return}
   let seed=51390;
   const rand=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
   for(let v=0;v<4;v++){
     const shades=v===3?['#84462d','#ab5a2b','#d2872b','#e59c2b','#f4b23f','#ffca60','#ffe595']:
      v===2?['#894324','#995023','#b97232','#da8c3e','#e9a848','#ffbf5a','#ffdb85']:
      v===1?['#27483d','#385e42','#4f7140','#638342','#899c47','#b2b641','#c4ce66']:
      ['#163d39','#205042','#336443','#45783d','#5b8e49','#78a850','#a1bc51'];
     c.save();c.translate(cell*(v+.5),.95*cell);c.scale(cell/360,cell/360);
     c.lineCap='round';
     function branch(x,y,u,z,r,tint){
       c.beginPath();c.moveTo(x,y);c.lineTo(u,z);c.strokeStyle=tint;c.lineWidth=r;c.stroke();
     }
     branch(0,3,-2,-190,15,'#583d32');branch(-4,1,-5,-183,3,'#a27347');
     const width=v===2?.79:1;
     const clumps=[];
     for(let j=0;j<17;j++){
       const a=j*2.39,r=Math.sqrt((j+.5)/17);
       const x=cos(a)*r*108*width,y=-201+sin(a)*r*91,q=rand()*12+39;
       const l=-94-rand()*53;
       branch(-1,l,x*.44,(y+l)/2+6,7,'#583d32');branch(x*.44,(y+l)/2+6,x,y,3,'#674733');
       clumps.push({x,y,q});
     }
     clumps.sort((a,b)=>b.y-a.y);
     for(const {x,y,q} of clumps){
       c.fillStyle=shades[0];c.beginPath();c.arc(x,y,q*.76,0,PI*2);c.fill();
       for(let j=0;j<104;j++){
         const a=j*2.39,r=Math.sqrt(rand());
         const u=x+cos(a)*r*q,z=y+sin(a)*r*q*.9,s=(1.15-r*.65)*(5+rand()*10);
         const light=2.4-.8*sin(a)-(y+184)*.016+rand()*2-.38*cos(a);
         c.fillStyle=shades[Math.max(0,Math.min(6,Math.floor(light)))];
         c.beginPath();c.ellipse(u,z,s,s*.69,a,0,PI*2);c.fill();
         if(j%3===0)c.fillRect(u+12,z-rand()*11,3,5);
       }
     }
     c.restore();
   }
   source=c.canvas;
 });
}
export function trees(scene,lite){
 const texture=leaves(lite),points=[],uv=[];
 let seed=921;
 const rand=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 for(const d of [-1,1]){
   for(let row=0;row<2;row++)for(let n=-9;n<=9;n++){
     const x=d*(22+row*7+rand()*2.1),z=n*3.05+rand()*1.2,h=5.8+rand()*3.33+row*2.2;
     const v=Math.floor(rand()*4),width=h*(.38+rand()*.12);
     for(const j of [0,1,2,2,3,0]){
       const side=j===1||j===2,top=j>=2;
       points.push(x,top?h*.97:-.18,z+(side?width:-width));
       uv.push((v+(side?.995:.005))*.25,top?.998:.002);
     }
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const mat=new T.MeshBasicMaterial({map:texture,alphaTest:.46,side:T.DoubleSide});
 const row=new T.Mesh(g,mat);row.name='跑道边的梧桐';scene.add(row);
}

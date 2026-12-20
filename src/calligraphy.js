// Keep the VIS paths intact. Extruded lettering uses the measured polygon version.
import inscriptions from '../assets/inscriptions.json';
import {taobeiTrace} from './taobei-trace.js';
import {jizhongInk,jizhongTiles} from './jizhong-trace.js';
import wordmarks from '../assets/vis.json';
import seal from '../assets/seal.json';
const vis={...wordmarks,seal};
const sheet={...inscriptions,taobei:taobeiTrace(),taobeiFront:taobeiTrace(804)};
export const marks=sheet;
export function bounds(parts){
  let x=Infinity,y=x,r=-x,t=-x;
  for(const outline of parts)for(let j=0;j<outline[0].length;j+=2){
    const u=outline[0][j],v=outline[0][j+1];
    x=Math.min(x,u);r=Math.max(r,u);y=Math.min(y,v);t=Math.max(t,v);
  }
  return [x,y,r,t];
}
const signs=new Map([
  ['桃园北食堂','taobei'],
  ['东南大学校标','seal'],['东南大学','seu'],['東南大學','seu'],['SOUTHEASTUNIVERSITY','en'],
  ['李文正图书馆','lib'],['李文正圖書館','lib'],['健雄书院','jx'],['健雄書院','jx'],
  ['止于至善','motto'],['止於至善','motto'],['纪忠楼','jz'],['紀忠樓','jz'],['焦廷标馆','jtb'],['焦廷標館','jtb'],
  ['吴健雄学院','wjx'],['吳健雄學院','wjx'],['CHIEN-SHIUNGWUCOLLEGEOFSEU','wjxEn'],['吴健雄学院院徽','emblem'],
  ['修己安人','xj'],['学博明辨','xb'],['存大慎微','cd'],['积健为雄','jj']
]);
const identify=name=>typeof name==='string'&&signs.get(name.replace(/\s+/g,'').toUpperCase());
const rowHeight=sheet.jx.h/4,rowWidth=rowHeight*4.53;
const curves=new Map(),tiles=new Map();
function vector(g,key,x,y,w,h){
  const v=vis[key],s=Math.min(w/v.w,h/v.h);
  if(!curves.has(key))curves.set(key,v.paths.map(([d,m,rule])=>[new Path2D(d),m,rule]));
  g.save();g.translate(x-s*v.w/2,y-s*v.h/2);g.scale(s,s);
  for(const [p,m,rule] of curves.get(key)){g.save();g.transform(...m);g.fill(p,rule);g.restore()}
  g.restore();return true;
}
function photoTiles(key,colour){
  const cacheKey=key+colour;
  if(!tiles.has(cacheKey)){
    const {side,tiles:values,alpha:packed,w=side,h=side}=sheet[key];
    const masks=values||[Uint8Array.from(atob(packed),c=>c.charCodeAt(0))];
    tiles.set(cacheKey,masks.map(alpha=>{
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const ctx=c.getContext('2d'),data=ctx.createImageData(w,h);
      alpha.forEach((v,i)=>{data.data[4*i+3]=v});ctx.putImageData(data,0,0);
      ctx.globalCompositeOperation='source-in';ctx.fillStyle=colour;ctx.fillRect(0,0,w,h);return c;
    }));
  }
  return tiles.get(cacheKey);
}
export function inscriptionSquares(name,colour){
  const key=identify(name);
  if(key==='jz'){
    if(!tiles.has(key+colour))tiles.set(key+colour,jizhongTiles(colour));
    return tiles.get(key+colour);
  }
  return sheet[key]?.tiles?photoTiles(key,colour):[];
}
export function markRatio(name){
  const key=identify(name);
  if(!key)return 0;
  const d=vis[key]||sheet[key];
  return d.tiles?d.tiles.length*1.09:key==='jx'?rowWidth/rowHeight:d.w/d.h;
}
export function ink(g,name,x,y,w,h){
  const key=identify(name);
  if(!key)return false;
  if(key==='jz')return jizhongInk(g,x,y,w,h);
  if(vis[key])return vector(g,h>w&&vis[key+'V']?key+'V':key,x,y,w,h);
  if(sheet[key].alpha){
    const [image]=photoTiles(key,g.fillStyle),s=Math.min(w/image.width,h/image.height);
    g.drawImage(image,x-image.width*s/2,y-image.height*s/2,image.width*s,image.height*s);return true;
  }
  if(sheet[key].tiles){
    const cards=photoTiles(key,g.fillStyle),vertical=h>w;
    const s=vertical?Math.min(h/cards.length,w):Math.min(w/cards.length,h);
    for(const [i,card] of cards.entries()){
      const n=(i-(cards.length-1)/2)*s;
      g.drawImage(card,x+(vertical?0:n)-s*.48,y+(vertical?n:0)-s*.48,s*.96,s*.96);
    }
    return true;
  }
  const d=sheet[key],row=key==='jx'&&w>h,unit=row?Math.min(h/rowHeight,w/rowWidth):Math.min(w/d.w,h/d.h);
  g.save();g.translate(x,y);g.scale(unit,unit);
  for(const [i,glyph] of d.marks.entries()){
    let dx=-d.w/2,dy=-d.h/2;
    if(row){
      const [l,t,r,b]=bounds(glyph);
      dx=(i-1.5)*rowWidth/4-(l+r)*.5;dy=-(t+b)*.5;
    }
    for(const poly of glyph){
      g.beginPath();
      for(const ring of poly){
        g.moveTo(dx+ring[0],dy+ring[1]);
        for(let j=2;j<ring.length;j+=2)g.lineTo(dx+ring[j],dy+ring[j+1]);
        g.closePath();
      }
      g.fill('evenodd');
    }
  }
  g.restore();return true;
}

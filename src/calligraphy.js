// The three architectural marks retain their original optical spacing as a group.
// Small signs draw from the same outlines as their relief counterparts.
import sheet from '../assets/inscriptions.json';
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
  ['东南大学','seu'],['東南大學','seu'],['SOUTHEASTUNIVERSITY','en'],
  ['李文正图书馆','lib'],['李文正圖書館','lib'],['健雄书院','jx'],['健雄書院','jx']
]);
const identify=name=>typeof name==='string'&&signs.get(name.replace(/\s+/g,''));
const rowHeight=5090,rowWidth=22350;
export function markRatio(name){
  const key=identify(name);
  if(!key)return 0;
  return key==='jx'?rowWidth/rowHeight:sheet[key].w/sheet[key].h;
}
export function ink(g,name,x,y,w,h){
  const key=identify(name);
  if(!key)return false;
  const d=sheet[key],row=key==='jx'&&w>h,unit=row?Math.min(h/rowHeight,w/rowWidth):Math.min(w/d.w,h/d.h);
  g.save();g.translate(x,y);g.scale(unit,unit);
  for(const [i,glyph] of d.marks.entries()){
    let dx=-d.w/2,dy=-d.h/2;
    if(row){
      const [l,t,r,b]=bounds(glyph);
      dx=(i-1.5)*5700-(l+r)*.5;dy=-(t+b)*.5;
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

// Keep the searchable name as plain text. Display a high-resolution copy
// of its inscription only on arrival, never in small map lists or dialogue.
export function placeName(el,name){
  el.textContent=name;
  const key=identify(name);
  if(!key||key==='en')return;
  const d=sheet[key];
  const c=document.createElement('canvas');
  c.className='areaInk';c.setAttribute('aria-hidden','true');
  c.height=116;c.width=Math.ceil(112*(key==='jx'?4.42:d.w/d.h))+4;
  const g=c.getContext('2d');g.fillStyle='#fffae9';
  ink(g,name,c.width/2,58,c.width-4,112);el.append(c);
}

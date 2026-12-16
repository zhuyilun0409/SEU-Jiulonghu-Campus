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
export function ink(g,name,x,y,w,h){
  const key=({'东南大学':'seu','李文正图书馆':'lib','健雄书院':'jx'})[name];
  if(!key)return false;
  const d=sheet[key],row=key==='jx'&&w>h,unit=row?Math.min(h/5090,w/22350):Math.min(w/d.w,h/d.h);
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

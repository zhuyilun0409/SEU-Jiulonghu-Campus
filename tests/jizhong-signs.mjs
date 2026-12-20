// Check the surfaces actually used by the running desktop and phone games.
import assert from 'node:assert/strict';

export async function checkJizhong(page,compact=false){
  const result=await page.evaluate(()=>{
    const signs=qa.scene.getObjectByName('校园 · 楼名铭牌');
    const wall=qa.scene.getObjectByName('纪忠楼 · 实拍竖题');
    const {width,height}=signs.material.map.image;
    const {uv,position}=signs.geometry.attributes;
    const cells=new Map();
    for(let i=0;i<uv.count;i+=4){
      const u=uv.getX(i),v=uv.getY(i);
      const rect=[u,v,uv.getX(i+2),uv.getY(i+2)];
      const x=(position.getX(i)+position.getX(i+2))/2;
      const y=(position.getY(i)+position.getY(i+2))/2;
      const front=Math.abs(x+325)<2&&Math.abs(y-4.95)<.2;
      cells.set(rect.join(','),{rect,front});
    }
    const all=[...cells.values()],entry=all.find(a=>a.front);
    if(!entry)throw new Error('未找到纪忠楼南门横匾');
    const [l,b,r,t]=entry.rect;
    const overlaps=all.filter(({rect:[x,y,u,v],front})=>!front&&u>l&&v>b&&x<r&&y<t);
    const glyphs=wall.children.filter(m=>m.material.map).map(m=>{
      const mask=m.material.map.image;
      const rgba=mask.getContext('2d').getImageData(0,0,mask.width,mask.height).data;
      let ink=0;
      for(let i=3;i<rgba.length;i+=4)if(rgba[i]>128)ink++;
      return [mask.width,mask.height,ink];
    });
    return {maps:[width,height],size:[Math.round((r-l)*width),Math.round((t-b)*height)],
      labels:signs.userData.labels.length,cells:cells.size,overlaps:overlaps.length,glyphs};
  });
  assert.deepEqual(result.maps,compact?[2048,1280]:[4096,2560]);
  assert.deepEqual(result.size,compact?[1016,248]:[2032,496]);
  assert.equal(result.labels,result.cells,'Two different addresses share the same UV rectangle');
  assert.equal(result.overlaps,0);
  assert.equal(result.glyphs.length,3);
  for(const [w,h,n] of result.glyphs)assert(w===256&&h===256&&n>2000&&n<39000);
  assert.equal(new Set(result.glyphs.map(g=>g[2])).size,3);
  console.log('PASS 纪忠楼',result.size.join('×'),result.labels,'signs, 3 separate wall masks');
}

// Keep the same non-zero winding test used by swimming and reflections.
// Restrict the path to triangles touching the query cell. Triangles in
// another cell have zero winding here. Do not clip edges to cell borders:
// that would change point-in-path results for samples exactly on shore.
export function shoreIndex(triangles){
  const test=document.createElement('canvas').getContext('2d');
  const cells=new Map(),step=48,pad=.015;
  const bin=x=>Math.floor(x/step);
  for(const {a,b,c} of triangles){
    const x0=bin(Math.min(a.x,b.x,c.x)-pad),x1=bin(Math.max(a.x,b.x,c.x)+pad);
    const z0=bin(Math.min(a.z,b.z,c.z)-pad),z1=bin(Math.max(a.z,b.z,c.z)+pad);
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      const key=z*65536+x;
      let path=cells.get(key);
      if(!path)cells.set(key,path=new Path2D());
      path.moveTo(a.x,a.z);path.lineTo(b.x,b.z);path.lineTo(c.x,c.z);path.closePath();
    }
  }
  return (x,z)=>{
    const path=cells.get(bin(z)*65536+bin(x));
    return !!path&&test.isPointInPath(path,x,z);
  };
}

import {paintSeal,sealColor} from '../stamp-art.js';
// Unit square in the design editor, the practice canvas and the UVs.
// Points wind clockwise in screen space. Anchor tail ribbons at the actual
// notch of a swallow, not at the detached bottom of its bounding square.
const outlines={
  diamond:[[.5,.022],[.88,.50],[.5,.978],[.12,.50]],
  butterfly:[
    [.5,.062],[.558,.13],[.602,.157],[.70,.128],[.79,.097],[.897,.098],[.96,.164],
    [.965,.228],[.913,.358],[.828,.443],[.76,.485],[.857,.558],[.888,.633],
    [.877,.725],[.823,.783],[.73,.79],[.674,.837],[.63,.887],[.56,.849],[.5,.942],
    [.44,.849],[.37,.887],[.326,.837],[.270,.79],[.177,.783],[.123,.725],
    [.112,.633],[.143,.558],[.24,.485],[.172,.443],[.087,.358],[.035,.228],
    [.04,.164],[.103,.098],[.21,.097],[.30,.128],[.398,.157],[.442,.13]
  ],
  swallow:[[.5,.035],[.944,.34],[.713,.535],[.973,.837],[.50,.697],[.027,.837],[.287,.535],[.056,.34]]
};
export const outlineForShape=shape=>outlines[shape]||outlines.diamond;
export const anchorUV=shape=>{
  const outline=outlineForShape(shape);
  return [outline[0],outline[outline.length/2]];
};
export function fabricPath(shape){
  const p=new Path2D(),v=outlineForShape(shape);
  p.moveTo(...v[0]);for(let i=1;i<v.length;i++)p.lineTo(...v[i]);
  p.closePath();return p;
}
export function drawFabric(ctx,d,w,shadow=false){
  ctx.save();ctx.scale(w,w);
  const path=fabricPath(d.shape);
  if(shadow){ctx.shadowColor='#112b3b57';ctx.shadowBlur=13;ctx.shadowOffsetY=6}
  ctx.fillStyle=d.base;ctx.fill(path);
  ctx.shadowColor='transparent';
  ctx.save();ctx.clip(path);
  if(d.motif)printKite(ctx,d);
  ctx.lineCap=ctx.lineJoin='round';
  function patch(){
    // A removable fabric patch. Keep the ink and the preset untouched.
    const y=d.shape==='swallow'?.445:.49;
    ctx.save();ctx.beginPath();ctx.arc(.5,y,.201,0,2*Math.PI);
    ctx.fillStyle=d.stamp.tier===3?'#ffe190':'#fff2d0';ctx.fill();
    ctx.strokeStyle='#5e412a';ctx.lineWidth=.004;ctx.stroke();
    paintSeal(ctx,d.stamp.id,.5,y,.393,sealColor(d.stamp.tier));
    ctx.restore();
  }
  for(let i=0;i<d.strokes.length;i++){
    if(d.stamp?.layer===i)patch();
    const stroke=d.strokes[i];
    if(!stroke.points.length)continue;
    ctx.strokeStyle=stroke.color;ctx.lineWidth=stroke.size/358.4;
    ctx.beginPath();ctx.moveTo(...stroke.points[0]);
    if(stroke.points.length===1)ctx.lineTo(stroke.points[0][0]+.0001,stroke.points[0][1]);
    else for(let i=1;i<stroke.points.length;i++)ctx.lineTo(...stroke.points[i]);
    ctx.stroke();
  }
  if(d.stamp&&d.stamp.layer>=d.strokes.length)patch();
  const silk=ctx.createLinearGradient(0,0,1,.09);
  for(const [u,color] of [[0,'#b5a46225'],[.23,'#fffde92a'],[.49,'#fffde900'],[.5,'#fffed73d'],[.67,'#fffde90b'],[1,'#21393e2a']])silk.addColorStop(u,color);
  ctx.fillStyle=silk;ctx.fillRect(0,0,1,1);
  ctx.strokeStyle='#fffbe3ad';ctx.lineWidth=.029;ctx.stroke(path);
  ctx.strokeStyle='#25262178';ctx.lineWidth=.017;
  ctx.setLineDash([.006,.012]);ctx.stroke(path);
  ctx.restore();
  ctx.strokeStyle='#153f45';ctx.lineWidth=.006;ctx.lineJoin='round';ctx.stroke(path);
  ctx.restore();
}

// Original paper-cut colours. Printed only on the new templates. Saved
// drawings from older builds and blank canvases have no print layer.
function printKite(ctx,d){
  const path=(fill,svg)=>{ctx.fillStyle=fill;ctx.fill(new Path2D(svg))};
  function disk(x,y,r,ink){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=ink;ctx.fill()}
  const dark='#124b50',cream='#fff2c5',leaf='#0d8069',ochre='#df851f',rose='#c45034',navy='#15294a';
  ctx.save();ctx.scale(.001,.001);
  if(d.motif==='lake'){
    disk(565,337,124,'#ee9158');
    path('#579489','M27 575L312 313L478 449L663 386L908 567L466 871Z');
    path('#276765','M160 597L390 471L495 524L710 363L913 516L493 928Z');
    path('#0e7275','M120 575Q361 612 519 580T940 569V1050H28Z');
    for(let i=0;i<7;i++){
      const y=611+i*39,x=502+62*Math.sin(i*2.8),w=127-i*12;
      path(i%2?'#f6ae55':cream,'M'+(x-w)+' '+y+'q'+w+' -18 '+(2*w)+' 0q-'+w+' 15 -'+(2*w)+' 0');
    }
    path(cream,'M285 446Q440 372 545 436Q404 403 285 446M562 375Q618 353 720 360Q661 336 562 375');
    path(cream,'M207 509Q497 568 791 504L801 527Q497 589 199 536Z');
    path(ochre,'M458 546L579 537L554 558L478 563Z');
    path('#fff4d2','M512 406L512 532L576 523Z');
  }else if(d.motif==='ginkgo'){
    for(let side=0;side<2;side++){
      ctx.save();
      if(side){ctx.translate(1000,0);ctx.scale(-1,1)}
      path(dark,'M445 452Q410 63 17 77L-5 314L291 507L35 675L334 950L479 572L284 490Z');
      path(leaf,'M423 448Q328 105 69 153Q175 369 423 448M434 550Q174 544 153 701Q308 766 434 550');
      path(cream,'M407 440Q253 352 145 202Q185 158 258 182Q302 185 334 216L338 247L361 233Q419 322 407 440Z');
      path(ochre,'M418 582Q296 581 207 666Q237 716 303 704L327 679L333 706Q391 673 418 582');
      for(let i=0;i<7;i++){
        const a=i*.1+.13;
        disk(108+272*i/7,137+Math.pow(i,2)*5,10.5,cream);
        disk(433-Math.sin(a)*356,516+Math.cos(a)*304,9,cream);
      }
      path(ochre,'M402 436Q331 299 269 210Q362 333 402 436M401 434Q293 332 206 214Q300 316 401 434M399 429Q372 285 347 258Q375 271 399 429');
      ctx.restore();
    }
  }else if(d.motif==='star'){
    for(let i=0;i<78;i++){
      const x=(i*187+25)%850+75,y=(i*39+i*i*143)%932;
      disk(x,y,(3+i%6)*.85,i%4===0?cream:'#90b3e4');
    }
    for(let n=0;n<8;n++){
      ctx.save();ctx.translate(500,500);ctx.rotate(n*Math.PI/4);
      path('#4772a6','M0 -264L68 -108L0 -16L-68 -108Z');
      path(n%2?cream:ochre,'M0 -200L19 -91L0 -57L-19 -91Z');
      disk(0,-249,12,cream);ctx.restore();
    }
    disk(500,500,48,cream);disk(519,487,36,'#639ed0');
  }else if(d.motif==='swallow'){
    for(let i=0;i<2;i++){
      ctx.save();if(i){ctx.translate(1000,0);ctx.scale(-1,1)}
      path(navy,'M-43 -19H507L482 464Q351 367 153 520L-10 320Z');
      path('#355c85','M52 277L306 145L384 352Q298 323 139 433Z');
      path(cream,'M86 350Q225 265 362 304Q205 298 86 376M142 402Q251 330 302 348Q208 365 142 435');
      disk(431,239,38,cream);disk(437,238,23,'#13335d');disk(430,230,7,'white');
      path(navy,'M-36 549Q265 614 392 568L145 720L391 633L-4 926Z');
      path(rose,'M358 595Q407 529 500 551V636Q432 639 358 595Z');
      ctx.restore();
    }
    path('#efa741','M456 315H544L500 406Z');
  }
  ctx.restore();
}

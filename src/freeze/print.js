import {paintSeal} from '../stamp-art.js';
import {printArea} from './rig.js';

const serif='"Songti SC","STSong","Noto Serif CJK SC",serif';
const sans='system-ui,"PingFang SC","Microsoft YaHei",sans-serif';
const mono='ui-monospace,"SFMono-Regular",Menlo,monospace';

// Canvas blend modes also work on iOS versions without ctx.filter.
// Tint and edge falloff affect the image only, never the white border.
function expose(c,x,y,w,h,look,light){
  c.save();
  c.beginPath();c.rect(x,y,w,h);c.clip();
  function coat(blend,style){
    c.globalCompositeOperation=blend;
    c.fillStyle=style;c.fillRect(x,y,w,h);
  }
  if(look==='amber'){
    coat('soft-light','#ffc47874');coat('screen','#71280025');
    const leak=c.createLinearGradient(x,y+h,x+w*.42,y+h*.7);
    leak.addColorStop(0,'#ff703962');leak.addColorStop(1,'#ffb97700');
    coat('screen',leak);
  }else if(look==='blue'){
    coat('soft-light','#64a8b8a6');
    coat('screen','#1224485e');
    const g=c.createLinearGradient(0,y,0,y+h);
    g.addColorStop(0,'#76b5f781');g.addColorStop(.58,'#abc7f500');g.addColorStop(1,'#ffc2973a');
    coat('multiply',g);
  }else if(look==='silver'){
    coat('saturation','#717171');coat('soft-light','#0a132328');
    coat('screen','#15191d60');
  }
  if(light>0)coat('screen',`rgba(255,245,225,${.35*light})`);
  if(light<0)coat('multiply',`rgba(8,19,26,${-.5*light})`);
  if(look!=='neutral'){
    const g=c.createRadialGradient(x+w*.5,y+h*.48,Math.min(w,h)*.24,x+w*.5,y+h*.48,Math.hypot(w,h)*.55);
    g.addColorStop(0,'#00000000');g.addColorStop(1,'#120a1a48');coat('multiply',g);
  }
  c.restore();
}

function write(c,x,y,str,px,color,max,family=sans,weight=550,align='left'){
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
  // Fit by sizing the type itself. Never horizontally stretch characters.
  c.font=weight+' '+px+'px '+family;
  const width=c.measureText(str).width;
  if(width>max)c.font=weight+' '+(px*max/width)+'px '+family;
  c.fillText(str,x,y);
}
function seal(c,id,x,y,size,color,shadow){
  if(!id)return;
  c.save();c.translate(x,y);c.rotate(-.145);
  if(shadow){c.shadowColor='#091c20be';c.shadowBlur=size*.045}
  paintSeal(c,id,0,0,size,color);c.restore();
}
export function compose(out,source,config,label){
  const c=out.getContext('2d',{alpha:false});
  const {width:w,height:h}=out,d=Math.min(w,h),ratio=w/d;
  const {border,stamp,tone,light}=config,{title,clock}=label;
  const a=printArea(w,h,border),y=a.y+a.height;
  c.fillStyle=border==='paper'?'#f9f3e4':'#0c1316';c.fillRect(0,0,w,h);
  c.drawImage(source,a.x,a.y,a.width,a.height);
  expose(c,a.x,a.y,a.width,a.height,tone,light);
  if(border==='paper'){
    // The brass rule and registration marks sit on the paper, not on the
    // photographed campus. Labels contain no profile or real-world data.
    const left=a.x,red='#ad4931';
    c.fillStyle='#c7bba3';c.fillRect(left+d*.356,y+d*.034,Math.max(1,d*.001),d*.085);
    write(c,left,y+d*.059,'九龙湖来信',.054*d,'#152e2c',.327*d,serif,700);
    write(c,left+.003*d,y+.110*d,'J I U L O N G H U     /     S E U',.017*d,'#736649',.33*d,mono,500);
    const tx=left+.396*d;
    write(c,tx,y+.056*d,title,.033*d,'#2c4140',w-tx-d*(stamp?.217:.103),serif,690);
    write(c,tx,y+.106*d,'NANJING   ·   '+clock,.019*d,'#776c53',d*.335,mono,490);
    if(stamp)seal(c,stamp,w-.123*d,h-.09*d,.147*d,red,false);
    else{
      c.fillStyle=red;c.beginPath();c.arc(w-.066*d,h-.081*d,d*.016,0,Math.PI*2);c.fill();
      c.strokeStyle=red;c.lineWidth=.002*d;
      for(let i=0;i<3;i++){
        const r=(.022+.006*i)*d;
        c.beginPath();c.arc(w-.066*d,h-.081*d,r,-2.7,1.15);c.stroke();
      }
    }
  }else if(border==='film'){
    const amber='#ffbe77',sprockets=Math.round(19*ratio);
    for(let i=0;i<sprockets;i++){
      const sx=a.x+(a.width*(i+.5))/sprockets;
      c.fillStyle='#554c3b';c.beginPath();c.roundRect(sx-.012*d,.013*d,.024*d,.019*d,.003*d);c.fill();
    }
    c.fillStyle='#ed9a45';c.fillRect(a.x+.01*d,y+.033*d,.008*d,.032*d);
    write(c,a.x+.038*d,y+.051*d,title,.031*d,'#fff1dd',w-.64*d,serif,610);
    write(c,w-.038*d,y+.051*d,'JLH  •  35 mm    /    '+clock,.022*d,amber,.48*d,mono,540,'right');
    seal(c,stamp,w-.118*d,y-.108*d,.145*d,'#ffdb9c',true);
  }else seal(c,stamp,w-.097*d,h-.098*d,.139*d,'#fff6df',true);
}

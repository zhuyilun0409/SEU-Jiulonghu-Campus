import {lightMode} from './web-bridge.js';
import * as T from 'three';
import {inApproach} from './gates.js';

const steel=0x344448,stone=0xd8d2c4,brass=0xb9965d,wood=0x985b39;
const themes={
  桃:[0x994b36,0xffacc7,0x92b551],梅:[0x564460,0xeca7dd,0x779b4b],
  橘:[0xa95523,0xffbc66,0x899f41],兰:[0x296568,0xb4cfff,0x5d984f]
};
const events=[
 ['春日放映','FILM SOCIETY','#953f34','#f7d297','影'],
 ['弦乐之夜','STRING ENSEMBLE','#183642','#e7bb77','乐'],
 ['水上运动','SWIM CLUB','#136079','#bdebe6','泳'],
 ['校园联赛','CAMPUS GAMES','#235c53','#e8ffab','赛'],
 ['四时风味','SEASONAL MENU','#9d472f','#ffebbb','味'],
 ['湖畔书会','READING CLUB','#2f5450','#f8dfa4','读']
];
function poster(index){
  const cv=document.createElement('canvas');cv.width=lightMode?256:512;cv.height=cv.width*2;
  const c=cv.getContext('2d'),[title,sub,bg,ink,glyph]=events[index];
  if(lightMode)c.scale(.5,.5);
  c.fillStyle=bg;c.fillRect(0,0,512,1024);c.fillStyle=ink;
  c.font='bold 22px Helvetica';c.fillText('SEU     /     JIULONGHU',40,64);
  c.fillRect(40,87,432,2);c.font='400 86px CampusBrush,"Songti SC",serif';c.fillText(title,37,196,434);
  c.font='bold 29px Helvetica';c.fillText(sub,40,246);
  c.save();c.beginPath();c.rect(0,277,512,579);c.clip();
  c.globalAlpha=.21;c.font='400 495px CampusBrush,"Songti SC",serif';c.fillText(glyph,4,756);
  c.globalAlpha=.96;c.strokeStyle=ink;c.lineWidth=5;
  for(let i=0;i<18;i++){
    c.beginPath();c.moveTo(-20,601+i*16);
    c.bezierCurveTo(235,760-i*25,252,96+i*46,540,443+i*21);c.stroke();
  }
  c.beginPath();c.arc(377,380,42,0,Math.PI*2);c.fill();c.restore();
  c.fillRect(40,897,432,2);c.font='600 31px "PingFang SC",sans-serif';c.fillText('九龙湖   ·   校园生活',40,956);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  return new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffedd4,emissiveIntensity:.51,roughness:.53});
}

export function frontages(ctx,fronts,road){
  const {put,type,frame,level,solidBox,planting,bloom,tree,random,stats,seats}=ctx;
  const sign=new T.PlaneGeometry();
  events.forEach((_,i)=>type('海报'+i,sign,poster(i),107,0,false));
  const extra=[
    ['人文社科科研楼',-224.36,-259.06,'foyer',4.08],
    ['社科楼湖畔',-327.5,-283.58,'library',3.9],
    ['桃园北食堂',580.41,-227.11,'north',4.14,.249],
    ['焦廷标馆 · 圆形报告厅',603,-53.5,'round',3.98],
    ['至善亭',-20,-300,'park',0],
    ['李文正图书馆',8.6,133.75,'park',0],
    ['信息电子教学综合楼',316.5,-422.27,'garden',0],
    ['能环科研综合楼',-440.78,394.43,'garden',0],
    ['生医科研综合楼',177,-406,'garden',0],
    ['土木交通教学科研楼',346,-253,'garden',0]
  ];
  for(const [name,x,z,kind,base,yaw=.063] of extra)fronts.push({name,kind,base,frame:frame(x,z,yaw)});
  const reserved=[];
  for(const {name,kind,frame:f,base:roof} of fronts){
    const yaw=f.yaw??Math.atan2(-f.axis.z,f.axis.x);
    const pool=name==='游泳馆',sports=name==='九龙湖体育馆',show=name.includes('剧场');
    const dining=kind==='public'&&!show&&!pool,home=kind==='dorm';

    const [accent,petal,leaves]=themes[name[0]]||(pool?[0x187583,0xa9d3ff,0x70a360]:
      show?[0x91442e,0xff9d91,0x98a648]:[0x326261,0xcfb8fa,0x89ab46]);
    const pt=f.point;
    const item=(key,color,x,y,z,w,h,d)=>put(key,pt(x,y,z),yaw,w,h,d,color);
    const box=(...a)=>item('构件',...a),lit=(...a)=>item('灯',...a);
    const collide=(...a)=>solidBox(f,...a);
    const glow=(x,z,r)=>{const p=pt(x,0,z);planting.shine(p.x,p.z,r)};
    function notice(x,y,z,i,w=1.01){
      box(steel,x,y,z,w+.107,w*2+.107,.139);
      box(brass,x,y,z+.069,w+.052,w*2+.052,.026);
      item('海报'+i,0xffffff,x,y,z+.086,w,2*w,1);
      lit(0xffd8a3,x,y+w+.086,z+.055,w+.19,.039,.18);
      glow(x,z,3.8);
    }
    function lantern(x,y,z,s=1){
      const h=.76*s;
      box(steel,x,y+h*.37,z,.145*s,h*.81,.145*s);
      lit(0xffe3b3,x,y+h*.83,z,.128*s,h*.296,.128*s);
      box(steel,x,y+h,z,.212*s,.041,.212*s);
      box(brass,x,y+h*.656,z,.16*s,.026,.16*s);
      glow(x,z,3.5*s);
    }
    function seat(x,z,y){
      for(let i=0;i<6;i++)box(i%2?0xa36c46:0x99613e,x,y+.435,z-.259+i*.104,2.5,.077,.092);
      for(const side of [-1,1]){
        const u=x+side*.94;
        box(steel,u,y+.205,z,.09,.42,.53);
        box(steel,u,y+.365,z,.19,.086,.61);
        // Approach the bench from the path and face away from its planter.
        seats.push({point:pt(x+side*.62,y,z+.082),yaw,facing:yaw+Math.PI});
      }
      lit(0xffc891,x,y+.351,z+.145,1.83,.022,.06);
      collide(x,y+.231,z,2.51,.463,.626);stats.benches++;
    }
    function garden(x,z,w,withTree=false,sit=false,shade=leaves){
      let low=2,high=-2;
      const near=pt(x,0,z);
      if(inApproach(near.x,near.z,2))return false;
      if(reserved.some(([p,r])=>Math.abs(near.x-p.x)<r+w*.5&&Math.abs(near.z-p.z)<2.18))return false;
      for(const u of [-.49,0,.49])for(const v of [-.67,.03,sit?1.42:.67]){
        const p=pt(x+u*w,0,z+v),h=level(p);
        if(h<-.064||h>(kind==='park'?.98:.52)||road(p))return false;
        low=Math.min(low,h);high=Math.max(high,h);
      }
      if(high-low>.225)return false;
      const y=high,h=home?.365:.425,d=1.27;
      reserved.push([near,w*.5+.14]);stats.gardens++;
      box(0x706860,x,(y+h+low)/2-.057,z,w,h+high-low+.126,d);
      for(const side of [-1,1]){
        box(stone,x,y+h-.17,z+side*d*.49,w+.025,.291,.11);
        box(0xede3ce,x,y+h,z+side*d*.49,w+.16,.076,.177);
        box(stone,x+side*w*.5,y+h-.17,z,.102,.291,d);
        box(stone,x+side*w*.5,y+h,z,.155,.076,d);
        for(let u=-w*.5+.98;u<w*.5;u+=.98)box(0x827869,x+u,y+h-.17,z+side*.685,.019,.29,.018);
        if(!sit)lit(0xffe0b2,x+side*(w*.5-.37),y+h-.167,z+.691,.412,.055,.021);
      }
      box(0x3b3025,x,y+h-.045,z,w-.11,.06,d-.16);
      collide(x,(y+h+low)/2,z,w+.11,h+high-low+.074,d+.14);
      for(let j=0;j<Math.floor(w*2.6);j++){
        const u=x-w*.5+.27+j*.384;
        const size=.63+random()*.38;
        bloom(pt(u,y+h-.076,z-.182),size,.54+random()*.54,null);
        bloom(pt(u+.057,y+h-.069,z+.24),size*.93,.33+random()*.36,j%4===0?0xffedcd:petal);
        if(j%4===1){
          const p=pt(u,0,z);planting.shade(p.x,p.z,2.1);
        }
      }
      if(withTree){
        tree(pt(x,y+h-.11,z),3.55+random()*1.56,shade);
        collide(x,y+1.39,z,.22,2.78,.22);
      }
      if(sit&&w>2.75)seat(x,z+1.033,y);
      lantern(x+Math.sign(x||1)*(w*.5-.21),y+h,z+.409,.99);
      return true;
    }
    function approach(max,width){
      let span=0,h=0;
      for(let j=.2;j<max;j+=.36){
        const row=[-width*.48,0,width*.48].map(x=>pt(x,0,j));
        const heights=row.map(level);
        if(row.some(road)||heights.some(h=>h<-.04||h>.17))break;
        h=Math.max(h,...heights);span=j;
      }
      if(span<1.1)return;
      h=Math.max(h,.136)+.026;
      item('铺装',home?0xc1b09e:0xcac3b6,0,h*.45,span*.5,width,h*1.1,span+.41);
      for(const s of [-1,1]){
        box(0x776957,s*(width*.5-.24),h+.006,span*.5,.206,.01,span+.38);
        box(0xe6d8ae,s*(width*.5-.381),h+.006,span*.5,.045,.01,span+.38);
        if(span>5)for(let i=2.25;i<span;i+=4.6){
          const x=s*(width*.5-.24);
          lantern(x,h,i,.86);
          collide(x,h+.32,i,.135,.64,.135);
        }
      }
      collide(0,h*.5,span*.5,width,h,span+.39);
    }
    function canopy(span,y,z,d){
      const dark=pool?0x244954:steel;
      box(dark,0,y,z,span,.209,d);
      box(0xc6b8a3,0,y+.131,z,span+.11,.076,d+.16);
      box(accent,0,y,z+d*.5,span+.089,.22,.081);
      for(let k=0;k<d/.168-1;k++)box(pool?0x769ba4:wood,0,y-.137,z-d*.5+.17+k*.168,span-.23,.104,.116);
      for(const sign of [-1,1]){
        const x=sign*(span*.5-.42);
        box(dark,x,y*.5,z+d*.5-.36,.205,y,.26);
        box(brass,x,y*.52,z+d*.5-.211,.05,y*.93,.043);
        box(0x968874,x,.26,z+d*.5-.36,.334,.475,.381);
        collide(x,y*.5,z+d*.5-.36,.23,y,.26);
      }
      collide(0,y,z,span,.23,d);
      lit(0xffdfa0,0,y-.192,z+d*.5-.21,span-.29,.039,.065);
      for(let i=-2;i<=2;i++){
        lit(0xffe5bf,i*span*.181,y-.181,z,span*.089,.053,.197);
        glow(i*span*.181,z+.45,4.8);
      }
    }
    if(kind==='park'){
      if(name==='至善亭'){
        for(const s of [-1,1])for(const v of [7.8,14.3,21.2]){
          garden(s*11.96,v,3.87,v===21.2,v===7.8);
        }
      }else for(const s of [-1,1])for(const u of [13,25,39,53,65])garden(s*u,5.61,5.27,u===25||u===53,false);
      continue;
    }
    if(kind==='north'){
      for(const u of [-25.7,-20.3,18.3])garden(u,12.8,4.18,u===18.3,true);
      continue;
    }
    if(kind==='round'){
      for(let i=-9;i<=9;i++){
        const a=i*.137;
        for(const y of [4.1,9.5,14.87])put('灯',pt(Math.sin(a)*18.51,y,Math.cos(a)*18.51-18.5),a,2.47,.066,.103,0xffcd99);
      }
      for(const u of [-8,8])garden(u,2.2,4.32,true,true);
      continue;
    }
    if(kind==='garden'){
      for(const u of [-18,-9,9,18])garden(u,4.4,6.2,Math.abs(u)===18,true);
      continue;
    }
    if(/^教学楼[1-8]$/.test(name))continue;
    stats.fronts++;
    if(kind==='library'){
      for(const u of [-30,-22,-7,7,22,30])garden(u,11.7,5.67,Math.abs(u)!==22,true);
      // Continue the original two hedge rows with a loose flowering crown.
      for(const x of [-29,-12,12,29])for(const z of [8.4,15.8]){
        for(let i=-7;i<=7;i++){
          const q=pt(x+i*.43,0,z+.28*random());
          const h=level(q);
          if(h<.45||h>1.24)continue;
          q.y=h-.14;bloom(q,.77,.49+random()*.22,i%3?null:0xffe7b2);
        }
      }
      continue;
    }
    if(pool){
      // A shallow wave of blue fins tracks each arch without covering the glazing.
      for(const s of [-1,1]){
        for(let i=0;i<104;i++){
          const x=s*(11.75+i*.426),h=1.03+.77*Math.cos((x-7)*.36);
          box(i%5===0?0xbcdeda:0x36758b,x,4.11+h*.37,.45,.088,h,.74);
          if(i%4===0)lit(0xbcefff,x,4.08-h*.11,.847,.079,.091,.048);
        }
        for(const u of [10,19,28,37,46,53])garden(s*u,4.25,5.31,u===19||u===37||u===53,u===10||u===28);
        notice(s*5.57,1.92,.38,2,1.36);
      }
    }else if(show){
      for(const s of [-1,1]){
        for(let i=0;i<3;i++)notice(s*(6.03+2.18*i),2.18,.285,i%2,1.63);
        for(const u of [7.9,15.54])garden(u*s,6.3,5.38,u>9,true);
        for(let i=0;i<24;i++)box(0xa46a42,s*(10.63+i*.345),9.76,.079,.085,7.53,.276);
      }
      canopy(9.7,4.35,1.05,2.89);
    }else if(dining){
      if(name==='梅园食堂'){
        approach(15.6,5.73);
        for(const s of [-1,1]){
          for(const u of [6.5,12.1,17.8])garden(s*u,10.28,4.43,u===17.8,u===12.1);
          for(let i=0;i<9;i++){
            const x=s*(2.5+i*.855);
            box(steel,x,3.31,-.34,.032,.58,.032);
            lit(0xffcf93,x,2.99,-.34,.229,.339,.229);
            box(wood,x,3.17,-.34,.292,.041,.292);
            box(wood,x,2.81,-.34,.26,.035,.26);
          }
        }
      }else if(name==='橘园食堂'){
        for(const u of [-24,-18,-8,8,18,24])garden(u,5.5,4.96,Math.abs(u)>20,true);
      }else for(const u of [-26,-20,20,26])garden(u,-1.36,3.56,Math.abs(u)===26,false);
      for(const s of [-1,1])notice(s*7.51,1.98,.27,4,1.18);
    }else{
      const major=name==='纪忠楼';
      if(major||sports||kind==='foyer'){
        const width=sports?24:major?14.6:18.2;
        canopy(width,major?4.28:sports?4.33:3.89,.84,3.09);
        if(!major)for(const s of [-1,1])notice(s*6.63,1.98,1.34,sports?3:5,1.19);
        for(const s of [-1,1]){
          for(let i=0;i<10;i++){
            const x=s*(width*.5-.53-i*.162);
            box(i%3===0?brass:accent,x,2.13,1.86,.056,4.11,.31);
          }
          for(const u of (sports?[8.7,17,25,33]:[7.9,15.66,23.4])){
            garden(s*u,5.82,5.65,u>10,u<22);
          }
          if(major)for(const z of [11.35,17.37,23.3])garden(s*7.87,z,4.2,z===17.37,true);
        }
        approach(major?27:11.8,major?7.83:6.65);
      }else{
        // A deep, slatted door reveal, narrow glazed sconces and a shaded
        // waiting area. Retain a clear opening for foot and bicycle traffic.
        for(const s of [-1,1]){
          const side=s*3.47;
          const plum=home&&name[0]==='梅',orange=home&&name[0]==='橘';
          box(plum?0xc7bba3:orange?0xdadbd3:accent,side,roof*.5,-.113,.89,roof,.232);
          if(plum){
            for(let j=0;j<6;j++)box(0x948b81,side,.34+.491*j,.017,.9,.023,.04);
            box(accent,side,1.81,.058,.319,2.66,.162);
            box(0x9e9985,side,.36,.01,.943,.45,.229);
          }else if(orange){
            for(const t of [-1,1])box(0x586c6e,side+t*.36,roof*.5,.041,.113,roof,.171);
            box(0xbd7442,side,1.91,.083,.32,2.28,.125);
          }else for(let i=-3;i<=3;i++)box(i%2?brass:wood,side+.117*i,roof*.5,.031,.055,roof-.26,.105);
          for(const y of [.235,roof-.19])box(steel,side,y,.051,.965,.064,.17);
          box(steel,side,1.84,.147,.239,.936,.163);
          lit(0xffe0b4,side,1.84,.251,.143,.767,.069);
          collide(side,roof*.5,-.02,.89,roof,.28);
          glow(side,.63,3.75);
          if(name!=='机械楼'){
            const first=garden(s*6.05,3.28,4.64,!home&&s<0,s>0);
            if(!first)garden(s*5.65,1.48,3.6,false,false);
            garden(s*12.97,3.41,home?5.19:5.79,home||s>0,s<0);
          }
        }
        approach(home?10.5:12.2,home?4.89:5.67);
        if(home){
          if(name.startsWith('梅')){
            box(0xe6ded1,0,roof+.53,-.1,8.61,.196,1.08);
            box(0x647179,0,roof+.617,-.1,8.82,.083,1.27);
          }else if(name.startsWith('橘')){
            box(0xaebfc4,0,roof+.48,.34,7.71,.11,1.22);
            for(const s of [-1,1])for(const u of [2.36,3.25])
              box(steel,s*u,roof+.407,.37,.117,.102,1.37);
          }
          for(let j=0;j<21;j++)box(wood,0,roof-.178,-.185-j*.053,5.39,.062,.036);
          for(const s of [-1,1])for(const x of [1.18,2.18])lit(0xffe4b5,s*x,roof-.22,-.71,.45,.055,.11);
        }
      }
    }
  }
}

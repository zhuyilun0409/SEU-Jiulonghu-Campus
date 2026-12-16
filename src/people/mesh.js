// Campus passers-by, metres, +Y up and -Z forward. Profiles share edge loops
// at the elbows and knees, with a two-bone blend on the deforming cloth.
import * as T from 'three';
import {cityCycle} from '../city-cycle.js';

const TAU=Math.PI*2;
export const joint={
  frame:0,hips:1,spine:2,head:3,left:4,right:10,
  front:16,rear:17,tail:18,crank:19,leftPedal:20,rightPedal:21,eyes:22
};
const skin=1,hair=2,top=3,pants=4,flair=5,bag=6,shoe=7,enamel=8;
const ivory=0xfcf5df,navy=0x202735,sole=0xdedbcf,brow=0x453233,ink=0x211d24;
export function studentMesh(look){
  const long=look%2===1,run=look===4||look===5,bike=look===6||look===7;
  const glasses=look===2||look===7,cap=look===0||look===4;
  const pack=!run&&look!==1&&look!==8,casual=look===2||look===3||look===8;
  const pos=[],rgb=[],rig=[],idx=[],c=new T.Color();
  let bone=1,other=bone,fac=0;
  function link(a,b=a,t=0){bone=a;other=b;fac=t}
  function vertex(x,y,z,key,shade=1){
    const palette=key<=8;
    if(palette)c.setRGB(shade,shade,shade);
    else c.set(key).multiplyScalar(shade);
    pos.push(x,y,z);rgb.push(c.r,c.g,c.b);
    rig.push(bone,other,fac,palette?key:0);
  }
  function copy(geom,key,weight=1){
    const off=pos.length/3,p=geom.attributes.position;
    for(let i=0;i<p.count;i++)vertex(p.getX(i),p.getY(i),p.getZ(i),key,weight);
    if(geom.index)for(const n of geom.index.array)idx.push(n+off);
    else for(let i=0;i<p.count;i++)idx.push(off+i);
  }
  // Ring spec [height, half width, half depth, centre Z, centre X, blend, shade].
  function loft(key,rows,n=12,bend){
    const start=pos.length/3;
    for(let j=0;j<rows.length;j++){
      const [y,w,d,z=0,x=0,blend=0,shade=1]=rows[j];
      fac=blend;
      for(let i=0;i<n;i++){
        const a=TAU*i/n;
        const p=[x+w*Math.sin(a),y,z+d*Math.cos(a)];
        if(bend)bend(p,a,j);
        vertex(...p,key,shade);
        if(j){
          const b=start+j*n+i,e=start+j*n+(i+1)%n;
          idx.push(b-n,e-n,b,b,e-n,e);
        }
      }
    }
    const end=start+n*(rows.length-1);
    for(let i=1;i<n-1;i++)idx.push(start,start+i+1,start+i,end,end+i,end+i+1);
    fac=0;
  }
  function oval(key,x,y,z,w,h,d,tilt=0,n=10,m=6,shade=1){
    copy(new T.SphereGeometry(1,n,m).scale(w,h,d).rotateZ(tilt).translate(x,y,z),key,shade);
  }
  function block(key,x,y,z,w,h,d,tilt=0,rx=0){
    copy(new T.BoxGeometry(w,h,d).rotateZ(tilt).rotateX(rx).translate(x,y,z),key);
  }
  const v=(...p)=>new T.Vector3(...p),up=v(0,1,0);
  function line(key,a,b,r,tip=r,n=6){
    const start=v(...a),end=v(...b),delta=end.clone().sub(start);
    copy(new T.CylinderGeometry(tip,r,delta.length(),n).applyQuaternion(
      new T.Quaternion().setFromUnitVectors(up,delta.normalize())).translate(...start.lerp(end,.5).toArray()),key);
  }
  const hip=long?.174:.178,chest=long?.181:.199;
  link(1);
  oval(pants,0,.919,.013,hip,.128,.127,0,12);
  link(1,2);
  loft(top,[[.903,hip+.001,.133,.016,0,0,.68],[.938,hip+.009,.141,.011,0,.13,.8],
    [.957,hip+.008,.14,.011,0,.23,.98],[.978,hip+.016,.151,.011,0,.34,.93],
    [1.022,hip+.012,.147,.006,0,.6],[1.079,hip-.001,.133,.006,0,.8],
    [1.152,hip-.013,.119,0,0,1],[1.285,chest,.133,-.006,0,1],[1.365,chest+.019,.126,0,0,1],
    [1.418,chest-.006,.101,.005,0,1],[1.451,.104,.084,.007,0,1],[1.465,.072,.068,-.001,0,1]],16);
  link(2);
  loft(skin,[[1.426,.061,.063],[1.532,.061,.061,-.021]],10);
  loft(flair,[[1.431,.108,.093,.006],[1.454,.107,.088,.002],[1.47,.084,.081]],14);
  if(casual){
    oval(top,0,1.398,.108,.177,.087,.103);
    oval(top,0,1.452,.079,.131,.061,.089,0,10,6,.79);
    for(const side of [-1,1]){
      const x=side*.074;
      line(ivory,[x,1.435,-.064],[x*.86,1.341,-.131],.006);
      line(ivory,[x*.86,1.34,-.131],[x,1.235,-.146],.005);
      block(0xbca570,x,1.226,-.146,.013,.027,.011);
    }
    line(flair,[-.058,1.2,-.129],[.004,1.163,-.127],.01);
    line(flair,[.001,1.163,-.127],[.06,1.2,-.129],.01);
    block(top,0,1.067,-.118,.19,.079,.02);
  }else if(run){
    block(ivory,0,1.229,-.135,.178,.112,.019);
    block(flair,0,1.265,-.146,.158,.019,.008);
    for(const k of [-1,1])block(navy,k*.039,1.216,-.147,.017,.047,.006);
    block(navy,0,1.216,-.147,.028,.047,.006);
    for(const k of [-1,1])line(flair,[.188*k,1.397,.027],[.09*k,1.445,.026],.015);
  }else{
    line(0xd5cab4,[0,1.01,-.143],[0,1.285,-.14],.005);
    line(0xd5cab4,[0,1.284,-.14],[0,1.452,-.093],.005);
    block(0xc8c9b3,0,1.398,-.116,.014,.039,.014);
    for(const k of [-1,1])line(flair,[.16*k,1.047,-.075],[.104*k,1.115,-.098],.008);
    oval(ivory,.092,1.317,-.126,.027,.028,.009);
    oval(flair,.092,1.318,-.132,.019,.02,.007);
  }
  if(pack){
    for(const d of [-1,1]){
      const x=d*.127;
      line(bag,[x,1.428,.114],[x,1.444,-.052],.026);
      line(bag,[x,1.444,-.048],[1.13*x,1.279,-.102],.024);
      line(bag,[x*1.13,1.279,-.102],[x*1.35,1.093,.062],.019,.016);
      block(0x6c736e,1.136*x,1.275,-.12,.04,.036,.014);
    }
    loft(bag,[[.972,.102,.053,.187],[1.01,.164,.09,.187],[1.302,.162,.085,.176],
      [1.362,.141,.071,.183],[1.401,.083,.056,.166]],12);
    loft(bag,[[1.005,.091,.029,.255,0,0,.75],[1.028,.135,.055,.26,0,0,.8],
      [1.147,.125,.052,.264,0,0,.8],[1.162,.1,.046,.252]],10);
    block(navy,0,1.142,.313,.173,.009,.01);
    block(0xcaa878,.075,1.124,.311,.012,.037,.008);
    block(flair,0,1.255,.265,.068,.059,.014,Math.PI/4);
    for(const d of [-1,1])block(0x8a7054,.009*d,1.258,.274,.005,.033,.006);
    if(look===2||look===7){
      oval(flair,-.164,1.193,.173,.043,.104,.042);
      block(ivory,-.163,1.302,.173,.058,.028,.052);
    }
  }else if(!run){
    line(0xb6986d,[-.123,1.418,.08],[-.221,.99,.068],.016);
    line(0xb6986d,[-.125,1.418,-.06],[-.235,.99,-.046],.016);
    loft(bag,[[.709,.056,.111,.033,-.24],[.789,.078,.151,.012,-.239],
      [1.003,.061,.147,0,-.236]],10);
    block(flair,-.305,.892,.017,.008,.068,.105);
  }
  // Sculpt the brow and jaw independently of the hair line.
  link(3);
  loft(skin,[[1.487,.043,.06,-.066],[1.51,.076,.085,-.047],[1.57,.112,.108,-.032],
    [1.627,.121,.116,-.026],[1.696,.116,.107,-.019],[1.735,.065,.065,-.019]],16);
  oval(skin,0,1.559,-.142,.012,.014,.01);
  oval(0x9e5f5c,0,1.528,-.133,.019,.0038,.004);
  for(const d of [-1,1]){
    oval(skin,d*.114,1.566,-.017,.018,.033,.018);
    const x=d*.046;
    oval(brow,x,1.627,-.14,.028,.0044,.005,.099*d);
    link(22);
    oval(0xfffaf1,x,1.59,-.136,.022,.013,.006);
    oval(ink,x,1.591,-.14,.0115,.014,.006);
    oval(0xf8efde,x-.003,1.597,-.147,.003,.003,.002,0,6,4);
    link(3);
    if(glasses){
      copy(new T.TorusGeometry(.032,.0032,4,14).scale(1.24,.91,1).rotateY(-d*.289).translate(x,1.59,-.15),navy);
      line(navy,[x*1.8,1.59,-.139],[d*.122,1.586,-.017],.0033);
    }
  }
  if(glasses)line(navy,[-.015,1.591,-.154],[.015,1.591,-.154],.003);
  loft(hair,[[1.514,.099,.115,.002],[1.6,.133,.139,-.013],[1.691,.129,.147,-.021],
      [1.754,.109,.125,-.013],[1.777,.061,.077,-.009],[1.782,.012,.019,-.011]],16,(p,a,j)=>{
    if(j<2)p[1]+=(j===0?.176:.092)*Math.pow(.5-.5*Math.cos(a),1.5);
  });
  for(const d of [-1,1])oval(hair,d*.104,1.647,-.08,.027,.081,.037,.17*d);
  for(let i=-2;i<=2;i++){
    const x=i*.037,w=1-Math.abs(i)*.05;
    oval(hair,x+.009,1.699-.018*Math.abs(i),-.139+.009*i*i,.034*w,
      (long?.069:.059)*w,.028,(look===2?-.53:.42)-.28*Math.sin(i*3.5+look),8,5,i%2?1:.85);
  }
  if(look===2||look===6||look===8){
    for(let j=0;j<5;j++){
      const angle=(j-2)*.44;
      oval(hair,.098*Math.sin(angle),1.752,-.056-.019*Math.cos(angle),.039,.054,
        .061,.72-.11*j,9,5,1.16);
    }
  }
  if(long){
    if(look===1){
      loft(hair,[[1.377,.131,.084,.046],[1.439,.147,.098,.045],[1.567,.134,.101,.026],
        [1.68,.129,.123,.005]],14);
    }else{
      oval(flair,0,1.681,.123,.059,.06,.042);
      link(18);
      loft(hair,[[1.299,.024,.027,.183],[1.384,.052,.057,.163],
        [1.53,.061,.049,.163],[1.658,.047,.038,.166],[1.69,.036,.035,.124]],10);
    }
  }
  if(cap){
    oval(flair,0,1.699,-.018,.15,.113,.169,0,14);
    oval(flair,0,1.678,-.158,.12,.014,.111,0,14);
    oval(ivory,0,1.733,-.18,.024,.021,.008);
    oval(flair,0,1.812,-.02,.012,.009,.012,0,6,4);
  }
  for(let i=0;i<2;i++){
    const sign=i?1:-1,b=4+i*6,x=sign*.096,sx=sign*.225;
    link(b,b+1);
    const leg=(y,w,d,z=0,k=0,s=1)=>[y,w,d,z,x,k,s];
    if(run){
      loft(skin,[leg(.154,.043,.043,.008,1),leg(.31,.061,.066,.014,1),leg(.457,.057,.059,0,.85),
        leg(.512,.063,.064,-.009,.5),leg(.559,.067,.072,0,.11),leg(.736,.082,.092)],9);
      loft(pants,[leg(.64,.102,.112,.01),leg(.677,.102,.113,.01),leg(.837,.099,.124,0),
        leg(.947,.089,.103,.007)],10);
      line(flair,[x*2,.67,.019],[x*1.962,.891,.019],.008);
      link(b+1);
      loft(ivory,[leg(.093,.045,.044),leg(.211,.05,.051)],9);
      for(const y of [.185,.202])loft(flair,[leg(y,.051,.052),leg(y+.008,.051,.052)],9);
    }else{
      const flare=look===1||look===3?1.16:1;
      loft(pants,[leg(.132,.063*flare,.073*flare,0,1,.77),leg(.157,.064*flare,.077*flare,0,1,.93),
        leg(.174,.069*flare,.081*flare,.006,1),leg(.266,.064*flare,.075*flare,.012,1),
        leg(.404,.076,.086,.004,1),leg(.487,.073,.082,-.004,.78,.93),
        leg(.521,.077,.087,-.01,.41),leg(.592,.076,.091,0,.05),leg(.799,.092,.108,.003),
        leg(.885,.094,.118,.007),leg(.946,.09,.101,.007)],10);
      link(b+1);
      loft(ivory,[leg(.098,.052,.055),leg(.151,.051,.054)],8);
    }
    link(b+2);
    loft(sole,[leg(.008,.056,.121,-.048),leg(.023,.067,.138,-.052),leg(.046,.067,.138,-.052)],11);
    loft(shoe,[leg(.044,.069,.136,-.052),leg(.08,.068,.129,-.052),leg(.121,.059,.077,-.008),
      leg(.14,.054,.063,.001)],11);
    line(flair,[x+sign*.056,.071,-.096],[x+sign*.059,.102,.003],.011);
    for(let n=0;n<3;n++)block(ivory,x,.088+n*.01,-.12+.019*n,.073,.007,.018);
    // Sleeves and hand. Both thumbs are tucked towards the palm.
    const sl=(y,w,d,k=0,s=1)=>[y,w,d,0,sx,k,s],a=b+3;
    const cloth=look===0||look===3?ivory:top;
    link(a,a+1);
    if(run){
      loft(skin,[sl(.831,.034,.033,1),sl(.946,.041,.044,1),sl(1.012,.052,.055,.93),
        sl(1.081,.047,.05,.55),sl(1.173,.053,.06,.15),sl(1.321,.068,.066)],9);
      loft(top,[sl(1.208,.076,.077),sl(1.341,.079,.089),sl(1.389,.064,.073),sl(1.413,.023,.029)],10);
      link(a+1);
      if(!i)loft(navy,[sl(.84,.045,.046),sl(.869,.049,.048)],9);
    }else{
      loft(cloth,[sl(.813,.044,.044,1,.85),sl(.89,.056,.057,1),sl(.934,.065,.07,1),
        sl(1.018,.064,.071,.89),sl(1.079,.065,.073,.5,.93),sl(1.151,.072,.073,.12),
        sl(1.326,.078,.091),sl(1.364,.072,.085),sl(1.397,.058,.071),sl(1.416,.024,.036)],10);
      loft(flair,[sl(1.217,.08,.086),sl(1.25,.079,.09)],10);
      link(a+1);
      loft(top,[sl(.815,.048,.05),sl(.858,.054,.055)],10);
      loft(flair,[sl(.827,.052,.053),sl(.836,.053,.054)],10);
    }
    link(a+2);
    oval(skin,sx,.782,-.006,.041,.065,.049);
    oval(skin,sx-.025*sign,.786,-.042,.024,.036,.02);
    if((look===8||look===9)&&i){
      link(2);
      for(let j=0;j<2;j++){
        const x=.184+j*.031,z=-.087-.019*j;
        block(j?flair:bag,x,1.059,z,.03,.249,.181,0,-.12);
        block(ivory,x,1.058,z-.003,.021,.241,.182,0,-.12);
        block(j?flair:bag,x,1.047,z+.089,.031,.249,.016,0,-.12);
        block(0xe8dbbd,x,1.106,z+.092,.031,.037,.016,0,-.12);
      }
    }
  }
  if(bike)cityCycle(({geometry,color,axis})=>{
    link(joint[axis]);copy(geometry,color==='enamel'?enamel:color);
  },false);
  const g=new T.BufferGeometry();
  for(const [name,a,size] of [['position',pos,3],['color',rgb,3],['seuJoint',rig,4]])
    g.setAttribute(name,new T.Float32BufferAttribute(a,size));
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  // The moving limbs stay within this conservative sphere, including the bike.
  g.boundingSphere.center.set(0,.93,0);g.boundingSphere.radius=1.56;
  return g;
}

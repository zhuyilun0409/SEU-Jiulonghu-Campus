// Facade centres and clear spans, measured in the rotated campus grid.
const angle=.063,cs=Math.cos(angle),sn=Math.sin(angle);
export const at=(u,v)=>[cs*u+sn*v,cs*v-sn*u];
const halls=[
  [2,450.2,66.73,30.8,0x236769], [3,342.44,41.86,24,0x79403c],
  [4,456.21,16.84,26.25,0x346080], [5,340.47,-1.53,24.6,0x774850],
  [6,453.23,-26.56,24.3,0x276255], [7,328.18,-44.38,28.3,0x435377],
  [8,454.3,-69.01,23.35,0x8b4c26]
];
export const courtLocations=[['樱庭连桥',...at(344.7,53.55),angle-Math.PI/2],
  ...halls.filter(([n])=>n!==8).map(([n,u,v])=>['教学楼'+n,...at(u+4.7,v+11.6),angle+.32])];
// A map stop is on the path, several metres in front of the covered entrance.
// J8 also has a second approach from its north-side map stop.
export const teachingPorches=halls.map(([n,u,v])=>['教学楼'+n,...at(u,v+3.9)]);
export function teachingName(name){
  if(name==='纪忠楼南门')return '纪忠楼';
  const n=/^教学楼([1-8])$/.exec(name)?.[1];
  return n?'教'+'〇一二三四五六七八'[n]:'';
}
const iron=0x324348,cream=0xeae5d6,brass=0xc59d61,wood=0x916145;
const deck=4.10;

function gallery({box,collide},n,width,accent){
  const open=4.18,bays=Math.round((width-open)/4.45),step=(width-open)/bays;
  for(const sign of [-1,1]){
    const x=sign*(width+open)/2;
    for(let j=0;j<=bays;j++){
      const u=sign*(open+j*step);
      box(cream,u,9.91,2.68,.45,19.67,.56,'limestone');
      box(0x918b82,u,.36,2.68,.51,.56,.63);
      collide(u,9.91,2.68,.45,19.67,.56);
      if(n%2===0&&j%2===0){
        for(const d of [-.11,.11])box(accent,u+d,11.8,3.02,.064,15.7,.136,'metal');
      }
    }
    for(let floor=1;floor<=5;floor++){
      const y=floor*3.92;
      box(0xdad6c9,x,y,1.43,width-open+.44,.36,3.06,'limestone');
      box(cream,x,y,2.94,width-open+.46,.47,.23,'limestone');
      box(accent,x,y-.163,3.08,width-open+.46,.081,.064,'metal');
      collide(x,y,1.57,width-open+.44,.36,2.9);
      for(let j=0;j<bays;j++){
        const u=sign*(open+(j+.5)*step);
        box(0xffedcf,u,y-.22,1.72,.83,.068,.15,'lamp');
        if(floor===5)continue;
        const gap=n===3&&floor===1&&Math.abs(u+342.44-357)<step*.5;
        if(gap)continue;
        for(let k=0;k<5;k++)box(iron,u,y+.38+k*.22,2.83,step-.4,k===4?.067:.024,.065,'metal',k<4);
        for(let k=-1;k<=1;k++)box(iron,u+k*step*.31,y+.73,2.83,.048,1.1,.055,'metal');
        if((j+floor+n)%4===0){
          for(let k=0;k<6;k++)box(accent,u-step*.36+k*.17,y+1.89,2.49,.064,3.36,.245,'metal');
        }
      }
    }
    box(0xe6e6dc,x,19.97,1.48,width-open+.86,.29,3.95,'limestone');
    box(iron,x,20.12,3.46,width-open+.94,.092,.122,'metal');
    box(accent,sign*open,5.18,3.02,.48,1.89,.15,'metal');
    box(brass,sign*open,4.31,3.12,.43,.056,.043,'metal');
    // Thin returns under the landings, with a downpipe on the last pier.
    const end=sign*(width-.32);
    box(0x87918d,end,10.05,2.39,.117,19.53,.113,'metal');
    for(let k=1;k<=5;k++){
      box(iron,end,k*3.92-.55,2.39,.168,.073,.164,'metal',true);
      box(0x716e63,x,k*3.92-.256,2.764,width-open-.3,.052,.093,'metal',true);
    }
    for(const u of [open+.39,width-.47]){
      box(iron,sign*u,2.21,2.992,.213,.831,.117,'metal');
      box(0xffdfb4,sign*u,2.21,3.061,.126,.654,.063,'lamp');
    }
    for(let j=0;j<9;j++)box(0x99816d,sign*(1.97+.251*j),3.62,1.32,.109,.091,2.57,'metal',true);
  }
}

function bridge({box,tube,collide}){
  // At local X=0,Z=0 the bridge crosses the courtyard. Leave openings for
  // the stair and both balcony landings in the rails and the colliders.
  const beam=(x,z,w,d)=>{
    box(0xdccaba,x,deck-.21,z,w,.42,d,'limestone');
    collide(x,deck-.21,z,w,.42,d);
  };
  beam(0,0,3.14,17.9);
  beam(-14.6,10.32,47.4,2.82);
  for(const z of [-8.14,-3.42,3.42,8.14]){
    for(const x of [-1.36,1.36]){
      box(cream,x,1.94,z,.35,3.88,.43,'limestone');collide(x,1.94,z,.35,3.88,.43);
      box(0x786754,x,.34,z,.44,.56,.53);
      box(0x826039,x,5.47,z,.144,2.9,.15,'metal');
      box(0x78513b,x,6.81,z,.35,.25,.39);
    }
  }
  const rail=(a,b,x)=>{
    for(let i=0;i<5;i++)box(i===4?wood:iron,x,deck+.23+i*.206,(a+b)/2,i===4?.11:.043,i===4?.087:.037,b-a,'metal');
    const count=Math.ceil((b-a)/1.07);
    for(let j=0;j<=count;j++)box(iron,x,deck+.54,a+(b-a)*j/count,.057,1.09,.056,'metal');
    collide(x,deck+.527,(a+b)/2,.1,1.06,b-a);
  };
  rail(-8.9,8.9,1.48);rail(-8.9,-1.32,-1.48);rail(1.32,8.9,-1.48);
  for(const [a,b] of [[-38.3,-1.48],[1.48,9.1]]){
    for(let k=0;k<4;k++)box(k===3?wood:iron,(a+b)*.5,4.39+k*.258,9.01,b-a,.054,.068,'metal');
    for(let j=a;j<b;j+=1.4)box(iron,j,4.64,9.01,.055,1.08,.055,'metal');
    collide((a+b)*.5,4.64,9.01,b-a,1.08,.12);
  }
  for(let i=0;i<=10;i++){
    const x=9-i*4.7;
    box(cream,x,2,9.25,.37,4,.44,'limestone');collide(x,2,9.25,.37,4,.44);
  }
  // The timber canopy is open over the stairs and casts moving stripes.
  for(let i=-18;i<=18;i++){
    box(0xb68155,0,7.027,i*.48,3.91,.15,.193);
    if(i%4===0)box(0xffdf9c,0,6.916,i*.48,1.1,.048,.11,'lamp');
  }
  for(const x of [-1.43,1.43]){
    box(wood,x,6.856,0,.19,.25,18.05);
    box(0x704c36,x,3.85,0,.23,.34,17.9);
    box(0xffd799,x*1.102,3.79,0,.05,.048,17.88,'lamp');
    for(const z of [-7.31,-3.08,3.08,7.31]){
      tube(iron,[x,6.83,z],[x,6.41,z],.019,8);
      box(0xffd294,x,6.18,z,.254,.474,.254,'lamp');
      for(const y of [5.94,6.42])box(wood,x,y,z,.314,.054,.314);
      for(const d of [-1,1])for(const b of [-1,1])box(iron,x+d*.125,6.18,z+b*.125,.024,.467,.024,'metal');
    }
  }
  for(let i=-44;i<=44;i++)box(i%3===0?0x93674a:0xae825e,0,deck+.008,i*.2,2.95,.016,.194);
  const begin=-9.73,end=-1.57,steps=24,run=(end-begin)/steps;
  for(let i=0;i<steps;i++){
    const h=deck*(i+1)/steps,x=begin+run*(i+.5);
    box(0xd3c3ad,x,h-.12,0,run+.004,.24,2.63,'limestone');
    box(wood,x-run/2+.04,h+.006,0,.062,.012,2.6);
    if(i%3===2)for(const side of [-1,1])box(0xffd390,x-run/2-.005,h-.082,side*.94,.018,.034,.38,'lamp');
    collide(x,h-.12,0,run,.24,2.62);
  }
  for(const side of [-1,1]){
    const z=side*1.26;
    for(const [off,r,c] of [[-.18,.115,wood],[.52,.022,iron],[1.039,.046,wood]]){
      tube(c,[begin,off+.126,z],[end,deck+off+.028,z],r,12);
    }
    for(let j=0;j<=8;j++){
      const x=begin+j*(end-begin)/8,y=deck*j/8;
      box(iron,x,y+.49,z,.071,1.24,.076,'metal');
    }
    for(let i=0;i<steps;i++)collide(begin+run*(i+.5),deck*(i+1)/steps+.47,z,run,1.04,.078);
  }
  box(0xddc7aa,-14.65,.049,0,10,.097,2.62,'slab');
  box(0x9d886d,-14.65,.061,0,9.96,.094,.27,'pavers');
  for(const x of [-18.8,-15.4,-12])for(const z of [-1.54,1.54]){
    box(iron,x,.33,z,.179,.62,.19,'metal');box(0xffdea0,x,.64,z,.155,.18,.17,'lamp');
    box(iron,x,.74,z,.23,.034,.23,'metal');
  }
}

export function academics(site){
  for(const [n,u,v,width,accent] of halls){
    site('教学楼'+n+' · 外廊',...at(u,v),angle,ctx=>gallery(ctx,n,width,accent));
  }
  site('樱庭连桥',...at(357,53.55),angle,bridge);
}

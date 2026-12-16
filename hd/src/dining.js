import {equipmentBanks,northServices} from '../../src/north-services.js';
import * as T from 'three';
import {gateSites} from './residences.js';

// The four roofs are drawn in the coordinates of their front elevations.
// For each equipment bank: centre, width, number of rows. See flights
// 361/1887, 1881, 1858 and 931/2043 in references/aerial.
const halls={
  桃园北食堂:[580.41,-227.11,.249,10.26,
    equipmentBanks],
  桃园食堂:[606.9,-136.8,.063,10.26,
    [[-28,-29.9,19,13],[-6,-30,20,13],[14,-18.5,17,6],[14,-41.9,17,6],[30.4,-30,12,12]]],
  梅园食堂:[663.82,429.81,.063,8.34,
    [[-27,-25,12,7],[-12,-31,15,10],[10,-13,21,2],[14,-39,19,7],[28.5,-30,7,8]]],
  橘园食堂:[-559,555,.063,10.26,
    [[-34,-30,14,13],[-13,-31,23,14],[10,-32,18,13],[25.5,-26,10,10],[35.9,-13,6,3]]]
};
export function diningSurfaces(name,p,ids,materials,surface,indices,color){
  const site=halls[name];if(!site)return indices;
  const [x,z,yaw]=site;
  for(let i=0;i<ids.length;i++){
    const label=materials[ids[i]][0],y=p[3*i+1];
    const v=(p[i*3]-x)*Math.sin(yaw)+(p[i*3+2]-z)*Math.cos(yaw);
    if(/焦廷标馆红/.test(label)||name==='桃园食堂'&&/白色铝板/.test(label)&&v>1.17&&y<6.5||
       name==='梅园食堂'&&/底层深石/.test(label)&&v>-.1){
      // Re-seat the exported raised characters in the surveyed sign planes.
      const u=(p[3*i]-x)*Math.cos(yaw)-(p[3*i+2]-z)*Math.sin(yaw);
      const [du,dy,dv,ink]=name==='桃园北食堂'?[1.5+(u-1)*1.025,7.58+(y-7.51)*.6,v+5.016,[133,9,15]]:
        name==='梅园食堂'?[1.045*u,4.336+(y-4.27)*.98,v+.27,[245,244,236]]:
        name==='桃园食堂'?[-4.13+u*.81,5.52+(y-5.19)*.727,v+.213,[194,177,152]]:
        [u*.76,4.875+(y-5.17)*.675,v+.396,[125,9,15]];
      p[3*i]=x+du*Math.cos(yaw)+dv*Math.sin(yaw);p[3*i+1]=dy;
      p[3*i+2]=z-du*Math.sin(yaw)+dv*Math.cos(yaw);
      color.set(ink,i*3);surface[i]=22;
    }
  }
  // Replace only the repeated placeholder array. Keep the roof below it.
  let count=0;
  for(let i=0;i<indices.length;i+=3){
    if(/光伏/.test(materials[ids[indices[i]]][0]))continue;
    if(name==='桃园北食堂'&&ids[indices[i]]===63&&p[indices[i]*3+1]>10.25)continue;
    if(name==='桃园北食堂'&&ids[indices[i]]===76){
      let step=true;
      for(let k=0;k<3;k++){
        const j=indices[i+k]*3;
        const u=(p[j]-x)*Math.cos(yaw)-(p[j+2]-z)*Math.sin(yaw);
        const v=(p[j]-x)*Math.sin(yaw)+(p[j+2]-z)*Math.cos(yaw);
        if(u< -11.55||u> -6.45||v< -1.79||v>6.13||p[j+1]>4.53){step=false;break}
      }
      if(step)continue;
    }
    for(let k=0;k<3;k++)indices[count++]=indices[i+k];
  }
  return indices.subarray(0,count);
}

const white=0xe9e8df,stone=0xc5c8c2,grey=0x838f93,steel=0x41505a;
export function dining(ctx){
  const {type,put,scene,frame,solidBox,planting}=ctx;
  const stats=scene.userData.halls={};
  type('食堂屋面',new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.65}),525);
  type('食堂排风',new T.CylinderGeometry(.5,.5,1,12),new T.MeshStandardMaterial({metalness:.25,roughness:.47}),320);
  for(const [name,[x,z,a,roof,banks]] of Object.entries(halls)){
    const f=frame(x,z,a),pt=f.point,report=stats[name]={banks:banks.length,rows:0,vents:0};
    const piece=(u,y,v,w,h,d,tint=white,key='食堂屋面',yaw=a)=>put(key,pt(u,y,v),yaw,w,h,d,tint);
    const lamp=(u,y,v,w,d)=>piece(u,y,v,w,.048,d,0xffe8bd,'灯');
    function sign(id,text,x,y,z,w,h,fg,bg,font='500 96px "PingFang SC",sans-serif'){
      const el=document.createElement('canvas');el.width=1024;el.height=Math.round(el.width*h/w);
      const g=el.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,el.width,el.height);
      g.fillStyle=fg;g.font=font;g.textAlign='center';g.textBaseline='middle';
      g.fillText(text,512,el.height*.52,950);
      const map=new T.CanvasTexture(el);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
      type(id,new T.PlaneGeometry(),new T.MeshStandardMaterial({map,emissive:0xb5a78c,emissiveMap:map,emissiveIntensity:.52,roughness:.43}),148,0,false);
      piece(x,y,z,w,h,1,0xffffff,id);
    }
    function stoop(w,v,top,n){
      for(let j=0;j<n;j++){
        const h=top-j*.116,edge=v+j*.375;
        piece(0,h*.5,edge,w,h,.391,0xaaa8a1);
        piece(0,h-.02,edge+.042,w+.03,.044,.392,0xd5d2c6);
        solidBox(f,0,h*.5,edge,w,h,.375);
      }
    }
    function portals(xs,y,z,w){
      for(const u of xs){
        piece(u,y+2.77,z,w,.139,.3,steel);lamp(u,y+2.68,z,w-.34,.104);
        piece(u,y+.084,z,w,.157,.133,grey);
        for(const d of [-1,1]){
          piece(u+d*w*.49,y+1.38,z,.091,2.76,.16,steel);
          piece(u+d*.027,y+1.38,z,.045,2.76,.164,steel);
          piece(u+d*.19,y+1.21,z+.223,.035,.934,.054,0xb6ae94,'构件');
          for(const h of [.77,1.65])piece(u+d*.19,y+h,z+.14,.041,.043,.193,steel,'构件');
          for(let i=0;i<7;i++)piece(u+d*(.08+i*w*.065),y+1.41,z+.096,w*.043,.083,.021,0xc7d3ce,'构件');
        }
      }
    }
    function rack(u,v,w,n){
      const pitch=3.28;
      const q=new T.Quaternion().setFromEuler(new T.Euler(.21,a,0,'YXZ'));
      piece(u,roof+.058,v,w+.32,.083,n*pitch-.27,0x61686d);
      for(let i=0;i<n;i++){
        const z=v+(i-(n-1)*.5)*pitch;
        piece(u,roof+.37,z-.76,w-.4,.52,.092,grey);
        piece(u,roof+.17,z+.84,w-.4,.164,.081,grey);
        piece(u,roof+.462,z,w,.106,2.87,i%3===0?0x40587a:0x4b6181,'光伏组件',q);
        report.rows++;
      }
    }
    function exhaust(u,v,n,step=3.11){
      const length=(n-1)*step;
      piece(u,roof+.38,v,length+2,.71,1.72,grey);
      piece(u,roof+.81,v,length+2.21,.17,1.89,stone);
      for(let i=0;i<n;i++){
        const k=u-length/2+i*step;
        piece(k,roof+1.43,v,1.35,1.12,1.27,0xadb9bb);
        piece(k,roof+2.06,v,1.48,.16,1.4,white);
        piece(k,roof+2.24,v,1.12,.32,1.12,grey,'食堂排风');
        piece(k,roof+2.42,v,1.06,.07,1.06,steel,'食堂排风');
        piece(k,roof+2.49,v,.38,.112,.38,grey,'食堂排风');
        for(let j=-1;j<=1;j++)piece(k,roof+1.43+j*.192,v+.646,1.12,.062,.043,steel);
        report.vents++;
      }
    }
    function skylight(u,v,w,d){
      piece(u,roof+.54,v,w+.35,1,d+.21,stone);
      piece(u,roof+1.07,v,w,.136,d,0x7596a3);
      const n=Math.ceil(w/1.95),m=Math.ceil(d/2.63);
      for(let j=0;j<=n;j++)piece(u+w*(j/n-.5),roof+1.186,v,.097,.125,d,white);
      for(let j=0;j<=m;j++)piece(u,roof+1.175,v+d*(j/m-.5),w,.117,.11,white);
    }
    for(const bank of banks)rack(...bank);
    if(name==='桃园北食堂'){
      // A recessed gallery left of the screen, with the same dark steel rim
      // along the landing and the glass balustrade.
      piece(-17.23,4.79,-.88,13.89,.4,5.97,0xb8bdb9);
      piece(-17.23,4.622,2.087,13.89,.114,.16,steel);
      for(const y of [5.12,6.11])piece(-17.23,y,2.056,13.9,.072,.079,steel);
      for(let i=0;i<=10;i++)piece(-24.1+1.371*i,5.55,2.05,.055,1.132,.055,steel);
      for(const s of [-1,1])piece(1.48,4.84,4.042+s*.26,23.32,.19,.418,white);
      piece(-1.12,6.28,.061,2.82,2.65,.101,0x26333c,'楼梯间');
      for(const u of [-2.51,-1.13,.26])piece(u,6.24,.163,.088,2.69,.15,steel);
      piece(-1.12,7.636,.115,2.94,.139,.245,steel);
      solidBox(f,-1.12,6.28,.061,2.82,2.65,.101);
      sign('桃北餐厅','一 层 餐 厅     /     DINING HALL',-19.71,3.43,-3.714,6.94,.677,'#ecd8b0','#603025','500 54px "PingFang SC",sans-serif');
      northServices({piece,roof,exhaust,skylight,report});
      // The red end wall meets a two-storey slit of opening windows.
      piece(-25.41,5.17,-.739,1.16,9.77,.16,0x212a2c);
      for(let i=0;i<7;i++){
        const q=new T.Quaternion().setFromEuler(new T.Euler(i===4||i===5?-.21:0,a,0,'YXZ'));
        piece(-25.41,1.08+i*1.354,-.524,.98,1.241,.095,0x385562,'楼梯间',q);
      }
      for(let i=0;i<7;i++){
        piece(-31.5,5.25,-2.83-i*.89,.94,10.3,.48,i%2?0xc4874e:white);
      }
      piece(-31.53,4.91,-5.36,1.04,.69,6.69);
      piece(-28.37,2.73,-.739,3.38,1.67,.126,0x343132);
      for(const s of [-1,1])piece(-28.37+s*1.669,2.73,-.654,.031,1.67,.07,0xba956b);
      const board=document.createElement('canvas');board.width=768;board.height=384;
      const g=board.getContext('2d');
      g.fillStyle='#272525';g.fillRect(0,0,768,384);g.fillStyle='#ca9163';
      g.fillRect(56,187,656,3);g.fillRect(56,56,51,6);
      g.font='76px CampusBrush, serif';g.fillStyle='#edd4a6';
      g.fillText('桃 园 北 食 堂',52,153);
      g.font='500 23px Helvetica Neue, sans-serif';g.fillStyle='#ccb593';
      g.fillText('T A O Y U A N    N O R T H     /     D I N I N G',57,244);
      g.fillText('东 南 大 学     ·     九 龙 湖 校 区',57,316);
      const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      type('桃北题牌',new T.PlaneGeometry(),new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0x635947}),99,0,false);
      piece(-28.37,2.73,-.657,3.296,1.61,1,0xffffff,'桃北题牌');
      lamp(-28.37,3.565,-.569,3.42,.087);
      for(const side of [-1,1])lamp(side*5.7,4.38,-1.04,9.8,.131);
    }else if(name==='桃园食堂'){
      skylight(14,-30.18,16.52,2.53);
      skylight(-29.15,-53.43,12.11,4.35);
      exhaust(-6,-53.31,5);exhaust(15,-53.59,5);
      for(const s of [-1,1]){
        const k=s*17.88;
        piece(k,4.61,-1.56,1.11,9.19,5.52,stone);
        piece(k,4.62,1.26,1.22,9.2,.25,white);
        solidBox(f,k,4.61,-1.56,1.11,9.19,5.52);
        piece(s*11.71,7.24,-2.42,.72,4.93,1.17,0x9cabb0);
        piece(s*11.71,7.22,-1.83,.099,4.8,.123,white);
        lamp(s*8.7,9.14,-1.66,16.43,.137);
      }
      piece(0,9.55,-.86,37.33,.82,2.52,0xb5bec2);
      piece(0,9.12,.295,37.42,.132,.29,grey);
      for(let i=-5;i<=5;i++)piece(i*3.24,9.65,.408,.043,.61,.056,grey,'构件');
      piece(0,4.295,1.314,36.11,.864,.251,0x273239);
      piece(0,4.064,1.446,35.78,.109,.081,0x151f29);
      for(let i=-42;i<=42;i++)piece(i*.413,4.056,1.49,.215,.029,.018,i%7===0?0xe6c494:0x99a8a5,'构件');
      sign('桃园校名','Southeast University',4.07,5.272,1.463,7.29,.933,'#ffedcc','#283842','500 92px Helvetica Neue,sans-serif');
      for(const u of [-7.15,-4.91,-2.6,.58,3.12,5.32,7.48])piece(u,4.98,1.362,.048,.675,.092,steel);
      piece(12.64,2.035,.813,5.97,3.95,1.37,0x172524);
      solidBox(f,12.64,2.035,.813,5.97,3.95,1.37);
      sign('桃园茶点','茶  饮  ·  小  集',12.64,2.03,1.513,5.76,3.72,'#bfe2ad','#136849','500 144px CampusBrush,serif');
      sign('桃园灯箱','桃园  /  TAOYUAN',12.64,3.32,1.527,4.91,.448,'#c6eacc','#136849','600 64px Helvetica Neue,sans-serif');
      portals([-6.57,-3.68,-.79,2.1,4.99,7.88],.27,-2.839,2.89);
      stoop(19.22,-2.36,.267,2);
    }else if(name==='梅园食堂'){
      skylight(9,-23,9.1,6.41);skylight(-24,-39,11,3.22);
      exhaust(9,-31,5);exhaust(-11,-11.56,4);
      for(const s of [-1,1]){
        piece(s*10.14,4.17,-1.08,1.34,7.99,2.46,white);
        solidBox(f,s*10.14,4.17,-1.08,1.34,7.99,2.46);
        piece(s*10.14,4.22,.197,.87,7.94,.24,0xc0b9aa);
        piece(s*9.72,4.18,-1.16,.43,8.04,2.69,0xf8f5ec);
      }
      // Leave the gridded lantern roof open to the sun.
      for(let j=-5;j<=5;j++)piece(j*2,8.24,-1.53,.26,.48,5.46,white);
      for(let j=0;j<5;j++)piece(0,8.409,1.01-j*1.19,22.15,.09,.071,steel);
      for(const x of [-10.47,10.47])piece(x,8.29,-1.28,1.21,.344,5.55,white);
      piece(0,8.25,.977,22.78,.595,.313,white);
      piece(0,8.075,1.23,23.13,.145,.29,grey);
      for(let j=-77;j<=77;j++)piece(j*.133,4.323,.142,.041,1.24,.234,0xd1d5d2);
      for(const y of [3.683,4.963])piece(0,y,.164,20.92,.091,.24,white);
      lamp(0,7.79,1,19.64,.082);
      piece(0,3.64,.12,20.7,.114,.45,0xb2b8b5);
      for(const x of [-3.53,3.53]){
        piece(x,4.087,.317,.359,8.05,.468,0xf8f7ef);
        solidBox(f,x,4.087,.317,.359,8.05,.468);
      }
      portals([-7.27,-4.97,-2.38,0,2.38,4.97,7.27],.205,-1.985,2.27);
      for(const x of [-8.28,-3.29,3.29,8.28]){
        piece(x,.46,.86,1.71,.837,.69,0x3b4341);
        for(let i=-2;i<=2;i++)ctx.bloom(pt(x+i*.317,.837,.86),.81,.64,null);
        solidBox(f,x,.46,.86,1.71,.837,.69);
      }
    }else{
      skylight(-25.04,-29.78,2.92,22.8);skylight(11,-8.93,11.46,2.69);
      exhaust(-12,-55.52,6);exhaust(9,-55.52,5);
      for(const k of [-19,-6.47,6.47,19]){
        piece(k,4.82,-3.72,1.07,9.48,1.79);
        piece(k,4.81,-2.77,.88,9.52,.16,stone);
        solidBox(f,k,4.82,-3.72,1.07,9.48,1.79);
        lamp(k,4.065,-1.53,1.01,2.41);
      }
      piece(0,4.1,.045,17.55,.18,.49,white);
      for(const u of [-12.7,12.7]){
        piece(u,2.24,-1.95,.49,4.48,4.05,white);
        solidBox(f,u,2.24,-1.95,.49,4.48,4.05);
      }
      for(const u of [-15.86,-9.53,9.53,15.86])piece(u,7.321,-.733,.273,4.46,.426,white);
      for(const y of [5.345,5.835,6.335])piece(0,y,-.366,37.4,.089,.146,white);
      for(let i=-9;i<=9;i++)piece(i*2.06,9.87,-2.75,.072,.096,4.56,steel);
      piece(0,.252,-1.97,37.34,.544,4.47,0xbdbbb4);
      solidBox(f,0,.252,-1.97,37.34,.544,4.47);
      stoop(37.3,.418,.432,4);
      portals([-4.76,-2.38,0,2.38,4.76],.526,-4.179,2.38);
      for(const s of [-1,1]){
        const u=s*10.12;
        piece(u,3.37,-3.997,6.63,.83,.714,0x415458);
        sign(s<0?'橘园咖啡':'橘园面点',s<0?'橘园   /   COFFEE':'面  点  ·  小  厨',u,3.37,-3.629,6.38,.72,'#fcf3d7',s<0?'#30483f':'#72412c','600 77px "PingFang SC",sans-serif');
      }
      piece(0,3.986,.163,17.48,.087,.099,steel);
      // Quadratic east arcade following the three measured wall breaks.
      function arc(t){return pt(33.12+14*t*t,0,-47.14+41.67*t)}
      for(let i=0;i<24;i++){
        const l=arc(i/24),r=arc((i+1)/24),mid=l.clone().lerp(r,.5);
        const len=l.distanceTo(r),q=Math.atan2(l.z-r.z,r.x-l.x);
        const bay=frame(mid.x,mid.z,q);
        const trim=(v,y,d,h,tint,key='食堂屋面')=>put(key,bay.point(0,y,v),q,len+.094,h,d,tint);
        trim(-1.43,9.38,4.34,1.47,white);
        trim(-3.6,10.19,.23,.184,stone);
        trim(-3.32,8.61,.227,.085,steel);
        trim(-1.08,4.37,3.49,.42,white);
        trim(-2.77,4.64,.22,.116,grey);
        trim(-2.57,5.55,.064,.087,steel);
        trim(-2.56,5.17,.05,.048,grey);
        if(i%3===1){
          put('食堂屋面',bay.point(0,4.38,-2.21),q,.55,8.66,.67,white);
          solidBox(bay,0,4.38,-2.21,.55,8.66,.67);
          const spot=bay.point(0,4.11,-1.33);
          put('灯',spot,q,.47,.076,.38,0xffdc9f);planting.shine(spot.x,spot.z,4.6);
        }
        for(const u of [-.32,.32])put('构件',bay.point(u*len,5.09,-2.57),q,.04,.89,.054,grey);
      }
    }
  }
}

// Reserve the central route between the camera, pedestrian crossing and door.
// The treelines at either side of the entrances remain in place.
export function forecourtTree(x,z){
  if(arrivals.some(({mid})=>Math.abs(x-mid.x)<6.2&&z>mid.z-4&&z<mid.z+13))return true;
  if(z>553&&z<578&&Math.abs(x+559)<13.8)return true;
  if(z>425&&z<454&&Math.abs(x-664)<9.75)return true;
  if(z>-227&&z<-205&&Math.abs(x-578)<17)return true;
  if(z>-139&&z<-123&&Math.abs(x-607)<15)return true;
  if(x>729&&x<875&&z< -85&&z> -487||x>593&&x<879&&z>411&&z<703||x< -428&&x> -620&&z>579&&z<823){
    // Keep full-size survey trees out of narrow courtyards. The planter trees
    // are generated separately, below the first balconies.
    if(entrances.some(([u,v])=>Math.abs(x-u)<8.2&&Math.abs(z-v)<11))return true;
  }
  return x> -524&&x< -488&&z>494&&z<544;
}
const entrances=[];
let arrivals=[];
export function gardenDoors(blocks){
  arrivals=gateSites(blocks);
  entrances.length=0;
  for(const p of blocks)if(!p.passage)entrances.push([p.x+Math.sin(p.a)*14,p.z+Math.cos(p.a)*14]);
}

export function orangeCourt(ctx,grass){
  const {put,planting,frame,level,tree,bloom}=ctx;
  const f=frame(-504.7,515.84,.45);
  const plot=(u,v)=>f.point(u,0,v);
  const onGrade=(u,v)=>{const q=plot(u,v);q.y=Math.max(.06,Math.min(.21,level(q)+.019));return q};
  // Keep the existing oval path. Add a Y-shaped crossing and a stone edging
  // along the inner grass. Same mask as the GPU meadow so grass cannot
  // protrude through the three paths or the paved south entrance.
  function cut(p,w,d,yaw){
    const c=Math.cos(yaw),s=Math.sin(yaw),r=Math.ceil(Math.hypot(w,d)+1);
    const x=Math.round((p.x+900)*2),z=Math.round((p.z+800)*2);
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
      if(Math.abs(i*c-j*s)<w+.33&&Math.abs(i*s+j*c)<d+.33)grass[x+i+4096*(z+j)]=0;
    }
  }
  for(const [u,v] of [[.14,19.83],[-11.98,-4.64],[11.77,-5.77]]){
    const p=onGrade(u*.5,v*.5),a=f.yaw+Math.atan2(u,v),d=Math.hypot(u,v);
    cut(p,2.24,d,a);
    put('铺装',p,a,2.24,.077,d+.81,0xc9b9a2);
    for(const s of [-1,1]){
      const b=frame(p.x,p.z,a);
      put('构件',b.point(s*1.07,p.y+.046,0),a,.083,.054,d,0x9d9a8e);
    }
  }
  for(let j=0;j<84;j++){
    const a=j*Math.PI/42,u=Math.sin(a),v=Math.cos(a),k=onGrade(11.69*u,19.47*v);
    put('构件',k,f.yaw+Math.atan2(v*11.69,-u*19.47),.183,.135,.03+Math.hypot(u*19.47,v*11.69)*Math.PI/42,0xcfc8b7);
    if(Math.abs(u)<.18||Math.abs(v+.23)<.123)continue;
    const plant=onGrade(10.98*u,18.69*v);
    bloom(plant,1.23,.41+.16*Math.cos(7*a),j%5===0?0xffdaab:null);
  }
  for(const [u,v,height] of [[.54,-12.44,7.33],[5.66,7.84,4.7],[-4.93,5.71,5.2]]){
    const p=onGrade(u,v);tree(p,height,0x658141);
    for(let i=0;i<15;i++){
      const q=onGrade(u+Math.cos(i*2.4)*1.83,v+Math.sin(i*2.4)*1.61);
      bloom(q,1.36,.61,i%4===0?0xffd0c1:null);
    }
  }
  const door=frame(-559,555,.063);
  const p=door.point(0,.041,7.73);
  cut(p,12.07,11.73,door.yaw);
  put('铺装',p,door.yaw,12.07,.096,11.73,0xd4cdc1);
  for(const s of [-1,1])put('构件',door.point(s*5.69,.093,7.73),door.yaw,.17,.014,11.73,0x817b75);
  planting.shine(-558,558,6.25);
}

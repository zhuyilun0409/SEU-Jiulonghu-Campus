import {diningView} from './taobei-plan.js';
import * as T from 'three';
import {bikeSheds,schoolAxis,shedApron} from './footway-plan.js';
import {directory,notices,printedPanel} from './campus-signs.js';
import {addVehicle,placementKey} from './vehicle-lots.js';

const dark=0x193735,forest=0x1d5449,bronze=0xb79053,ash=0x495656,
  oak=[0x956044,0xac7957,0x96654a,0xa56f48,0xb68157],limestone=0xcec7ae;
const signposts=[
  [348.69,100.08,.07,'南工路',['教学楼一','图书馆','桃园北食堂']],
  [395.36,96.7,-1.14,'南工路',['教学楼一','教学楼八','体育馆']],
  [532.18,91.9,.77,'南工路',['教学楼一','图书馆','体育馆']],
  [654.73,-345.35,.38,'桃园',['桃园七八舍','桃园北食堂','桃园一舍']],
  [...diningView(29.3,15.74),'桃园',['桃园北食堂','桃园七八舍','教学楼一']],
  [679.38,-322.91,-2.18,'桃园',['桃园七八舍','健雄书院','桃园北食堂']],
  [733.08,-130.83,-1.38,'桃园',['桃园一舍','桃园北食堂','体育馆']],
  [-187.25,-78.47,1.93,'三江西路',['九曲桥','图书馆北门','至善亭']],
  [-169.22,117.48,.72,'九龙湖畔',['九曲桥','图书馆','纪忠楼']],
  [237.17,97.27,.68,'三江东路',['图书馆','教学楼一','至善亭']],
];
function kit(ctx,x,z,yaw,y=null){
  const f=ctx.frame(x,z,yaw),ground=ctx.level(f.point(0,0,0));
  y??=(ground<-.15||ground>1.72)?.025:ground;
  const part=(tag,col,u,b,v,w,h,d,a=yaw)=>ctx.put(tag,f.point(u,y+b,v),a,w,h,d,col);
  const box=(...args)=>part('构件',...args);
  const body=(u,b,v,w,h,d)=>ctx.solidBox(f,u,y+b,v,w,h,d);
  return {f,y,ground,part,box,body};
}
function routeSigns(ctx,out){
  for(const [i,[x,z,a,street,names]] of signposts.entries()){
    const {f,ground,y,part,box,body}=kit(ctx,x,z,a);
    if(ground>1.72||ground<-.15)continue;
    out.signs.push([i,x,y,z,a]);
    box(0x9f9d8b,0,.093,0,1.43,.24,.555);
    box(dark,0,.214,0,1.32,.073,.426);
    for(const k of [-1,1]){
      box(dark,k*.554,1.34,0,.097,2.34,.157);
      box(bronze,k*.554,1.372,.084,.018,2.25,.012);
      box(bronze,k*.554,1.372,-.084,.018,2.25,.012);
    }
    box(forest,0,1.539,0,1.109,1.805,.137);
    box(bronze,0,2.455,0,1.24,.018,.239);
    box(dark,0,2.495,0,1.282,.058,.31);
    box(bronze,0,.633,0,1.12,.028,.184);
    body(0,1.26,0,1.19,2.49,.31);
    for(const side of [0,1]){
      const tag='导视 '+i+'·'+side,dir=1-side*2;
      printedPanel(ctx,tag,512,768,g=>directory(g,f,names,side,street),72);
      part(tag,0xffffff,0,1.524,.074*dir,1.005,1.516,1,a+Math.PI*side);
      part('灯',0xffe6b0,0,2.415,.112*dir,.975,.016,.022);
    }
    ctx.planting.shade(x,z,.96);
  }
}
function bulletin(ctx,x,z,a){
  const {ground,part,box,body}=kit(ctx,x,z,a);
  if(ground>1.72||ground<-.15)return;
  for(const k of [-1,1]){
    box(0xa4a192,k*1.29,.108,0,.355,.24,.438);
    box(dark,k*1.29,1.108,0,.118,2.24,.167);
    box(bronze,k*1.29,1.111,.087,.026,1.748,.014);
  }
  box(dark,0,1.376,0,2.56,1.48,.116);
  box(bronze,0,1.366,.062,2.475,1.418,.024);
  box(dark,0,2.178,0,2.989,.097,.696);
  box(bronze,0,2.233,0,2.954,.012,.667);
  for(let j=-1;j<=1;j++)box(ash,j*.79,1.374,-.085,.032,1.41,.044);
  part('灯',0xfff3d8,0,2.127,.183,2.292,.016,.146);
  part('海报 · 湖畔',0xffffff,0,1.365,.081,2.43,1.3886,1);
  body(0,1.095,0,2.71,2.19,.26);ctx.planting.shade(x,z,1.438);
}
function seat(ctx,x,z,a){
  const {f,y,ground,part,box,body}=kit(ctx,x,z,a);
  if(ground>1.72||ground<-.15)return;
  for(const k of [-1,1]){
    const u=k*.855;
    box(ash,u,.204,0,.094,.44,.51);box(dark,u,.017,0,.193,.085,.57);
    box(ash,u,.617,-.265,.069,.537,.062);
    box(dark,k*1.066,.547,0,.047,.261,.474);box(oak[1],k*1.066,.693,0,.062,.047,.51);
    ctx.seats.push({point:f.point(.55*k,y,.079),yaw:a,facing:a+Math.PI});
    const p=f.point(u,0,0);ctx.planting.shade(p.x,p.z,.91);
  }
  for(let i=0;i<5;i++)box(oak[i],0,.445,-.21+.105*i,2.27,.063,.094);
  for(let j=0;j<3;j++)box(oak[4-j],0,.612+j*.102,-.222,2.27,.088,.05);
  body(0,.213,0,2.25,.467,.564);
  part('灯',0xffcf85,0,.344,.151,1.6,.016,.058);
}
function bins(ctx,x,z,a){
  const {box,body,ground,part}=kit(ctx,x,z,a);
  if(ground>1.72||ground<-.15)return;
  box(dark,0,.057,0,1.218,.154,.59);
  box(ash,0,.599,0,1.161,1.086,.54);
  for(let k of [-1,1]){
    box(k<0?0x266692:0x364e46,k*.279,.465,.271,.529,.728,.051);
    box(0x101e21,k*.279,.955,.273,.439,.145,.028);
    box(0x919f94,k*.279,1.037,.307,.476,.022,.078);
    part(k<0?'回收标志':'投放标志',0xffffff,k*.279,.523,.301,.41,.41,1);
  }
  box(0x73847e,0,1.145,0,1.217,.067,.633);
  body(0,.587,0,1.221,1.18,.592);ctx.planting.shade(x,z,1.22);
}
function printBins(ctx){
  for(const k of [0,1])printedPanel(ctx,k?'投放标志':'回收标志',256,256,g=>{
    g.fillStyle=k?'#364e46':'#266692';g.fillRect(0,0,256,256);
    g.fillStyle='#f7f8ee';g.textAlign='center';g.textBaseline='middle';g.font='bold 35px "PingFang SC",sans-serif';
    g.fillText(k?'其他垃圾':'可回收物',128,177);
    g.font='600 14px sans-serif';g.fillText(k?'OTHER WASTE':'RECYCLABLES',128,216);
    g.translate(128,84);g.strokeStyle='#f7f8ee';g.lineWidth=9;g.lineCap='round';g.lineJoin='round';
    if(k){g.strokeRect(-31,-26,62,76);g.fillRect(-45,-44,90,9);g.fillRect(-15,-56,30,8)}
    else for(let j=0;j<3;j++){
      g.rotate(2.094);g.beginPath();g.moveTo(-43,27);g.lineTo(29,27);g.lineTo(12,9);g.moveTo(29,27);g.lineTo(12,45);g.stroke();
    }
  },39);
}
function sheds(ctx,paving,out){
  ctx.type('车棚 · 护管',new T.CylinderGeometry(.5,.5,1,9,1,false),
    new T.MeshStandardMaterial({roughness:.49,metalness:.49}),81);
  ctx.type('车棚 · 阳光板',new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.281,metalness:.25}),129);
  printedPanel(ctx,'单车棚号牌',768,192,g=>{
    g.fillStyle='#16463f';g.fillRect(0,0,768,192);
    g.fillStyle='#f9eed5';g.fillRect(38,22,145,145);g.fillStyle='#16463f';g.font='bold 116px Helvetica';g.fillText('P',71,136);
    g.fillStyle='#fff9d8';g.font='600 63px "PingFang SC",sans-serif';g.fillText('非机动车停放区',220,102);
    g.font='500 24px Helvetica';g.fillText('B I C Y C L E   P A R K I N G',224,148);
  },67);
  for(const [x,z,yaw,n,name] of bikeSheds){
    const {f,ground,y,part,box,body}=kit(ctx,x,z,yaw);
    if(ground>1.55||ground<-.15)continue;
    const w=n*2.25+.348;
    out.parking.push([name,x,z,yaw,y]);
    part('铺装',0xc0c1b7,0,-.015,0,w+.482,.192,3.61);
    body(0,-.013,0,w+.48,.188,3.61);
    if(name==='教一东侧'){
      const [u,v,length,span]=shedApron;
      part('铺装',0xd9d6c5,u,.018-y,v,length,.178,span);
      body(u,.018-y,v,length,.178,span);
      for(const d of [-1,1]){
        const edge=v+d*(span/2-.079);
        for(let i=0;i<14;i++){
          const x=u+length*((i+.5)/14-.5);
          if(d<0&&Math.abs(x)<4.93)continue;
          box(0xb9b2a0,x,.045-y,edge,length/14-.011,.154,.146);
        }
      }
    }
    const q=new T.Quaternion(),v1=new T.Vector3(0,1,0);
    function rod(x0,y0,z0,x1,y1,z1,r=.044,color=ash){
      const start=f.point(x0,y0,z0),d=f.point(x1,y1,z1).sub(start);
      const len=d.length();q.setFromUnitVectors(v1,d.normalize());
      part('车棚 · 护管',color,(x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5,r,len,r,q);
    }
    const arc=v=>2.683-.113*(v-.142)**2;
    const align=theta=>new T.Quaternion().setFromEuler(new T.Euler(theta,yaw,0,'YXZ'));
    for(let j=0;j<8;j++){
      const a=-1.607+j*.398,b=a+.398,ang=Math.atan2(arc(a)-arc(b),b-a);
      part('车棚 · 阳光板',j%2===1?0x71928e:0x799995,0,(arc(a)+arc(b))*.5,(a+b)*.5,
        w,.031,Math.hypot(b-a,arc(a)-arc(b))+.003,align(ang));
    }
    for(let j=0;j<=n;j++){
      const u=(j-n*.5)*2.25;
      box(dark,u,1.217,-1.18,.102,2.34,.132);
      box(limestone,u,.217,-1.18,.322,.28,.322);
      body(u,1.21,-1.18,.15,2.3,.15);
      rod(u,1.52,-1.18,u,2.54,.43,.084,dark);
      for(let k=0;k<4;k++){
        const a=-1.634+k*.8165,b=a+.8165;
        rod(u,arc(a)-.057,a,u,arc(b)-.057,b,.085,dark);
      }
      const point=f.point(u,0,-.148);ctx.planting.shade(point.x,point.z,2.13);
    }
    const firstFrame=name==='桃园北食堂'?ctx.frame(550.08,-205.65,.249):f;
    for(let j=0;j<n*3;j++){
      let u=(j-(n*3-1)*.5)*.75;
      rod(u-.175,.086,-.816,u-.175,.526,-.816);
      rod(u+.175,.086,-.816,u+.175,.526,-.816);
      rod(u-.175,.526,-.816,u+.175,.526,-.816);
      if((j+n)%5===1)continue;
      const side=(j%3)*.066-.074;
      const cycle=addVehicle(ctx.scene,'bike',f.point(u,y+.086,-.051+side),yaw+side*1.88,
        [0x3a91a6,0x068dbc,0xe7a428,0x43707c,0xa35542][j%5],0,1,1,'rack-'+name+'-'+j);
      cycle.previousId=placementKey('bike',firstFrame.point(u,0,-.051+side));
      out.parked++;
    }
    box(dark,0,arc(1.59)-.038,1.59,w+.111,.119,.112);
    box(ash,0,arc(-1.59)-.029,-1.59,w+.104,.104,.1);
    box(bronze,0,arc(1.59)+.011,1.65,w+.124,.017,.036);
    part('灯',0xfff8ca,0,2.389,.581,w*.725,.038,.064);
    part('单车棚号牌',0xffffff,0,2.394,1.696,1.65,.414,1);
    box(forest,0,2.394,1.671,1.695,.449,.04);
    for(const k of [-1,1])box(0xdad5b8,0,.087,k*1.34,w-.35,.01,.064);
    for(let j=0;j<n*3+1;j++)box(0xdad5b8,(j-n*1.5)*.75,.085,0,.038,.008,2.7);
    paving.stamp(f,6,-w*.5+.718,y+.097,1.561,.341,.341);ctx.stats.paving.bays+=n*3;
  }
}
function walkToClass(ctx,paving){
  const {f,part,body,box}=kit(ctx,...schoolAxis,0);
  // Existing ground levels are .095 at the porch and .12 on the footpath.
  const begin=.26,end=27.83,length=end-begin;
  part('铺装',0xe6ddcd,0,.03,(begin+end)*.5,4.02,.166,length);
  body(0,.03,(begin+end)*.5,4.02,.166,length);
  for(const d of [-1,1]){
    box(0x958573,d*1.83,.113,(begin+end)*.5,.121,.021,length);
    for(let i=0;i<20;i++){
      const depth=(length-.298)/20;
      box(0xc6beac,d*2.053,.056,begin+(i+.5)*depth,.155,.176,depth-.011);
    }
    for(let i=0;i<4;i++){
      const v=4.58+i*6.9,x=d*2.283;
      box(ash,x,.212,v,.152,.526,.152);
      box(dark,x,.49,v,.202,.037,.202);
      box(bronze,x,.422,v,.171,.021,.171);
      part('灯',0xffdea7,x,.445,v,.167,.046,.167);
      const p=f.point(x,0,v);
      ctx.planting.shine(p.x,p.z,2.49);
    }
  }
  const tiles=91,s=length/tiles;
  for(let i=0;i<tiles;i++){
    const v=begin+(i+.5)*s;
    const warning=i<2||i>=tiles-3;
    paving.stamp(f,warning?1:0,.004,.129,v,s,.312,Math.PI/2);
    if(warning)for(const k of [-1,1])paving.stamp(f,1,k*.312,.129,v,s,.312,Math.PI/2);
  }
  for(let k=0;k<2;k++)paving.stamp(f,1,0,.13,end+.155+k*.31,.31);
  for(const p of [1.19,6.37,12.87,19.2,25.78]){
    for(let d of [-1,1])box(0x968571,.97*d,.114,p,1.575,.012,.063);
  }
}
export function commons(ctx,paving){
  const out=ctx.scene.userData.commons={signs:[],parking:[],parked:0};
  printedPanel(ctx,'海报 · 湖畔',1344,768,notices,79);
  routeSigns(ctx,out);printBins(ctx);
  walkToClass(ctx,paving);
  const a=schoolAxis[2];
  bulletin(ctx,341.48,92.86,a+1.19);
  bulletin(ctx,...diningView(-23.96,16.45));
  bulletin(ctx,681.25,-347.76,.231);
  bulletin(ctx,397.12,81.41,1.63);
  for(const args of [[348.55,85.82,-1.617],[348.7,94.86,-1.617],
                     [351.83,100.91,.069],[662.91,-346.39,.231],[-187.64,-82.63,1.636]])seat(ctx,...args);
  for(const args of [[341.08,96.71,1.232],diningView(-30.26,15.91),[660.36,-345.8,.231],
                     [-187.23,-80.73,1.61],[397.32,84.92,1.636]])bins(ctx,...args);
  sheds(ctx,paving,out);
}

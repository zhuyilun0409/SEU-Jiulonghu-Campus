import * as T from 'three';
import {pi} from './academy-kit.js';
import {studio,wall,metal,ink,oak,trim,mint,half,print,text,plant,books,furnitureSeat} from './term-art.js';

function corridor(k){
  const {box,sign,group,pool}=k;
  box(0xcac4b9,0,-.08,0,20,.16,3.7,'floor',true);
  box(0xe5e7e3,0,3.32,0,20,.21,3.7,'paint',true,0,false);
  box(wall,0,1.62,-1.78,20,3.24,.128,'paint',true);
  box(0xd2dcd6,0,.55,-1.67,20,1.1,.102);box(metal,0,.088,-1.61,20,.176,.041);
  k.solid(0,1.6,1.736,20,3.24,.124);
  for(const d of [-1,1])box(wall,d*9.94,1.6,0,.12,3.21,3.6,'paint',true);
  for(let i=-5;i<=5;i++){
    const x=1.81*i;
    box(wall,x,1.58,1.77,1.8,3.14,.034,'glass');box(metal,x-.898,1.56,1.75,.061,3.12,.069);
    for(const y of [.06,.88,1.17,2.58,3.1])box(metal,x,y,1.747,1.821,.066,.076);
    for(const y of [.72,.46,.2])box(0xa4acaf,x,y,1.65,1.818,.037,.045,'metal');
  }
  for(let i=-2;i<=2;i++){
    const x=i*3.81,number=310+i;
    box(0x374f51,x,1.147,-1.579,1.286,2.326,.12);
    box(i===0?0x588982:0x778b90,x,1.132,-1.505,1.14,2.214,.065);
    box(0xbfcacb,x,1.986,-1.46,.764,.238,.029);
    for(let j=0;j<6;j++)box(0x42545a,x,.174+j*.048,-1.454,.668,.017,.023);
    box(ink,x+.408,1.06,-1.446,.103,.346,.059);box(trim,x+.33,1.027,-1.381,.216,.039,.055,'metal');
    box(0x1d4a4b,x+.94,1.73,-1.599,.532,.274,.081);
    sign('C'+number,'',x+.94,1.734,-1.55,.425,.216,0,'type','#fffff2');
    box(trim,x,3.149,0,1.51,.072,.29);box(wall,x,3.097,0,1.41,.035,.202,'light');pool(x,0,2.832,1.82,true);
  }
  print(group,0,1.493,-1.454,.772,.42,0,(c,h)=>{
    c.fillStyle='#ffefd1';c.fillRect(0,0,1000,h);text(c,'C 310',100,253,228,'#144e50','Georgia');text(c,'欢迎入住，JH01！',91,433,113,'#913e32','"Kaiti SC",serif');
  },512);
  sign('桃园八舍  /  C 区','三 层     ·     308   –   312',9.857,1.996,0,2.276,.828,-half,'type','#285650');
  box(mint,-9.79,2.39,0,.138,.517,2.417);sign('楼梯   /   出口','',-9.71,2.38,0,1.98,.396,half,'type','#ffffff');
  for(let i=0;i<5;i++)box(0xb1aea8,-9.77+.152*i,.08*(5-i),0,.16,.16*(5-i),2.7);
  plant(k,9.06,-.59,1.49);plant(k,8.9,.44,.92);return k.finishRoom();
}

function bunk(k,d,z,i,resident){
  const {box,part,pipe,solid,pool}=k,x=d*1.836;
  const fabric=[0x477f93,0x709576,0x976454,0x586a83][i];
  // Inward-facing steel frame, fold-over blanket and bolted ladder.
  solid(x,.959,z,1.137,1.918,2.441);
  for(const s of [-1,1])for(const a of [-1,1])box(0x9da7a5,x+s*.534,1.068,z+a*1.193,.065,2.136,.065,'metal');
  box(oak,x,1.766,z,1.115,.106,2.423,'wood');
  part('soft','paint',0xf2eee3,x,1.864,z,1.072,.136,2.368);
  part('soft','paint',fabric,x,1.966,z-.29,1.055,.162,1.747);
  for(let j=0;j<5;j++)box(0xecdbbd,x,2.049,z-.948+j*.128,1.035,.009,.015);
  part('soft','paint',0xe6e2d5,x,2.065,z+.438,1.025,.091,.303);
  part('soft','paint',0xfef6dc,x,1.99,z+.904,.844,.166,.422);
  for(const y of [1.804,1.973,2.161])pipe(0xb9c5c9,[d*1.274,y,z-.547],[d*1.274,y,z+1.16],.021);
  for(let j=0;j<5;j++)box(0xb1bbbc,d*1.27,1.969,z-.542+j*.426,.03,.384,.035,'metal');
  for(const s of [-1,1])pipe(metal,[d*1.139,.052,z-.894+s*.18],[d*1.26,1.842,z-.894+s*.18],.025);
  for(let j=0;j<6;j++)box(metal,d*(1.14+j*.021),.223+j*.282,z-.894,.083,.039,.362,'metal');
  box(0xb6865f,d*2.318,.884,z,.076,1.678,2.278,'wood');
  box(0xd0a374,d*1.91,.746,z+.15,.949,.069,1.811,'wood');
  for(const y of [.964,1.326,1.68])box(0xd5ad81,d*2.107,y,z+.183,.405,.042,1.784,'wood');
  for(const s of [-1,1])box(oak,d*1.91,.373,z+.156+s*.871,.91,.741,.052,'wood');
  box(oak,d*1.866,.855,z-.965,.977,1.67,.415,'wood');
  box(0xd0a881,d*1.363,.875,z-.969,.032,1.581,.399,'wood');
  box(metal,d*1.321,.834,z-.846,.039,.23,.031,'metal');
  books(k,d*2.09,1.353,z-.561,7+i,true);books(k,d*2.088,.986,z+.33,7,true);
  for(const [j,c] of [fabric,0xfff5dd,0x854e45].entries())box(c,d*2.063,.999+j*.045,z-.347,.271,.039,.347,'paint',false,.073*j);
  box(0xfaf3d9,d*1.989,1.285,z+.09,.119,.035,1.43,'light');
  if(i===2){
    // A little felt mat faces the aisle below the upper bunk.
    box(0x196353,1.691,.787,z+.137,.48,.012,1.095);
    for(const s of [-1,1])box(0xd7ae5f,1.691,.795,z+.137+s*.52,.47,.004,.01);
    for(let n=0;n<9;n++){
      const a=1.592,b=z-.28+n*.054;
      box(0xfff8dd,a,.83,b,.032,.069,.05);
      box(0x379279,a+.017,.83,b,.012,.069,.05);
      box(n%3?0x9a3625:0x334577,a-.017,.83,b,.003,.031,.013);
    }
    for(let n=0;n<3;n++){
      const b=z+.324+n*.091;
      box(0xebe5d0,1.673,.8+n*.008,b,.161,.009,.109,'paint',false,.32*n-.28);
      box(n===1?0x263b57:0xc93435,1.673,.806+n*.008,b,.042,.003,.032,'paint',false,.35*n);
    }
    box(0xffefdb,1.781,.826,z+.001,.14,.067,.102);
    box(0xb54332,1.781,.86,z+.001,.126,.004,.092);
  }else if(i!==1){
    box(0x354052,d*1.933,.884,z+.146,.066,.307,.528);box(0x5d8089,d*1.89,.912,z+.146,.022,.227,.479);
    box(ink,d*1.736,.803,z+.128,.24,.03,.532);
  }else{
    // Unlike the other room signs the bed card can change while in the room.
    const card=print(k.group,-1.335,1.547,z-.885,.301,.137,half,()=>{},512);
    let printed;
    const update=name=>{
      if(printed===name)return;
      printed=name;card.draw((c,h)=>{
        c.fillStyle='#fff0d2';c.fillRect(0,0,1000,h);c.fillStyle='#286155';c.fillRect(0,0,1000,34);
        c.textAlign='center';text(c,name,500,246,174,'#243e39','system-ui',914);
        text(c,'JH01',500,389,94,'#46746d');
      });
    };
    update(resident);
    k.anim.push((_,state)=>update(state.names?.[state.term.resident]??resident));
    plant(k,-1.824,z+.81,.376,.79);
  }
  pool(x,z,1.16,1.823);pool(d*1.291,z+.17,1.049,.855,true);
  furnitureSeat(k,d*.971,z+.161,-d*half,i===1?'study':null,0x53746e,i!==1);
}

export function peachC(world,seats,id,resident='松风'){
  const k=studio(world,seats,id);if(id==='corridor')return corridor(k);
  const {box,part,sign,group,pipe,pool}=k;
  box(0xcdbfa5,0,-.117,-.726,5.05,.234,9.51,'floor',true);
  box(0xe9e5d9,0,3.435,-.74,5.05,.18,9.55,'paint',true,0,false);
  for(const d of [-1,1]){
    box(wall,d*2.479,1.68,-.74,.149,3.36,9.55,'paint',true);
    box(0xafb4a6,d*2.376,.071,0,.042,.142,7.88);
    bunk(k,d,-1.32,d<0?0:2);bunk(k,d,1.2,d<0?1:3,resident);
    box(trim,d*.79,3.266,0,.216,.097,2.03);box(wall,d*.79,3.198,0,.146,.038,1.97,'light');
    pool(.25*d,d*1.7,1.932,2.04,true);
    box(0xbd956e,d*1.865,.827,3.451,.996,1.655,.846,'wood',true);
    for(const s of [-1,1]){
      box(0xcea780,d*1.863+s*.245,.829,3.014,.474,1.61,.059,'wood');
      box(metal,d*1.862+s*.07,.872,2.965,.025,.218,.035,'metal');
    }
  }
  box(wall,0,1.688,3.986,5,3.376,.16,'paint',true);box(0x4f7671,0,1.135,3.871,1.292,2.27,.109);
  box(trim,-.446,1.067,3.778,.222,.049,.062,'metal');sign('C 310','',0,1.735,3.801,.662,.283,pi,'type','#ffe6af');
  // Balcony and private washroom. Keep the central sliding panel open.
  box(wall,0,3.002,-2.933,4.99,.673,.124);box(0x537175,0,2.612,-2.946,4.92,.088,.158);
  for(const d of [-1,1]){
    box(0xcbd6d6,1.548*d,1.296,-2.944,1.844,2.59,.071,d<0?'glass':'paint',true);
    for(const x of [.66,1.524,2.346])box(metal,d*x,1.298,-2.886,.063,2.591,.088);
    for(const y of [.074,.884,2.283])box(metal,d*1.526,y,-2.891,1.799,.051,.108);
    for(let j=0;j<9;j++)box(j%2?0x417e88:0x60949c,d*(2.38-.057*j),1.334,-2.769,.101,2.538,.148,'paint',false,.07*j);
  }
  box(trim,.724,1.56,-4.212,.132,3.11,2.51,'paint',true);box(trim,1.574,1.56,-5.435,1.817,3.12,.106,'paint',true);
  box(wall,.626,1.172,-4.177,.091,2.304,1.08);box(metal,.563,1.075,-4.457,.072,.303,.053,'metal');
  sign('卫浴','',.563,1.78,-4.152,.413,.177,-half,'type','#315457');
  k.solid(-.898,1.6,-5.447,3.28,3.2,.107);
  box(0xe3e3db,-.884,.24,-5.41,3.13,.48,.144);box(metal,-.884,1.112,-5.41,3.13,.068,.088,'metal');
  for(let j=0;j<23;j++)box(metal,-2.367+j*.137,.768,-5.42,.031,.65,.029,'metal');
  pipe(metal,[-2.288,2.68,-4.694],[.536,2.68,-4.694],.019);
  for(let i=0;i<3;i++){
    const x=-1.866+.56*i;
    pipe(ink,[x,2.694,-4.703],[x-.221,2.452,-4.703],.012);pipe(ink,[x,2.694,-4.703],[x+.221,2.452,-4.703],.012);
    box([wall,0x5a8aa4,0xd4ab64][i],x,2.155,-4.702,.451,.655,.053);
  }
  plant(k,-1.846,-4.756,1.173);plant(k,-1.316,-4.963,.689);
  part('soft','paint',wall,0,2.967,-2.771,1.28,.389,.243);
  for(let j=0;j<4;j++)box(metal,0,2.839+j*.022,-2.638,1.061,.009,.012);
  const fan=new T.Group();group.add(fan);fan.position.y=2.889;
  k.cylinder(0xefecdf,0,3.08,0,.068,.482);k.cylinder(trim,0,2.842,0,.273,.159);
  for(let j=0;j<3;j++){
    const a=j*2*pi/3,m=new T.Mesh(new T.BoxGeometry(.62,.022,.142),new T.MeshStandardMaterial({color:0xeee8cf}));
    m.position.set(.417*Math.cos(a),0,-.417*Math.sin(a));m.rotation.y=a;fan.add(m);
  }
  const luggage=new T.Group();group.add(luggage);luggage.position.set(-.953,0,2.976);
  function piece(col,x,y,z,w,h,d){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:col}));m.position.set(x,y,z);luggage.add(m);
  }
  piece(mint,0,.398,0,.496,.688,.283);
  for(const d of [-1,1]){
    piece(ink,d*.158,.051,0,.079,.096,.147);piece(metal,d*.114,.862,0,.023,.433,.023);
  }
  piece(ink,0,1.091,0,.301,.053,.063);
  for(let j=0;j<5;j++)piece(0x448d88,-.193+j*.097,.407,.146,.026,.599,.022);
  const unpacked=print(group,-1.864,1.915,3.471,.747,.441,pi,(c,h)=>{
    c.fillStyle='#f4e8c6';c.fillRect(0,0,1000,h);text(c,'JH01   /   教一 211',56,204,76,'#205952');text(c,'8 月 31 日     18:30',56,346,69,'#814731');text(c,'记得带一卡通！',56,476,75,'#205952');
  },512).face;
  const lamp=new T.PointLight(0xffdfa5,.22,1.66);lamp.position.set(-1.81,1.229,1.251);group.add(lamp);
  k.anim.push((t,state,day)=>{
    fan.rotation.y=t*3.48;luggage.visible=state.term.stage===2;unpacked.visible=!luggage.visible;
    lamp.intensity=state.term.lamp?.28:0;
  });
  return k.finishRoom();
}

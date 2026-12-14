import * as T from 'three';
import {part,pivot,decal} from './student-geometry.js';
import {makeHead} from './student-head.js';

const pine=0x126253,deep=0x0d4240,jade=0x278374,teal=0x379889;
const paper=0xfff6e3,ivory=0xe4dfd0,fold=0xb8b6a8,ink=0x192635,blue=0x293c50,grey=0x526074;
const amber=0xf6ad39,gold=0xffd686,leather=0xa96035,skin=0xffc093;
const front=[0,0,-1],back=[0,0,1];

function jacket({section,tube,box,ball,arrow}){
  section(blue,[[-.066,.115,.092],[.024,.16,.11],[.125,.145,.09]],26,.84);
  section(paper,[[-.012,.188,.141],[.02,.186,.141],[.15,.148,.118]],32,.7);
  section(pine,[
    [.015,.175,.127],[.045,.18,.132],[.071,.197,.147],[.108,.2,.149],
    [.18,.186,.142],[.26,.173,.13],[.344,.19,.143],[.435,.21,.14],
    [.485,.218,.119],[.515,.2,.096],[.55,.114,.084],[.55,.062,.069]
  ],44,.91,3,(p,a,u)=>{
    const tuck=.0044*Math.cos(8*a+u*6)*Math.pow(Math.sin(u*Math.PI),2);
    p[2]+=tuck;p[1]+=.006*Math.sin(a*3.5)*Math.sin(u*Math.PI);
  });
  for(const [y,w,c] of [[.006,.051,deep],[.019,.007,paper],[.036,.004,amber]]){
    const edge=c===deep?0:.0018;
    section(c,[[y,.194+edge,.146+edge],[y+w,.194+edge,.146+edge]],32,.88);
  }
  section(paper,[[.058,.035,.012,-.144],[.11,.034,.012,-.148],[.24,.033,.012,-.13],[.366,.046,.012,-.145],[.46,.071,.014,-.132],[.539,.06,.015,-.092]],32,.62,3);
  for(const d of [-1,1]){
    const edge=[[.034,.04,-.15],[.039,.087,-.157],[.031,.242,-.143],[.04,.36,-.157],[.067,.465,-.14],[.078,.533,-.095]];
    const mirrored=(points,offset=0)=>points.map(([x,y,z])=>[d*(x+offset),y,z]);
    tube(deep,.010,...mirrored(edge));
    tube(amber,.0021,...mirrored(edge,.008));
    tube(ivory,.003,...mirrored(edge,-.005));
    const pocket=mirrored([[.165,.207,-.088],[.14,.14,-.119],[.107,.087,-.135]]);
    tube(deep,.011,...pocket);
    tube(jade,.005,...pocket.map(([x,y,z])=>[x,y+.003,z-.008]));
    box(amber,d*.166,.209,-.091,.019,.01,.012,.002,[0,d*-.49,d*.39]);
    arrow(jade,mirrored([[.155,.108,-.09],[.102,.125,-.131],[.056,.133,-.143]]),[.001,.007,.0005],front);
    arrow(deep,mirrored([[.054,.29,-.127],[.107,.261,-.114],[.169,.26,-.057]]),[.001,.006,.0001],front);
    arrow(teal,mirrored([[.072,.489,-.117],[.125,.462,-.124],[.185,.43,-.087]]),[.001,.003,.0006],front);
  }
  for(const [y,x,z] of [[.07,.04,-.156],[.16,.037,-.15],[.255,.031,-.142],[.352,.04,-.158],[.439,.062,-.152]])
    ball(gold,-x,y,z,.0058,.0058,.0038);
  // Layered hood and raised ribbed collar.
  section(0xd28c69,[[.497,.063,.072],[.58,.052,.059,-.012],[.67,.057,.061,-.012]],28,1,3);
  section(ivory,[[.455,.096,.113,.083],[.465,.148,.136,.062],[.534,.172,.143,.068],[.584,.158,.124,.07],[.59,.103,.084,.065]],36,.84,3);
  for(const d of [-1,1]){
    const seam=[[d*.048,.469,-.139],[d*.109,.531,-.077],[d*.113,.565,.022],[d*.089,.547,.124],[0,.499,.169]];
    tube(fold,.04,...seam);tube(paper,.036,...seam.map(([x,y,z])=>[x,y+.009,z-.006]));
    tube(paper,.036,[0,.474,-.138],[d*.057,.499,-.119],[d*.083,.549,-.09],[d*.095,.588,0]);
    tube(deep,.014,[d*.054,.434,-.149],[d*.113,.507,-.116],[d*.156,.516,-.068]);
    tube(paper,.003,[d*.054,.435,-.162],[d*.113,.514,-.127],[d*.156,.521,-.082]);
    const bottom=d===1?.293:.319;
    ball(leather,d*.046,.491,-.155,.009,.009,.005);
    tube(0xe7e4d7,.0039,[d*.046,.491,-.158],[d*.03,.422,-.177],[d*.019,bottom,-.159]);
    box(amber,d*.019,bottom,-.159,.009,.027,.009);
  }
  // Backpack harness, ladder locks and piping following the surface of the jacket.
  for(const d of [-1,1]){
    const belt=[[d*.18,.128,.107],[d*.201,.224,-.024],[d*.171,.316,-.105],[d*.162,.429,-.123],[d*.159,.534,-.071],[d*.155,.557,.031],[d*.15,.492,.164]];
    arrow(ink,belt,[.017,.019,.026,.026,.024,.024,.025],[d,0,0],.35,32);
    tube(blue,.008,...belt);
    box(ink,d*.164,.37,-.129,.055,.05,.021,.006,[0,-d*.43,0]);
    box(grey,d*.164,.365,-.139,.046,.016,.014,.004,[0,-d*.43,0]);
    box(amber,d*.164,.342,-.142,.019,.019,.007,.002,[0,-d*.43,0]);
  }
}
function patch(c){
  c.fillStyle='#143d39';c.strokeStyle='#ffcc64';c.lineWidth=8;c.font='900 197px Georgia,serif';
  c.textAlign='center';c.strokeText('S',128,192);c.fillStyle='#ffefd1';c.fillText('S',128,192);
  c.font='bold 32px Arial';c.fillStyle='#ffcb65';c.fillText('1 9 0 2',128,236);
}
function pack({box,ball,tube,arrow}){
  box(ink,0,.302,.189,.348,.461,.154,.056);
  box(blue,0,.306,.231,.329,.442,.148,.062);
  box(0x384f60,0,.394,.275,.328,.218,.091,.041);
  tube(ink,.012,[-.072,.49,.223],[-.05,.561,.21],[.05,.561,.21],[.072,.49,.223]);
  tube(leather,.008,[-.052,.556,.215],[0,.565,.218],[.052,.556,.215]);
  for(const d of [-1,1]){
    tube(ink,.006,[d*.165,.158,.265],[d*.165,.427,.271],[d*.137,.492,.268],[0,.503,.274]);
    tube(grey,.003,[d*.147,.311,.316],[d*.144,.446,.309],[d*.104,.485,.302],[0,.491,.297]);
    box(ink,d*.109,.333,.318,.04,.217,.018,.005);
    box(leather,d*.109,.361,.329,.027,.125,.007);
    box(amber,d*.109,.319,.333,.037,.034,.008,.004);
    box(ink,d*.109,.32,.337,.023,.02,.006);
    box(0xc0783e,d*.109,.28,.335,.026,.05,.009,.004);
    box(blue,d*.175,.189,.211,.052,.154,.126,.023);
    box(ink,d*.177,.25,.216,.054,.019,.119,.006);
  }
  box(0x9d542d,0,.119,.225,.334,.088,.176,.031);
    box(0x314b5c,0,.2,.305,.281,.158,.072,.026);
  box(ink,0,.232,.341,.245,.009,.008);
  box(amber,.071,.218,.349,.008,.034,.011);
  box(0xe9bb76,-.063,.172,.34,.091,.036,.007);
  box(ink,-.063,.172,.345,.079,.026,.006);
  box(0xe0934b,0,.397,.326,.069,.069,.01,.005,[0,0,.785]);
  for(const d of [-1,1])box(ink,d*.01,.397,.333,.005,.034,.005);
  ball(0xffcf56,.06,.199,.347,.018,.018,.005);
  ball(0x6bddc3,.103,.17,.347,.014,.014,.006);
  box(0x437770,.175,.277,.216,.055,.119,.058,.015);
  box(0xf1eee3,.175,.346,.216,.048,.031,.05,.007);
}
function sleeves(d,arm,fore,hand){
  part(arm,'upper'+d,({ball,section,arrow})=>{
    section(paper,[[-.343,.045,.054],[ -.314,.077,.078],[-.27,.083,.081],[ -.22,.081,.079],[ -.134,.086,.088],[ -.047,.088,.1],[.011,.081,.092],[.044,.061,.067],[.063,.023,.039]],26,.95,3);
    for(const [y,c,h] of [[-.156,pine,.023],[-.118,pine,.009]]){
      section(c,[[y,.088,.091],[y+h,.088,.094]],26);
    }
    arrow(0xd2c5b3,[[d*.072,-.294,-.043],[d*.05,-.272,-.069],[0,-.245,-.084],[-d*.06,-.221,-.063]],[.001,.006,.007,.001],front,.26);
    ball(pine,d*.084,-.059,-.005,.007,.038,.046);
    ball(gold,d*.09,-.059,-.005,.004,.029,.036);
    ball(deep,d*.093,-.059,-.005,.004,.024,.031);
  },true);
  part(fore,'sleeve'+d,({section,arrow,box})=>{
    section(ivory,[[-.25,.046,.053],[-.231,.062,.064],[-.205,.074,.071],[-.17,.066,.068],[-.123,.074,.073],[-.068,.081,.078],[-.022,.085,.08],[.032,.078,.069],[.063,.035,.042]],24,.91,3);
    section(deep,[[-.293,.045,.047],[-.235,.051,.055]],22);
    for(const [y,c] of [[-.272,paper],[-.255,amber]])section(c,[[y,.052,.055],[y+.007,.052,.055]],22);
    arrow(0xd1c9b8,[[d*.067,-.121,-.044],[d*.045,-.102,-.071],[0,-.085,-.079],[-d*.050,-.072,-.066]],[.0001,.007,.008,.001],front,.22);
    arrow(paper,[[d*.06,-.187,-.026],[0,-.174,-.069],[-d*.046,-.171,-.051]],[.001,.009,.0001],front);
  },true);
  const relaxed=part(hand,'hand'+d,({ball,box,tube})=>{
    ball(skin,0,-.046,0,.034,.059,.044);
    for(let j=0;j<4;j++){
      const z=(j-1.5)*.019,l=[.139,.148,.142,.128][j];
      tube(j===3?0xe9a276:skin,.0108,[0,-.054,z],[0,-.093,z],[-d*.013,-l+.017,z],[-d*.024,-l,z]);
      ball(skin,-d*.023,-l,z,.01,.01,.01);
    }
    ball(skin,-d*.013,-.056,-.033,.019,.048,.022,[.35,0,-d*.2]);
    if(d===-1){
      ball(ink,0,-.009,0,.046,.021,.049);
      box(ink,d*.044,-.009,-.006,.016,.04,.04,.006);
      box(0x75ede1,d*.053,-.009,-.007,.003,.021,.028);
    }
  });
  const grip=part(hand,'grip'+d,({ball,box,tube})=>{
    ball(skin,0,-.041,0,.04,.052,.045);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.018*d;
      tube(skin,.0108,[x,-.042,.021],[x,-.083,.023],[x,-.099,-.004],[x,-.083,-.03],[x,-.061,-.032]);
    }
    ball(skin,-d*.029,-.04,-.025,.018,.037,.024);
    if(d===-1){
      ball(ink,0,-.008,0,.045,.021,.048);
      box(0x74d9cb,-.044,-.008,0,.007,.019,.026);
    }
  });
  return {relaxed,grip};
}
function legs(d,thigh,calf,ankle){
  part(thigh,'trouser'+d,({section,tube,arrow,box})=>{
    section(blue,[[-.494,.061,.062],[-.447,.076,.077],[-.401,.072,.082],[-.342,.079,.088],[-.253,.086,.097],[-.154,.091,.106],[-.067,.099,.116],[.025,.096,.107],[.084,.082,.093]],28,.88,3);
    tube(ink,.004,[d*.093,-.098,.022],[d*.084,-.25,.016],[d*.078,-.364,.022],[d*.07,-.423,.026]);
    arrow(0x243448,[[d*.081,-.245,-.044],[d*.047,-.267,-.085],[0,-.277,-.097],[-d*.059,-.299,-.074]],[.001,.003,.006,.0001],front,.3);
    if(d===1){
      box(0x2c4051,.086,-.235,.006,.023,.142,.135,.009);
      box(ink,.102,-.19,.006,.016,.045,.14,.006);
      box(amber,.11,-.193,-.044,.009,.012,.029);
    }
  },true);
  part(calf,'jeans'+d,({section,tube,arrow})=>{
    section(blue,[[-.38,.054,.056],[-.333,.061,.063],[-.297,.053,.062],[-.206,.057,.071,.009],[-.114,.071,.08,.016],[-.062,.073,.077,.013],[-.018,.079,.087],[.034,.068,.071],[.059,.045,.047]],26,.92,3);
    section(ink,[[-.388,.052,.057],[-.35,.065,.068]],24);
    section(paper,[[-.425,.047,.052],[-.38,.045,.049]],24);
    arrow(0x1e2e43,[[d*.063,-.115,-.033],[d*.034,-.094,-.063],[0,-.069,-.07],[-d*.052,-.05,-.052]],[.001,.005,.006,.001],front);
    arrow(0x3a4e62,[[d*.041,-.35,-.039],[0,-.326,-.066],[-d*.055,-.318,-.036]],[.001,.009,.0001],front);
    tube(ink,.003,[d*.073,-.02,0],[d*.06,-.21,0],[d*.054,-.33,0]);
  },true);
  part(ankle,'shoe'+d,({box,ball,tube,section})=>{
    box(ink,0,-.081,-.05,.146,.033,.288,.012);
    box(paper,0,-.06,-.05,.149,.04,.295,.018);
    section(paper,[[-.05,.072,.142,-.05],[-.016,.072,.139,-.05],[.006,.063,.094,-.005],[.042,.062,.074,.009],[.054,.052,.067,.008]],28,.65,2);
    box(pine,0,.013,.072,.122,.064,.03,.009);
    box(amber,0,.045,.088,.028,.044,.012,.004);
    for(const s of [-1,1]){
      tube(pine,.011,[s*.07,-.03,-.107],[s*.071,-.002,-.046],[s*.062,.012,.036]);
      tube(gold,.005,[s*.07,-.036,-.092],[s*.072,-.017,-.037],[s*.065,-.003,.034]);
    }
    for(let i=0;i<4;i++){
      const z=-.114+i*.021,y=.001+i*.012;
      tube(ivory,.005,[-.037,y-.005,z],[0,y+.009,z],[.037,y-.005,z]);
    }
  },true);
}

export function student(scene,bike){
  const root=pivot(scene),hips=pivot(root),body=pivot(hips),limbs=[];
  const cycle=bike(root,0xffb822);
  part(body,'varsity',jacket,true);
  decal(body,'letter',.095,.094,[.096,.383,-.134],patch,[0,Math.PI-.34,0]);
  const bag=pivot(body);
  part(bag,'pack',pack,true);
  decal(bag,'tag',.074,.024,[-.063,.172,.349],c=>{
    c.fillStyle='#fff9db';c.textAlign='center';c.scale(1,2.4);c.font='bold 83px sans-serif';c.fillText('SEU',128,82);
  },[0,0,0]);
  const charm=pivot(bag,-.127,.229,.35);
  part(charm,'charm',({box,tube})=>{
    tube(amber,.003,[0,0,0],[0,-.054,0]);
    box(0xefa03d,0,-.081,0,.036,.077,.007);
    box(paper,0,-.095,.005,.032,.009,.004);
  });
  const poseHead=makeHead(body);
  for(const d of [-1,1]){
    const arm=pivot(body,d*.237,.456,0),fore=pivot(arm,0,-.303,0),hand=pivot(fore,0,-.295,0);
    const {relaxed,grip}=sleeves(d,arm,fore,hand);
    const leg=pivot(hips,d*.088,0),calf=pivot(leg,0,-.44,0),ankle=pivot(calf,0,-.417,0);
    legs(d,leg,calf,ankle);
    limbs.push({d,arm,fore,hand,leg,calf,ankle,relaxed,grip});
  }
  const pedals=[-1,1].map(d=>{
    const joint=pivot(cycle.p,.135*d,.322,.015);
    part(joint,'crank',({box})=>box(ink,0,-.079,0,.024,.16,.022));
    const tread=pivot(joint,0,-.158,0);
    part(tread,'pedal',({box})=>box(ink,0,0,0,.12,.022,.075));
    return {d,joint,tread};
  });
  // Two-bone inverse kinematics for a pedal revolution and a fixed grip.
  function bend(fwd,drop,u,l,sign){
    const d=Math.hypot(fwd,drop);
    const a=Math.acos(T.MathUtils.clamp((u*u+d*d-l*l)/(2*u*d),-1,1));
    const b=Math.acos(T.MathUtils.clamp((d*d-u*u-l*l)/(2*u*l),-1,1));
    return [Math.atan2(fwd,drop)+sign*a,-sign*b];
  }
  let time=0,phase=0,pace=0,air=0;
  function animate(dt,speed,riding,jumping,lean=0){
    time+=dt;
    const v=Math.abs(speed),run=T.MathUtils.smoothstep(v,2.9,6);
    pace=T.MathUtils.damp(pace,Math.min(1,v*.63),19,dt);
    air=T.MathUtils.damp(air,jumping?1:0,19,dt);
    phase+=dt*(riding?speed*1.16:Math.min(14,Math.min(8.2,v*2.7)+run*4.3));
    const move=pace*(1-air),s=Math.sin(phase),sway=Math.cos(phase)*move,breath=Math.sin(time*2.44);
    hips.position.set(riding?0:.012*sway,riding?.993:.953+.003*breath*(1-pace)+move*(.025+.024*run)*Math.abs(s),riding?.105:0);
    body.rotation.set(riding?-.54:-.018-.16*move-.187*air+.008*breath,riding?0:-.136*s*move,lean+.023*sway);
    poseHead(time,move,riding,s*move,air);
    bag.rotation.x=-.023-.018*breath-.065*move*Math.abs(s);
    charm.rotation.z=.13*Math.sin(3.2*time)+.48*s*move;
    for(const {d,arm,fore,hand,leg,calf,ankle,relaxed,grip} of limbs){
      grip.visible=riding;relaxed.visible=!riding;
      const swing=-d*s*move,lift=Math.max(0,-d*Math.cos(phase))*move;
      if(riding){
        const p=phase+(d===1?Math.PI:0);
        const [thigh,knee]=bend(.01+.158*Math.sin(p),.56+.158*Math.cos(p),.44,.417,1);
        leg.rotation.set(thigh,0,d*.065);
        calf.rotation.x=knee;ankle.rotation.set(-thigh-knee,0,0);
        const [upper,lower]=bend(.525-.456*Math.sin(.54),.993+.456*Math.cos(.54)-1.05,.303,.36,-1);
        arm.rotation.set(upper+.54,0,d*.02);fore.rotation.x=lower;
        hand.rotation.set(-.16,0,0);
        continue;
      }
      leg.rotation.z=d*.058;
      leg.rotation.x=swing*(.57+.23*run)+.145*move+air*(.69-.41*d)+.025;
      calf.rotation.x=-.057-(.81+.49*run)*lift-air*(.93+.28*d);
      ankle.rotation.x=-leg.rotation.x-calf.rotation.x-.38*lift-.21*air;
      ankle.rotation.y=-d*.075;
      arm.rotation.z=d*(.144+.03*move+.16*air);
      arm.rotation.x=-.128-.59*swing-.25*move-.21*air+.017*breath;
      fore.rotation.x=.255+move*(.51+.54*run)+.29*air;
      hand.rotation.x=.092;hand.rotation.z=-d*.13;
    }
    cycle.p.visible=riding;
    if(riding){
      for(const wheel of cycle.wheels)wheel.rotation.x-=speed*dt/.35;
      for(const {d,joint,tread} of pedals){
        joint.rotation.x=phase+(d===1?Math.PI:0);tread.rotation.x=-joint.rotation.x;
      }
    }
  }
  animate(0,0,false,false);
  return {root,animate};
}

import {classroomBoards} from './course-wall.js';
import {nameLine} from './lettering.js';
import {pi} from './academy-kit.js';
import {studio,wall,metal,ink,oak,trim,mint,half,print,text,plant,furnitureSeat} from './term-art.js';
import {lessons} from './term-plan.js';

function board(k,x,i){
  const {box,group}=k,L=lessons[i];
  box(0xbcbdb7,x,2,-7.73,10.14,2.52,.274);
  box(0x252f33,x,2,-7.56,9.77,2.28,.142);
  box(0xbcc2c2,x,.829,-7.418,9.93,.047,.24,'metal');
  for(const s of [-1,1]){
    print(group,x+s*3.55,2,-7.481,2.61,2.17,0,(c,h)=>{
      c.fillStyle='#e2e7e4';c.fillRect(0,0,1000,h);
      c.strokeStyle='#58877c16';for(let y=36;y<h;y+=54){c.beginPath();c.moveTo(0,y);c.lineTo(1000,y);c.stroke()}
      c.rotate(-.023);
      const lines=[['§ 1    极限','lim    sin x / x = 1','x → 0','1 − cos x = 2 sin²(x/2)'],['§ 2    向量','a = (1, 1)','b = (1, 0)','a · b = |a| |b| cos θ'],['August 31','18 : 30     /     J1-211','Class    JH01','English   ·   Practice']][i];
      if(s===-1)lines.forEach((v,j)=>text(c,v,64,148+j*166,j?77:90,j?'#25414d':'#9f3a35','"Kaiti SC",serif',856));
      else{
        text(c,['y = sin x / x','a · b = 1','Past perfect'][i],76,154,86,'#25414d','Georgia');
        if(i===2){text(c,'had + p.p.',120,372,99,'#983638','Georgia');text(c,'before  /  after',120,540,75,'#25414d','Georgia');return}
        c.strokeStyle='#415567';c.lineWidth=6;c.beginPath();c.moveTo(84,542);c.lineTo(907,542);c.moveTo(485,228);c.lineTo(485,731);c.stroke();
        c.strokeStyle='#b03436';c.lineWidth=10;c.beginPath();
        if(!i)for(let j=-390;j<=390;j++){const q=j/61;c.lineTo(485+j,542-(q?Math.sin(q)/q:1)*244)}
        else {c.moveTo(821,542);c.lineTo(485,542);c.lineTo(782,245)}
        c.stroke();
      }
    });
    box(0x343a3d,x+s*5.51,2.72,-7.63,.37,.64,.29);
    box(0x536066,x+s*5.51,2.72,-7.476,.305,.56,.028);
  }
  box(0x0d181d,x,2,-7.418,4.63,2.51,.145);
  const slide=print(group,x,2,-7.338,4.48,2.37,0,()=>{},1280);
  let last;
  k.anim.push((_,state)=>{
    const step=state.term.notes.includes(i);
    if(last===step)return;last=step;
    slide.draw((c,h)=>{
      c.fillStyle='#f6f6ef';c.fillRect(0,0,1000,h);
      c.fillStyle='#006d60';c.fillRect(0,0,1000,93);
      c.fillStyle='#fff7dc';nameLine(c,['东南大学',L.name],45,46,678,60);
      text(c,'J1 · '+L.room,792,60,33,'#ffd690');
      text(c,L.topic,53,206,61,'#143e3c','"Songti SC",serif');
      text(c,[ 'lim    (1 − cos x) / x²    =   '+(step?'1 / 2':'?'), 'a  =  (1, 1)     b  =  (1, 0)', 'By the time I arrived, the class'][i],54,336,i===2?47:63,'#2e5968','Georgia',892);
      text(c,['x → 0',step?'θ  =  π / 4':'θ  =  ?',step?'had already begun.':'___ already begun.'][i],55,406,i?46:34,'#2e5968','Georgia');
      c.fillStyle='#de985a';c.fillRect(54,461,112,6);text(c,step?'课后小结':'课堂练习',766,483,34,'#23665e');
    });
  });
  box(0xbba58a,x,.071,-6.18,10.6,.142,2.84,'wood',true);
  const dx=x-2.43;
  box(0xd4d7d5,dx,.64,-5.53,1.8,1,.77,'paint',true);box(0x939e9e,dx,1.158,-5.53,1.88,.066,.88,'metal');
  box(0x19655f,dx,.876,-5.126,1.69,.304,.028);k.sign('东 南 大 学','',dx,.874,-5.107,1.08,.254);
  box(ink,dx,1.358,-5.51,.689,.34,.078);k.pipe(ink,[dx+.56,1.19,-5.33],[dx+.49,1.54,-5.66],.018);
  const lecturer=k.person(x+1.62,-5.83,pi-.26,0x7199c9,0x674334,true);lecturer.root.position.y=.145;
}

function lecture(k,x,index){
  const {box,solid,pool}=k;
  for(let row=0;row<5;row++)for(const d of [-1,1]){
    const z=-3.72+row*1.464,u=x+d*2.682;
    for(let j=-1;j<=1;j++){
      const x=u+1.15*j;
      k.part('soft','paint',0xedefec,x,.747,z,1.136,.066,.585);
      box(0xdce0de,x,.541,z-.215,1.016,.283,.044);
      for(const s of [-1,1]){
        box(0xa3abae,x+s*.482,.392,z,.052,.66,.061,'metal');
        box(metal,x+s*.482,.105,z,.061,.05,.472,'metal');
        for(const v of [-.194,.194])k.cylinder(ink,x+s*.482,.053,z+v,.071,.082);
      }
    }
    solid(u,.379,z,3.456,.758,.56);pool(u,z,2.63,.8);
    for(let n=-1;n<=1;n++){
      const v=u+n*1.115,guest=row===(d>0?1:2)&&n===0;
      furnitureSeat(k,v,z+.563,0,'lesson'+index,[0x949696,0xa09f9e,0x848b8c][(row+n+1)%3],guest);
      if(guest){
        k.person(v,z+.563,0,d>0?0xeaa56e:0x9abbdb,d>0?0xb89973:0x665047);
        box(0xfff9ef,v,.793,z,.413,.024,.277,'paint',false,.12);
        box(mint,v+.123,.818,z,.019,.023,.182,'paint',false,-.23);
      }
    }
  }
}
function seminar(k,x){
  const {box,cylinder,solid,pool,part}=k;
  for(const dx of [-3.06,3.06])for(const z of [-2.67,1.64]){
    const u=x+dx;
    cylinder(0xf0f1f1,u,.743,z,2.14,.075);cylinder(0xa8acae,u,.367,z,.39,.74,'metal');
    cylinder(metal,u,.044,z,1.08,.085,'metal');solid(u,.379,z,1.83,.759,1.83);pool(u,z,1.76,1.74);
    for(let j=0;j<6;j++){
      const angle=j*pi/3,v=u+Math.sin(angle)*1.395,t=z+Math.cos(angle)*1.395;
      furnitureSeat(k,v,t,angle,'lesson1',j%2?0x9b9d9f:0x69767b);
    }
    // The first table by the door is reserved for face-to-face discussions.
    if(dx<0&&z>0){
      cylinder(0xb2b6b6,u,.79,z,.218,.022,'metal');
      cylinder(0x40515a,u,.807,z,.186,.016);
      continue;
    }
    cylinder(ink,u,.8,z,.34,.052);box(0xaab3ae,u,1.02,z,.056,.48,.056,'metal');
    box(0x222e36,u,1.273,z,1.103,.659,.091);
    for(const d of [-1,1]){
      box(0xe8e9e0,u,1.273,z+d*.05,1.024,.585,.015,'light');
      k.sign('向量的夹角','a = (1, 1)      b = (1, 0)',u,1.282,z+d*.062,.827,.325,d<0?pi:0,'type','#17605c');
    }
    part('soft','paint',0xa8aaa5,u+.45,.798,z+.13,.244,.032,.146,.26);
  }
}

// The two wings open onto one continuous corridor. Seat backs face the hallway.
export function teachingOne(world,seats,id){
  const k=studio(world,seats,id),{box,solid,sign,pool,group}=k,course=id==='classroom',up=id==='exam'||course,W=up?8:14;
  box(0xc8c5be,0,-.12,0,W*2,.24,16,'floor',true);
  box(0xe0e0dc,0,3.97,0,W*2,.17,16,'paint',true,0,false);
  for(const s of [-1,1]){
    box(wall,0,1.95,s*7.98,W*2,3.9,.16,'paint',true);
    box(0xd0d4d2,0,.61,s*7.85,W*2,1.2,.12);box(metal,0,.09,s*7.74,W*2,.18,.06);
    solid(W*s,1.9,0,.17,3.8,16);
    for(let j=0;j<6;j++){
      const x=(W-.09)*s,z=-6.95+2*j;
      box(trim,x,.424,z,.164,.85,2);box(wall,x,3.64,z,.164,.48,2);
      box(wall,x,2.124,z,.026,2.55,2,'glass');
      for(const v of [-1,0,1])box(metal,x,2.123,z+v,.091,2.57,.055,'metal');
      for(const y of [.85,2.64,3.4])box(metal,x,y,z,.11,.057,2,'metal');
      box(wall,x-.08*s,.831,z,.32,.067,2);box(0xaaa097,x-.124*s,3.372,z,.23,.13,2);
      for(let n=0;n<7;n++)box(n%2?0x6e8492:0x8399a8,x-s*(.18+.065*(n%2)),2.085,z-.97+n*.052,.113,2.568,.095,'paint',false,n*.091);
    }
    box(wall,s*(W-.09),1.95,6.01,.15,3.9,4.04);
  }
  if(!up)box(wall,0,1.95,-1.82,.152,3.9,12.33,'paint',true);
  for(let z=-7;z<5;z+=2){
    for(let x=-(W-1);x<W;x+=2){
      box(0xf8f6f2,x,3.828,z,1.977,.096,1.97,'paint',false,0,false);
      if((x+W-1)%4===0){
        box(0xacc3ca,x,3.741,z,1.29,.073,.422);box(0xfbffff,x,3.7,z,1.232,.044,.373,'light');pool(x,z,2.75,2.55,true);
      }
    }
  }
  for(const [x,i,door] of up?[[0,2,0]]:[[-7,0,-2.24],[7,1,2.24]]){
    const x1=up?-W:x-7,x2=up?W:x+7;
    for(const [a,b] of [[x1,door-.976],[door+.976,x2]]){
      const u=(a+b)/2;box(wall,u,1.95,4.35,b-a,3.9,.19,'paint',true);
      box(0xc9d5d4,u,.612,4.474,b-a,1.23,.07);box(0x53656c,u,.086,4.532,b-a,.172,.052);
      if(b-a>3){
        box(0x3b565d,u,2.968,4.473,b-a-1.1,.581,.064);
        for(let v=a+.6;v<b-.7;v+=1.18)box(0x99afb3,v+.52,2.967,4.51,1.085,.484,.044);
      }
    }
    box(wall,door,3.304,4.35,1.964,1.21,.18);
    box(0x9a6849,door,2.664,4.35,2.073,.11,.298,'wood');
    for(const s of [-1,1]){
      box(0x956445,door+s*.936,1.31,4.35,.116,2.62,.285,'wood',true);
      box(0xc99971,door+s*.92,1.284,3.852,.087,2.568,.872,'wood',true);
      box(0x365357,door+s*.87,1.63,3.877,.044,.784,.475);
      box(metal,door+s*.822,.981,3.624,.16,.056,.121,'metal');
    }
    box(ink,door,2.995,4.513,1.54,.507,.078);
    sign('教一  '+lessons[i].room,'',door,3,4.564,1.218,.442,0,'type','#fff7e6');
    const side=i===1?1:-1;
    box(ink,door+side*1.848,1.722,4.537,1.01,.674,.092);
    print(group,door+side*1.848,1.72,4.592,.934,.591,0,(c,h)=>{
      c.fillStyle='#edeee7';c.fillRect(0,0,1000,h);c.fillStyle='#136458';c.fillRect(0,0,1000,184);
      text(c,'J1  /  '+lessons[i].room,49,131,107);text(c,lessons[i].name,49,372,112,'#223c39');text(c,i===2?'18:30   ·   JH01':'JH01   /   课堂',49,544,67,'#425761');
    },384);
    const first=seats.length;
    board(k,x,i);if(i===1)seminar(k,x);else lecture(k,x,i);
    if(up)classroomBoards(k,course);
    if(course)for(let j=first;j<seats.length;j++)delete seats[j].activity;
  }
  box(0xe2dfda,0,3.731,6.24,W*2,.328,3.89,'paint',false,0,false);
  for(const z of [5.03,7.12]){box(0xcac9bf,0,3.549,z,W*2,.067,.22);box(wall,0,3.511,z,W*2,.022,.127,'light')}
  for(let u=-W+1;u<W;u+=2){
    box(0xb9bcbf,u,3.555,6.18,.18,.045,3.52);box(0xfffefe,u,3.512,6.18,.112,.018,3.39,'light');pool(u,6.2,2.52,2.04,true);
  }
  const clock=print(group,W-.19,2.98,6.12,1.398,.505,-half,()=>{},384);
  let old;
  k.anim.push((t,state)=>{
    const now=Math.floor(state.hour*60);if(old===now)return;old=now;
    clock.draw((c,h)=>{c.fillStyle='#171b21';c.fillRect(0,0,1000,h);text(c,[Math.floor(now/60),now%60].map(v=>String(v).padStart(2,'0')).join(':'),52,278,283,'#51ec9e','monospace')});
  });
  for(const u of up?[0]:[0,-6]){
    // The door and handles stand proud of the back wall. Leave the same
    // walking clearance as the visible door, including along its edges.
    solid(u,1.275,7.71,2.342,2.55,.38);
    box(0x385155,u,1.275,7.725,2.342,2.55,.141);
    for(const d of [-1,1]){
      box(0x94adb2,u+d*.56,1.354,7.633,1.011,2.221,.056);box(ink,u+d*.167,1.2,7.547,.045,.546,.062);
    }
    box(0x17574e,u,2.821,7.71,2.44,.43,.137);
    sign(course?'教学区出口':up?'下楼   /   一层':u?'上楼   /   211':'教学区出口','',u,2.827,7.629,1.654,.345,pi,'type','#edf9e3');
  }
  for(const d of [-1,1])plant(k,(W-1.215)*d,6.3,1.66);
  if(!up){
    box(ink,5.5,1.13,7.376,1.24,2.26,.833,'paint',true);
    box(0x966043,5.5,1.51,6.935,1.12,1.324,.062,'wood');
    box(0x303a3c,5.5,1.176,6.887,.652,.419,.066);box(0xa59986,5.5,.921,6.836,.792,.055,.276,'metal');
    k.cylinder(wall,5.5,1.046,6.765,.161,.204);sign('COFFEE','课 间 咖 啡',5.5,1.828,6.893,.89,.342,pi,'type','#fff7c9');
    box(mint,-10.3,1.878,7.729,3.926,1.12,.104);sign('教 一  /  J1','103   ·   109        |        2F   211',-10.3,1.91,7.661,2.89,.899,pi,'type','#fff9f3');
  }
  return k.finishRoom();
}

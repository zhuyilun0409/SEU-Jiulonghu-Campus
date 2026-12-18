// Campus coordinates in metres. Local +v runs from the two colleges to the south entry.
export const axis=Math.PI/15;
const c=Math.cos(axis),s=Math.sin(axis);
export const campus=(u,v)=>[656+c*u+s*v,-408-s*u+c*v];
export function court(x,z){
  x-=656;z+=408;
  return [c*x-s*z,s*x+c*z];
}
export const gateName='桃七八宿舍区';
export const colleges=['秉文书院','健雄书院'];
export const academyFront={left:5.45,right:59.85,front:-10.23,back:-24.83,door:16,marker:-8.32};
export const academyArrival=[colleges[1],...campus(academyFront.door,-5.92),axis];
export const bingwenArrival=[colleges[0],...campus(-16,-7.06),axis];
export function oldHallDoor(x,z){
  if(x<590||x>716||z< -447||z> -402)return null;
  const [u,v]=court(x,z),a=academyFront;
  if(Math.abs(u)>=a.left-.1&&Math.abs(u)<=a.right+.1&&v<=a.front+.28&&v>=a.back-.31)return u<0?bingwenArrival:academyArrival;
  return null;
}
export const insideOldHall=(x,z)=>!!oldHallDoor(x,z);
export function atAcademyDoor(x,z){
  const [u,v]=court(x,z),a=academyFront;
  return Math.abs(u-a.door)<1.92&&v>a.front&&v< -4.9;
}
export const peachPlaces=[
  [gateName,...campus(0,65),axis],
  bingwenArrival,academyArrival,
  ['桃七宿舍区',...campus(0,32),axis],['桃八宿舍区',...campus(0,-30),axis]
];
const queries=['桃78 桃园七八 桃园78 桃7-8 桃园7-8 七八舍 桃园七、八舍 桃七八围合',
  '桃八B 桃8B 桃园8B 秉文 秉文书院正门 茶室 书画室','桃八D 桃8D 桃园8D 健雄 正门 书院大门 健雄书院正门 健雄书院大门 咖啡吧 新生报到 报道 JH01',
  '桃7 桃园7 桃园七 桃园7舍 桃七A 桃七B 桃七C 桃七D','桃8 桃园8 桃园八 桃园8舍 桃八A'];
// (row centre, left wing, right wing), looking in from the southern gate.
export const rows=[[47,'7B','7D'],[17,'7A','7C'],[-17.5,'8B','8D'],[-47,'8A','8C']];
export function peachMatch(name,query){
  if(name==='桃园圆廊')return '桃园五六舍 桃园圆顶 白色圆顶 桃园5舍 桃园6舍 圆形连廊'.includes(query);
  if(name==='桃园北侧球场')return '沙滩排球场 蓝色球场 桃园排球场'.includes(query);
  if(name==='银杏湖岸')return '银杏树 银杏林 九龙湖落水 游泳'.includes(query);
  const i=peachPlaces.findIndex(p=>p[0]===name);
  return i>=0&&queries[i].includes(query.toUpperCase());
}
export function collegeAt(x,z){
  if(x<568||x>744||z< -495||z> -320)return null;
  const [u,v]=court(x,z),d=Math.abs(u);
  if(u< -11.55&&u> -20.6&&v>=academyFront.front&&v< -6.45)return colleges[0];
  if(u>11.55&&u<20.6&&v>=academyFront.front&&v< -7.12)return colleges[1];
  if(d<3.1&&v>=39.27&&v<=54.63)return gateName;
  return null;
}
export function nearCollege(x,z){
  if(x<568||x>744||z< -495||z> -320)return false;
  const [u,v]=court(x,z);
  return u<0?Math.abs(u+16)<3.4&&v< -6.4&&v> -10.4:atAcademyDoor(x,z);
}
export function districtAt(x,z){
  if(x<568||x>744||z< -495||z> -320)return null;
  const [u,v]=court(x,z);
  if(Math.abs(u)>62||v< -55||v>56)return null;
  if(v< -26)return v< -32&&u>5.4?'桃八 C 区':'桃八宿舍区';
  if(u< -5.35&&(v< -3||v<2.6&&Math.abs(u+16)<4))return colleges[0];
  if(Math.abs(u-academyFront.door)<4.62&&v<1.8&&v>=academyFront.front)return colleges[1]+' · 正门';
  if(v>6)return '桃七宿舍区';
  if(v< -3)return '桃八宿舍区';
  return gateName;
}

// Trim only three ground floors in the decoded mesh. The renderer, generated
// facade details and Rapier all consume the same surviving triangle list.
export function openArcade(name,p,index){
  const entry=name==='桃园公寓';
  if(!entry&&name!=='桃园8B'&&name!=='桃园8D')return index;
  let next=0;
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],d=index[i+2];
    if(Math.max(p[a*3+1],p[b*3+1],p[d*3+1])<(entry?3.6:3.72))continue;
    index[next++]=a;index[next++]=b;index[next++]=d;
  }
  if(!entry)for(let j=1;j<p.length;j+=3)p[j]=Math.max(3.42,p[j]);
  return index.subarray(0,next);
}
export function drawCourt(c2){
  c2.save();c2.translate(656,-408);c2.rotate(-axis);
  c2.fillStyle='#fff7df';c2.fillRect(-3,-39,6,104);c2.fillRect(-65,-2.25,130,4.5);c2.fillRect(-2,-34,21,4);
  c2.textAlign='center';
  for(const [v,left,right] of rows)for(const d of [-1,1]){
    const label=d<0?left:right;
    c2.fillStyle=v>0?'#cb936d':'#448183';c2.fillRect(32.65*d-26.82,v-7,53.64,14);
    c2.font='bold 8px system-ui';c2.fillStyle='#fff8e9';c2.fillText(label,32.65*d,v+2.8);
  }
  for(const d of [-1,1]){
    c2.fillStyle='#fff7df';c2.fillRect(d*16-3,-10.5,6,11.5);
    if(d<0)c2.fillRect(-17.8,-14,3.6,5);
    c2.font='bold 6.8px system-ui';c2.fillText((d<0?'8B ':'8D ')+colleges[+(d>0)],d*33,-15.3,47);
  }
  c2.restore();
}

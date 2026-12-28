// The packed campus group origin is the top-left of the entire fence,
// NOT the middle of the playing surface. Use the first pair of backboards
// as landmarks, with the same rotation and spacing as the in-game courts.
export const basketballCourts=[
  {label:'桃园篮球场',x:907.42,z:-148.0,yaw:.019,columns:6,rows:5,dx:18.553,dz:32,board:13.2},
  {label:'橘园篮球场',x:-314.54,z:643.90,yaw:.063,columns:4,rows:3,dx:19.10,dz:31.1,board:12.84}
];
for(const c of basketballCourts){
  c.cos=Math.cos(c.yaw);c.sin=Math.sin(c.yaw);
  c.pin=[c.label,c.x+4.7*c.sin,c.z+4.7*c.cos,c.yaw];
}
export function outdoorCourt(x,z){
  for(const c of basketballCourts){
    const a=x-c.x,b=z-c.z;
    if(Math.abs(a)>128||Math.abs(b)>156)continue;
    const u=a*c.cos-b*c.sin,v=a*c.sin+b*c.cos;
    if(u>=-7.7&&u<=(c.columns-1)*c.dx+7.7&&v>=-14.35&&v<=(c.rows-1)*c.dz+14.35)return c;
  }
  return null;
}
export function onHardwood(foot,arena){
  return Math.abs(foot.x-arena.x)<14.44&&Math.abs(foot.z)<7.94&&foot.y<1.2;
}

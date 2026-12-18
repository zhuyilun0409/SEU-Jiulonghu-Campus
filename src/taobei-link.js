// Image 1730 shows a low retail link, roof extractors and a row of fabric
// shades between the two canteens. The generic export gives it five floors.
// Keep the surveyed street line, and replace this single mesh and collider.
const x=618.55,z=-212.89,yaw=Math.PI/2+.073;
export function diningLinkShell(name,lo){
  return name==='配套用房'&&Math.abs(lo[0]-x)<18&&Math.abs(lo[2]-z)<22;
}

export function diningLink({frame,put,solidBox,scene,planting}){
  const f=frame(x,z,yaw);
  const panel=(u,y,v,w,h,d,color,key='食堂屋面')=>put(key,f.point(u,y,v),yaw,w,h,d,color);
  const solid=(u,y,v,w,h,d)=>solidBox(f,u,y,v,w,h,d);
  const tile=0xe4e0d3,stone=0xb4afa4,frameGray=0x49585c,iron=0x435056;
  const top=4.46,front=10.89;
  panel(0,2.096,-1.62,36.84,4.19,25.02,0xbeb9ac);
  solid(0,2.096,-1.62,36.84,4.19,25.02);
  panel(0,4.224,.075,37.2,.472,28.56,tile);
  solid(0,4.224,.075,37.2,.472,28.56);
  panel(0,top+.034,.075,36.78,.078,28.08,0x91877c);
  panel(0,.078,12.87,37.13,.17,4.21,stone,'铺装');
  solid(0,.078,12.87,37.13,.17,4.21);
  for(const k of [-1,1]){
    panel(0,4.714,k*14.132+.075,37.17,.538,.251,tile);
    panel(0,4.995,k*14.132+.075,37.17,.072,.341,stone);
    panel(k*18.46,4.714,.075,.245,.538,28.25,tile);
    panel(k*18.46,4.995,.075,.349,.072,28.25,stone);
    panel(k*18.346,2.113,12.438,.244,3.906,3.19,tile);
    solid(k*18.346,2.113,12.438,.244,3.906,3.19);
  }
  // Six narrow bays recessed behind the arcade. Keep sign bands unlettered
  // where a tenant or title cannot be read in the aerial photographs.
  const awning=[0x41639a,0x3f608c,0x994940,0x875d48,0x237862,0x308969];
  for(let j=0;j<6;j++){
    const u=(j-2.5)*6.1;
    panel(u,1.791,front+.066,6.01,3.293,.117,iron);
    for(let i=0;i<5;i++){
      const k=u+1.151*(i-2);
      panel(k,1.658,front+.136,1.112,2.748,.064,i%2?0x324651:0x3d5159,'楼梯间');
      panel(k,2.728,front+.203,1.126,.069,.082,frameGray,'构件');
      panel(k,1.399,front+.21,1.121,.042,.023,0xadbdba,'构件');
      if(i===1||i===2)panel(k+(i===2?-1:1)*.461,1.585,front+.246,.031,.946,.071,0xc1b6a2,'构件');
    }
    panel(u,3.417,11.18,6.036,.717,.529,awning[j]);
    panel(u,3.03,11.448,5.846,.038,.101,0xffe5ad,'灯');
    panel(u,3.947,12.67,2.515,.064,.132,0xffe6bb,'灯');
    panel(u,3.824,14.046,6.084,.624,.19,awning[j]);
    panel(u,3.461,14.045,6.098,.126,.324,0xe9e8df);
    for(let i=-2;i<=2;i++)panel(u+i*1.14,3.746,14.149,.034,.464,.033,0xccd3c4,'构件');
  }
  for(let i=1;i<6;i++){
    const u=(i-3)*6.1;
    panel(u,2.141,13.752,.324,3.954,.46,tile);
    panel(u,.407,13.752,.381,.49,.512,0x636466);
    solid(u,2.141,13.752,.348,3.954,.495);
  }
  // Low service court on the south end. Four hoods along the rail face
  // the deck. Vents, coping and their colliders stay below the canteen eaves.
  const brick=0xa35645;
  panel(-10.21,4.596,.12,15.284,.13,25.68,brick);
  panel(-10.21,4.682,.12,13.32,.055,20.676,0x8d8b80);
  for(const v of [-12.08,12.08]){
    panel(-10.21,4.922,v,15.157,.84,.223,brick);
    panel(-10.21,5.36,v,15.27,.114,.286,stone);
    solid(-10.21,4.936,v,15.157,.876,.223);
  }
  for(let i=0;i<4;i++){
    const u=-15.875+i*3.68;
    panel(u,5.31,8.13,3.105,1.59,3.229,frameGray);
    panel(u,6.078,8.13,3.37,.264,3.595,tile);
    for(let k=0;k<4;k++)panel(u,5.012+k*.187,9.772,2.778,.071,.096,0xbfc1bc,'构件');
    solid(u,5.367,8.13,3.213,1.72,3.376);
    panel(-15.45,5.113,3.41-3.79*i,2.137,.968,2.693,0xaaa79b);
    panel(-15.45,5.63,3.41-3.79*i,2.39,.193,2.937,tile);
    solid(-15.45,5.129,3.41-3.79*i,2.34,1.189,2.907);
  }
  for(const v of [-4.504,.217,4.938]){
    panel(-7.96,4.95,v,1.06,.635,1.06,0xa3a6a3,'食堂排风');
    panel(-7.96,5.318,v,1.16,.168,1.16,tile,'食堂排风');
    solid(-7.96,5,v,1.04,.8,1.04);
  }
  for(let i=0;i<6;i++){
    const v=-10.12+2.712*i;
    panel(16.16,4.799,v,1.289,.59,1.951,0xb1b4b4);
    solid(16.16,4.799,v,1.289,.59,1.951);
  }
  for(const u of [-15,-5,5,15]){
    const p=f.point(u,0,11.6);planting.shade(p.x,p.z,4.37);
  }
  scene.userData.taoyuanLink={height:top,shops:awning.length,at:[x,z]};
}

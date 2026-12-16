import * as T from 'three';

// Photo 1816. Exposed seating to either side of the white scalloped canopy,
// two pairs of long-jump pits and drainage channels alongside the straights.
export function peachStand(ctx,stand,track){
  const {type,put}=ctx;
  const box=new T.BoxGeometry();
  type('看台分区',box,new T.MeshStandardMaterial({roughness:.744}),580,0,true);
  type('座椅靠背',box,new T.MeshLambertMaterial(),129,0,true);
  const piece=(f,u,y,v,w,h,d,c,t='看台分区')=>put(t,f.point(u,y,v),f.yaw,w,h,d,c);
  let seed=6307;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let j=0;j<12;j++){
    const z=7.946-j*1.1,y=.6+.49*j;
    piece(stand,0,y-.242,z+.549,120.42,.479,.071,0xa9a29a);
    piece(stand,0,y+.009,z,120.47,.024,1.087,0x696260);
    if(!j||j===11)continue;
    for(let k=-5;k<=5;k++){
      const u=k*10.86;
      piece(stand,u,y+.186,z-.1,9.352,.149,.497,0x9c6630);
      for(let n=0;n<17;n++){
        const a=u+(n-8)*.548,tint=rand()<.14?0xefa22c:0xf8bc44;
        piece(stand,a,y+.306,z-.107,.492,.115,.493,tint);
        piece(stand,a,y+.524,z-.335,.49,.43,.081,tint,'座椅靠背');
      }
    }
  }
  for(const side of [-1,1]){
    const u=side*46.783;
    piece(track,u,.223,0,2.395,.027,60.91,0xa95246);
    for(const j of [-1,0,1])piece(track,u+1.178*j,.241,0,.082,.033,60.95,0xf0e6d9);
    for(const end of [-1,1]){
      const v=34.65*end;
      piece(track,u,.218,v,3.78,.061,8.93,0xb69b70);
      piece(track,u,.251,v,3.63,.054,8.77,0xe1c692);
      piece(track,u,.245,end*28.19,2.436,.037,.254,0xfff5df);
      // Short straight extensions beyond the end of the turn.
      const x=side*39.234;
      piece(track,x,.221,end*53.37,5.34,.022,22.86,0xb25547);
      piece(track,0,.222,end*84.77,3.811,.018,2.38,0xb85947);
    }
  }
  ctx.scene.userData.peachStand={bays:8,rows:10,seats:1870,pits:4};
}

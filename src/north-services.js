// Service roof of Taoyuan North. Positions are relative to the public
// entrance. Aerial 1887 supplies the plan, 361 the parapets and silhouettes.
export const equipmentBanks=[
  [-28.61,-22.16,6.21,9],[-28.41,-56.38,6.21,6],[-12.22,-64.39,23.23,3],[12.94,-64.39,23.21,3],
  [-9.53,-13.735,23.27,3],[13.4,-13.73,19.4,3],
  [34.41,-61.53,15.24,5],[37.84,-13.34,8.21,4],[38.8,-37.241,6.23,9],
  [25.896,-38.44,4.02,8],[-20.078,-38.16,6.71,6],[20.35,-29.35,3.51,5],
  [9.631,-44.8,11.85,3],[4.57,-53.17,5.7,3],[-20.55,-54.11,7.65,3],
];

export function northServices({piece,exhaust,skylight,roof,report}){
  const steel=0x6b7274,alu=0xc0c3c3,rim=0xe4e1da,felt=0x464853;
  const block=(u,h,v,w,t,d,col=alu)=>piece(u,roof+h,v,w,t,d,col);
  const air=(u,h,v,d,t,col)=>piece(u,roof+h,v,d,t,d,col,'食堂排风');
  // An irregular footprint, set in from the sloping parapet on all sides.
  block(5.42,.089,-38.32,77.49,.068,64.31,0x595b62);
  block(33.8,.089,-.844,21.09,.068,10.75,felt);
  for(const [x,z,w,d] of [[5.48,-70.636,78.82,.29],[-33.692,-38.4,.31,64.87],[44.58,-33.132,.27,75],
    [-5.18,-5.97,56.45,.31],[23.014,-.79,.284,10.64],[33.771,4.6,21.78,.31]]){
    block(x,.352,z,w,.62,d,steel);block(x,.687,z,w+.099,.16,d+.107,rim);
  }
  // Sunken skylights and the two principal banks of bright exhaust heads.
  skylight(14.767,-53.337,12.924,6.152);
  skylight(14.811,-30.713,5.493,13.774);
  skylight(-30.25,-41.47,6.04,8.51);
  for(const z of [-22.811,-34.11,-40.06,-45.88])exhaust(-6.72,z,6,2.76);
  exhaust(28.55,-8.882,3,2.16);exhaust(3.073,-55.02,3,2.275);
  // Four closed pipe runs. Each line follows returns in the service aisle.
  const segments=[
    [-23.928,-59.231,-23.928,-7.55],[-23.928,-7.55,32.25,-7.55],
    [32.25,-7.55,32.25,-69.877],[32.25,-69.877,-24.03,-69.877],
    [-15.702,-59.424,-15.702,-19.47],[-15.702,-19.47,23.45,-19.47],
    [23.45,-19.47,23.45,-58.195],[23.45,-58.195,-15.7,-58.195],
    [4.151,-39.2,4.151,-20.66],[4.151,-39.2,17.463,-39.2],
    [10.63,-23.214,10.63,-37.79],[-15.117,-49.003,13.32,-49.003]
  ];
  for(const [a,b,x,z] of segments){
    const span=Math.hypot(x-a,z-b),cross=Math.abs(z-b)<.2;
    for(const side of [-1,1]){
      const u=(x+a)/2+(cross?0:.22*side),v=(z+b)/2+(cross?.22*side:0);
      block(u,.793,v,cross?span+.22:.214,.243,cross?.214:span+.22,side>0?alu:0x9da3a1);
    }
    for(let i=0;i<Math.floor(span/2.92);i++){
      const t=(i+.512)*2.92/span,u=a+(x-a)*t,v=b+(z-b)*t;
      block(u,.457,v,cross?.105:.696,.56,cross?.696:.105,steel);
      block(u,.958,v,cross?.112:.787,.086,cross?.787:.112,rim);
    }
  }
  for(const [x,z,w,d] of [[-4.67,-50.61,13.71,1.205],[-14.093,-35.33,1.03,27.22],
    [6.11,-29.176,1.093,15.7],[-6.679,-36.94,13.768,.987],
    [-6.679,-42.762,13.768,.938],[24.146,-49.855,5.27,1.046]]){
    block(x,1.017,z,w,1.601,d,0x939fa3);
    block(x,1.857,z,w+.09,.133,d+.09,0xd1cdbe);
    for(let i=1;i<Math.max(w,d)/2.21;i++){
      const u=w>d?x-w*.5+i*2.21:x,v=d>w?z-d*.5+i*2.21:z;
      block(u,1.962,v,w>d?.054:w+.15,.052,d>w?.054:d+.15,steel);
    }
  }
  for(const [x,z,k] of [[30.193,-29.274,4],[30.193,-42.019,4],[-20.71,-25.17,3],[21.09,-41.63,2],[38.319,-50.127,3]]){
    for(let i=0;i<k;i++){
      const v=z+i*2.248;
      block(x,.723,v,1.532,1.184,1.719,0xbfc7c7);
      block(x,1.338,v,1.66,.134,1.885,rim);
      air(x,1.434,v,1.202,.114,0x50575a);
      air(x,1.502,v,.941,.067,0x2c373d);
      air(x,1.598,v,.242,.122,0xc1c6c2);
      for(let j=-2;j<=2;j++)block(x,1.574,v+j*.171,.986,.033,.046,alu);
      for(let j=-2;j<=2;j++)block(x+.771,.751+j*.167,v,.052,.077,1.394,steel);
      report.vents++;
    }
  }
  // Access ladder, landing rails and the small dark intake on the east.
  block(35.12,.662,-29.335,2.31,.848,13.22,0x454950);
  for(let j=0;j<30;j++)block(35.12,1.22,-35.768+j*.448,2.17,.151,.112,0xb1b3b2);
  for(let j=0;j<13;j++)block(-32.4,1.122,-64.82+j*4.89,.085,1.056,.117,alu);
  for(const y of [1.061,1.657])block(-32.4,y,-35.449,.09,.087,58.816,rim);
  report.conduits=segments.length;
}

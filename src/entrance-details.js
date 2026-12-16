// Fittings in coordinates relative to the measured brass sign. Keep access
// clear and let the existing façade batches cull the distant details.
export function entranceDetails(detail,lit,front,y){
  const ink=0x17292f,bronze=0xa48a61,edge=0x544d41;
  for(const side of [-1,1]){
    const x=side*2.764;
    detail(x,1.805,front+.087,.063,3.196,.083,edge);
    detail(x,1.803,front+.135,.023,3.192,.028,bronze);
    detail(x,1.343,front+.153,.157,.394,.126,ink);
    detail(x,1.379,front+.225,.123,.229,.021,0x356779);
    detail(x,1.268,front+.231,.111,.041,.018,0x1b2b29);
    lit(x,1.415,front+.242,.078,.016,.01,0x8af0fa);
    for(let i=0;i<3;i++)detail(x+.031*(i-1),1.233,front+.224,.017,.015,.009,bronze);
    for(let j=0;j<2;j++){
      const m=side*(.6925+1.385*j),closer=m+side*(j?.414:-.414);
      detail(m,.422,front+.074,1.293,.135,.036,edge);
      detail(m,.481,front+.098,1.295,.021,.012,bronze);
      detail(closer,y*.77-.135,front+.084,.361,.096,.167,ink);
      detail(closer-side*.094,y*.77-.063,front+.151,.278,.052,.045,bronze);
      for(let i=-4;i<=4;i++)
        detail(m+i*.133,1.385,front+.101,.086,.025,.012,0xcfc4a9);
    }
    // Copper return around a narrow downlight. Lamps stop short of the floor.
    detail(3.853*side,y-.149,-.928,.098,.135,1.741,edge);
    lit(3.853*side,y-.226,-.926,.051,.029,1.267,0xffeabc);
    for(let i=0;i<5;i++){
      const u=side*(3.7-i*.179);
      detail(u,y-.092,-.997,.058,.093,1.607,bronze);
    }
  }
  detail(0,y-.164,front+.121,.381,.126,.166,ink);
  lit(0,y-.167,front+.213,.058,.026,.009,0x94efcf);
  for(let i=0;i<4;i++)detail(0,.251,front+.044+.047*i,5.614,.011,.024,bronze);
}

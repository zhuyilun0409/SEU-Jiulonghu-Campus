import {print,text} from './term-art.js';
import {nameLine} from './lettering.js';

// A small whiteboard in the discussion room. Draw only when the booking changes.
const diagrams={
  logic:['找得到入口吗','观察','证据','反例'],
  writing:['让路标说人话','口述','试读','改稿'],
  opera:['一扇看不见的门','开门','跨步','回身'],
  culture:['一封短笺','称呼','正文','祝颂'],
  eco:['树下的近路','树荫','人流','绕行'],
  circuit:['读一张波形图','0.2 V','增益 × 5','1.0 V'],
  life:['一周的时间','早晨','午后','晚上'],
  meet:['专业方向','兴趣','尝试','选择'],
  lab:['带着行李走一次','路线','耗时','台阶'],
  career:['下一段路','角色','交接','去向']
};
export function seminarBoard(desk){
  const sign=print(desk,-.148,1.582,-7.018,4.52,1.24,0,()=>{},1536);
  return e=>sign.draw((c,h)=>{
    const [a,...b]=diagrams[e.id];
    const line=(x1,y1,x2,y2,col='#3a655e',w=2)=>{
      c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
    };
    const ink='#214f4d',brick='#a15535';
    c.fillStyle='#e6e5d7';c.fillRect(0,0,1000,h);
    for(let y=7;y<h;y+=13)for(let x=6;x<1000;x+=13){c.fillStyle='#77816d2b';c.fillRect(x,y,1.3,1.3)}
    line(0,h-4,1000,h-4,'#8a9793',5);line(0,3,1000,3,'#858e88',4);
    c.fillStyle='#73492d';nameLine(c,['健雄书院',e.kind],45,59,340,31);
    text(c,a,45,118,37,ink,'"Kaiti SC",serif',335);
    line(47,132,238,128,brick,2);
    c.textAlign='center';
    for(let i=0;i<3;i++){
      const x=538+148*i;
      if(i>0){
        line(x-86,107,x-57,107);
        line(x-63,101,x-57,107);line(x-63,113,x-57,107);
      }
      c.beginPath();c.ellipse(x,106,56,31,.031*(i-1),0,Math.PI*2);
      c.strokeStyle=i===1?brick:ink;c.lineWidth=2;c.stroke();
      text(c,b[i],x,115,24,i===1?brick:ink,'"Kaiti SC",serif',95);
    }
    if(e.id==='circuit'){
      for(const [col,r] of [[ink,11],[brick,45]]){
        for(let i=1;i<205;i++){
          const y=t=>201+Math.sin(t*.091)*r;
          line(485+i*2,y(i-1),487+i*2,y(i),col,2);
        }
      }
    }else if(['meet','lab','eco'].includes(e.id)){
      for(const [col,vertices] of [[ink,[[530,226],[639,187],[728,218],[853,184]]],[brick,[[530,226],[599,241],[678,240],[853,184]]]]){
        for(let i=1;i<vertices.length;i++)line(...vertices[i-1],...vertices[i],col,2.5);
        for(const [x,y] of vertices){c.fillStyle=col;c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill()}
      }
    }else{
      text(c,e.subtitle,682,210,22,'#806444','"Kaiti SC",serif',410);line(526,227,853,224,'#6d716565',1.7);
    }
    for(const [x,v] of [[336,'#324943'],[388,'#9b5435'],[579,'#203c4c']])line(x,266,x+43,266,v,6);
  });
}

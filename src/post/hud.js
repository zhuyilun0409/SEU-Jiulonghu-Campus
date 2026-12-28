import {put} from './desk.js';
import {legs,speeds,itinerary} from './course.js';
import {charge,windowFor} from './model.js';
import {flightTime} from './props.js';
import {dualPost} from './dual.js';
const {max,min,abs}=Math;
const events={early:'投早了',late:'差一点',side:'看另一边',hold:'多按一会儿',miss:'错过了',perfect:'正中',good:'送达'};
export function panel($,sounds){
 const hud=$('postHud'),buttons=[$('pmLeft'),$('pmRight')],meter=[...$('pmMeter').children];
 const pop=$('pmPop'),marks=pop.children,signs=['左','右'];
 const mark=(node,key,value)=>{if(node.dataset[key]!==value)node.dataset[key]=value};
 let previous=0,heard=-1,boost=0;
 const two=dualPost($,sounds,events);
 function start(game){
   two.start(game.localPair);
   hud.hidden=false;previous=0;heard=-1;boost=0;
   put($('pmLabel'),legs[game.leg].title);
   $('pmPeer').hidden=!game.team;pop.hidden=true;
 }
 function draw(g,index,delay,live,stats){
   if(g.localPair&&g.seats[1].index<g.seats[0].index)index=1;
   const p=g.seats[index],b=g.seats[1-index],e=g.mail[p.index],t=g.t;
   const count=g.mail.length,coop=g.team===1;
   const dt=e?e.time-t:1e3,limit=windowFor(g,p),hot=abs(dt)<=limit,signed=e?.seal;
   const lit=!!e&&live&&dt<(signed?95:88);
   const ready=p.grip&&p.grip===e?.side&&t-p.press>=charge,clear=hot&&(!signed||ready);
   const bull=clear&&(p.wind>0||abs(dt)<=speeds[g.mode].perfect);
   const course=itinerary(g.leg,g.mode),delta=Math.max(0,Math.round(course.to-stats.m));
   put($('pmCount'),(coop?g.delivered:p.hits)+' / '+count+' 封');
   put($('pmPoints'),String(coop?g.score:p.score));
   put($('pmDistance'),'剩余 '+delta+' m');
   $('pmFill').style.transform='scaleX('+((stats.m-course.from)/(course.to-course.from))+')';
   put($('pmCombo'),p.streak>1?p.streak+' 连投':'投递得分');
   if(b)put($('pmPeer'),coop?'搭档送达 '+b.hits+'　·　默契 '+g.together:'我的对手　'+b.score+' 分');
   const caption=!e?'即将到站':signed?'签收件':'平信';
   put($('pmUpcoming'),!live?'自动骑行 · 按方向投信':!lit&&e?'下一封　'+caption:caption);
   let cue='';
   if(!live)cue=delay?Math.max(1,Math.ceil(delay/48))+'':'等同学就位';
   else if(lit){
     const side=signs[e.side-1];
     cue=signed?(!p.grip?(p.fold===charge&&hot?'轻点':'按住')+side+'侧':p.grip!==e.side?'看另一边':clear?'松开！':ready?'保持':'蓄力…'):
        (clear?(e.side===1?'← 左投':'右投 →'):(e.side===1?'准备向左':'准备向右'));
   }else if(e)cue=(e.side===1?'← 左侧':'右侧 →');
   put($('pmCue'),cue);
   mark(hud,'side',lit?String(e.side):'0');
   mark(hud,'aim',clear&&live?'send':signed&&lit?'hold':lit?'wait':'next');
   mark(hud,'live',live?'1':'0');
   mark(hud,'bull',live&&bull?'1':'0');
   if(g.localPair){
     if(!coop){
       const [a,b]=g.seats;
       put($('pmCount'),a.hits+' : '+b.hits+' 封');
       put($('pmPoints'),a.score+' : '+b.score);
     }
     put($('pmCombo'),coop?'合作得分':'1P 对 2P');
     put($('pmPeer'),coop?'默契合投 '+g.together+' 次':'同路竞赛');
     return two.draw(g,course,live);
   }
   for(const [i,b] of buttons.entries()){
     const on=lit&&i+1===e.side;
     b.classList.toggle('pmLit',on);
     if(on){
       const sweet=speeds[g.mode].perfect;
       b.firstElementChild.style.transform='scale('+(1+.65*min(1,max(0,dt-sweet)/(95-sweet)))+')';
       mark(b,'hot',clear?'yes':'no');
     }
   }
   meter.forEach((dot,i)=>dot.classList.toggle('pmGot',p.stamps>i||p.wind>i));
   mark($('pmWind'),'ready',p.wind?'now':p.stamps===3?'yes':'no');
   put($('pmBoost'),p.wind?'顺风 × '+p.wind:p.stamps===3?'开顺风':'顺风');
   if(p.bonus>boost){boost=p.bonus;sounds.post('wind')}
   const r=p.results.at(-1);
   if(!r)return;
   if(previous<p.index){
     previous=p.index;if(r.side)sounds.post('throw');
   }
   const hitAt=r.time+(r.hit?flightTime(g.mail[p.index-1],r,course):0),age=t-hitAt;
   if(r.hit&&age>=0&&heard<p.index){heard=p.index;sounds.post(r.why)}
   pop.hidden=age<0||age>44;
   if(!pop.hidden){
     put(marks[0],events[r.why]);put(marks[1],r.points?'+'+r.points:'');
     mark(pop,'point',r.perfect?'gold':r.hit?'yes':'no');
     pop.style.opacity=String(min(1,(44-age)/11));
     pop.style.transform='translate(-50%,'+(-age*.49)+'px) scale('+(1+.15*Math.sin(Math.PI*min(1,age/10)))+')';
   }
 }
 return {start,draw};
}

import {patterns,mark,settleFlight} from './stars.js';
import {constellation} from './constellation.js';

function count(x){let n=0;while(x){n+=x&1;x>>=1}return n}
const sameSeats=(a,b)=>a?.length===b.length&&b.every((v,i)=>v===a[i]);
export function starTeam({room,sounds,scene,anchor,yaw,button,panel}){
  const slot=room.slot;
  let enrolled=false,previous=null,art=null,active=null,goal=null,locked=false,near=false;
  let rank=-1,all=false,prompt='';
  function setLabel(text){
    if(button.textContent!==text)button.textContent=text;
  }
  function toggle(){
    if(!room.connected)return;
    enrolled=!enrolled;near=false;
    button.setAttribute('aria-pressed',String(enrolled));
    setLabel(enrolled?'退出连星':'连星');
    refresh();
  }
  function refresh(){
    if(!room.connected){enrolled=false;button.hidden=true;delete panel.dataset.team}
    const next=room.connected?room.starMap:null;
    const i=enrolled&&next?next.slots.indexOf(slot):-1;
    const value=i>=0&&next.slots.length>=2?next:null;
    if(next!==previous||value!==active){
      rank=i;
      const was=locked;
      locked=!!(value&&(value.lit&(1<<rank)));
      if(value){
        const {round,slots,lit}=value;
        const changed=!active||round!==active.round||!sameSeats(active.slots,slots);
        if(changed)near=false;
        goal=mark(round,rank,slots.length);
        all=lit===(1<<slots.length)-1;
        if(all||locked&&!was)sounds?.kiteRing?.(all?round+2:1);
        if(!art)art=constellation(scene,slot,anchor,yaw);
        panel.dataset.step=String(round);
        panel.dataset.lit=String(lit);
        panel.dataset.held=locked?'1':'0';
      }else{
        goal=null;near=all=false;
        delete panel.dataset.step;delete panel.dataset.lit;delete panel.dataset.held;
      }
      previous=next;active=value;
    }
    if(!room.connected){prompt='';return}
    if(!enrolled){
      const n=next?.slots.length||0;
      prompt=n?n+' 人在玩连星 · 点「连星」加入':'';
      setLabel(n?'加入连星':'连星');
      return;
    }
    if(!active){prompt='等待同伴也点「连星」 · 至少 2 人';return}
    const {round,slots,lit}=active;
    if(all){
      prompt=round+1===patterns.length?'五幅星图已点亮 · 暂停可合影':patterns[round]+'已点亮 · 准备下一幅';
    }else{
      const status=locked?'已稳住 · 等同伴':near?'保持 · 正在点亮':'进金圈后松手';
      prompt=(round+1)+' / '+patterns.length+'　'+patterns[round]+'　'+count(lit)+' / '+slots.length+'　'+status;
    }
  }
  button.hidden=false;panel.dataset.team='1';
  button.setAttribute('aria-pressed','false');
  refresh();
  return {
    toggle,refresh,
    get enabled(){return enrolled},
    get locked(){return locked},
    get hint(){return prompt},
    get goal(){return goal},
    get group(){return art?.group},
    advance(game,input,dt){
      if(active)near=settleFlight(game,input,goal,locked,dt);
    },
    draw(time){art?.draw(active,time,near)},
    dispose(){
      button.hidden=true;
      for(const key of ['step','lit','held','team'])delete panel.dataset[key];
    }
  };
}

import {majors,routes,courses,pairs,today,clock} from './curriculum.js';
import {icon} from './marks.js';
export const text=(el,str)=>{if(el.textContent!==str)el.textContent=str};
export function lessons(p){
 return p.c.map((v,i)=>v>0?i:-1).filter(i=>i>=0).sort((a,b)=>p.c[a]-p.c[b]);
}
export function desk($,book,online,enter){
 let role=book.major,buddy=(role+1)%majors.length,mode=online?Math.min(2,book.mode):book.mode,peer,local=false;
 $('llRoute').innerHTML=routes.slice(0,online?3:4).map((c,i)=>`<button data-ll-mode="${i}"><b>${c.name}</b><span>${c.hint}</span></button>`).join('');
 $('llMajors').innerHTML=majors.map((m,i)=>`<button style="--ll-tint:${m.color}" data-ll-role="${i}"><i>${icon(m.icon)}</i><span><b>${m.name}</b><small>${m.title}</small></span></button>`).join('');
 const roles=[...$('llMajors').children],modes=[...$('llRoute').children];
 $('llPairMajors').innerHTML=$('llMajors').innerHTML.replaceAll('data-ll-role','data-ll-buddy');
 const buddies=[...$('llPairMajors').children];
 function details(){
   const room=peer?.room,wait=room?.state==='wait',join=wait&&peer.side<0,lock=peer?.pending||peer?.seated;
   const picked=wait?room.options.mode:mode;
   const m=majors[role];
   text($('llEyebrow'),online?'九 龙 湖　／　双 人 合 作':'九 龙 湖　／　单 人 挑 战');
   text($('llHeading'),'湖心守灯');
   text($('llCaption'),'捡起金色灯火，送回中央。点亮所有灯，击退纸鳐。');
   const high=picked===3?(today()===book.day?book.last:0):book.best[picked];
   text($('llBest'),online?(join?'搭档选了'+majors[room.options.major].name:'两人可以选同一专业'):
     (picked===3?'今日 ':'')+(high?'最高 '+high+' 分':'尚未挑战')+(book.won[role]?'　◆ 已通关':''));
   for(const [i,b] of modes.entries()){
     b.disabled=!!(wait||lock);b.setAttribute('aria-pressed',String(i===picked));
   }
   for(const [i,b] of roles.entries()){
     b.disabled=!!lock;b.setAttribute('aria-pressed',String(i===role));
   }
   $('llDetail').innerHTML=`<p><b>自动</b>${m.hint}</p><p><b>${m.skill}</b>${m.burst}</p>`;
   text($('llNotes'),online?'共同点灯，各自选课。搭档倒下时，留在光圈内 1 秒就能救起。':
     '移动时自动攻击。冲刺能穿过纸灵和红色预警区。每盏灯点亮后选一门课。');
   text($('llStatus'),peer?.error||(!peer?'':lock?'正在等搭档加入…':join?'同学发来「'+routes[picked].name+'」邀请，选好专业即可加入。':''));
   $('llGo').disabled=!!lock;text($('llGo'),!online?'开始守灯　→':join?'加入守灯　→':lock?'等待搭档':'邀请搭档　→');
   $('llMenu').hidden=true;
   text($('llReturn'),lock?'取消邀请':'返回');
   $('llPairMajors').hidden=$('llPairLine').hidden=!local;
   $('lanternDoor').classList.toggle('llDual',local);
   text($('llFirst'),local?'1P 专业':'起始专业');
   if(local){
     text($('llEyebrow'),'九 龙 湖　／　同 屏 合 作');
     text($('llBest'),'WASD 移动　·　空格冲刺　·　E 绝技');
     text($('llSecondHint'),'方向键移动　·　回车冲刺　·　M 绝技');
     for(const [i,b] of buddies.entries())b.setAttribute('aria-pressed',String(i===buddy));
     const n=majors[buddy];
     $('llDetail').innerHTML=[m,n].map((v,i)=>`<p><b>${i+1}P · ${v.skill}</b>${v.hint}${v.burst}</p>`).join('');
     text($('llNotes'),'各自选课，共同点灯。搭档倒下时，在光圈里停留 1 秒能救起。触屏可分别拖动左右半屏。');
     text($('llGo'),'一起守灯　→');
   }
 }
 $('llRoute').onclick=e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;
   mode=Number(b.dataset.llMode);details();
 };
 $('llMajors').onclick=e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;
   role=Number(b.dataset.llRole);details();
 };
 $('llPairMajors').onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   buddy=Number(b.dataset.llBuddy);details();
 };
 return {
   setup(status,twin=false){peer=status;local=twin&&!online;details()},
   submit(){enter(local?{mode,major:role,buddy}:{mode:peer?.room?.options.mode??mode,major:role})}
 };
}

export function report($,g,side,badge,info){
 const won=g.reason==='clear',n=g.seats[side],m=majors[n.major],list=lessons(n);
 text($('llEyebrow'),routes[g.mode].name+'　／　'+m.name+' · '+m.title);
 text($('llHeading'),!g.over?'稍作休息':won?'满湖灯火':g.reason==='time'?'夜尽灯熄':'再接再厉');
 const prefix=badge?.first?'首次通关 · 流光满湖印章':badge?.best?'刷新纪录':won?'击退玄纸鳐':g.phase==='boss'?'纸鳐还剩 '+Math.ceil(100*g.foes[0].hp/g.foes[0].max)+'% 体力':'点亮 '+g.wave+' / '+routes[g.mode].lamps.length+' 盏灯';
 text($('llCaption'),prefix+'　·　'+clock(g.t)+(g.over?'　·　'+g.score+' 分':''));
 const entries=[['送回灯火',n.sent],['击退纸灵',n.kills],['释放绝技',n.casts],g.team?['救起搭档',n.saves]:['选修课',list.length]];
 $('llResults').innerHTML=entries.map(([k,v])=>`<span><b>${v}</b>${k}</span>`).join('');
 $('llList').innerHTML=list.map(i=>`<span>${icon(courses[i].icon)}${courses[i].name}</span>`).join('')+
   pairs.map(([name],i)=>n.c[2*i]&&n.c[2*i+1]?`<span class="llLinked">◆ ${name}</span>`:'').join('');
 const tip=!g.over?'移动会自动攻击。空格冲刺，E 释放绝技。点亮后按 1、2、3 选课。':won?
   (g.team?'同场共击退 '+g.kills+' 只纸灵。两人都同意后，可再守一场。':'每个专业分别通关一次，可集齐「流光满湖」金印。'):
   (g.phase==='boss'?'等红线快要重合时冲刺。沿纸鳐侧面绕行，尽量留在自动攻击范围内。':'先带几枚灯火回灯台，补充体力。冲刺穿过纸灵还能造成伤害。');
 text($('llAdvice'),tip);
 if(g.localPair){
   const q=g.seats[1];
   text($('llEyebrow'),'同屏　／　'+routes[g.mode].name+'　·　'+m.name+' × '+majors[q.major].name);
   $('llResults').innerHTML=g.seats.map((p,i)=>`<span><b>${p.sent}</b>${i+1}P 送回灯火</span><span><b>${p.kills}</b>${i+1}P 击退纸灵</span>`).join('');
   $('llList').innerHTML=g.seats.map((p,i)=>lessons(p).map(k=>`<span>${i+1}P　${icon(courses[k].icon)}${courses[k].name}</span>`).join('')).join('');
   text($('llAdvice'),g.over?'共同守灯 · 救起搭档 '+(q.saves+n.saves)+' 次 · 释放绝技 '+(q.casts+n.casts)+' 次':'1P 用 WASD、空格、E，2P 用方向键、回车、M。两个人都选好课程才继续。');
 }
 $('llMenu').hidden=!!info;
 text($('llStatus'),info?.error||(info?.yes?'等搭档确认…':info?.requested?'搭档已准备好':''));
 text($('llGo'),info?.yes?'已确认':g.over?'再守一局　→':'继续守灯　→');
 $('llGo').disabled=!!info?.yes;text($('llReturn'),'回到校园');
}

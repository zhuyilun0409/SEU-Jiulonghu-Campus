import {sites,caption} from './sites.js';
import {todo} from './watch.js';
import {dateSeed} from './ledger.js';

export const text=(node,s)=>{if(node.textContent!==s)node.textContent=s};
const names=['四站见习','八站夜班','每日同题','巡查档案'];
function child(parent,tag,s){
 const a=document.createElement(tag);a.textContent=s;parent.append(a);return a;
}
export function selection($,book,team,start,redraw){
 const files=$('nwFiles'),modes=$('nwModes'),buttons=[...modes.children],enter=$('nwStart');
 let mode=team||book.seen.length>=4?1:0,focus=0;
 modes.hidden=team;
 function open(status){
   const joined=status?.room&&status.side<0,pending=status?.pending||status?.seated;
   const daily=dateSeed(),score=mode===2?book.daily===daily?book.score:0:book.best;
   text($('nwPosterInfo'),team?'两人协作　/　共享记录':'已收录 '+book.seen.length+' / 32　·　完美夜班 '+book.perfect+' 次');
   text($('nwModeTitle'),team?'双人协查':names[mode]);
   text($('nwScore'),team?'8 站 · 120 秒':mode===0?'4 站 · 不限时':mode===3?'单站 · 不限时':(score?'最佳 '+score+' 分':'8 站 · 120 秒'));
   text($('nwCopy'),team?'你和搭档看同一处，各自放大、对照。用「标记」指给对方看，找到的变化和时间由两人共享。':
     ['从二楼中厅到 B303，先试着找线索。每个地方只有一处变化，点对就能前往下一站。','闭馆后巡查两层楼。120 秒内查完 8 站，每站可能有零到两处变化，漏掉的记在交接单里。',
      '今天的机位和变化固定。120 秒内查完 8 站，少用提示，试试能不能拿到更高分。','选一处回访。优先遇到还没收录的变化，找齐后可以随机复习。'][mode]);
   for(const [i,b] of buttons.entries())b.setAttribute('aria-pressed',String(mode===i));
   files.hidden=mode!==3;$('nwHow').hidden=mode===3;
   const guide=$('nwGuide');
   text(guide,mode===0?'找不到就看「线索」':'没有变化就「确认正常」');
   child(guide,'small',mode===0?'放大后可拖动画面，误报不扣时间。':'误报扣 4 秒，使用线索扣 6 秒。');
   if(mode===3){
     files.replaceChildren();
     for(const [i,s] of sites.entries()){
       const b=child(files,'button',s.name);
       child(b,'span',book.seen.filter(id=>id>>2===i).length+' / 4');
       b.setAttribute('aria-pressed',String(i===focus));b.onclick=()=>{focus=i;open();files.children[i].focus({preventScroll:true})};
     }
   }
   const picked=book.seen.filter(id=>id>>2===focus);
   const note=mode===3?(picked.length?picked.map(caption).join('　·　'):'本站尚无档案，完成回访即可收录。'):
    mode===2?'今日题号　'+daily:mode===0?'单人发现的变化会自动收入档案。':'连对有加分，全程零误报、零提示记为完美夜班。';
   text($('nwStatus'),status?.error||(
    team?joined?'搭档已发出邀请，加入后一起巡查。':pending?'已发出邀请，等一位同学加入。':status?.room?'两位同学正在巡查。':'同一好友房的另一位同学可以加入。':note));
   enter.disabled=!!pending||!!status?.room&&!joined;
   text(enter,team?(pending?'等待搭档':joined?'加入夜巡':'邀请搭档'):mode===3?'回访 · '+sites[focus].name:'开始巡查');
   redraw();
 }
 for(const [i,b] of buttons.entries())b.onclick=()=>{mode=i;open()};
 enter.onclick=()=>start(mode,focus);
 return {open,get mode(){return mode},choose(id,n=0){mode=id;focus=n}};
}
export function recap($,g,status,record,added){
 const peer=status?.name||'搭档',self=status?.side??0;
 const title=g.over?(g.won?g.mode===3?'档案已核对':g.mode===0?'见习完成':!g.tips&&!g.errors?'完美夜班':'交接完成':'巡查时间到'):'巡查暂停';
 text($('nwResultTitle'),title);
 text($('nwOverline'),g.team?'双人协查':names[g.mode]);
 text($('nwSummary'),g.pass+' / '+g.route.length+' 站　·　'+(g.time>=0?g.points+' 分　·　':'')+'误报 '+g.errors+' 次　·　线索 '+g.tips+' 次');
 const list=$('nwDetails');list.replaceChildren();
 for(const [stage,site] of g.route.entries()){
   if(stage>g.stage)break;
   const reports=g.reports.filter(r=>r.site===site);
   if(!g.over&&!reports.length)continue;
   const row=child(list,'div','');child(row,'b',sites[site].name);
   const line=reports.map(r=>r.id===-1?'确认正常':caption(r.id)).join('　·　');
   const lost=[];
   if(g.over&&!g.won&&stage===g.stage){
     for(let i=0;i<4;i++)if(todo(g)&1<<i)lost.push(caption(site*4+i));
     if(!g.masks[stage])lost.push('没有变化');
   }
   if(lost.length)row.className='nw-lost';
   child(row,'span',[line,lost.length?'未报　'+lost.join('　·　'):''].filter(Boolean).join('　/　'));
   child(row,'small',g.team?reports.map(r=>r.who===self?'我':'友').join('、'):lost.length?'未完':reports.some(r=>r.helped)?'提示':'✓');
 }
 list.hidden=!list.childElementCount;
 const tip=status?(status.yes?'已确认，等搭档回应。':status.requested?'搭档已准备好。':'')+'我 '+g.contrib[self]+' 次　·　'+peer+' '+g.contrib[1-self]+' 次':
   [added?'新增 '+added+' 条档案':'',record?'本场刷新最佳成绩':'',!g.over?'下一站前仍可按住对照观察。':g.mode!==3?'最佳连对 '+g.best+' 次':''].filter(Boolean).join('　·　');
 text($('nwResultHint'),tip||'可以回到档案选择其他地点。');
 $('nwMore').hidden=g.team;const next=$('nwResume');
 next.disabled=!!status?.yes;
 text(next,status?.yes?'等待搭档':g.over?g.mode===3?'再次回访':'再来一班':'继续巡查');
}

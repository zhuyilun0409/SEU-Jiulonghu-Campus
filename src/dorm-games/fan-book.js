import {face,label,escape as esc} from './art.js';
import {rank} from './deal.js';
import {scoreHand,settle} from './mcr.js';
import {examples,exampleByName,readExample,points,compareSource,listening,fanQuestions} from './fan-examples.js';
import {actions} from './mahjong.js';

const btn=(act,html,style='',id='',other='')=>`<button type="button" class="fb-${style}" data-dt="fb-${act}" data-fb="${id}" ${other}>${html}</button>`;
const close=()=>btn('close','×','close','','aria-label="关闭图鉴"');
const tile=id=>`<span title="${label(id,true)}" aria-label="${label(id,true)}">${face(id,true)}</span>`;
const money=s=>s.canWin?s.total+' 番':'差 '+(8-s.core)+' 番';
const round='东风圈　·　南家';
const flags=s=>[s.kong?s.self?'杠上补牌':'对手补杠':s.last?s.self?'牌墙末张':'最后一打':s.fourth?'明见三张':'',s.self?'自摸':'点和',
    s.flowers?'花牌 '+s.flowers+' 张':''].filter(Boolean).join('　·　');
const stripTile=(title,id)=>`<span class="fb-pair">${face(id,true)}<b>${title}</b></span>`;
function diagram(spec,showWin=true){
  const groups=spec.groups.map(group=>{
    const text=group.cards.map(id=>id!==spec.win?tile(id):showWin?
      `<span class="fb-new" title="和牌张">${tile(id)}</span>`:'<span class="fb-empty" aria-hidden="true">?</span>').join('');
    return `<span class="fb-pack ${group.type?'fb-open':''}">${group.type?'<small>'+actions[group.type]+'</small>':''}${text}</span>`;
  });
  return `<div class="fb-felt" aria-label="示例牌型">
    <div class="fb-hand">${groups.join('')}</div>
    <div class="fb-rule"><span>${round}</span><span>${showWin?'金框是和牌张':'去掉和牌张'}　·　原例 ${flags(spec)}</span></div>
  </div>`;
}
function scoring(row,score,self){
  const coin=settle(score.total,0,self?-1:1);
  const summary=score.canWin?`<b>和牌者 +${coin[0]}</b><span>${self?'其余三家各 '+coin[1]:'供牌者 '+coin[1]+'，另两家各 −8'}</span>`:
    `<b>未达 8 番</b><span>${score.flowers?'花牌不能补足起和番数':'牌型成立，基本番数仍不足'}</span>`;
  const award=score.fan.map(f=>`<span class="${f.name===row.name?'fb-main':''}">${f.name}${f.n>1?' × '+f.n:''} <b>${f.points}</b></span>`);
  return `<div class="fb-total" role="status"><div><small>整手计番</small>
     <strong>${score.total}<i>番</i></strong>${score.canWin&&score.flowers?'<small>'+score.core+' + 花牌 '+score.flowers+'</small>':''}</div>
     <div><div class="fb-points">${award.join('')}</div>
      <div class="fb-cash">${summary}</div></div></div>`;
}
const quick=['无番和','九莲宝灯','明暗杠'];
function entry(row){
  return btn('open',row.name,'entry',row.id);
}
function sections(query,value){
  const q=query.trim().replace(/\s+/g,'');
  const n=Number(q.replace(/番$/,''));
  const found=examples.filter(row=>(!value||row.points===value)&&(!q||row.points===n||row.name.includes(q)));
  if(!found.length)return '<div class="fb-blank">没有符合的番种。可以换个字，或选择全部番值。'+btn('clear','清空筛选','tag')+'</div>';
  return points.map(points=>{
    const list=found.filter(row=>row.points===points);
    return list.length?`<div class="fb-tier"><b>${points}<small>番</small></b><div>${list.map(entry).join('')}</div></div>`:'';
  }).join('');
}
function catalogue(query,value){
  return `<div class="fb-top"><div><small>国标麻将　/　81 个番种与明暗杠</small><h2>番种图鉴</h2></div>
    ${btn('quiz','认番五题　→','action')}${close()}</div>
    <div class="fb-filters"><input aria-label="查找番种" id="fbSearch" type="search" placeholder="查番种，例如清龙" value="${esc(query)}" maxlength="16" autocomplete="off" spellcheck="false">
     <select id="fbFilter" aria-label="按番值筛选"><option value="">全部番值</option>
     ${points.map(n=>`<option value="${n}" ${n===value?'selected':''}>${n} 番</option>`).join('')}</select></div>
    <div class="fb-quick" id="fbQuick" ${query||value?'hidden':''}>
     ${quick.map((name,i)=>btn('open',stripTile(name,[4*9,4*4,4*14][i])+'<small>'+['点和够，自摸反而不够？','看一眼九面听','明杠和暗杠一起怎么算？'][i]+'</small>','feature',exampleByName.get(name).id)).join('')}
    </div>
    <div class="fb-list" id="fbList">${sections(query,value)}</div>
    <small class="fb-mid">基本番数达到 8 番才能和，之后再加花牌。每手都按能计入的最高番结算。</small>`;
}

function details(row,s,choice){
  const original=scoreHand(s),both=compareSource(s);
  const current=choice===-1?original:both[choice];
  const incoming=choice===-1?s.self:!!choice;
  const hasSpecial=s.last||s.kong;
  const option=(i,name,result)=>btn('source',name+'　<b>'+money(result)+'</b>','source',i,'aria-pressed="'+(choice===i)+'"');
  return `<p class="fb-explain">${row.text}</p>
    <div class="fb-switch">${hasSpecial?option(-1,'原例',original):''}${both.map((score,i)=>option(i,
       (hasSpecial?'普通':'')+(i?'自摸':'点和'),score)).join('')}</div>
    ${scoring(row,current,incoming)}`;
}
function preview(spec,query){
  const {alternatives}=listening(spec);
  const a=alternatives.find(x=>x.r===query)||alternatives.find(x=>x.r===rank(spec.win));
  const option=(x)=>btn('wait',tile(x.win)+`<span><b>${label(x.win,true)}</b><small>${x.claim.canWin?x.draw.canWin?'两种均可':'只能点和':x.draw.canWin?'只能自摸':'不足 8 番'}</small></span>`,
    'wait',x.r,`aria-pressed="${x.r===a.r}" aria-label="试和${label(x.win,true)}"`);
  const note=(title,result)=>`<div><strong>${title}　${money(result)}</strong><small>${result.fan.map(f=>f.name+' '+f.points).join('、')}</small></div>`;
  return `<h3>${alternatives.length} 种来牌</h3><p class="fb-explain">点一张牌看点和、自摸的区别。这里按普通来牌算，不附加牌墙末张或开杠的情形。</p>
    <div class="fb-outs">${alternatives.map(option).join('')}</div>
    <div class="fb-pick" aria-live="polite">${tile(a.win)}<div>${note('点和',a.claim)}${note('自摸',a.draw)}</div></div>`;
}
function casePage(row,choice,peek,wait){
  const s=readExample(row);
  return `<div class="fb-top"><div>${btn('index','‹　番种图鉴','back')}</div>
      <small>${row.id+1} / ${examples.length}</small>${close()}</div>
    <div class="fb-name"><h2>${row.name}</h2><strong>${row.points} 番</strong>
      ${btn('peek',peek?'回到和牌':'看原来听什么','tag')}</div>
    ${diagram(s,!peek)}<div id="fbVariant">${peek?preview(s,wait):details(row,s,choice)}</div>
    <div class="fb-pages">${btn('prev','←　上一例','tag')}${btn('next','下一例　→','tag')}</div>`;
}


function question(set,i){
  const q=set[i],row=examples[q.id],spec=readExample(row),marked=q.chosen!==undefined;
  const correct=marked&&q.chosen===q.id;
  const opts=q.options.map(id=>{
    const cls=marked?(id===q.id?'fb-pass':id===q.chosen?'fb-miss':''):'';
    const mark=cls?(id===q.id?'✓　':'×　'):'';
    return btn('answer',mark+examples[id].name,'answer',id,marked?'disabled data-feedback="'+cls+'"':'');
  }).join('');
  return `<div class="fb-top">${btn('index','‹　返回图鉴','back')}<small>第 ${i+1} / 5 题</small>${close()}</div>
   <div class="fb-trail">${set.map((x,j)=>`<i class="${x.chosen===undefined?j===i?'here':'':x.id===x.chosen?'pass':'miss'}"></i>`).join('')}</div>
   <h2 class="fb-query">哪一项计入这手的最终得分？</h2>
   ${diagram(spec)}<div class="fb-options">${opts}</div>
   ${marked?`<div class="fb-reveal" role="status"><div><b>${correct?'答对了':'正确答案'}　·　${row.name} ${row.points} 番</b>
     ${btn('advance',i===4?'查看结果　→':'下一题　→','action')}</div>
     <p class="fb-explain">${row.text}</p>${scoring(row,scoreHand(spec),spec.self)}</div>`:
      '<p class="fb-explain">选一项后，展开整手番种。未标吃、碰或杠的牌均为手牌，按最高番的拆法判断。</p>'}`;
}

function recap(set){
  const count=set.filter(q=>q.chosen===q.id).length;
  const line=({id,chosen},j)=>btn('review',`<i>${j+1}</i><strong>${examples[id].name}</strong>
   <span>${chosen===id?'答对了':'你选了'+examples[chosen].name}</span><b>看牌例　›</b>`,'detail',id);
  return `<div class="fb-top">${btn('index','‹　番种图鉴','back')}${close()}</div>
   <div class="fb-result"><small>国标麻将　/　认番五题</small>
   <h2>答对 ${count} 题</h2><p>点开任意一题回看和牌前的听口。</p></div>
   <div class="fb-review">${set.map(line).join('')}</div>
   <div class="fb-pages">${btn('index','回到图鉴','tag')}${btn('quiz','再来五题　→','action')}</div>`;
}

export function fanBook(sheet,confirm){
  let page='list',id=0,choice=0,peek=false,wait,query='',value=0,offset=0,index=0,quiz,review=false;
  function showRow(which){
    const row=examples[which];
    if(!row)return;
    id=which;
    const s=readExample(row);
    choice=s.kong||s.last?-1:Number(s.self);wait=rank(s.win);peek=false;
    page='case';
  }
  function open(name){
    query='';value=offset=0;review=false;page='list';quiz=null;
    if(exampleByName.has(name))showRow(exampleByName.get(name).id);
  }
  function list(){
    page='list';quiz=null;review=false;
  }
  function mount(restore=false){
    sheet.innerHTML=page==='list'?catalogue(query,value):page==='case'?casePage(examples[id],choice,peek,wait):
      page==='quiz'?question(quiz,index):recap(quiz);
    sheet.focus({preventScroll:true});
    sheet.scrollTop=restore?offset:0;
    if(page==='list'){
      const input=sheet.querySelector('#fbSearch'),filter=sheet.querySelector('#fbFilter');
      function search(){
        query=input.value;value=Number(filter.value);
        sheet.querySelector('#fbQuick').hidden=!!(query||value);
        sheet.querySelector('#fbList').innerHTML=sections(query,value);
        sheet.scrollTop=0;
      }
      input.oninput=search;filter.onchange=search;
    }
    if(page==='case'&&review)sheet.querySelector('.fb-back').textContent='‹　五题结果';
  }
  function back(){
    if(page==='list')return false;
    if(page==='case'&&review){page='recap';review=false;mount();return true}
    list();mount(true);return true;
  }
  function act(action,which){
    const i=Number(which);
    if(action==='index'){back();return}
    if(action==='quiz'){
      if(page==='list')offset=sheet.scrollTop;
      page='quiz';quiz=fanQuestions();index=0;review=false;
    }else if(action==='open'||action==='review'){
      if(!examples[i])return;
      if(page==='list')offset=sheet.scrollTop;
      review=page==='recap';showRow(i);
    }else if(action==='clear'){query='';value=offset=0}
    else if(page==='case'){
      if(action==='next'||action==='prev')showRow((id+examples.length+(action==='next'?1:-1))%examples.length);
      else if(action==='peek')peek=!peek;
      else if(action==='source'||action==='wait'){
        const attr=action==='source'?'.fb-source':'.fb-wait';
        const old=sheet.scrollTop;
        const focus=sheet.querySelector(attr+':focus-visible');
        if(action==='source')choice=i;else wait=i;
        const row=examples[id],s=readExample(row);
        sheet.querySelector('#fbVariant').innerHTML=peek?preview(s,wait):details(row,s,choice);
        sheet.scrollTop=old;
        if(focus)sheet.querySelector(attr+'[aria-pressed="true"]').focus({preventScroll:true});
        return;
      }else return;
    }else if(page==='quiz'){
      const q=quiz[index];
      if(action==='answer'&&q.chosen===undefined&&q.options.includes(i)){
        q.chosen=i;
        if(i===q.id)confirm?.();
        const old=sheet.scrollTop;
        mount();
        const button=sheet.querySelector('[data-dt="fb-advance"]');
        sheet.scrollTop=old;button.focus({preventScroll:true});button.scrollIntoView({block:'nearest'});
        return;
      }
      if(action==='advance'&&q.chosen!==undefined){
        if(index===4)page='recap';else index++;
      }else return;
    }else return;
    mount();
  }
  return {mount,open,act,back};
}

import {bindings,groups,rows,scenes,explain,mouseHints} from './keymap.js';

function element(parent,tag,text,cls){
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  parent.append(node);
  return node;
}

export function keyboard($){
  const keyboard=$('keyboard'),tabs=$('scenes'),legend=$('legend');
  const keys=new Map(),modes=new Map();
  let current,selected,actions;
  for(const [key,name] of Object.entries(groups))element(legend,'span',name,key);
  for(const [id,[name]] of Object.entries(scenes)){
    const b=element(tabs,'button',name);
    b.dataset.scene=id;
    b.onclick=()=>show(id);
    modes.set(id,b);
  }
  const apple=/Mac|iPhone|iPad/i.test(navigator.platform);
  for(const [index,line] of rows.entries()){
    const row=element(keyboard,'div',null,'line');
    let arrows;
    for(const [code,name,unit] of line){
      if(code==='ArrowUp')arrows=element(row,'div',null,'vertical');
      const place=code==='ArrowUp'||code==='ArrowDown'?arrows:row;
      const info=bindings[code];
      const tag=code.startsWith('Meta')&&!apple?'Win':code.startsWith('Alt')&&apple?'⌥':name;
      const b=element(place,info?'button':'span',null,'key '+(info?.group||'unused'));
      b.style.setProperty('--size',unit);
      b.dataset.code=code;
      element(b,'b',tag);
      const caption=element(b,'small');
      if(!info)b.setAttribute('aria-hidden','true');
      else{
        b.onclick=()=>inspect(code);
        b.onfocus=()=>{if(b.matches(':focus-visible'))inspect(code)};
      }
      if(index===0||unit>=2)b.classList.add('wide');
      keys.set(code,{b,tag,caption,info});
    }
  }
  function inspect(code){
    const key=keys.get(code);
    if(!key)return false;
    const {b,tag,info,caption}=key;
    if(selected){selected.classList.remove('selected');selected.removeAttribute('aria-current')}
    selected=b;b.classList.add('selected');
    if(info)b.setAttribute('aria-current','true');
    $('inspectCap').textContent=tag;
    $('inspectCap').classList.toggle('long',tag.length>3);
    $('inspectLabel').textContent=key.liveLabel||(info?caption.textContent:'未分配');
    $('inspectHint').textContent=key.explanation||'这个键没有对应的游戏操作。';
    $('inspectGroup').textContent=info?(b.classList.contains('dim')?'其他场景':groups[key.group]):'';
    return true;
  }
  function show(scene,desk=actions){
    actions=desk;
    current=scenes[scene]?scene:'all';
    keyboard.dataset.mode=current;
    const [line,extra]=mouseHints[current]||mouseHints.all;
    $('mouseHint').replaceChildren(line,document.createElement('br'),extra);
    for(const [id,b] of modes)b.setAttribute('aria-pressed',String(id===current));
    for(const [code,key] of keys){
      const {b,tag,info,caption}=key;
      if(!info)continue;
      key.group=current==='desk'&&code==='KeyR'?'campus':info.group;
      if(code==='KeyR'){
        b.classList.toggle('campus',key.group==='campus');
        b.classList.toggle('power',key.group==='power');
      }
      const indoor=current==='desk'&&actions;
      const active=(current==='all'||info.modes.includes(current))&&!(indoor&&actions[code]==='');
      b.classList.toggle('dim',!active);
      const liveLabel=indoor&&actions[code];
      key.liveLabel=liveLabel;
      key.explanation=explain(code,current,liveLabel);
      const label=info.changes[current]||info.label;
      caption.textContent=liveLabel&&[...liveLabel].length<=3?liveLabel:label;
      b.setAttribute('aria-label',(code==='Backspace'?'退格':tag)+' · '+(liveLabel||label));
      b.title=key.explanation;
    }
    inspect(scenes[current][1]);
  }
  return {show,inspect};
}

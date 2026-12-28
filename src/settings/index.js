import {createElement,Keyboard,SlidersHorizontal,Mouse,MousePointer2,X,Monitor,Clock3,Volume2,Leaf,Activity,RotateCcw,Settings,Type,Check,Layers,Sparkles} from 'lucide';
import {defaults,deviceOptions,cleanOptions,initialType,typefaces,playOptions} from './preferences.js';
import {isShortcut} from './keymap.js';
import {keyboard} from './keyboard.js';
import style from './sheet.css';

function icon(shape){
  const svg=createElement(shape);
  svg.setAttribute('aria-hidden','true');
  return svg.outerHTML;
}
const switches=[
  ['walkSaver',Leaf,'漫游限帧','在校园里最高 30 FPS，进入比赛和小游戏后恢复所选帧率。'],
  ['idleSaver',Leaf,'静止时省电','停下 4 秒后降至 15 FPS，移动时恢复。'],
  ['adaptiveScale',Monitor,'动态分辨率','持续掉帧时降低三维画面的分辨率，流畅后逐步恢复。文字和按钮保持清晰。'],
  ['stats',Activity,'显示帧率','按 F3 切换。三维画面降低分辨率后，帧率旁会显示当前比例。'],
  ['bubbleStats',Activity,'泡泡糖连跳提示','连续踩中泡泡时显示连跳次数和最高点，落地后自动淡出。'],
  ['motion',Sparkles,'界面动效','地图展开与日志翻页。系统开启「减少动态效果」时停用。'],
  ['duelFlash',Sparkles,'减弱战斗闪光','降低异能光晕和受击闪光，保留招式轨迹和提示。'],
  ['duelShake',Monitor,'异能对决镜头震动','关闭后，命中时镜头保持稳定。'],
];
const sliders=[
  ['masterVolume','主音量','控制全部游戏声音'],
  ['ambienceLevel','校园环境','风雨、鸟鸣、喷泉和校园人声'],
  ['stepVolume','脚步声','行走、跑步和冲刺'],
  ['actionLevel','动作音效','跳跃落地、入水、车辆和道具'],
  ['cueLevel','提示音','比赛、界面操作和任务完成']
];
function toggle(name,glyph,title,hint){
  return `<button role="switch" aria-label="${title}" data-option="${name}">
    ${icon(glyph)}<span><strong>${title}</strong><span>${hint}</span></span><i></i>
  </button>`;
}
const local=typeof __LOCAL_MENU__!=='undefined'&&__LOCAL_MENU__;
const choices=[
  ['quality',Monitor,'画质',[[0,'轻量'],[1,'均衡'],[2,'精细']],'画面卡顿时，试试轻量画质。'],
  ...(local?[['textures',Layers,'材质',[[0,'标准'],[1,'高清']],'']]:[]),
  ['renderCap',Monitor,'3D 分辨率上限',[[0,'按画质'],[1080,'1080p'],[720,'720p']],'按像素总数限制渲染。设备发热可试 720p，界面和校园快拍保持原精度。'],
  ['frameLimit',Clock3,'帧率上限',[[30,'30 FPS'],[60,'60 FPS'],[0,'不限帧']],'30 FPS 更省电，60 FPS 转动视角更流畅。']
];
const safeStart={quality:0,frameLimit:30,idleSaver:true};

// A shadow tree isolates the controls from the different title, HUD and web
// stylesheets. The game explicitly registers this dialog with its render clock.
export function createSettings(key,{quality=1}={}){
  const preferences=deviceOptions(key);
  const standard={...defaults,quality};
  let problem='',astc=null;
  const absent=local&&window.materialPack===false;
  if(absent)preferences.ready.then(()=>{if(preferences.values.textures)preferences.change({textures:0})});
  function setType(){
    const font=preferences.values.typeface??initialType;
    if(font==='system')delete document.documentElement.dataset.typeface;
    else document.documentElement.dataset.typeface=font;
  }
  const host=document.createElement('div');
  function setMotion(){
    const still=preferences.values.motion===false;
    document.documentElement.toggleAttribute('data-still-ui',still);
    host.toggleAttribute('data-still-ui',still);
  }
  preferences.ready.then(()=>{setType();setMotion()});
  host.id='gameSettings';
  document.body.append(host);
  const root=host.attachShadow({mode:'open'});
  const $=id=>root.getElementById(id);
  root.innerHTML=`<style>${style}</style><dialog id="settingsDialog" aria-labelledby="optionsTitle">
    <header>
      <h2 id="optionsTitle" tabindex="-1" autofocus>${icon(Settings)}设置</h2>
      <nav aria-label="设置分类">
        <button id="keyboardTab" aria-controls="keyboardPage">${icon(Keyboard)}键盘概览</button>
        <button id="typeTab" aria-controls="typePage">${icon(Type)}界面字体</button>
        <button id="displayTab" aria-controls="displayPage">${icon(SlidersHorizontal)}画面与声音</button>
      </nav>
      <button id="closeSettings" aria-label="关闭设置" title="关闭设置 · Esc">${icon(X)}</button>
    </header>
    <div id="pages">
      <section id="keyboardPage" aria-label="键盘概览">
        <div class="modes"><div id="scenes" role="group" aria-label="按场景查看"></div>
          <span class="tip">${icon(MousePointer2)}按键或点选键帽查看用法</span>
        </div>
        <div id="keyboard" role="group" aria-label="游戏键盘"></div>
        <div id="legend" aria-hidden="true"></div>
        <div id="details">
          <div id="inspect" role="status" aria-atomic="true">
            <kbd id="inspectCap"></kbd>
            <div><h3><span id="inspectLabel"></span><small id="inspectGroup"></small></h3><p id="inspectHint"></p></div>
          </div>
          <div id="mouse"><div>${icon(Mouse)}</div><div>
            <h3>鼠标操作</h3>
            <p id="mouseHint"></p>
          </div></div>
        </div>
      </section>
      <section id="typePage" aria-label="界面字体" hidden>
        <div id="fontChoices" role="group" aria-label="选择日常界面字体">
          ${Object.entries(typefaces).map(([id,name])=>`
          <button class="sample" data-type="${id}" aria-label="${name}">
            <span class="typeName">${name}${id===initialType?'<em>默认</em>':''}<i>${icon(Check)}</i></span>
            <span class="sampleCopy" style="font-family:var(--ui-${id})">
              <strong>前往健雄书院</strong>
              <span>带上报到单，到一楼找老师领钥匙。</span>
            </span>
          </button>`).join('')}
        </div>
        <p id="typeHint" role="status"></p>
      </section>
      <section id="displayPage" aria-label="画面与声音" hidden>
        <div class="options">
          <div class="choiceList">${choices.map(([name,glyph,title,items,hint])=>`
            <div role="group" aria-label="${title}">
              <h3>${icon(glyph)}${title}</h3>
              <div class="choices">${items.map(([value,text])=>`<button data-option="${name}" data-value="${value}">${text}</button>`).join('')}</div>
              <p data-help="${name}">${hint}</p>
            </div>`).join('')}
            <div class="switchList">${switches.map(item=>toggle(...item)).join('')}</div>
          </div>
          <div id="mixer" role="group" aria-label="音量调节">
            <div class="switchList">${toggle('sound',Volume2,'游戏声音','关闭声音会保留各项音量。')}</div>
            ${sliders.map(([name,title,hint])=>`<div class="level">
              <label for="${name}">${title}</label><output for="${name}" id="${name}Value"></output>
              <p id="${name}Hint">${hint}</p>
              <input id="${name}" data-level="${name}" aria-describedby="${name}Hint" type="range" min="0" max="100" step="1">
            </div>`).join('')}
          </div>
        </div>
        <div class="apply"><p id="saveHint" role="status"></p><button id="defaultSettings">${icon(RotateCcw)}恢复默认</button></div>
      </section>
    </div>
  </dialog>`;
  const dialog=$('settingsDialog'),board=keyboard($);
  const controls=[...root.querySelectorAll('[data-option]')];
  let page,live={},limited=false,usingTab=false;
  dialog.addEventListener('pointerdown',()=>{usingTab=false});
  function select(section){
    page=section;
    for(const name of ['keyboard','type','display']){
      $(name+'Page').hidden=section!==name;
      $(name+'Tab').setAttribute('aria-pressed',String(section===name));
    }
    $('pages').scrollTop=0;
  }
  function displayLevel(input){
    const text=input.value+'%';
    $(input.id+'Value').value=text;
    input.setAttribute('aria-valuetext',text);
  }
  function sync(){
    const options={...standard,...preferences.values,...cleanOptions(live.state),...(limited?safeStart:{})};
    for(const [name] of sliders){
      $(name).value=options[name];
      displayLevel($(name));
    }
    for(const b of controls){
      const {option,value}=b.dataset;
      if(value===undefined)b.setAttribute('aria-checked',String(options[option]));
      else b.setAttribute('aria-pressed',String(options[option]===Number(value)));
      b.disabled=limited&&Object.hasOwn(safeStart,option)||absent&&option==='textures'&&value==='1';
    }
    if(local){
      const hint=root.querySelector('[data-help="textures"]');
      const size=['1K','2K','4K'][options.quality];
      hint.classList.toggle('warn',!!problem||absent);
      hint.textContent=absent?'未找到高清包。请把 packs 放在游戏旁并重新打开。':problem||
        (!options.textures?'标准材质已内置，高清材质按距离加载。':
          astc===false?'当前设备使用兼容贴图，最高 512 px。':
          astc?'已开启高清材质，当前画质最高 '+size+'。':'按距离加载，支持 ASTC 的设备最高可用 '+size+'。');
    }
    const face=preferences.values.typeface??initialType;
    for(const option of root.querySelectorAll('[data-type]'))option.setAttribute('aria-pressed',String(option.dataset.type===face));
    $('typeHint').classList.toggle('warn',preferences.failed);
    $('typeHint').textContent=preferences.failed?'本机设置暂时无法保存。当前字体可在本次游戏中使用。':
      '已选用'+typefaces[face]+'。菜单、任务、对话和手机会同步更换，校名和建筑题字保持原样。';
    $('saveHint').classList.toggle('warn',preferences.failed);
    $('saveHint').textContent=preferences.failed?'无法保存本机设置，本次更改仅在当前游戏中生效。':
      limited?'省内存模式以轻量画质和 30 FPS 启动。可在首页切换模式。':
      live.lightMode?'修改立即生效。下次用省内存模式进入时，画质和帧率会回到轻量、30 FPS。':
      live.state?'修改立即生效，所有本机档案共用。':'修改会自动保存在本机，进入校园后生效。';
  }
  async function change(patch){
    const saved=preferences.change(patch);
    if(patch.typeface)setType();
    if(patch.motion!==undefined)setMotion();
    live.apply?.(patch);
    sync();
    await saved;
    sync();
  }
  for(const b of controls)b.onclick=()=>{
    const {option,value}=b.dataset;
    change({[option]:value===undefined?b.getAttribute('aria-checked')!=='true':Number(value)});
  };
  for(const [name] of sliders){
    const slider=$(name);
    slider.oninput=()=>{
      displayLevel(slider);
      live.apply?.({[name]:slider.valueAsNumber});
    };
    slider.onchange=()=>change({[name]:slider.valueAsNumber});
  }
  $('defaultSettings').onclick=()=>change(limited?{sound:standard.sound,stats:standard.stats,motion:standard.motion,...playOptions}:standard);
  $('keyboardTab').onclick=()=>select('keyboard');
  $('displayTab').onclick=()=>select('display');
  $('typeTab').onclick=()=>select('type');
  for(const b of root.querySelectorAll('[data-type]'))b.onclick=()=>change({typeface:b.dataset.type});

  function close(){
    dialog.close();
    live={};
  }
  $('closeSettings').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close()};
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const box=dialog.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)close();
  };
  // Use capture to keep shortcuts (including numeric travel and keyup-to-fire)
  // out of the simulation, while retaining system shortcuts and Tab navigation.
  function input(e){
    if(!dialog.open)return;
    e.stopImmediatePropagation();
    if(e.type!=='keydown'||(e.ctrlKey&&e.code!=='ControlLeft')||e.metaKey||e.altKey||e.isComposing)return;
    if(e.code==='Escape'||isShortcut(e)){
      e.preventDefault();
      if(!e.repeat)close();
      return;
    }
    if(e.code==='Tab'){usingTab=true;return}
    if(page!=='keyboard'||e.code==='Enter')return;
    if(e.code==='Space'&&usingTab&&root.activeElement?.matches('button'))return;
    usingTab=false;
    if(!e.repeat&&board.inspect(e.code))e.preventDefault();
    if(e.code==='Space'||e.code.startsWith('Arrow')||e.code==='Backspace'||e.code==='F3')e.preventDefault();
  }
  addEventListener('keydown',input,true);
  addEventListener('keyup',input,true);
  function open(context={}){
    if(dialog.open)return;
    live=context;limited=!!context.limited;usingTab=false;
    board.show(context.scene||'all',context.desk);
    sync();select(context.audio?'display':'keyboard');
    dialog.showModal();
    $('pages').scrollTop=0;
  }
  function materials(supported,error=''){
    astc=supported;problem=error;
    if(dialog.open)sync();
  }
  return {dialog,open,preferences,materials};
}

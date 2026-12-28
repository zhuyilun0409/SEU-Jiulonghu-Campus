import {bindFullscreen} from '../fullscreen.js';
import {bindGuide} from './guide.js';
import {roomLobby} from '../online/lobby.js';
import {showRunner} from '../loading.js';
import {createSettings} from '../settings/index.js';
import {isShortcut} from '../settings/keymap.js';
import {createElement,Gamepad2,Settings,Keyboard,Mail,MailOpen,Feather,FolderOpen,BookOpen,Monitor,Check,Search,GraduationCap,
  ArrowLeft,ArrowRight,ChevronRight,Clock3,Users,LockKeyhole,LockKeyholeOpen,Eye,EyeOff} from 'lucide';
import image from '../../assets/title/campus-lawn.jpg';
import male from '../../assets/title/male.jpg';
import female from '../../assets/title/female.jpg';
import wordmark from '../../web/art/wordmark.svg';
import style from './menu.css';
import screen from './screen.html';
import {schools,schoolName,defaults,normalizeName,validName} from '../identity.js';
import {studentLibrary} from './storage.js';
import {brief} from '../handset/model.js';

const icons={Gamepad2,Settings,Keyboard,Mail,MailOpen,Feather,FolderOpen,BookOpen,Monitor,Check,Search,GraduationCap,ArrowLeft,ArrowRight,ChevronRight,Clock3,Users,LockKeyhole,LockKeyholeOpen,Eye,EyeOff};
const portraits={male,female};
const icon=name=>{
  const svg=createElement(icons[name]);
  svg.setAttribute('aria-hidden','true');
  return svg;
};
function add(parent,tag,text,cls){
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  if(cls)el.className=cls;
  parent.append(el);
  return el;
}
function chapter(item){
  const term=item.term;
  if(!term||term.stage<3)return ['开学第一天','前往健雄书院','入住桃八'][term?.stage||0];
  try{return brief(term)||'校园生活'}catch{return '校园生活'}
}
function dateStamp(value){
  if(!value)return '旧版进度';
  const d=new Date(value),two=n=>String(n).padStart(2,'0');
  return d.getFullYear()+'.'+two(d.getMonth()+1)+'.'+two(d.getDate())+'  '+two(d.getHours())+':'+two(d.getMinutes());
}
const cleanQuery=s=>s.replace(/\s/g,'').toLowerCase();
export async function title(key,launch,{hosted=false,online=true,invitation=''}={}){
  const library=studentLibrary(key);
  const host=add(document.body,'div');host.id='titleScreen';
  const root=host.attachShadow({mode:'open'});
  add(root,'style',style);
  const view=add(root,'div');view.innerHTML=screen;view.tabIndex=-1;view.inert=true;
  const $=id=>root.getElementById(id);
  for(const el of root.querySelectorAll('[data-symbol]'))el.replaceWith(icon(el.dataset.symbol));
  bindFullscreen($('titleWide'));
  $('scenery').src=image;
  $('mark').innerHTML=wordmark.replace('#fff9e8','currentColor');
  $('storageTip').textContent=window.webkit?.messageHandlers?.studentFiles?'档案存放在应用旁的存档文件夹中。移动游戏时，请把文件夹一起带走。':'档案仅保存在本机当前浏览器。清理网站数据、移动文件或更换浏览器，可能会使进度不可用。';
  for(let i=0;i<7;i++){
    const leaf=add($('breeze'),'i');
    leaf.style.cssText='left:'+(33+i*10)+'%;animation-delay:-'+(i*3.63)+'s;animation-duration:'+(13+(i*7)%9)+'s';
  }
  const covered=[...document.body.children].filter(e=>e!==host&&!e.inert&&e.tagName!=='SCRIPT');
  for(const e of covered)e.inert=true;
  const settings=createSettings(key);
  const previousTouch=document.body.style.touchAction;
  document.body.style.touchAction='auto';
  let page='titleHome',pending=false,items=[],broken=0,unavailable=false,source='create';
  let gender='male',schoolId='wjx',lastSuggested=defaults.male;
  const input=$('studentName'),avatars=[...root.querySelectorAll('[data-avatar]')];
  const lobby=online&&roomLobby({$,root,portraits,hosted,launch:session=>enter(()=>session)});
  if(online)$('online').onclick=()=>show('onlinePage');
  else{
    $('online').hidden=true;
    $('onlinePage').remove();
    for(const el of root.querySelectorAll('[data-rooms]'))el.hidden=true;
  }
  if(hosted){
    $('roomsGuide').textContent='在电脑上打开邀请链接，或粘贴 10 位房间码。建房可选免密码或需要密码。邀请链接不含密码，请私下另发。最后一人离开后房间关闭。';
    $('textureGuide').textContent='网页版使用标准材质，在「设置 → 画面与声音」可选轻量、均衡或精细画质。';
    const foot=root.querySelector('.foot');
    add(foot,'span');
    add(foot,'a','轻量试玩').href='./mobile/';
  }
  function alert(text=''){
    $('alert').textContent=text;$('alert').hidden=!text;
  }
  function focus(id){$(id).focus({preventScroll:true})}
  function show(id){
    if(pending)return;
    alert();
    if(page==='onlinePage')lobby.cancel();
    page=id;
    for(const section of root.querySelectorAll('section'))section.hidden=section.id!==id;
    $('desk').dataset.page=id;$(id).scrollTop=0;
    if(id==='titleHome'){
      const recent=items[0];
      $('resume').hidden=!recent;
      $('activityShortcut').hidden=!recent;
      if(recent)$('activityStudent').textContent='最近档案  ·  '+recent.profile.name;
      if(recent)$('recent').textContent=recent.profile.name+'  ·  '+chapter(recent);
      const current=recent?'resume':'create';
      for(const option of root.querySelectorAll('nav button'))option.classList.toggle('first',option.id===current);
      view.focus({preventScroll:true});
      if(unavailable)alert('无法读取本机存储，请检查浏览器设置或存档目录权限。');
      else if(broken)alert('有 '+broken+' 份存档暂时无法读取，原数据已保留。');
    }else if(id==='onlinePage')lobby.focus();
    else if(id==='schoolsPage'){
      $('query').value='';listSchools();focus('query');
      $('schoolList').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
    }else if(id==='loadPage'){
      records();$(id).querySelector('.back').focus({preventScroll:true});
    }else if(id==='guidePage')$(id).querySelector('.back').focus({preventScroll:true});
  }
  function back(){
    if(pending)return;
    if(page==='schoolsPage'){show('createPage');focus('schoolButton');return}
    if(page==='titleHome')return;
    if(page==='createPage'&&source==='load'){show('loadPage');focus('another');return}
    const from=page==='onlinePage'?'online':page==='loadPage'?'load':page==='guidePage'?'guide':source;
    show('titleHome');focus(from);
  }
  for(const b of root.querySelectorAll('.back'))b.onclick=back;
  function updateName(validate=false){
    const name=normalizeName(input.value),count=[...name].length;
    $('count').textContent=count+' / 12';
    const hint=count>12?'名字最多 12 个字符':!name?'请填写角色姓名':'请以文字或数字开头，可使用空格、间隔号、点、短横线和下划线';
    const bad=!validName(name);
    $('nameHint').textContent=hint;
    $('nameHint').hidden=!bad||(!validate&&count===0);
    input.setAttribute('aria-invalid',String(!$('nameHint').hidden));
    return !bad;
  }
  input.oninput=()=>updateName();
  function choose(value){
    if(!input.value.trim()||input.value===lastSuggested)input.value=defaults[value];
    lastSuggested=defaults[value];gender=value;
    for(const b of avatars)b.setAttribute('aria-pressed',String(b.dataset.avatar===gender));
    updateName();
  }
  for(const b of avatars){
    b.querySelector('img').src=portraits[b.dataset.avatar];
    b.onclick=()=>choose(b.dataset.avatar);
  }
  function newGame(from){
    source=from;
    $('createPage').querySelector('.back').setAttribute('aria-label',from==='load'?'返回存档列表':'返回标题');
    input.value='';choose('male');schoolId='wjx';
    $('schoolName').textContent=schoolName({schoolId});
    show('createPage');avatars[0].focus({preventScroll:true});
  }
  function listSchools(){
    const q=cleanQuery($('query').value),body=$('schoolList');
    body.replaceChildren();body.scrollTop=0;
    const matches=schools.filter(row=>row.some(s=>cleanQuery(s).includes(q)));
    if(q){
      const exact=([id,label,aliases])=>[id,label,...aliases.split(' ')].some(s=>cleanQuery(s)===q);
      matches.sort((a,b)=>Number(exact(b))-Number(exact(a)));
    }
    $('found').textContent=matches.length+' 个院系';
    if(!matches.length)add(body,'p','没有匹配的院系，换个关键词试试。','empty');
    for(const [id,label] of matches){
      const b=add(body,'button',label);b.dataset.school=id;
      b.setAttribute('aria-pressed',String(id===schoolId));
      if(id===schoolId)b.append(icon('Check'));
      b.onclick=()=>{
        schoolId=id;$('schoolName').textContent=label;
        show('createPage');focus('schoolButton');
      };
    }
  }
  $('schoolButton').onclick=()=>show('schoolsPage');
  $('query').oninput=listSchools;
  function records(){
    const list=$('records');list.replaceChildren();
    $('total').textContent=items.length+' 份档案';
    if(!items.length){
      const empty=add(list,'div','','empty');empty.append(icon('Mail'));
      add(empty,'h3',broken||unavailable?'暂无可读取的档案':'还没有存档');
      if(!broken&&!unavailable)add(empty,'p','创建新游戏，第一份档案就会出现在这里。');
    }
    for(const [i,item] of items.entries()){
      const {profile,location,id}=item;
      const b=add(list,'button','','slot');b.dataset.slot=id;
      const img=add(b,'img');img.alt=profile.gender==='female'?'女生':'男生';img.src=portraits[profile.gender];
      const info=add(b,'span');
      const title=add(info,'strong',profile.name);
      if(item.legacy||!i)add(title,'em',item.legacy?'旧版存档':'最近');
      add(info,'span',schoolName(profile));
      const switched=item.gender&&item.gender!==profile.gender?item.names[item.gender]:'';
      add(info,'span',[chapter(item),location,switched&&'当前为'+switched].filter(Boolean).join(' · '));
      const time=add(info,'small',dateStamp(item.savedAt));time.prepend(icon('Clock3'));
      b.append(icon('ChevronRight'));
      b.onclick=()=>enter(()=>library.open(id));
    }
    if(broken)add(list,'p','有 '+broken+' 份记录无法读取，已保留原数据。');
    $('protection').textContent=unavailable?'本地存储不可用，请检查权限。':items.some(i=>i.legacy)?
      '首次读取旧版存档时会自动复制进度和相册，原档保留。':'各档案独立保存进度和相册。创建新游戏不会覆盖已有存档。';
  }
  async function enter(open){
    if(pending)return;
    pending=true;alert();
    $('desk').setAttribute('aria-busy','true');
    let session;
    try{session=await open()}
    catch(e){
      pending=false;$('desk').removeAttribute('aria-busy');
      alert(e?.name==='QuotaExceededError'?'存储空间不足，已有进度仍保留。':e?.message?.startsWith('这份存档')?e.message:'无法打开本地档案。请检查存储权限和可用空间。');
      if(window.smokeTest)window.bootError=String(e);
      return;
    }
    const name=session.saved.profile.name;
    $('greeting').textContent=session.room?name+'，一起去逛校园吧':name+'，欢迎'+(session.saved.term?'回来':'来到九龙湖');
    $('arrivalTip').textContent=session.room?'按回车键打开好友房，邀请同学一起玩。':
      session.activities?'在「同屏」里选一项活动，一台电脑就能两个人玩。':
      '按 Shift + O 打开课余活动，按 M 查看校园地图。';
    const stages=['打开校园档案','展开校园地图','连接九曲桥与湖岸','铺设校园道路','布置桃园与银杏林','准备两位主角','调整光影与视角'];
    const progress=n=>{
      $('arrivalStep').textContent=stages[n-1];
      $('stepNumber').textContent='0'+n+' / 0'+stages.length;
    };
    if(!hosted)progress(1);
    showRunner(session.saved.gender,host);
    $(page).hidden=true;$('desk').dataset.page='waiting';$('waiting').hidden=false;
    // A hidden WKWebView can suspend animation frames. Yield for a paint
    // while still allowing the game to start when the window is occluded.
    await new Promise(done=>{
      const timer=setTimeout(done,120);
      requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(timer);done()}));
    });
    document.body.style.touchAction=previousTouch;
    for(const e of covered)e.inert=false;
    // Leave the illustration in place while WebGL prepares the first frame.
    const boot=document.getElementById('boot');
    const observer=new MutationObserver(()=>{
      if(!boot.isConnected||boot.innerText.includes('加载失败')){
        observer.disconnect();
        if(boot.isConnected||matchMedia('(prefers-reduced-motion: reduce)').matches){host.remove();return}
        // Let the last stride finish over the live scene without blocking input.
        host.inert=true;
        host.animate([{opacity:1,offset:.5},{opacity:0}],420).finished.finally(()=>host.remove());
      }
    });
    observer.observe(document.body,{childList:true});
    observer.observe(boot,{childList:true,subtree:true});
    root.activeElement?.blur();
    try{launch({...session,settings,progress})}catch(e){
      observer.disconnect();host.remove();window.bootError=e.message;
      boot.textContent='加载失败，已保留档案。';
      const retry=add(boot,'button','返回标题','action');retry.onclick=()=>location.reload();
      console.error(e);
    }
  }
  $('create').onclick=()=>newGame('create');
  $('another').onclick=()=>newGame('load');
  $('load').onclick=()=>show('loadPage');
  bindGuide($,{online,hosted});
  $('guide').onclick=()=>show('guidePage');
  $('settings').onclick=$('guideKeys').onclick=()=>{if(!pending)settings.open()};
  $('resume').onclick=()=>items[0]&&enter(()=>library.open(items[0].id));
  $('activityShortcut').onclick=()=>items[0]&&enter(async()=>({...await library.open(items[0].id),activities:true}));
  $('enroll').onsubmit=e=>{
    e.preventDefault();
    if(pending||page!=='createPage')return;
    if(!updateName(true)){focus('studentName');return}
    enter(()=>library.create({name:input.value,gender,schoolId}));
  };
  root.addEventListener('keydown',e=>{
    if(e.isComposing||e.keyCode===229||pending)return;
    if(isShortcut(e)){e.preventDefault();if(!e.repeat)settings.open();return}
    if(e.key==='Escape'){e.preventDefault();back();return}
    if(e.target===view&&page==='titleHome'&&e.key==='Enter'){
      e.preventDefault();root.querySelector('nav .first').click();return;
    }
    if(page==='schoolsPage'&&e.target===$('query')&&e.key==='Enter'){
      e.preventDefault();$('schoolList').querySelector('button')?.click();return;
    }
    const group=page==='titleHome'?'nav button':page==='schoolsPage'?'#schoolList button':page==='loadPage'?'.slot':null;
    if(page==='createPage'&&avatars.includes(e.target)&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();const b=avatars.find(a=>a!==e.target);b.focus();b.click();return;
    }
    if(group&&['ArrowUp','ArrowDown'].includes(e.key)){
      const buttons=[...root.querySelectorAll(group)].filter(b=>!b.hidden);
      if(!buttons.length)return;
      e.preventDefault();
      const index=buttons.indexOf(root.activeElement),step=e.key==='ArrowUp'?-1:1;
      buttons[(index<0?(step===1?0:buttons.length-1):(index+step+buttons.length)%buttons.length)].focus();
    }
  });
  try{({items,broken}=await library.list())}catch{unavailable=true}
  await settings.preferences.ready;
  view.inert=false;show('titleHome');
  if(online&&invitation){
    $('invitation').value=invitation;$('joinRoom').click();show('onlinePage');
  }else if(window.roomTest&&online){
    $('online').click();
    if(!window.publicRoomTest)$('localHost').click();
    if(window.phoneRoomTest)$('allowPhone').click();
    $('nickname').value='同学';
    if(window.roomPasswordTest){
      $('protectRoom').click();$('roomPassword').value=window.roomPasswordTest;
      delete window.roomPasswordTest;
    }
    $('roomGo').click();
  }else if(window.smokeTest){
    window.testRestore=!!items.length;
    if(items.length)$('resume').click();
    else{$('create').click();avatars[1].click();input.value='南星';$('schoolButton').click();root.querySelector('[data-school="cse"]').click();$('begin').click()}
  }
}

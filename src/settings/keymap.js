import {titles} from '../party/catalog.js';
// The diagram, narrow-screen list and real key lookup all use KeyboardEvent.code.
// Only the captions change with context. Selecting any key shows its other uses.
export const scenes={
  all:['全部','Space'],walk:['步行','KeyE'],air:['飞行','KeyG'],car:['开车','KeyF'],
  bike:['骑行','KeyH'],skate:['滑板','KeyK'],desk:['室内活动','KeyR'],reel:['巡游','ArrowRight']
};
export const groups={move:'移动',campus:'校园',travel:'出行',power:'异能',system:'菜单与镜头'};
export const stops=['桃园宿舍','桃园北食堂','李文正图书馆','九龙湖沿岸','南广场喷泉','临湖栈道','银杏湖岸','健雄书院正门'];
const walk='walk',street='walk bike skate',free='walk air car bike skate desk';
const info=(group,label,help,modes=free,changes={})=>({group,label,help,modes:modes.split(' '),changes});
const menu=(label,help)=>info('system',label,help,free+' reel');
const settings=menu('键位','按 / 或 F1 打开或收起设置。Mac 的功能键被系统占用时，可直接用 /。');
const sprint=info('move','加速','移动时轻按 Shift 或鼠标右键短冲，按住持续冲刺，松开恢复原步态。游泳、飞行、滑板和开车时按住 Shift 加速。','walk air car skate',{walk:'冲刺'});
const movement={
  KeyW:info('move','前进','向前走、游泳或飞行。开车时踩油门，骑车时蹬车，滑板上向前蹬地。',free,{car:'油门',bike:'蹬车',skate:'蹬地'}),
  KeyS:info('move','后退','向后移动。开车或骑车时先减速，再倒车。滑板上按住减速。',free,{car:'倒车',bike:'倒车',skate:'减速'}),
  KeyA:info('move','向左','向左移动。驾驶、骑行或滑行时向左转。',free,{car:'左转',bike:'左转',skate:'左转'}),
  KeyD:info('move','向右','向右移动。驾驶、骑行或滑行时向右转。',free,{car:'右转',bike:'右转',skate:'右转'})
};
export const bindings={
  ...movement,
  Escape:menu('暂停','漫游时暂停游戏。在菜单和手机中逐级返回，瞄准时取消发射，巡游时退出。'),
  F1:settings,Slash:settings,
  F3:menu('帧率','显示或隐藏实时帧率，也可以在「画面与声音」里切换。'),
  Tab:menu('切换焦点','在菜单中切换选项。按 Shift + Tab 回到上一个选项，按回车确认。'),
  Enter:menu('确认','确认选中的按钮。搜索院系、地图或瞬移地点时，按回车选中第一项。联机时按回车打开聊天。'),
  Backspace:info('system','手机返回','在校园手机中返回上一页。编辑文字时仍然是删除字符。'),
  ControlLeft:info('move','走跑','默认跑步。单按左 Ctrl 切换行走和跑步，松开后再按方向键移动。','walk'),
  ShiftLeft:sprint,ShiftRight:sprint,
  Space:info('move','跳跃','步行或滑板时跳跃，飞行时按住上升。开车和骑车时刹车，入座后起身，巡游时切镜。',free+' reel',
    {air:'上升',car:'刹车',bike:'刹车',desk:'起身',reel:'下一镜'}),
  KeyE:info('campus','互动','按提示交谈、进出建筑、入座或起身。在接驳站上下车。单机时可在桃园射箭场开始打靶。','walk desk'),
  KeyY:info('campus','云课堂','步行到教学楼入口或教室，按 Y 自由上课。学校网页会在浏览器中打开，登录后自行选课学习。','walk desk'),
  KeyL:info('campus','交谈','与身边的另一位主角交谈。相隔较远时打开校园日志的「同行」页。','walk desk'),
  KeyC:info('campus','换角色','切换到另一位主角，再按一次切回。两位主角共用一份校园进度。'),
  KeyU:info('campus','造型室','单机游玩时，可为两位主角分别捏脸、染发、换装、佩戴饰品或改名。也可从暂停菜单或校园手机的「我」进入。'),
  KeyZ:info('power','异能对决','单机挑战人机，好友房发起 1 对 1 约战。1、2、3 释放招式，点按 J 发掌打断蓄力，A / D 左右闪身。单机也可在湖畔石坪按 E 进入。','walk'),
  KeyJ:info('campus','日志','打开或合上校园日志，查看主线、课表、书院、同行和笔记。'),
  KeyN:info('campus','手机','打开或收起校园手机，查课表、看班群、安排班务。搜索框中可正常输入文字。'),
  KeyO:info('campus','大乱斗','打开九龙湖大乱斗，选择'+Object.values(titles).join('、')+'。单机按 Shift + O 打开课余活动画册。新版局域网好友房还可以邀请同学一起跑早八。比赛中按 Esc 查看操作或退出。'),
  KeyM:info('campus','地图','打开校园地图，搜索地点、设置标记或规划接驳路线。再按一次收起。'),
  KeyP:menu('拍照','拍下当前画面，收进校园手机相册。单机按 Shift + P 打开定格摄影，在暂停的画面里调整机位。'),
  KeyV:info('system','巡游','在室外开始光影巡游。巡游中按 V 或 Esc 返回漫游。在桃八 C310 的书桌旁按 V 布置书桌。','walk air car bike skate desk reel',{reel:'退出',desk:'布置书桌'}),
  KeyI:info('system','题字','在室外观看南门、李文正图书馆和健雄书院的题字特写。','walk air car bike skate'),
  KeyG:info('power','飞行','在室外御风起飞。按空格上升、Q 下降。再按 G 自动降落，降落中按 G 恢复悬停。','walk air bike skate',{air:'降落'}),
  KeyQ:info('power','下降','飞行时按住降低高度，松开悬停。想自动落地可以按 G。','air'),
  KeyX:info('power','瞬移','打开或关闭瞬移地图。搜索地点，或直接在地图上点选落点后确认。'),
  KeyR:info('power','泡泡糖','室外步行或飞行时，按住 R 移动准心，松开直线发射，轻按点射。入座后用它翻页、喝咖啡或回答问题。','walk air desk',{desk:'主操作'}),
  KeyT:info('campus','备选项','自习或阅读时切换书页和人物视角。上课时看提示或选第二个答案，开会时选择另一项。','desk'),
  KeyF:info('travel','上下车','靠近路边的汽车或单车按 F 使用，也能接手慢行车辆。开车时再按 F 会先停稳再下车。接驳车用 E。','walk car bike',{car:'下车',bike:'下车'}),
  KeyB:info('travel','单车','在室外骑上或收起随身单车。要使用路边的车，请走近按 F。',street,{bike:'下车'}),
  KeyK:info('travel','滑板','站在室外地面上按 K 踏上滑板。向前蹬地，按空格跳跃，再按 K 收起。',street,{skate:'收起'}),
  KeyH:info('travel','寻猫 / 喇叭','单人步行时打开寻猫手账，遇见猫可直接拍摄。开车时鸣笛，骑车时响铃。','walk car bike',{walk:'寻猫手账',car:'鸣笛',bike:'车铃'})
};
for(const [i,name] of stops.entries()){
  const caption=['桃园','北食堂','图书馆','湖岸','南广场','栈道','银杏岸','书院'][i];
  bindings['Digit'+(i+1)]=info('travel',caption,'直达'+name+'。使用键盘上排的数字键，在漫游和暂停菜单里都能用。');
}
for(const [code,letter] of Object.entries({ArrowUp:'W',ArrowDown:'S',ArrowLeft:'A',ArrowRight:'D'})){
  const action=movement['Key'+letter],next=code==='ArrowRight';
  bindings[code]={...action,help:'与 '+letter+' 相同。'+action.help+(next?'巡游时切到下一镜。':''),
    modes:next?[...action.modes,'reel']:action.modes,changes:next?{...action.changes,reel:'下一镜'}:action.changes};
}
// A mode can give the same physical key a different meaning. In particular
// the two prompts on the desk can change while a lesson progresses.
const indoor={
  KeyR:'坐下后按 R 执行第一项操作。阅读时翻页，上课时回答，喝咖啡时再喝一口。',
  KeyT:bindings.KeyT.help,
  KeyE:'靠近座位按 E 入座，结束活动后再按一次起身。靠近门口也可以按 E 进出。',
  Space:'坐下后按空格起身，也可以用方向键或 W、A、S、D 离开座位。'
};
const travel={
  car:{Space:'按住空格刹车，按 F 会自动停车并下车。',KeyH:'按 H 鸣笛，提醒路上的行人。'},
  bike:{Space:'按住空格刹车。自动骑行途中，按空格或方向键都可以接管。',KeyH:'按 H 响铃，提醒路上的行人。'},
  skate:{Space:'滑板着地时按空格起跳，在空中也可以用 A、D 调整方向。'},
  air:{Space:'按住空格上升，松开后悬停。按 Q 下降，按 G 自动降落。'},
  reel:{Space:'跳到下一镜，也可以按方向键 →。',ArrowRight:'切到下一镜。想留下当前画面，可以先按 P 拍照。',Escape:'结束巡游，回到原来的位置。'}
};
export function explain(code,scene,action){
  if(scene==='desk'&&indoor[code]){
    if(action&&code==='KeyE')return '按 E '+action+'，结束当前活动。';
    if(action&&code==='KeyT')return '按 T 选择「'+action+'」。只有画面中出现第二项操作时才可用。';
    if(action&&code==='KeyR')return '当前操作是「'+action+'」。关闭设置后按 R，按 E 可以结束活动。';
    return indoor[code];
  }
  return travel[scene]?.[code]||bindings[code]?.help;
}
export const mouseHints={
  reel:['点右下角的跳过按钮切到下一镜。','点关闭按钮结束巡游。'],
  desk:['拖动环顾四周，滚轮调整远近。','也可以直接点选画面中的操作。'],
  car:['拖动环顾四周，滚轮调整远近。','行驶时松开鼠标，镜头自动回正。'],
  air:['拖动环顾四周，滚轮调整远近。','按住中键瞄准，左键发射泡泡糖。'],
  all:['左键拖动转向，滚轮缩放，右键冲刺。','按住中键瞄准，左键发射泡泡糖。']
};
mouseHints.skate=mouseHints.bike=mouseHints.car;
const letters=s=>[...s].map(ch=>['Key'+ch,ch,1]);
const key=(code,name=code,units=1)=>[code,name,units];
// One visual row occupies fifteen key widths. ArrowUp/Down share one position.
export const rows=[
  [key('Escape','Esc',1.5),...Array.from({length:12},(_,i)=>key('F'+(i+1),undefined,1.125))],
  [key('Backquote','~'),...[...'1234567890'].map(n=>key('Digit'+n,n)),key('Minus','−'),key('Equal','='),key('Backspace','⌫',2)],
  [key('Tab','Tab',1.5),...letters('QWERTYUIOP'),key('BracketLeft','['),key('BracketRight',']'),key('Backslash','\\',1.5)],
  [key('CapsLock','Caps',1.75),...letters('ASDFGHJKL'),key('Semicolon',';'),key('Quote',"'"),key('Enter','Enter',2.25)],
  [key('ShiftLeft','Shift',2.25),...letters('ZXCVBNM'),key('Comma',','),key('Period','.'),key('Slash','/ ?'),key('ShiftRight','Shift',2.75)],
  [key('Fn'),key('ControlLeft','Ctrl'),key('AltLeft','Alt'),key('MetaLeft','⌘',1.25),key('Space','空格',5.5),key('MetaRight','⌘',1.25),
    key('AltRight','Alt'),key('ArrowLeft','←'),key('ArrowUp','↑'),key('ArrowDown','↓'),key('ArrowRight','→')]
];
export function isShortcut(e){
  if(e.isComposing||e.keyCode===229||e.altKey||e.ctrlKey||e.metaKey)return false;
  const source=e.composedPath()[0];
  return (e.code==='Slash'||e.code==='F1'||e.key==='?')&&!source.matches?.('input:not([type=range],[type=checkbox]),textarea,[contenteditable=true]');
}

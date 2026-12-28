// Build a self-contained index beside an existing local media library.
// Missing captures are errors: don't silently link a dev checkout or a network asset.
import {existsSync,readFileSync,writeFileSync,statSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {activities} from '../src/handset/activities.js';
import {library} from '../src/gallery/data.js';
import {localGames} from '../src/together.js';
const dir=resolve(process.argv[2]||'output/九龙湖来信 v2.2/实机演示');
const entries=[];
function tour(id,folder,shots,film='',copy='',subtitle='',runtime=''){
 const [,name,terms]=activities.find(a=>a[0]===id)||[];
 const [,,category,group,description,invite]=library.find(a=>a[0]===id)||[];
 const extra=id==='meet';
 assert(extra||name,id);
 const file=(text,ext)=>{
    const path=((folder&&!text.includes('/'))?folder+'/':'')+text+'.'+ext;
    assert(statSync(join(dir,path)).size>1000,path);
    return path;
 };
 const images=shots.split('|').map(s=>file(s,'jpg'));
 const video=film&&file(film,'mp4');
 const same=!!localGames[id]||extra;
 entries.push({id,title:extra?'同屏四项赛':name,terms:terms||'',images,video,
  category:category||'同屏',group:extra?'一台设备 · 两名选手':group,
  same,invite:invite?.startsWith('回车')||id.startsWith('party:')||id==='kite'||id==='disc',
  copy:copy||description,subtitle,runtime});
}
tour('fair','百团大战','选社团|草坪争夺|起手换牌|图鉴组牌|残局练习|九曲桥折返|排球主攻|换边复盘|百团杯冠军|同机轮换|好友房对战|手机·选社团|手机·草坪争夺|课余活动·28项','百团大战·招新对决',
 '用环湖骑手试试「第一棒」，再去「末班接驳」练九曲桥折返。想看一局完整的对战，可以让牌组托管出牌，结束后切到对方视角复盘。','大草坪 · 四个社团的招新对决','01:39');
tour('gala','机巧派对','九曲拉力·最后一圈|赛程选择|喷泉抢位|电容接力|钟楼扫针|磁吸快递|电路涂装|泡泡糖|机械臂检修|六项总分|局域网好友房|手机试玩|百团大战/课余活动·28项','机巧派对·六项赛与捣蛋赛',
 '到金工实习台开一局。一个人挑战电脑、双人同屏，或在好友房约两到四人。E 冲撞，空格使出本项动作。选捣蛋三项还能把泡泡糖黏到别人身上。','金工实习台 · 四台机器争一个冠军','01:20');
tour('football','桃园三人足球','桃园球场|双人搭档|球门前|局域网触屏客队','桃园三人足球·双人搭档',
 '传球后松开方向键，向空位前插。看准来球点一下射门，试一脚凌空。进球后在暂停菜单按 R，换到门线机位看慢动作。','桃园田径场 · 日落前的最后一球','00:50');
tour('photoQuiz','校园定向','图书馆前|北门|健雄书院|纪忠楼|体育馆|展开定向图|位置和朝向|触屏取景|五站回顾|路线图·Mac导出|看图猜校园','',
 '选「校园定向」，输入 102776。环顾四周，在地图上找到自己，再转身朝向指定地标。五站共 5000 分，走完能导出路线图。','校园定向 · 五站指路');
tour('meet','同屏四项赛','赛前抽签|同分加赛|终场积分|双人成绩单|手机成绩页|百团大战/课余活动·28项|接驳与手柄/06·手柄与同屏操控','',
 '在画册右上角点「同屏四项赛」。抽签排好足球、羽毛球、篮球和异能对决。总分打平就加赛羽毛球。中途离开能续赛。','双人特别赛 · 赛后留一张成绩单');
tour('cats','寻猫手账','大草坪·扑蝶|九曲桥·絮絮|桃园·回眸取景|手账·我的八张小像','寻猫手账·八张小像',
 '先蹲下，靠近它的视线。试着轻唤一声，或者引一只蝴蝶。拍下八只猫各自的招牌动作，再邀一只同行。','校园摄影 · 八张猫咪小像','00:35');
tour('lantern','湖心守灯','纸鳐来袭|选课|数学飞轮|同屏双人/双人守灯|同屏双人/各自选课|同屏双人/触屏守灯','湖心守灯·数学与飞轮',
 '拾起金色灯火，带回中央莲纹。每次点灯都能选一门课。试试把数学和飞轮放在一起，看看最后能不能守住纸鳐的冲击。','夜色挑战 · 数学与飞轮','00:45');
tour('ink','九龙湖画猜社','好友房·画手|好友房·猜手|好友房·揭晓|同机传画·交棒|画册·四十八题|速猜·收藏页','',
 '一个人可以看笔迹抢答，集齐 48 张校园小画。朋友在旁边，就选「同机传画」，画完遮住答案再把设备交出去。','一画一猜 · 最多六人');
tour('nook','宿舍一角','夕照·纪念品|夜读·相片与猫摆件|清晨·窗前的书桌|工作室·二十四件小物|Mac实机·导出照片|手机·猫咪摆件','',
 '给桃八 C310 的书桌留出一块读书的地方。摆上在其他活动里拿到的纪念品，换个时段拍照。','宿舍布置 · 你的 C310');
tour('shuttle','三号馆飞羽','场边回合|定格网前|触屏回球','三号馆飞羽·场边回合',
 '先吊一拍网前小球，再打对角。来球高时按 E 扣杀。想研究这一拍，暂停后选「逐拍回看」。','体育馆 · 网前对角','00:45');
tour('canteenRush','水岸和食堂','桃北·颠锅|桃北·出餐|同屏双人/双人掌勺|同屏双人/触屏出餐','桃北午高峰',
 '按小票下料，橙区颠锅、绿区出餐。两个人可以各管一口锅。去湖边钓过鱼后，回来看看有哪些新菜。','桃园北食堂 · 双锅开火','00:16');
tour('angling','水岸和食堂','银杏浅滩·夜钓|银杏浅滩·鱼获|双人钓鱼赛·垂柳岸','银杏浅滩·锦鲤',
 '钓不到想要的鱼时，打开「游鱼志」，换个岸边和时段试试。四处钓位可以收集十二种鱼。','九龙湖 · 银杏浅滩','00:16');
tour('ascent','云上书梯','九曲夕照·换枪混战|选场与赛制|晨读湖畔·折纸火箭|午夜自习·同屏组队|课间闯关|纸翼社团|三星结算|好友房·等待入场|好友房·手机视角|01 晨读|02 追风|03 星夜','云上书梯·文具枪战',
 '按住 E 连射，Q 抛汽水，再按一次引爆。掉出书边时用二段跳和 F 冲刺回场。能单人闯关、两人同屏或在好友房约上两至四人。想接着爬书梯，点「经典攀登」。','文具枪战 · 四人混战与双人组队','01:01');
tour('nightwatch','图书馆夜巡','临湖阅览区|二楼中厅|总服务台|追光剧场|值班室','',
 '按住对照查看交接照，再松手找变化。留心窗边和书架，完全没变的地方也要确认。好友房可以互相标记。','李文正图书馆 · 32 种变化');
tour('mailRide','湖畔邮差','合作同投|桃园宿舍 · 邮筒|教一 · 邮筒|图书馆 · 邮筒|手机同路竞赛|午后书信 · 全中','湖畔邮差·三段校园邮路',
 '骑到邮筒旁，等外环收紧，向左右掷出纸飞机。三段邮路一共 65 封信，试着收齐九枚邮戳。','沿湖骑行 · 寄一架纸飞机','01:04');
tour('dispatch','接驳与手柄','02·教八站拼车|01·接驳值班室|03·双人值班|04·横屏调度|05·好友联机','',
 '车上只有六个座位。先把近处的同学送下车，沿路再接下一组。试试两人各管一辆车，别让等末班的同学错过。','校车调度 · 教八站拼车');
tour('putting','九曲推杆','九曲折桥|好友赛·三洞结算|好友赛·手机视角|手机选洞','九曲推杆·九洞巡游',
 '先看球道怎样转弯，再决定从哪边碰壁。途经银杏叶后完成这一洞，就能收下它。','草坪球道 · 九洞巡游','01:00');
tour('trial','至善试炼','蓄力出招|选牌|数学·回声|手机·回声','至善试炼·三机位回放',
 '固定一种异能连战四场。每局挑一项强化，用挑战码重复同一条路线，试试别的组合。','异能连战 · 三机位回放','00:22');
tour('party:duel','同屏双人','电子对材料|突破扣篮|草坪与宿舍/定格摄影·异能胶片|草坪与宿舍/异能对决·手机换系再战','同屏1对1·街篮和异能',
 '选好专业，用掌击打断施法，留一次闪身躲关键技能。录像先看半场街篮，再看电子和材料切磋。','双人短片 · 街篮与异能','00:32');
tour('party:basket','草坪与宿舍','五点三分赛·投篮|桃园篮球场·投篮练习|五点三分赛·换点|五点三分赛·桃园底角|同屏双人/触屏双人运球','',
 '从桃园室外场或体育馆开球。可以先练五点三分，熟悉松手时机，再找搭档打一场半场单挑。','桃园与体育馆 · 半场街篮');
tour('party:rush','','早八冲刺·喷泉上空|早八冲刺·二段跳|早八冲刺·下蹲过横幅|早八冲刺·绕喷泉骑行|草坪与宿舍/早八回放·侧后机位|草坪与宿舍/同跑·六人成绩','早八冲刺·30秒上手',
 '先练两次起跳和滑铲。飞过喷泉，挑好道具，再跟上次的影子比一场。','跑酷 · 到纪忠楼上课','00:30');
tour('kite','草坪与宿舍','定格摄影·黄昏蝶翼|风筝工坊·自绘|风筝工坊·燕子|风筝连星·星河|风筝连星·六人展翼|定格摄影·风筝明信片','草坪与宿舍实机演示',
 '在工坊画只风筝，盖上自己的印章再带到草坪。也可以在好友房一起连星。录像还收录了草坪和宿舍活动。','大草坪 · 纸鸢与晚风','00:55');
tour('disc','草坪与宿舍','飞盘接力·跑位|飞盘接力·夜场|好友房·双人接力|好友房·手机飞盘','','','大草坪 · 抛接练习');
tour('tableTile','草坪与宿舍','国标麻将·九莲宝灯|国标麻将·出牌对照|国标麻将·十三面听|国标麻将·番种图鉴|国标麻将·好友房七对|国标麻将·手机五题','','','桃园八舍 · 番种与实战');
tour('tablePoker','草坪与宿舍','斗地主·记牌簿|斗地主·好友房','','','桃园八舍 · 三人一桌');
tour('site:range','校园竞技','反曲弓|移动靶|运动手枪|夜间靶场','','','桃园射箭场 · 第一人称');
tour('party:race','校园竞技','加速带|过弯|赛道计时','','','中央大道 · 单圈与双圈');
tour('party:hide','校园竞技','伪装长椅|寻找者|藏在车旁','','','谁是多出来的长椅？');
tour('party:cup','校园竞技','大乱斗选项|中场换项|过弯','','','校园躲猫猫与赛车连赛');

assert.deepEqual(new Set(entries.map(e=>e.id)),new Set([...library.map(row=>row[0]),'meet']));
assert.equal(entries.length,library.length+1);
const template=readFileSync(new URL('./preview-tours.html',import.meta.url),'utf8');
assert.equal(template.split('__CAMPUS_TOURS__').length,2);
const generated=template.replace('__CAMPUS_TOURS__',()=>JSON.stringify(entries).replaceAll('<','\\u003c'));
const reel='九龙湖来信·课余72秒.mp4';
writeFileSync(join(dir,'打开玩法图鉴.html'),generated.replace('__OVERVIEW__',JSON.stringify(existsSync(join(dir,reel))?reel:'')));
console.log(library.length,'activities + meet,',new Set(entries.flatMap(t=>t.images)).size,'stills,',entries.filter(x=>x.video).length,'videos');

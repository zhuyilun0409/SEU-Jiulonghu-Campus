// Personal album. Photographs are copied from the supplied private archive
// to the local release only. They are never bundled into a game or web build.
import {readFileSync,copyFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';

const {OUT,SHOTS,AERIAL}=process.env;
assert(OUT&&SHOTS&&AERIAL,'Set OUT, SHOTS and AERIAL to the album, captures and photograph directories');
const root=resolve(OUT),folder=join(root,'画面');
const chapters=[
 ['航拍对照',[
   ['1978','九曲桥与西岸','对齐桥头和转角，沿湖向上看。新版把岸线往林子里收了一段，形成一处小水湾。'],
   ['1253','湖湾全景','图书馆和桥同时入镜。比一比两端桥头的位置、树冠的层次和水岸交界。'],
   ['2018','桥西的湖湾','看左下角林间的圆形石坪和扇形看台。按两张俯拍和斜拍估计占地，台阶级数和坡度按人物尺度调整。'],
   ['1973','图书馆南广场','看广场西侧的两排树和通向湖边的深色步道。圆形铺地上保留了游戏里的喷泉。'],
   ['1967','中央大草坪','沿弧形步道和放射状小径找方向。草坪的深浅参考了多张航拍，随季节与光照变化。'],
   ['1987','至善亭与中轴','左下是亭子及其基座。看它与草地、中轴步道、道路的位置，再到亭下看顶部的结构。']
 ]],
 ['图书馆',[
   ['below','穿过广场','沿中轴正对南立面。看窗间石肋、檐下阴影和台阶的层次。'],
   ['approach','午后斜阳','从台阶左侧靠近。窗洞进深、石材分缝和铜色压边在斜光下最清楚。'],
   ['steps','拾级而上','每级踏步加了前沿和防滑槽，近看可以看到扶手、铺石和排水细部。'],
   ['entrance','门廊亮灯','抬头看牌匾，低头看门槛和地面灯光。保留了原有题字与入馆入口。'],
   ['doorsBlue','玻璃门内外','玻璃后能看见入口空间的层次。靠近后仍然可以进入原有的独立馆内场景。'],
   ['paving','雨后铺地','湿地面上有浅浅的反光，石板的明暗、接缝和门廊投影都保留下来。']
 ]],
 ['月牙湾',[
   ['poolEdge','池边晚风','贴近水面看喷流落点、池底镶嵌和远处玻璃窗的倒影。喷泉是保留的艺术设计。'],
   ['blue','蓝调时刻','天还没有完全暗下来，图书馆的窗光、池缘暖灯和水下灯同时亮起。'],
   ['rain','雨中的广场','留意池面雨波和铺装上的反光。水花、涟漪和倒影分别计算。'],
   ['bay','越过月牙湾','从草坪一侧回望南门。外侧台阶与水池之间留着能走通的路。'],
   ['lawn','草坪尽头','从草坪南边看向图书馆。远处树冠和近处草色使用不同的细节层次。']
 ]],
 ['湖岸与桥',[
   ['promenade','两行树之间','沿深色步道向东，留意树池、细格栅和树冠落在路面的阴影。'],
   ['west','湖边慢行','红色步道顺着湖岸走，柳梢垂在水面上，银杏的颜色会随季节变化。'],
   ['inlet','柳荫下的小湾','碎石、湿土、水草和露出水面的浅滩连接到林地。这里能直接下水，再游回岸边。'],
   ['round','湖畔石坪','两条小路从树丛里汇到湖边。沿中间的踏步上看台，或者从侧面的小径绕到石坪。'],
   ['roundLake','望向对岸','从看台最高处向湖边看，石坪正前方留出一道看水的空隙。两侧石阶都能坐。'],
   ['roundSeats','散步到暮色里','铜色嵌条在弧形石阶边缘收口，入夜后，台阶上的小灯会亮起来。'],
   ['bridge','七段折桥','红色嵌带沿七段桥面直走，在六处转角与桥面一起做直角折转。'],
   ['stone','桥面近景','把视线放低，能看到石板分块、栏杆压顶和红色嵌带的收边。'],
   ['bridgeBlue','沿桥看灯','灯从栏杆两侧照到脚下，水上的反光沿岸线展开。'],
   ['lantern','转角处','栏杆立柱、灯笼的竖棂和压圈，会在靠近时切换到精细模型。']
 ]],
 ['至善亭',[
   ['pagoda','林间见亭','看八角轮廓、亭柱和基座。亭下细部结合公开照片作了近似，未作实地测绘。'],
   ['marker','亭前题字','石面与字面分开处理，侧光下能看见金色题字微微高出石面。'],
   ['ceiling','从亭下仰望','由外向内逐层收起的八角顶与放射状肋条，中心给天空留了一个开口。'],
   ['lamp','亮灯以后','灯藏在柱脚，格栅收住眩光，照出石面和顶棚的层次。']
 ]],
 ['近看构件',[
   ['pebble','浅滩与草坡','看草皮下露出的泥土和碎石。贴着湖岸走，可以从石滩之间的空隙下水。'],
   ['pull','门后的书架','图书馆玻璃门多了金属把手和压条。透过门缝能看见灯带和一排排书架。'],
   ['stairEdge','台阶与排水沟','顺着台阶边沿看，踏步有防滑槽，最下一级接着排水格栅。'],
   ['bench','木条长椅','木板之间留了缝，靠背和椅脚上有单独的固定件。'],
   ['grate','树下的格栅','树池嵌入路面，四边的格栅围绕树干收拢，留出行走空间。'],
   ['jetRing','水下喷头','透过水面看喷头的金属环和池底的细线。落水处的波纹随水花散开。'],
   ['poolLamp','池缘夜灯','沿着水池的弧线看铜色灯圈和压边，暖光照到近处的水面。'],
   ['lampTop','桥头灯笼','拉近看灯罩外的竖棂、尖顶和下面的石托。'],
   ['tablet','亭前石刻','原有立体题字保留了粗细变化，调整了朝光的金色字面和后方的洗墙灯。']
 ]]
];
mkdirSync(folder,{recursive:true});
const cp=(src,out)=>copyFileSync(src,join(folder,out));
for(const [i,[,scenes]] of chapters.entries()){
  for(const [id] of scenes){
    if(i===0){
      cp(join(AERIAL,'image'+id+'.JPG'),id+'-aerial.jpg');
      cp(join(SHOTS,'massAfter',id+'-mass.jpg'),id+'-clay.jpg');
    }
    let prev;
    for(const build of ['v11','v12']){
      const dir=join(SHOTS,build+(i===0?'flight':i===5?'std':''));
      const f=JSON.parse(readFileSync(join(dir,'render.json'),'utf8'))[id];
      assert(f&&!f.err&&!f.lost&&f.width===1920&&!f.hd?.length,id);
      if(prev)assert.deepEqual(f.frame,prev.frame);
      prev=f;
      cp(join(dir,id+'.jpg'),id+'-'+build+'.jpg');
    }
  }
}
cp('web/art/wordmark.svg','wordmark.svg');cp('web/art/icon.svg','icon.svg');
const studies=['model','front','roof','ink'].map(id=>'showcase-'+id+'.jpg');
const studio=studies.every(file=>existsSync(join(SHOTS,file)))&&existsSync(join(root,'至善亭装配.blend'));
if(studio)for(const file of studies)cp(join(SHOTS,file),file);
let result=readFileSync('tools/shore-album.html','utf8').replace('__SHORE__',()=>JSON.stringify(chapters));
if(!studio)result=result.replace(/<details id="studio">[\s\S]*?<\/details>/,'');
if(!existsSync(join(root,'湖畔漫游.mp4')))result=result.replace('<button id="play"','<button hidden id="play"');
if(!existsSync(join(root,'九龙湖来信.html')))result=result.replace('<a href="九龙湖来信.html"','<a hidden href="九龙湖来信.html"');
writeFileSync(join(root,'实机与航拍对照.html'),result);
console.log('Album',chapters.flatMap(c=>c[1]).length,'views');

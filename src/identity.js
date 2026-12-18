// Names from Southeast University's 院系设置. Keys and groups are game-local,
// independent of display order, admissions cohorts and official department codes.
// https://www.seu.edu.cn/yxsz/list.htm
export const schools=[
 ['wjx','吴健雄学院','吴院 吴健雄班 wjx'],
 ['arch','建筑学院','建院 arch'],
 ['me','机械工程学院','机械 me'],
 ['energy','能源与环境学院','能环 动力 power'],
 ['radio','信息科学与工程学院','信息 通信 radio'],
 ['civil','土木工程学院','土木 civil'],
 ['electronic','电子科学与工程学院','电子 ee'],
 ['math','数学学院','数学系 math'],
 ['automation','自动化学院','自控'],
 ['cse','计算机科学与工程学院','计科 计院 计算机学院 cs'],
 ['physics','物理学院','物理系'],
 ['bme','生物科学与医学工程学院','生医 生物医学 医工 bme'],
 ['materials','材料科学与工程学院','材料 mat'],
 ['humanities','人文学院','中文 哲学'],
 ['management','经济管理学院','经管 管院 em'],
 ['electrical','电气工程学院','电气'],
 ['languages','外国语学院','外院 外语 英语'],
 ['sports','体育系','体育'],
 ['chem','化学化工学院','化工 化学'],
 ['traffic','交通学院','交院 交通'],
 ['instrument','仪器科学与工程学院','仪科 仪器'],
 ['art','艺术学院','艺术 设计'],
 ['law','法学院','法学'],
 ['medical','医学院','临床 医学'],
 ['health','公共卫生学院','公卫 预防医学'],
 ['foreign','海外教育学院','海外 留学生'],
 ['software','软件学院','软院 软工 se'],
 ['ic','集成电路学院','微电子 芯片 ic'],
 ['marx','马克思主义学院','马院'],
 ['security','网络空间安全学院','网安 网络安全 cyber'],
 ['ai','人工智能学院','人工智能 ai'],
 ['rennes','东南大学雷恩研究生学院','雷恩 雷院'],
 ['monash','东南大学—蒙纳士大学国际学院（苏州）','蒙纳士 苏州 联合'],
 ['biology','生命科学与技术学院','生科 生物'],
 ['engineers','国家卓越工程师学院','卓院 卓越'],
 ['future','未来技术学院','未院 未来'],
 ['freshmen','新生学院','新生'],
 ['statistics','统计与数据科学学院','统计 数科'],
 ['intelligence','智能科学与工程学院','智能 智科'],
 ['pharmacy','药学院','药学']
];
const labels=new Map(schools);
export const schoolName=profile=>labels.get(profile?.schoolId)||labels.get('wjx');
export const defaults=Object.freeze({male:'松风',female:'南枝'});
export const normalizeName=value=>typeof value==='string'?value.normalize('NFC').trim().replace(/ +/g,' '):'';
export function validName(name){
  return !!name&&[...name].length<=12&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ·._-]*$/u.test(name);
}
export const isSlot=id=>typeof id==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id);
export function validProfile(p){
  return p?.version===1&&isSlot(p.id)&&['male','female'].includes(p.gender)&&labels.has(p.schoolId)
    &&typeof p.name==='string'&&normalizeName(p.name)===p.name&&validName(p.name);
}
// A student's UUID, home avatar and school remain stable even after a rename.
export function makeProfile({gender,name,schoolId},id=crypto.randomUUID()){
  const p={version:1,id,gender,name:normalizeName(name),schoolId};
  if(!validProfile(p))throw Error('请核对姓名、角色和院系');
  return p;
}
export function namesFor(profile,saved){
  const pair={...defaults};
  if(profile){
    const {gender,name}=profile,other=gender==='female'?'male':'female';
    if(name===pair[other])pair[other]=other==='female'?'青禾':'林川';
    pair[gender]=name;
  }
  for(const role of ['male','female']){
    if(role===profile?.gender)continue;
    const name=normalizeName(saved?.[role]);
    if(validName(name))pair[role]=name;
  }
  if(pair.male===pair.female){
    const role=profile?.gender==='female'?'male':'female';
    pair[role]=pair.male!==defaults[role]?defaults[role]:role==='male'?'林川':'青禾';
  }
  return pair;
}
// Long-lived UIs share this object. Mutate it in place when applying the draft.
export const castNames=state=>state.names??namesFor(state.profile);

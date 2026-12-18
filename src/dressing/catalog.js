// Only ids, six-digit colours and small signed integers go in a student file.
// Keep the stored look independent of UI order and of the two live skeletons.
export const roles=['male','female'];
export const faceControls=[
  ['cheeks','脸颊宽度','窄','宽'],['jaw','下颌轮廓','收','圆'],
  ['chin','下巴长度','短','长'],['eyeSize','眼睛大小','小','大'],
  ['spacing','眼间距','近','远'],['tilt','眼尾','垂','扬'],
  ['brow','眉毛高度','低','高'],['nose','鼻尖高度','低','高'],
  ['mouth','嘴唇宽度','窄','宽']
];
export const facePresets=[
  ['原貌',{}],['清朗',{cheeks:-14,jaw:-14,chin:14,eyeSize:-12,spacing:10,tilt:30,brow:32,nose:45,mouth:14}],
  ['温和',{cheeks:22,jaw:40,chin:-25,eyeSize:26,spacing:14,tilt:-34,brow:-12,nose:-10,mouth:10}],
  ['明快',{cheeks:-8,jaw:24,chin:-36,eyeSize:48,spacing:-10,tilt:24,brow:16,nose:6,mouth:29}]
];
export const outfits=[
  ['campus','校园卫衣','湖畔初秋','Shirt','#365a75'],
  ['suit','西装','礼堂正装','BriefcaseBusiness','#243653'],
  ['varsity','棒球外套','课间社团','GraduationCap','#1f6255'],
  ['sport','运动服','田径队','Trophy','#bb4838']
];
export const accessories={
  glasses:['眼镜','Glasses',[
    ['none','不戴'],['round','金丝圆框'],['square','黑色方框'],['shades','墨镜'],['heart','爱心镜'],['goggles','泳镜']
  ]],
  necklace:['项链','Gem',[
    ['none','不戴'],['lake','湖蓝水滴'],['star','鎏金星芒'],['pearls','珍珠'],['heart','红莓爱心'],['moon','月牙']
  ]],
  hat:['头饰','Headphones',[
    ['none','不戴'],['phones','头戴耳机'],['ears','猫耳'],['bunny','兔耳'],['beret','贝雷帽'],['grad','学士帽'],['halo','光环']
  ]],
  jewel:['发饰与耳饰','Flower2',[
    ['original','原配'],['none','不戴'],['flower','栀子花'],['star','星星夹'],['drop','流苏耳坠']
  ]]
};
export const dyes=[
  ['墨黑','#242329'],['茶棕','#744a3a'],['蜂蜜','#d09b58'],['银白','#d4d8e1'],
  ['红枫','#a8373e'],['樱粉','#ed9ca6'],['雾紫','#9069b4'],['藏青','#253455'],
  ['湖蓝','#377cb3'],['松绿','#1d6558'],['薄荷','#70c9b9'],['亚麻','#b2a396']
];
export const irises=[
  ['琥珀','#ad652b'],['海蓝','#2377a9'],['青玉','#197e70'],['烟灰','#778496'],
  ['丁香','#8856ad'],['蔷薇','#ba485f'],['墨棕','#593a2f']
];
export const fabrics=[
  ['子夜','#252b3d'],['海军蓝','#265484'],['松石','#19675d'],['赤陶','#ac3832'],
  ['米白','#f0dfbb'],['焦糖','#b77538'],['樱花','#d27a91'],['丁香','#8264a1'],
  ['炭灰','#4f5157'],['天蓝','#719ac9'],['雾绿','#71a695']
];
export const complexions=[['原肤色',''],['瓷白','#ffede1'],['暖杏','#f9c09b'],['蜜糖','#d8956b'],['棕褐','#a86847'],['深栗','#77452e']];
export const looks=[
  ['正装日',{outfit:'suit',glasses:'round',necklace:'moon'},'BriefcaseBusiness'],
  ['音乐社',{outfit:'varsity',hat:'phones',jewel:'star',coat:'#ac3832'},'Music2'],
  ['猫咪派对',{outfit:'campus',hat:'ears',necklace:'heart',glasses:'heart',tips:'#ed9ca6'},'Heart'],
  ['毕业照',{outfit:'suit',hat:'grad',necklace:'pearls',jewel:'drop'},'GraduationCap']
];
const choice=(id,list)=>list.some(([key])=>key===id)?id:list[0][0];
const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():'';
export function faceValues(v){
  return Object.fromEntries(faceControls.map(([id])=>[id,Number.isFinite(v?.[id])?Math.max(-100,Math.min(100,Math.round(v[id]))):0]));
}
export function restoreLook(v){
  // Retired outfits are translated for the active look and each saved slot.
  const outfit=v?.outfit==='swim'?'sport':v?.outfit;
  const look={...faceValues(v),hair:hex(v?.hair),tips:hex(v?.tips),eyes:hex(v?.eyes),coat:hex(v?.coat),
    skin:choice(v?.skin,complexions.map(([name,color])=>[color])),outfit:choice(outfit,outfits)};
  for(const [key,[,,items]] of Object.entries(accessories))look[key]=choice(v?.[key],items);
  return look;
}
export function restoreWardrobe(raw){
  const v=raw?.version===1?raw:null;
  const wardrobe={version:1,closet:{}};
  for(const role of roles){
    wardrobe[role]=restoreLook(v?.[role]);
    const rows=v?.closet?.[role];
    wardrobe.closet[role]=[0,1,2].map(i=>rows?.[i]&&typeof rows[i]==='object'?restoreLook(rows[i]):null);
  }
  return wardrobe;
}

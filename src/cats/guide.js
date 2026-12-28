// Fictional campus portraits. Local x runs across the frame and +z points
// to the photographer. The last coordinate keeps lanes clear of curbs.
export const poses=['散步','回眸','伸懒腰','洗脸','扑蝶','打盹'];
export const cats=[
 {id:'bun',name:'烧麦',coat:'橘白',place:'桃园 1A',pin:[765.305,-116.094,.063],lane:1.38,
  hint:'蹲在门廊外等晚归的同学。听见轻轻一声就会歪头。',wish:1,hour:16.72,
  colors:[0xe59243,0xaa5022,0xffefd9,0x76ad94,0x198d87],pattern:'sun'},
 {id:'ink',name:'墨点',coat:'黑白',place:'李文正图书馆',pin:[5,112,.059],lane:2,
  hint:'喜欢躺在石阶前晒太阳。别打扰，等它慢慢把前爪伸开。',wish:2,hour:9.25,
  colors:[0x343744,0x191e2e,0xfaf5e9,0xe7b35e,0xb54b41],pattern:'tux'},
 {id:'berry',name:'杨梅',coat:'三花',place:'梅园林下',pin:[571,408,-1.51],lane:1.94,
  hint:'一身花色，每天要梳三遍。坐定了就会抬爪擦脸。',wish:3,hour:10.6,
  colors:[0xfff6e9,0x393845,0xe38639,0x7abcaa,0xd45b59],pattern:'tri'},
 {id:'gear',name:'发条',coat:'银虎斑',place:'工培中心',pin:[-418.519,267.293,.218],lane:1.43,
  hint:'会追着一切移动的小东西跑。按下引蝶，等它四爪离地。',wish:4,hour:15.34,
  colors:[0xadb4c1,0x4c5566,0xf0ece6,0x81c8da,0xc27b2c],pattern:'ash'},
 {id:'drift',name:'絮絮',coat:'雪白',place:'九曲桥林道',pin:[-183.652,-65.785,3.191],lane:1.98,
  hint:'很会选树荫。保持安静，不动镜头，等它闭上眼小睡。',wish:5,hour:16.54,
  colors:[0xfffaf0,0xdadce4,0xfffcf8,0x7bc3ed,0x4963a8],pattern:'snow'},
 {id:'tea',name:'乌龙',coat:'玳瑁',place:'橘园 1A',pin:[-536.42,727.111,.075],lane:1.32,
  hint:'连胡须都很讲究。耐心等它舔爪、擦耳朵，别急着唤它。',wish:3,hour:8.5,
  colors:[0x49404a,0xcd693b,0xf8c47e,0xeac963,0x24968d],pattern:'mottle'},
 {id:'dusk',name:'小满',coat:'奶油重点色',place:'至善亭',pin:[-18,-278,.07],lane:1.9,
  hint:'午睡醒了总要先伸个懒腰。把尾巴也留在画框里。',wish:2,hour:14.35,
  colors:[0xf2dabc,0x72554f,0xffefda,0x66bafa,0x697abf],pattern:'mocha'},
 {id:'moon',name:'初九',coat:'玄黑',place:'中央大草坪',pin:[18.8,258.4,.1],lane:2.02,
  hint:'从草叶间一跃而起。引来蝴蝶后，把镜头稍稍往上抬。',wish:4,hour:17.12,
  colors:[0x313545,0x1d2233,0x53586a,0xf3c353,0xc34646],pattern:'black'}
];
export function sitePoint(index,u=0,v=0){
 const [x,z,a]=cats[index].pin,c=Math.cos(a),s=Math.sin(a);
 return [x+u*c+v*s,z-u*s+v*c];
}
export const entry=i=>[cats[i].place+' · '+cats[i].name,...sitePoint(i,0,4.35),cats[i].pin[2]];
export const ivory=cat=>['tri','snow'].includes(cat.pattern)?cat.colors[0]:cat.colors[2];
export const mittens=cat=>['black','mottle','mocha'].includes(cat.pattern)?cat.colors[1]:ivory(cat);

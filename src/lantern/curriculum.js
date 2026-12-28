// Shared identifiers. The room simulation never accepts numbers for damage,
// healing or rewards from a client.
export const majors=[
 {name:'电子',title:'跃迁电弧',icon:'arc',color:'#6feaff',hint:'电弧跳向身旁两只纸灵，适合清理成群的飞鸟。',skill:'雷池',burst:'连放三次全场雷击，短暂定住纸灵。'},
 {name:'数学',title:'切线回响',icon:'math',color:'#ffc775',hint:'沿直线贯穿纸灵，贴着灯台移动，把目标引到一线。',skill:'星轨',burst:'展开十二条相交的光弦，连续扫过整座灯台。'},
 {name:'生物',title:'花粉爆裂',icon:'petal',color:'#f7a6da',hint:'花种命中后溅射邻近纸灵，贴身也能打出范围伤害。',skill:'春生',burst:'全队回复 22 点体力，并在脚下连续绽放三轮花雨。'}
];
export const routes=[
 {name:'初灯',lamps:[9,15],seconds:65,duel:60,hp:130,boss:970,rate:55,damage:72,health:88,hint:'两盏灯 · 初次练习'},
 {name:'巡夜',lamps:[14,20,25],seconds:47,duel:49,hp:100,boss:2070,rate:43,damage:100,health:100,hint:'三盏灯 · 标准挑战'},
 {name:'风暴',lamps:[16,21,25,29],seconds:40,duel:42,hp:95,boss:3160,rate:36,damage:126,health:115,hint:'四盏灯 · 进阶挑战'},
 {name:'每日',lamps:[14,20,25],seconds:47,duel:49,hp:100,boss:2070,rate:43,damage:100,health:100,hint:'三盏灯 · 今日同题'}
];
// Each course can be taken once. Pairing cross-listed courses grants a
// distinct interaction. The pairs are never substitutes for a starter major.
export const courses=[
 {dept:'信息',name:'脉冲加速',icon:'fast',text:'普通攻击间隔缩短 24%。'},
 {dept:'计算机',name:'二进制',icon:'bits',text:'每三次普攻追加一次镜像攻击。'},
 {dept:'交通',name:'绿波通行',icon:'wind',text:'冲刺冷却从 1.8 秒缩至 1 秒，移动加快 16%。'},
 {dept:'机械',name:'惯性飞轮',icon:'ring',text:'两片飞轮环绕身体，持续切开沿途的纸灵。'},
 {dept:'建筑',name:'回廊',icon:'tower',text:'灯台内圈扩大，进入回廊后普攻伤害提高 40%。'},
 {dept:'物理',name:'引力井',icon:'gravity',text:'吸取范围翻倍。每 6 秒把附近的灯火和小纸灵拉近。'},
 {dept:'材料',name:'韧性陶瓷',icon:'shield',text:'体力上限提高 28，立刻回复 36 点。'},
 {dept:'医工',name:'心电共振',icon:'heart',text:'每送回一枚灯火额外回复 2 点体力，绝技蓄能加快 35%。'},
 {dept:'能源',name:'蓄光',icon:'sun',text:'立刻充满绝技。每次释放后额外获得 30% 蓄能。'},
 {dept:'仪器',name:'精密标定',icon:'target',text:'普通攻击范围扩大 30%，对纸鳐的所有伤害提高 30%。'},
 {dept:'化工',name:'链式反应',icon:'chain',text:'纸灵消散时炸开，在周围造成一次额外伤害。'},
 {dept:'艺术',name:'水墨留白',icon:'ink',text:'冲刺后的起点留下一片墨迹，减速并持续灼烧。'}
];
export const pairs=[
 ['并行演算','镜像攻击改为每两次触发。'],
 ['环城快线','冲刺后飞轮加速，扫过更大范围。'],
 ['拱顶星河','引力井同时从灯台释放一道冲击波。'],
 ['生命回路','体力耗尽时自动回到灯下，回复一半。每局一次。'],
 ['日冕','绝技期间对纸鳐的伤害额外提高 50%。'],
 ['泼墨','纸灵在墨迹上消散时爆炸范围翻倍。']
];
export const today=(d=new Date())=>d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
export const two=n=>String(n).padStart(2,'0');
export const clock=ticks=>two(Math.floor(ticks/3600))+'∶'+two(Math.floor(ticks/60)%60);

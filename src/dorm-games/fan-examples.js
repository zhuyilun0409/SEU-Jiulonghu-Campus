import {fans,scoreHand} from './mcr.js';
import {rank} from './deal.js';
import {waiting} from './tile-shapes.js';

// Hand-written teaching hands. 123=characters, abc=dots, ABC=bamboo.
// * identifies the actual winning tile. Exposed sets always name their
// source so the same case can be passed to the live scorer unambiguously.
// The example seat is South during the East round unless noted.
const lessons=[
 ['大四喜','碰东东东 碰西西西 南南南 北北北 6*6','四副刻子分别是东南西北。风刻都用上了，不另加门风刻、圈风刻或碰碰和。'],
 ['大三元','碰中中中 碰发发发 白白白 cde 7*7','中、发、白各有一副刻子或杠。只把其中一种做成对子，就要改看小三元。'],
 ['绿一色','碰发发发 BCD BCD FFF H*H','只用二、三、四、六、八条和发。记得排除带红色的五条、七条、九条。'],
 ['九莲宝灯','111 234 56 78 999 *5','拿走金色的五万，正好是一万和九万各三张、二到八万各一张。门清时同门九种来牌都能和。'],
 ['四杠','明1111 暗dddd 暗HHHH 明中中中中 5*5','四副杠再配一对将。杠多出来的牌不占将牌的位置，明杠、暗杠可以混用。'],
 ['连七对','11 22 33 44 55 66 7*7','同一门连续七个点数，每个点数恰好成一对。不再另计七对和清一色。'],
 ['十三幺','19 ai AI 东南西北 中发白 *中','万、筒、条各取一和九，再取七种字牌。十三种都齐，其中一种再多一张。'],

 ['清幺九','碰111 碰aaa III 999 A*A','全手只用三门的一和九。与混幺九相比，字牌也不能出现。'],
 ['小四喜','碰东东东 碰西西西 南南南 cde 北*北','三个方向做成刻或杠，余下那个方向正好做将。'],
 ['小三元','碰中中中 发发发 345 FGH 白*白','两种箭牌成刻或杠，余下一种箭牌成对。这里白板是将。'],
 ['字一色','碰西西西 碰中中中 北北北 发发发 东*东','十四张全是风牌或箭牌，手里没有万、筒、条。'],
 ['四暗刻','222 eee HHH 666 中*中','四副刻子都自己凑齐。这里等别人打出红中做将，四副刻子仍然全暗。'],
 ['一色双龙会','123 123 789 789 5*5','同一门的两副一二三、两副七八九，以一对五作将。看起来也像七对，取合法高分。'],

 ['一色四同顺','吃345 吃345 345 34*5 北北','同门同起点的顺子搭出四副，三、四、五万都恰好用完。'],
 ['一色四节高','碰222 333 444 555 白*白','同门四个连续点数各成一刻。顺子和刻子能互换拆法时，取整手的高分。'],
 ['一色四步高','吃123 345 567 78*9 中中','四副同门顺子的起点等距移动，每次一格或两格。这手从一、三、五、七起步。'],
 ['三杠','明7777 暗bbbb 明发发发发 DEF 9*9','三副杠，另有一副面子和一对将。杠的番种只取对应的最高一项。'],
 ['混幺九','碰111 碰中中中 iii 西西西 A*A','只用一、九和字牌组成这手牌。这里既有幺九数牌，也有字牌。'],

 ['七对','22 55 88 cc ff 北北 白*白','七个对子，不吃不碰。四张相同的牌也可以当成两对。'],
 ['七星不靠','147 be C*F 东南西北 中发白','七种字牌各一张，余下七张取自三门错开的 147、258、369。全手没有重牌。'],
 ['全双刻','碰222 碰ddd FFF 888 b*b','四副刻子和一对将全是二、四、六、八。将牌也必须是偶数。'],
 ['清一色','吃234 345 567 789 2*2','全手只有一种数牌。这手全是万子，吃过牌也允许。'],
 ['一色三同顺','吃234 吃234 23*4 efg 北北','同门完全相同的顺子有三副。这里吃出的两副和手里的第三副都算。'],
 ['一色三节高','碰333 444 555 efg 北*北','同一门的三个刻子点数连续，三万、四万、五万刚好排成阶梯。'],
 ['全大','吃789 ggg HHH iii 7*7','所有牌都落在七、八、九，顺子和刻子均可。'],
 ['全中','吃456 ddd EEE fff 4*4','全手只出现四、五、六，将牌也在这三个数里。'],
 ['全小','吃123 aaa BBB ccc 3*3','全手只出现一、二、三。这里的一二三万是顺子。'],

 ['清龙','123 456 78*9 eee 中中','同一门的一二三、四五六、七八九连成一条龙。不能把三副顺子跨门拼接。'],
 ['三色双龙会','123 789 abc ghi E*E','两门各有一二三和七八九，剩下那一门用一对五当将。'],
 ['一色三步高','吃234 345 45*6 abc 东东','同门三副顺子起点依次提高一格或两格。这手从二万、三万、四万开始。'],
 ['全带五','345 def EFG 555 e*e','每一组面子和将牌里都有五。三四五、四五六、五六七都可以。'],
 ['三同刻','碰333 ccc CCC 678 北*北','万、筒、条三门都做出同一点数的刻子或杠。'],
 ['三暗刻','222 fff HHH 34*5 白白','三个刻子全靠自己。若别人最后打出的牌补成其中一刻，那一刻就不能算暗刻。'],

 ['全不靠','147 be CF*I 东南西北 中发','三门从 147、258、369 各取一组中的牌，配上字牌，十四张互不重复。七种字牌都齐时改看七星不靠。'],
 ['组合龙','147 beh CFI 345 白*白','把三门分别分给 147、258、369，九张齐全便构成组合龙。这里另配三四五万和一对白板。'],
 ['大于五','678 ghi FGH 666 g*g','全手六到九。这手有六，所以够大于五，还没有到全大。'],
 ['小于五','234 abc BCD 111 c*c','全手一到四。有四就无法计全小，但仍然可以计小于五。'],
 ['三风刻','碰东东东 西西西 北北北 def 6*6','三种风牌成刻或杠。若第四种风牌恰好做将，就要改看小四喜。'],

 ['花龙','吃123 def GH*I 444 白白','由三门分别做一二三、四五六、七八九。这里从万起，经筒接到条。'],
 ['推不倒','吃abc ddd BBB FFF 白*白','整副牌的图案倒转后仍可辨作同一张。限一至五、八、九筒，二、四、五、六、八、九条和白板。'],
 ['三色三同顺','吃345 cde CD*E 777 白白','三门各有一副同起点的顺子。这里三门都是三四五。'],
 ['三色三节高','碰333 ddd EEE abc 北*北','三副刻子分属不同花色，点数恰好连续。这里是三万、四筒、五条。'],
 ['无番和','吃345 567 *abc DDD 中中','普通点和时没有任何其他可计番种，按无番和计 8 番。改成自摸就有了 1 番，反而不够起和。'],
 ['妙手回春','吃345 567 *abc DDD 中中','摸到牌墙最后一张普通牌并和牌，不另加自摸。试试改成平时摸到这张。','摸末'],
 ['海底捞月','吃345 567 *abc DDD 中中','和了摸完牌墙后打出的最后一张牌。自己摸到末张则看妙手回春。','末'],
 ['杠上开花','明2222 bc*d EFG 777 白白','开杠后的补牌正好和牌。花牌补牌不等于开杠补牌。','摸杠'],
 ['抢杠和','吃234 4*56 abc GHI 中中','别人把已碰的五万补成杠，你用这张五万和牌。不能再叠加和绝张。','杠'],


 ['双暗杠','暗4444 暗gggg abc EFG 南*南','两副都是暗杠，计 6 番。这两组不再重复计算双暗刻。'],
 ['碰碰和','碰333 碰fff 碰中中中 DDD 7*7','四副面子全为刻子或杠，外加一对将。碰出的也算。'],
 ['混一色','吃123 345 678 中中中 西*西','只有一种数牌，并混有字牌。去掉所有字牌后才可能做清一色。'],
 ['三色三步高','123 bcd CD*E 678 北北','三门各有一副顺子，起点依次升一格。这里是一万、二筒、三条。'],
 ['五门齐','123 def GHI 北北北 中*中','万、筒、条、风、箭五类都出现。把中作将也能凑够箭牌这一类。'],
 ['全求人','吃EFG 碰AAA 吃ghi 吃789 B*B','四副面子全明，最后一张由别人打出配成将。自己摸到二条就不再是全求人。'],
 ['双箭刻','碰中中中 白白白 666 abc 9*9','中、发、白里有两种做成刻或杠。这里另有六万和白板两副暗刻。'],

 ['明暗杠','明2222 暗ffff 345 DEF 8*8','一副明杠和一副暗杠合计 5 番。按补充细则单列，不能再拆成两项相加。','摸'],
 ['全带幺','123 ghi ABC 发发发 9*9','每副面子和将牌都含一、九或字牌。顺子看到一二三、七八九才算。'],
 ['不求人','123 def GHI 777 中*中','没有吃、碰、明杠，最后一张自己摸到。暗杠不破坏这项条件。','摸'],
 ['双明杠','明中中中中 明7777 abc DEF 1*1','两副杠都公开，包括碰过再补成的杠。这里双明杠计 4 番。','摸'],
 ['和绝张','碰555 4*56 abc GHI 中中','桌面已经明见三张五万，最后一张五万正好和牌。自己手里没亮出的牌不算明见。','绝'],

 ['箭刻','碰中中中 123 456 78*9 aa','中、发、白中的一种做成刻子或杠。只拿两张做将不算。'],
 ['圈风刻','碰东东东 123 def GH*I 白白','东风圈里，东风刻算圈风刻。不管座位在哪，大家的圈风都一样。'],
 ['门风刻','碰南南南 123 def GH*I 白白','你坐南家，南风刻就是门风刻。换到别的座位后，跟着自己的座风变。'],
 ['门前清','123 456 78*9 DDD 西西','整手没有吃、碰、明杠，以别人打出的牌和牌。换成自摸会按不求人计。'],
 ['平和','吃123 456 789 bcd H*H','四副面子都是顺子，将牌是数牌。国标的平和允许吃牌，也可以单听将牌。'],
 ['四归一','333 *345 cde CDE 西西','四张三万全部用入牌型，却没有开杠。这手三张成刻，第四张接进顺子。','摸'],
 ['双同刻','碰777 ggg 123 789 9*9','两门相同点数的刻子或杠。七万和七筒都做成刻子。','摸'],
 ['双暗刻','555 ccc 234 DEF 8*8','五万、三筒各有一副暗刻。最后来的八万只补将，不影响暗刻。','摸'],
 ['暗杠','暗eeee 123 456 78*9 白白','自己凑齐四张五筒并报暗杠。没有吃碰或明杠时，依然可以算门清。'],
 ['断幺','234 cde DE*F 666 bb','二至八的数牌组成整手，不能有一、九或字牌。这手还组成了三色三步高。'],

 ['一般高','123 123 def DEF 8*8','同一门有两副完全相同的顺子。这里两副一二三万计一般高。','摸'],
 ['喜相逢','123 abc 456 78*9 BB','不同门各有一副点数相同的顺子。这里一二三万与一二三筒相遇。'],
 ['连六','123 456 cde CDE 9*9','同门两副顺子前后紧接，盖住连续六个点数。这里是一到六万。','摸'],
 ['老少副','123 789 def DEF 8*8','同一门一副一二三和一副七八九。两副都用万子。','摸'],
 ['幺九刻','碰999 abc def gh*i 白白','一、九的刻或杠都可算。普通风刻没计圈风刻、门风刻等时，也可以算幺九刻。'],
 ['明杠','明3333 abc def gh*i 西西','用别人打出的牌开杠，或把自己的明碰补成杠。这里有四张三万。'],
 ['缺一门','123 456 78*9 bbb 中中','三种数牌里只出现两种。这手缺条，出现字牌也不影响。'],
 ['无字','吃123 def GHI 444 a*a','所有牌都是数牌，没有风牌和箭牌。若已经计了平和等番种，无字可能不再加。'],
 ['边张','12*3 def GHI 444 白白','只有三万能补一二万的边，或只有七能补八九，才是边张。若还有其他听口就不算。'],
 ['坎张','1*23 def GHI 444 白白','一三万中间只等二万。必须是整手唯一的听口。'],
 ['单调将','123 def GHI 444 白*白','只有白板能补出将牌。这一项在全求人、七对等牌型里不重复加。'],
 ['自摸','吃123 def GH*I 444 白白','自己摸到和牌的最后一张。这里已经吃牌，平时自摸可以另计 1 番。','摸'],
 ['花牌','吃345 567 *abc DDD 中中','起和先看基本番。点和达到 8 番，再加三张花牌。改成自摸后不够起和，花牌也不能补足。','花3']
];
export const examples=lessons.map(([name,tiles,text,mode=''],id)=>({
  name,id,points:name==='明暗杠'?5:fans[name],tiles,text,mode
}));
export const exampleByName=new Map(examples.map(row=>[row.name,row]));
export const alphabet='123456789abcdefghiABCDEFGHI东南西北中发白';
const kind={吃:'eat',碰:'peng',明:'exposed',暗:'hidden'};
export function readExample(row){
  const seen=new Uint8Array(34),melds=[],hand=[],groups=[];
  let win=-1;
  for(let code of row.tiles.split(' ')){
    let mark=false;
    const type=kind[code[0]],cards=[];
    if(type)code=code.slice(1);
    for(const glyph of code){
      if(glyph==='*'){mark=true;continue}
      const r=alphabet.indexOf(glyph);
      if(r<0||seen[r]===4)throw Error(row.name+' 的牌张有误');
      const id=r*4+seen[r]++;
      if(mark){
        if(win>=0||type)throw Error(row.name+' 的来牌有误');
        win=id;mark=false;
      }
      cards.push(id);
    }
    if(type)melds.push({type,cards});else hand.push(...cards);
    groups.push({type,cards});
  }
  const m=row.mode;
  return {hand,melds,win,groups,wind:1,round:0,flowers:Number(m.match(/花(\d)/)?.[1]??0),self:m.includes('摸'),
    fourth:m.includes('绝'),last:m.includes('末'),kong:m.includes('杠')};
}
export function compareSource(spec){
  const base={...spec,kong:false,last:false};
  return [scoreHand({...base,self:false}),scoreHand({...base,self:true})];
}

// Replay only the example hand. Never consult the current table or wall.
export function listening(spec){
  const hand=spec.hand.filter(id=>id!==spec.win);
  const seen=hand.concat(...spec.melds.map(m=>m.cards));
  const shown=spec.melds.filter(m=>m.type!=='hidden').flatMap(m=>m.cards);
  const alternatives=[];
  for(const r of waiting(hand,spec.melds.length)){
    const count=seen.filter(id=>rank(id)===r).length;
    if(count>=4)continue;
    let win=r*4;
    while(seen.includes(win))win++;
    const fourth=shown.filter(id=>rank(id)===r).length===3;
    const example={...spec,win,hand:hand.concat(win),fourth,kong:false,last:false};
    const [claim,draw]=compareSource(example);
    if(claim&&draw)alternatives.push({r,claim,draw,win});
  }
  return {hand,alternatives};
}


export const points=[...new Set(examples.map(x=>x.points))];
const mix=(list,random)=>{
  const a=list.slice();
  for(let j=a.length-1;j>0;j--){
    const k=Math.floor(random()*(j+1));
    [a[k],a[j]]=[a[j],a[k]];
  }
  return a;
};

export function fanQuestions(random=Math.random){
  // Five different levels, one payable pattern per answer set. Suppressed
  // patterns make particularly useful distractors: the prompt asks what
  // actually scores, not what the tiles might resemble.
  return mix([[1,2],[4,7],[8,8],[12,24],[32,88]],random).map(([lo,hi])=>{
    const group=examples.filter(x=>x.points>=lo&&x.points<=hi);
    const example=mix(group,random)[0],points=scoreHand(readExample(example));
    const paid=new Set(points.fan.map(x=>x.name));
    const others=mix(group.filter(x=>!paid.has(x.name)),random);
    if(others.length<2)others.push(...mix(examples.filter(x=>x.points<lo&&!paid.has(x.name)),random));
    return {id:example.id,options:mix([example,...others.slice(0,2)].map(row=>row.id),random)};
  });
}

// Each group contributes one question. Draw all three before recycling it.
// Photographs are frames of the local game, with no HUD or answer plaques.
function card(id,title,answer,clue,...others){
  return {id,title,answer,clue,options:[answer,...others]};
}
const groups=[
  [
    card('library','石柱之间','李文正图书馆','成排的石柱围住中庭，正门外是长台阶和喷泉。','纪忠楼','行政楼','焦廷标馆'),
    card('engineer','两座天井','工科综合科研大楼','从上面看，白色的长楼围出两个多边形的院子。','人文社科科研楼','能环科研综合楼','纪忠楼'),
    card('humanity','夕照高窗','人文社科科研楼','湖畔一高一低的楼体交错，最高处有一抹红。','工科综合科研大楼','李文正图书馆','教学楼一')
  ],[
    card('gate','路口的红帐篷','北门','新生报到时，志愿者会在这扇门后等你。','南门','东门','东北门'),
    card('academy','书架与长桌','健雄书院','沿一楼走廊往西走，就是 JH01 班的报到席。','李文正图书馆','纪忠楼','教学楼一'),
    card('dorm','屋顶的蓝色方阵','桃园宿舍区','这些宿舍在北食堂附近，同一片园区里还有健雄书院。','橘园宿舍区','梅园宿舍区','教学楼一')
  ],[
    card('arena','夜色里的银翼','九龙湖体育馆','一圈金属肋条围住圆顶，南面是军训集合的广场。','焦廷标馆','游泳馆','风雨球场'),
    card('pool','连续的红色拱顶','游泳馆','玻璃长墙上方排着波浪形的屋顶，里面有分道线。','九龙湖体育馆','焦廷标馆','风雨球场'),
    card('field','弧线与白线','橘园田径场','看一侧的蓝色球场和跑道后的宿舍，场地在校园西南角。','桃园田径场','桃园风雨球场','中央大草坪')
  ],[
    card('tower','暮色中的拱门','至善亭','从中间往上看，屋顶藏着八角藻井。','南门','焦廷标馆','健雄书院'),
    card('bridge','水面的折线','九曲桥','沿桥面观察，红色的线会跟着每个拐角一起转弯。','临湖栈道','樱庭连桥','月牙湾石滩'),
    card('lawn','圆弧与喷泉','中央大草坪','正对图书馆南广场，放风筝时脚下就是这片草地。','桃园田径场','橘园田径场','叠翠花园')
  ],[
    card('garden','同心圆','叠翠花园','沿南北中轴分布，步道两边的花坛左右对称。','中央大草坪','图书馆南广场','体育馆南广场'),
    card('walk','花下的台阶','樱庭连桥','两棵樱花树之间有一段木梯，从庭院通向二层。','九曲桥','健雄书院','临湖栈道'),
    card('avenue','树荫下的骑行道','中央大道','沿途的树荫几乎连成一片，这条路也有赛车挑战。','两江东路','两江南路','东南路')
  ]
];
export const rounds=groups.flat();
export const quizLength=groups.length;

function shuffle(items,random){
  const out=items.slice();
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}

export function createQuiz(random=Math.random,previous){
  const stacks=groups.map((group,i)=>{
    const left=previous?.stacks?.[i];
    if(left?.length)return left.slice();
    const fresh=shuffle(group,random);
    if(previous?.questions.some(q=>q.id===fresh[0].id))[fresh[0],fresh[1]]=[fresh[1],fresh[0]];
    return fresh;
  });
  const order=shuffle(stacks.map(cards=>cards.shift()),random);
  const slots=shuffle([0,1,2,3,Math.floor(random()*4)],random);
  const questions=order.map((r,i)=>{
    const options=shuffle(r.options.filter(s=>s!==r.answer),random);
    options.splice(slots[i],0,r.answer);
    return {...r,options};
  });
  return {questions,stacks,index:0,score:0,correct:0,answered:0,done:false,clue:false,hints:0,results:[]};
}

export function revealClue(g){
  if(g.done||g.clue)return false;
  g.clue=true;g.hints++;return true;
}
export function answerQuiz(g,choice){
  if(g.done||g.index>=g.questions.length)return null;
  const round=g.questions[g.index],correct=choice===round.answer;
  const points=correct?(g.clue?80:100):0;
  g.answered++;if(correct)g.correct++;
  g.score+=points;
  const result={correct,round,points,choice,clue:g.clue,score:g.score};
  g.results.push(result);
  g.index++;g.clue=false;
  if(g.index===g.questions.length)g.done=true;
  return result;
}

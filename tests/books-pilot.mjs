// An input-only pilot. Also serialized into the browser for real-time tests.
export function plan(g,i=0,delay=12,collect=true){
 const p=g.seats[i],pages=g.pages;
 if(g.over||p.haul||p.return)return 0;
 const steer=(x)=>{
    const dx=x-p.x-p.dx*2;
    return dx<-58?1:dx>58?2:0;
 };
 if(p.on>=0){
   const a=pages[p.on],b=pages[p.on+1];
   if(!b||p.on>=g.camp+4)return steer(a.x);
   if(a.stamp&&!a.taken&&collect)return steer(a.x+a.stamp);
   const sign=Math.sign(b.x-a.x);
   const point=a.x+sign*(a.w*.5-330);
   const dx=(point-p.x)*sign;
   if(p.on&&g.t-p.landing<delay)return steer(dx>0?point:a.x+sign*a.w*.38);
   if(b.opens&&b.opens-g.t>33)return steer(point);
   if(dx>250)return steer(point);
   return (sign<0?1:2)|4;
 }
 const b=pages[Math.min(g.last,p.book+1)],target=b.x+(b.stamp&&!b.taken&&collect?b.stamp*.75:0);
 const dist=Math.abs(target-p.x);
 const short=p.dy<=0&&p.y>b.y&&dist<660&&(!b.opens||b.opens-g.t<3);
 return steer(target)|(short?0:4);
}
export async function pilot(p,side=0,delay=13){
 await p.evaluate(([side,source,delay])=>{
   const select=new Function('return ('+source+')')();
   const keys=side&&qa.ascent.game.localPair?['ArrowLeft','ArrowRight','Enter','KeyM','ArrowDown']:['KeyA','KeyD','Space','KeyE','KeyR'];
   const round=qa.ascent.game;
   let prev=0;
   function frame(){
     const f=qa.ascent;
     if(!f.active||f.phase!=='play'||!qa.online&&f.game!==round)return;
     const next=f.ready?select(f.game,side,delay):0;
     if(next!==prev){
       for(const down of [false,true])keys.forEach((code,i)=>{
         const bit=1<<i;if(((prev^next)&bit)&&!!(next&bit)===down)
           dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
       });
       prev=next;
     }
     requestAnimationFrame(frame);
   }
   requestAnimationFrame(frame);
 },[side,plan.toString(),delay]);
}

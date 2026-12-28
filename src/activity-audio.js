// Single dry contact sounds, built on demand. A fixed, short noise buffer
// per surface avoids re-generating a random buffer for every discard.
export function activityHit(kind,sampleRate){
  const tile=kind==='tile',card=kind==='card',toss=kind==='throw';
  const duration=tile?.086:card?.132:toss?.24:.143;
  const pcm=new Float32Array(Math.ceil(sampleRate*duration));
  let seed=91677,low=0,mid=0;
  const f0=tile?630:card?1050:toss?245:175;
  const f1=tile?4700:card?6400:toss?1950:2950;
  const a=1-Math.exp(-2*Math.PI*f0/sampleRate),b=1-Math.exp(-2*Math.PI*f1/sampleRate);
  for(let i=0;i<pcm.length;i++){
    const t=i/sampleRate,u=t/duration;
    const z=((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1;
    low+=a*(z-low);mid+=b*(z-mid);
    const n=mid-low,end=Math.min(1,(1-u)*12);
    let y;
    if(tile){
      const sample=t*6.2831853;
      y=(.29*Math.sin(sample*1173)+.16*Math.sin(sample*2146))*Math.exp(-86*t)+
        n*(.52*Math.exp(-124*t)+.18*Math.exp(-218*Math.abs(t-.023)));
    }else if(card){
      y=n*(.28*Math.exp(-39*Math.abs(t-.041))+.16*Math.exp(-120*Math.abs(t-.086)))+
        .1*Math.sin(1800*t)*Math.exp(-155*Math.abs(t-.079));
    }else if(toss){
      y=n*.72*Math.sin(Math.PI*u)**1.6*(.8+.2*Math.cos(123*t));
    }else{
      y=n*(.5*Math.exp(-75*t)+.24*Math.exp(-95*Math.abs(t-.024)))+
        .3*Math.sin(t*(1470-2340*t))*Math.exp(-47*t);
    }
    pcm[i]=y*end*Math.min(1,t*2900);
  }
  return pcm;
}

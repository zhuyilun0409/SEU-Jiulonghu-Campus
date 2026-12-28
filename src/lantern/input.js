// Zero is rest, then 32 sectors starting at twelve o'clock.
export const heading=(x,z)=>x||z?1+((Math.round(Math.atan2(x,-z)*16/Math.PI)+32)%32):0;
export const pickIndex=(g,i)=>3*(g.wave-1)+i;

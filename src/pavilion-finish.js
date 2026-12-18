// Retain the surveyed geometry and the existing raised strokes. A dedicated
// material prevents the plaza's regular paving grid from crossing the tablet.
export function pavilionSurfaces(name,ids,materials,surface){
  if(!name.startsWith('至善亭'))return;
  const keys=materials.map(([m])=>m.endsWith('石牌')?24:m.endsWith('字金')?25:
    m.includes('亭木')?26:m.includes('亭石')?27:0);
  for(let i=0;i<ids.length;i++)if(keys[ids[i]])surface[i]=keys[ids[i]];
}

export const pavilionFinish=`
  vec2 site=mat2(.998016,.062958,-.062958,.998016)*(p+vec2(20.,308.));
  vec2 card=vec2(site.x,(site.y-7.68)*1.0499);
  float edge=min(2.19-abs(site.x),1.44-abs(site.y-7.68));
  float dusk=1.-day;
  if(kind==24.){
    vec2 rock=abs(face.y)>.6?card:wall;
    float clay=noise2(rock*vec2(8.4,11.5));
    float mica=noise2(rock*67.);
    float fleck=noise2(rock*152.);
    float grit=smoothstep(.59,.93,mica+.14*clay)*.21-smoothstep(.55,.924,fleck)*.44;
    float lip=smoothstep(.002,.019,edge);
    float relief=.915+.13*clay+nearAmount*(grit+.19*(mica-.46)+.213*(1.-lip));
    diffuseColor.rgb=vec3(.308,.273,.24)*relief*(1.-.22*wet);
    diffuseColor.rgb*=.56+.44*smoothstep(.249,.386,wp.y);
    float grazing=pow(1.-abs(dot(face,normalize(cameraPosition-wp))),4.);
    totalEmissiveRadiance+=vec3(.1,.103,.112)*grazing*(.34+.66*day);
    float falloff=exp(-.52*card.y*card.y);
    totalEmissiveRadiance+=vec3(.093,.049,.017)*dusk*falloff;
  }else if(kind==25.){
    float brush=noise2(card*vec2(42.,173.));
    float bevel=smoothstep(.61,.942,face.y);
    float sheen=pow(max(0.,dot(reflect(normalize(wp-cameraPosition),face),solar)),18.);
    diffuseColor.rgb=mix(vec3(.245,.084,.012),vec3(.96,.553,.084),bevel)*(.81+.33*brush);
    vec3 glow=vec3(1.,.585,.132);
    totalEmissiveRadiance+=glow*bevel*(.129+.37*dusk+.61*sheen*day);
  }else if(kind==26.){
    // Follow the eight panels in their own radial/tangent directions.
    vec2 sector=abs(site);
    sector=vec2(max(sector.x,sector.y),min(sector.x,sector.y));
    if(sector.y>sector.x*.41421356)sector=vec2(sector.x+sector.y,sector.x-sector.y)*.70710678;
    float u=sector.y+.0071*sin(sector.x*8.1+sector.y*12.3);
    float timber=noise2(vec2(u*167.,sector.x*5.16));
    float knots=noise2(vec2(u*42.,sector.x*1.92));
    float batten=abs(fract(sector.y/max(.3,sector.x)*7.2426+.5)-.5);
    float occlusion=.61+.39*smoothstep(.017,.162,batten);
    diffuseColor.rgb*=vec3(.811,.837,.912)*(.687+.335*timber+.26*knots)*occlusion;
    totalEmissiveRadiance+=diffuseColor.rgb*dusk*(.37+.44*knots);
  }else{
    vec2 stone=wall+vec2(wp.y*.022,site.y*.017);
    float vein=noise2(stone*vec2(2.54,7.8));
    float sand=noise2(stone*124.);
    float flaws=noise2(stone*41.);
    float pigment=.212*(sand-.519)-.185*smoothstep(.68,.824,flaws);
    float joint=abs(fract((wp.y-.811)/1.21+.5)-.5)*1.21;
    float cap=1.-smoothstep(.002,.011+fwidth(joint),joint);
    float wash=.712+.288*smoothstep(.8,1.48,wp.y+.153*(vein-.55));
    diffuseColor.rgb*=(.938+.117*vein+nearAmount*(pigment-.31*cap))*wash;
    diffuseColor.rgb*=1.-.23*wet*smoothstep(4.,5.06,max(abs(site.x),abs(site.y)));
  }
`;

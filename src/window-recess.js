// Cast a short ray inside the measured double window. All distances are local
// to the jambs. There is no second scene, render target or per-window draw.
export const windowRecess=/* glsl */`
   float reveal=mix(.45,1.,smoothstep(.02,.63,exposureSky));
   if(measured){
     vec2 inset=smoothstep(vec2(.002),vec2(.105,.067),border);
     reveal*=.64+.36*inset.x*inset.y;
     if(uv.y<1024.&&eye<92.){
       float focus=1.-smoothstep(48.,92.,eye);
       vec2 room=vec2(uv.x*.5,uv.y);
       vec2 front=fract(room);
       vec3 rayIn=vec3(-.58*dot(view.xz,vec2(face.z,-face.x)),-view.y,
                       max(.018,abs(dot(view,face))));
       vec2 bounds=mix(front,1.-front,step(vec2(0.),rayIn.xy));
       vec3 reach=vec3(bounds,.44+.28*shade)/max(abs(rayIn),vec3(.001));
       float toSide=min(reach.x,reach.y);
       float dist=min(toSide,reach.z);
       vec3 hit=vec3(front,0.)+dist*rayIn;
       float depth=hit.z;
       float side=1.-smoothstep(-.022,.022,toSide-reach.z);
       float horizontal=smoothstep(-.036,.036,reach.x-reach.y);
       float up=step(.5,hit.y);
       float lightWell=.54+.34*smoothstep(.42,.99,1.-depth);
       float skylight=.27+.73*clamp(dot(face,solar)*.73+.51,0.,1.);
       float cut=side*horizontal*up;
       vec3 stone=mix(vec3(.154,.148,.139),mix(vec3(.21,.218,.203),vec3(.085,.096,.098),up),horizontal);
       vec3 inner=mix(vec3(.055,.076,.089),vec3(.173,.13,.088),shade);
       vec3 paint=mix(inner,stone,side)*lightWell;
       // A rail, head reveal and a compressed fold at the curtain end.
       float recess=1.-smoothstep(.017,.048,depth);
       float line=1.-smoothstep(.009,.028,abs(depth-.151));
       float shadeWidth=.035+.41*smoothstep(.11,.96,shade);
       float fabric=1.-smoothstep(shadeWidth-.035,shadeWidth+.014,
         min(hit.x,1.-hit.x)+.1*side+.03*sin(hit.y*3.+shade*8.));
       float textile=.66+.18*sin(hit.x*92.+shade*6.)+.092*sin(hit.x*187.);
       vec3 voile=mix(vec3(.23,.32,.337),vec3(.49,.36,.24),smoothstep(.27,.73,pane));
       paint=mix(paint,voile*textile,fabric*(1.-.78*cut));
       paint*=1.-.35*line*side;
       paint=mix(paint,vec3(.021,.029,.031),.58*recess);
       float transmit=(1.-.87*frame)*(1.-.81*glancing)*(1.-.86*shadeBand);
       diffuseColor.rgb+=paint*(.32+.49*skylight)*transmit*day*focus;
       totalEmissiveRadiance+=paint*transmit*.072*day*focus;
       reveal*=1.-(.18*side+.14*shadeBand+.23*recess)*focus*(1.-glancing);
     }
   }
`;

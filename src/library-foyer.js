// Project the exterior ray through the three door openings into one shared
// vestibule. Its floor, ceiling, inner mullions and stacks therefore slide
// at different speeds as the player walks past the door. No indoor level
// or secondary camera is loaded here.
export const libraryHall=`
  float lineAt(float x,float halfWidth,float aa){
    return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(x));
  }
  vec3 throughLibrary(vec3 p,vec3 view){
    const mat2 frame=mat2(.998016,.062958,-.062958,.998016);
    vec2 local=frame*p.xz;
    vec2 toward=frame*view.xz;
    vec3 origin=vec3(local.x,clamp(p.y-6.37,.001,6.66),0.);
    vec3 ray=vec3(-toward.x,-view.y,max(toward.y,.077));
    vec2 rim=mix(vec2(-11.1,0.),vec2(11.1,6.7),step(vec2(0.),ray.xy));
    vec2 hit=abs(rim-origin.xy)/max(abs(ray.xy),vec2(.001));
    float distance=min(min(hit.x,hit.y),9.8/ray.z);
    vec3 room=origin+distance*ray;
    vec3 warm=vec3(1.,.684,.354);
    vec3 white=mix(vec3(1.,.853,.65),vec3(.776,.88,1.),day);
    float aa=clamp(length(fwidth(room))*.37,.006,.156);
    float indoor=mix(1.-.74*smoothstep(.3,.88,afterHours),.245,day);
    vec3 c;
    if(hit.y<min(hit.x,9.8/ray.z)){
      vec2 tile=vec2(room.x,room.z);
      vec2 span=(fract(tile/vec2(3.62,2.45)+.5)-.5)*vec2(3.62,2.45);
      vec2 join=abs(fract(tile*vec2(.83,.964)+.5)-.5);
      float seam=lineAt(min(join.x,join.y),.009,aa);
      float panel=lineAt(span.x,1.145,aa)*lineAt(span.y,.087,aa);
      float glow=exp(-4.15*span.y*span.y)*lineAt(span.x,1.29,.4);
      if(ray.y>0.){
        float batten=lineAt(fract(room.x*5.78)-.5,.083,min(.38,aa*4.));
        c=white*(.136-.037*seam-.034*batten)+warm*(.276*glow+2.57*panel);
      }else{
        float returnLight=exp(-1.84*span.x*span.x)*(.64+.194*cos(room.z*1.39));
        c=vec3(.081,.089,.101)*(.89-.41*seam)+warm*(.143*returnLight+.099*glow);
        c*=mix(.63,1.,smoothstep(.12,2.05,room.z));
      }
    }else{
      float s=hit.x<9.8/ray.z?room.z:room.x;
      float period=3.62;
      float u=abs(mod(s+period*.5,period)-period*.5);
      float top=room.y;
      float cornice=lineAt(top-5.75,.084,aa);
      float spot=exp(-.87*u*u)*smoothstep(1.62,6.57,top);
      c=mix(white*.246,warm*.62,spot)+warm*cornice*.58;
      c*=.665+.335*smoothstep(.13,1.6,top);
      float slat=lineAt(fract(s*7.61)-.5,.152,min(.45,aa*6.));
      c*=1.-.36*slat*smoothstep(1.17,1.36,u);
      float shelf=lineAt(u,.999,aa)*lineAt(top-1.855,1.46,aa);
      float row=top/.387,col=s*11.6;
      float seed=hash2(floor(vec2(col,row)));
      vec3 back=mix(vec3(.043,.075,.083),vec3(.301,.136,.072),smoothstep(.32,.96,seed));
      back+=vec3(.237,.263,.173)*smoothstep(.48,.729,hash2(floor(vec2(col,row))+2.2));
      float spine=step(fract(row),.68+.245*seed);
      back*=.221+.78*spine*(.637+.36*step(.13,fract(col)));
      back+=warm*(.327*lineAt(fract(row)-.067,.084,min(.33,aa*2.))+.123);
      back=mix(back,warm*.216,.115);
      c=mix(c,back,shelf);
      c+=warm*.97*lineAt(u-1.185,.021,aa)*lineAt(top-2.29,2.08,aa);
      c*=1.-lineAt(u-1.661,.102,aa)*.74;
    }
    // A second row of glazing, with an automatic door track and an opaque
    // header. Keep the inside floor unmapped below its sill.
    vec2 lobby=origin.xy+ray.xy*2.86/ray.z;
    float area=smoothstep(2.84,2.9,room.z);
    float bx=abs(mod(lobby.x+.906,1.812)-.906);
    float trim=max(lineAt(bx-.849,.044,aa),lineAt(lobby.y-3.428,.072,aa));
    trim=max(trim,.79*lineAt(lobby.y-4.965,.049,aa));
    c=mix(c,vec3(.031,.046,.048),trim*area);
    c+=white*lineAt(lobby.y-3.337,.015,aa)*area*.84;
    c*=1.-.383*area*lineAt(lobby.y-1.232,.071,.021);
    c*=.59+.41*smoothstep(0.,1.36,origin.y);
    return c*indoor;
  }
`;

// The night balance is applied after the generic wall washers. A metallic
// reveal stays dark. A warm pool on the landing marks each entry.
export const entranceLight=`
  if(axis.y>46.89&&axis.y<58.166&&abs(axis.x)<13.72&&wp.y>6.16&&wp.y<14.26){
    float u=abs(axis.x),h=wp.y;
    float jamb=min(abs(u-5.),abs(u-10.92));
    float doorDistance=min(u,abs(u-7.25));
    float glow=1.-day;
    if(kind==4.&&axis.y>47.64&&axis.y<48.18&&u<10.91){
      vec3 viewDir=normalize(cameraPosition-wp);
      float grazing=1.-abs(dot(viewDir,face));
      vec3 vestibule=throughLibrary(wp,viewDir);
      vec3 sky=totalEmissiveRadiance*day*.79;
      vec3 tint=vec3(.014,.029,.051)*(.813+.53*day);
      totalEmissiveRadiance=tint+sky+vestibule*(.79-.58*grazing);
      float seal=1.-smoothstep(.02,.07,abs(h-7.747));
      totalEmissiveRadiance+=vec3(.071,.089,.094)*seal;
      diffuseColor.rgb*=.37;
    }else if(kind==7.||kind==14.||kind==15.||kind==16.||kind==1.){
      float setback=smoothstep(47.72,50.91,axis.y);
      float toe=smoothstep(6.36,6.79,h);
      float facing=abs(dot(face,vec3(.062958,0.,.998016)));
      if(h<13.12){
        float gap=smoothstep(.13,.67,jamb);
        float wash=exp(-.773*abs(h-12.71))*(.27+.71*setback);
        float beacon=exp(-1.34*abs(h-8.18)-1.86*jamb)*setback;
        vec3 side=vec3(1.,.711,.386)*(.184*wash+.54*beacon);
        float d=abs(axis.y-49.534);
        float doorLight=exp(-.264*d*d-.164*doorDistance*doorDistance);
        float floorWash=step(.75,face.y)*doorLight;
        float falloff=(.48+.38*toe+.17*gap)*(.79+.21*facing);
        totalEmissiveRadiance=totalEmissiveRadiance*(.34+.21*setback)*falloff+
          (side+vec3(.21,.146,.073)*floorWash)*glow;
        diffuseColor.rgb*=mix(.68,1.04,gap)*(.76+.24*toe+.19*step(.75,face.y));
      }
    }
  }
`;

import {libraryHall} from './library-foyer.js';
import {foodOrigin,foodRight} from './food-space.js';
// An exterior glass treatment for three Blender door sets. Project a shallow
// recess through the glass from the same view ray used by the sky reflection.
// The doors, handles, kick plates and lettering are the original 3D meshes.
export const entryGlass=`
  ${libraryHall}
  float cover(float x,float radius,float blur){
    return 1.-smoothstep(radius-blur,radius+blur,abs(x));
  }
  vec3 behindGlass(vec3 p,vec3 local,vec3 surface,vec3 ray,float night){
    bool library=local.z>42.,dorm=local.z<-.5;
    if(library&&surface.z>.79)return throughLibrary(p,ray);
    vec2 right=library?vec2(.998016,-.062958):${foodRight};
    float u=dorm?local.x:dot(p.xz-(library?vec2(0.):${foodOrigin}),right);
    float v=local.y-(library?6.408:dorm?.233:.167);
    float h=library?4.33:dorm?3.19:3.26;
    float depth=library?6.35:dorm?3.64:4.71;
    vec3 t=normalize(vec3(surface.z,0.,-surface.x)+.0001);
    vec2 slope=-vec2(dot(ray,t),ray.y)/max(.237,dot(surface,ray));
    vec2 pane=vec2(u,v);
    vec2 back=pane+depth*slope;
    float blur=clamp(length(fwidth(back))*.53,.006,.15);
    float period=library?3.672:dorm?2.63:3.97;
    float bx=(fract(back.x/period+.5)-.5)*period;
    float by=back.y/h;
    vec3 amber=mix(vec3(.99,.606,.29),vec3(1.,.772,.49),float(library));
    vec3 soft=mix(vec3(.76,.874,1.),amber,.51);
    float wash=exp2(-1.73*bx*bx)*(.44+.76*smoothstep(.25,.85,by));
    float panels=cover(abs(bx)-period*.45,.092,blur);
    float groove=cover(fract(back.x*7.12)-.5,.15,min(.42,blur*7.));
    vec3 wall=mix(soft*.206,amber*(.227+.34*wash),.83)*(.85+.15*by);
    wall+=amber*(.49*cover(abs(bx)-period*.389,.027,blur)*cover(by-.53,.346,blur/h));
    wall*=1.-.823*panels;
    wall*=1.-.234*groove*smoothstep(.28,.36,abs(bx)/period);
    if(dorm){
      float line=abs(back.x);
      float opening=cover(back.x,1.11,blur)*cover(by-.404,.397,blur/h);
      vec3 corridor=mix(vec3(.034,.057,.088),soft*.221,smoothstep(.25,.83,by));
      corridor+=soft*.47*cover(by-.609,.023,blur/h)*cover(back.x,.656,blur);
      wall=mix(wall,corridor,opening);
      wall*=1.-.667*cover(line-1.12,.048,blur);
      wall+=amber*.588*cover(line-1.53,.054,blur)*cover(by-.58,.145,blur/h);
      wall*=.78+.22*smoothstep(.15,.23,by);
    }else if(library){
      // Muted reading-room colours diffused through the exterior doors.
      float niche=cover(bx,1.284,blur)*cover(by-.39,.278,blur/h);
      float book=hash2(floor(vec2(back.x*10.41,back.y*2.23)));
      vec3 rows=mix(vec3(.024,.057,.061),vec3(.18,.079,.03),book);
      rows*=.45+.55*smoothstep(.026,.13,fract(back.y*2.23));
      rows+=amber*.181*cover(fract(back.y*2.23)-.129,.033,min(blur*2.,.283));
      wall=mix(wall,rows,niche*.94);
      wall+=soft*.894*cover(bx,1.14,blur)*cover(by-.705,.013,blur/h);
    }else{
      float panel=cover(by-.685,.109,blur/h)*cover(bx,1.594,blur);
      float rail=cover(by-.344,.013,blur/h);
      float tile=cover(fract(1.41*back.x)-.5,.443,min(.194,blur));
      wall=mix(wall,vec3(.018,.064,.057)+soft*.092*tile,panel);
      wall+=amber*.87*cover(by-.55,.009,blur/h)*cover(bx,1.335,blur);
      wall*=mix(.31,1.,smoothstep(.32,.35,by));
      wall+=soft*.237*rail;
    }
    wall+=amber*cover(by-.956,.019,blur/h)*.56;
    vec3 lit=wall;
    if(back.y>h||back.y<0.){
      bool high=back.y>h;
      float z=clamp(((high?h:0.)-v)/slope.y,0.,depth);
      float x=u+slope.x*z;
      float seam=abs(fract(x*.94)-.5);
      float row=abs(fract(z*.613)-.5);
      float e=clamp(blur*(.22+.68*z/depth),.009,.126);
      float line=cover(row,.026,e*.69)*cover(fract(x*.51)-.5,.294,e*.47);
      float ledge=cover(seam,.006,e)+cover(row,.006,e);
      vec3 ceiling=soft*(.21-.05*ledge)+amber*(.12*exp2(-19.*row*row)+1.32*line);
      vec3 floorLight=soft*(.069-.016*ledge)+amber*.072*exp2(-13.*row*row);
      lit=high?ceiling:floorLight;
    }
    // A closer plane gives the vestibule a second, slower parallax layer.
    vec2 nearBay=pane+depth*.47*slope;
    float bar=abs(fract((nearBay.x+.21)/period)-.5)*period;
    float upright=cover(bar,.082,blur*.52);
    float band=cover(nearBay.y-.761*h,.048,blur*.43);
    float zone=smoothstep(.0,.07,nearBay.y)*(1.-smoothstep(h-.03,h,nearBay.y));
    lit=mix(lit,vec3(.039,.033,.026),max(upright,band)*zone*.92);
    lit+=zone*amber*.293*cover(bar-.092,.012,blur*.55);
    float film=1.-smoothstep(.74,1.22,v);
    lit=mix(lit,vec3(.039,.058,.064)+soft*.061*smoothstep(0.,.96,v),.53*film);
    float tint=1.-.11*cover(v-1.36,.117,.007);
    float openHour=1.-(dorm?.27:.63)*smoothstep(.35,.9,afterHours);
    float entryPower=library?.932:dorm?.618:.819;
    return lit*tint*entryPower*mix(.298,openHour,night);
  }
`;

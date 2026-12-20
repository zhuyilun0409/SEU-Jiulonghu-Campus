// Contour study of the three tiles, from the April 2007 naming ceremony, photograph 8.
// https://oic.seu.edu.cn/2018/0117/c68846a582018/page.htm
// The positions preserve the distinctive running hand, including the compact central 忠.
// Colour and the horizontal layout follow the existing game art direction.
export const jizhongGlyphs=[
 {cx:198,cy:191,skew:.106,scale:.236,paths:[
 'M112 47 Q127 53 133 69 Q139 84 116 110 C128 109 147 107 154 116 Q160 129 146 145 L116 183 Q136 177 145 183 Q155 189 139 205 L99 245 Q85 260 78 260 Q85 245 105 218 L90 223 Q77 218 75 199 C74 189 96 184 103 162 L79 165 C69 164 60 148 63 132 C66 120 89 103 105 78 Q114 64 109 51 Z M91 139 Q108 138 130 126 Q102 127 91 139 Z',
 'M58 272 Q65 291 82 294 Q116 278 148 230 L154 230 Q148 255 123 282 L101 309 Q94 322 76 313 Q56 293 58 272 Z',
 'M198 143 Q217 139 248 140 Q269 135 276 145 Q277 153 260 166 L234 189 Q271 188 260 206 Q252 213 230 210 C208 223 183 252 192 280 C207 308 277 313 309 301 C330 293 331 254 337 226 Q340 232 346 269 C350 289 349 310 329 319 C299 334 226 332 189 301 Q168 280 174 257 Q178 236 198 211 L196 195 L219 185 L241 156 Q213 156 198 148 Z'
 ]},
 {cx:206,cy:199,skew:.085,scale:.259,paths:[
 'M191 76 Q204 79 211 94 L211 124 Q242 126 248 147 C254 165 236 194 216 199 L211 201 L207 237 L193 250 L196 197 L181 203 Q171 227 163 228 Q154 230 154 219 L162 185 Q150 196 137 192 Q119 189 111 154 C124 169 135 172 155 157 Q179 137 198 127 Q202 94 191 76 Z M194 142 Q172 151 173 186 L196 186 Z M211 138 L211 184 Q226 167 226 147 Q226 136 211 138 Z',
 'M151 233 Q149 255 134 288 C133 304 137 324 118 323 Q105 322 113 293 L129 263 Z',
 'M186 253 Q199 254 222 246 C242 241 282 239 296 250 Q302 263 272 270 L253 272 Q259 255 245 257 L223 258 L202 273 Q193 276 186 253 Z',
 'M163 264 C186 296 215 308 250 300 L226 273 Q238 275 253 290 C266 291 286 297 281 310 Q278 323 246 323 Q198 323 170 285 Z'
 ]},
 {cx:205,cy:181,skew:.068,scale:.218,paths:[
 'M117 22 Q145 21 154 44 Q145 83 146 112 Q168 109 176 115 Q181 129 164 134 L145 142 L142 180 L149 185 L172 154 L178 153 Q175 166 146 203 L145 328 Q146 351 139 350 Q124 340 112 289 Q121 305 130 311 L131 220 Q107 248 96 271 Q89 280 74 279 C49 278 86 226 97 211 Q115 184 122 155 Q95 155 68 136 Q90 132 134 116 C136 58 134 35 117 22 Z M127 172 Q99 222 86 246 Q110 227 131 204 Z',
 'M191 79 Q199 83 210 113 L235 115 L238 92 Q221 96 222 87 C244 73 273 58 299 75 Q308 84 291 107 L279 142 L269 151 L250 156 L247 174 L286 164 L307 166 Q278 194 268 222 L309 218 L348 222 L344 231 L278 232 L268 237 L260 272 Q312 275 313 287 L308 294 Q286 282 251 281 C225 303 202 310 187 301 Q214 292 229 281 L207 281 L222 246 Q182 265 159 260 Q155 253 166 250 L207 239 L207 222 L211 194 Q217 178 222 176 L222 212 L236 207 L235 190 L221 187 L230 181 L235 177 L235 160 Q222 162 213 153 L233 144 L234 125 L214 125 L208 143 L199 145 Q198 109 191 79 Z M250 90 L249 109 L268 107 L263 122 L247 126 L249 143 L275 135 Q288 115 282 83 Q264 82 250 90 Z M247 187 L246 206 L264 201 L279 178 Z M220 222 L219 237 L233 234 L236 220 Z M246 216 L245 231 L262 228 L264 213 Z M236 244 L226 269 L251 270 L257 237 Z'
 ]}
];

// Path2D is not available in the data checks that run under Node.
let paths;
function character(g,i,x,y,size,stroke=1.85){
  paths??=jizhongGlyphs.map(letter=>letter.paths.map(d=>new Path2D(d)));
  const {cx,cy,skew,scale}=jizhongGlyphs[i];
  const unit=scale*size/80;
  g.save();g.translate(x,y);g.scale(unit*1.037,unit*.967);
  g.transform(1,-skew,0,1,0,0);g.translate(-cx,-cy);
  g.lineJoin='round';g.lineCap='round';g.strokeStyle=g.fillStyle;g.lineWidth=stroke;
  for(const p of paths[i]){g.fill(p,'evenodd');g.stroke(p)}
  g.restore();
}

export function jizhongInk(g,x,y,w,h){
  const vertical=h>w,size=vertical?Math.min(h/3,w):Math.min(w/3,h);
  for(let i=0;i<3;i++){
    const d=(i-1)*size;
    character(g,i,x+(vertical?0:d),y+(vertical?d:0),size);
  }
  return true;
}

export function jizhongTiles(colour){
  return jizhongGlyphs.map((_,i)=>{
    const c=document.createElement('canvas');c.width=c.height=256;
    const g=c.getContext('2d');g.fillStyle=colour;
    character(g,i,128,128,256);
    return c;
  });
}

// Same 512 × 128 design grid and relief layers as the trailer's entrance.
export function jizhongPlaque(g,width){
  g.save();g.scale(width/512,1);
  const gold=g.createLinearGradient(0,10,0,86);
  gold.addColorStop(0,'#fff6d4');gold.addColorStop(.44,'#ffdd91');
  gold.addColorStop(.73,'#ffeab4');gold.addColorStop(1,'#e8bb63');
  for(const [dx,dy,colour,line] of [[1.33,2.03,'#0b0e11',6],[.42,.86,'#85542d',5],[0,0,gold,1.85]]){
    g.fillStyle=colour;
    for(let i=0;i<3;i++)character(g,i,256+(i-1)*91+dx,47.8+dy,80,line);
  }
  g.restore();
}

/**
 * GLSL for the betta tanks. Per frame:
 *   BACKDROP (water and light) + FISH (scales, rays, eye) -> small scene texture
 *   BLUR twice -> glow
 *   GLYPHS -> one character per cell, plus the ripples
 */
const HEAD = 'precision highp float;\n';
const NOISE = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.6+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.12;}`;

export const QUAD_VERTEX = `attribute vec2 a;varying vec2 q;void main(){q=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;

export const BACKDROP = HEAD + NOISE + `
varying vec2 q;uniform float t,asp;uniform vec3 water;
void main(){
 vec2 p=(q*2.-1.)*vec2(asp,1.);
 float shaft=pow(vn(vec2((p.x+p.y*.35)*2.6+t*.05,t*.12)),3.)*smoothstep(-1.1,1.,p.y);
 float halo=exp(-dot(p,p)*.9);
 vec3 c=water*(.10+.75*shaft+.28*halo);
 vec2 g=vec2(p.x*9.+sin(t*.2+p.y*3.)*.3,p.y*9.+t*.12);vec2 id=floor(g);
 float s=h1(id);vec2 o=fract(g)-.5-(vec2(h1(id+3.),h1(id+9.))-.5)*.6;
 c+=(water+.25)*step(.86,s)*smoothstep(.09,.0,length(o))*(.6+.4*sin(t*1.5+s*60.));
 gl_FragColor=vec4(c,1.);
}`;

export const FISH_VERTEX = `attribute vec4 a;attribute vec2 b;uniform float asp;varying vec2 uv;varying float part,al;
void main(){uv=a.zw;part=b.x;al=b.y;gl_Position=vec4(a.x/asp,a.y,0.,1.);}`;

/** `part` picks the surface: 0 body, 1-5 fins, 9 eye, 10 gill, 40 food, 41 bubble, 50 glass edge. */
export const FISH = HEAD + NOISE + `
varying vec2 uv;varying float part,al;
uniform float t,pat,band,seed,spec,pulse,dim;uniform vec2 look;
uniform vec3 cBody,cBody2,cFin,cEdge,cSpot,cIri;
vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
float blots(vec2 p){vec2 i=floor(p),f=fract(p);float m=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 k=i+g+seed;
  vec2 o=vec2(h1(k),h1(k+17.))*.7+.15;float r=.12+.3*h1(k+5.);m=max(m,smoothstep(r,r-.1,length(g+o-f)));}
 return m;}
vec3 coat(vec2 p,vec3 a,vec3 b){
 if(pat>1.5)return mix(a,cSpot,blots(p*1.5));
 if(pat>.5){float n=fbm(p+seed),m=fbm(p*1.25+seed*2.7+9.);
  vec3 c=mix(a,b,smoothstep(.48,.53,n));return mix(c,cSpot,smoothstep(.57,.61,m));}
 return a;}
void main(){
 vec3 c=vec3(1);float A=al;float P=floor(part+.5);
 if(P<.5){
  float s=uv.x,v=uv.y;float nz=sqrt(max(0.,1.-v*v));
  vec3 base=pat<.5?mix(cBody,cBody2,smoothstep(.34,.0,s)*.75+smoothstep(.1,-1.,v)*.35):coat(vec2(s*4.2,v*.9),cBody,cBody2);
  vec2 g=vec2(s*30.,v*5.5);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;
  float sc=smoothstep(.62,.1,length(f*vec2(1.,.9)+vec2(.18,0.)));
  float head=smoothstep(.27,.22,s+.03*v*v);
  c=base*(.32+.62*nz+.25*v)*mix(.34+.95*sc,1.,head);
  float sh=pow(.5+.5*sin(s*16.+v*4.+h1(floor(g))*3.-t*1.2),4.);
  c+=cIri*sh*sc*(1.-head)*.42*nz;
  c*=1.-.65*smoothstep(.02,.0,abs(s+.05*v*v-.25))*step(abs(v),.8);
  c*=1.-.8*smoothstep(.018,.0,abs(v+.1))*step(s,.07);
  c+=hue(s*1.3+t*.12)*spec*(.25+.5*sh);
  A*=smoothstep(1.,.93,abs(v))*smoothstep(1.,.84,s+.05*sin(v*9.));
 }else if(P<5.5){
  float u=uv.x,r=abs(fract(uv.y+.5)-.5);
  float r2=abs(fract(uv.y*2.+.5)-.5);
  float ray=max(smoothstep(.24,.04,r),smoothstep(.45,.75,u)*.7*smoothstep(.3,.06,r2));
  float n=vn(vec2(uv.y*.8,u*5.)+seed);
  float e=smoothstep(band-.09,band+.09,u+.16*(n-.5));
  vec3 f0=pat<.5?mix(cBody2,cFin,smoothstep(-.1,.3,u)):coat(vec2(uv.y*.2+P*5.,u*2.4),pat>1.5?cFin:cBody,cFin);
  c=mix(f0,cEdge,e);
  float folds=.62+.38*sin(uv.y*1.1+u*3.-t*1.6);
  c*=(.16+1.02*ray)*folds*(.72+.6*u);
  c+=cIri*pow(max(0.,sin(u*9.-t*1.4+uv.y*.35)),8.)*.22*ray;
  c+=hue(u*.6+uv.y*.03-t*.15)*spec*(.2+.75*ray);
  A*=(.5+.5*ray)*smoothstep(1.02,.9,u);
  if(P>4.5)A*=.55;
 }else if(P<9.5){
  float r=length(uv);if(r>1.)discard;
  float pu=smoothstep(.6,.5,length(uv-look*.28));
  c=mix(mix(cIri,vec3(1.,.8,.35),.5)*(1.1-.35*r),vec3(.01,.01,.03),pu);
  c=mix(c,vec3(.02),smoothstep(.82,.95,r));
  c+=smoothstep(.24,.1,length(uv-vec2(-.28,.34)));
 }else if(P<10.5){
  float r=abs(fract(uv.y+.5)-.5);
  c=mix(cBody2,cFin,uv.x)*(.35+.8*smoothstep(.3,.05,r));A*=.9*smoothstep(1.,.85,uv.x);
 }else if(P<40.5){float r=length(uv);if(r>1.)discard;c=vec3(1.,.62,.22)*(1.3-.5*r);
 }else if(P<41.5){float r=length(uv);if(r>1.)discard;c=vec3(.75,.95,1.)*(smoothstep(.45,.9,r)*.8+smoothstep(.4,.1,length(uv-vec2(-.3,.3))));A*=smoothstep(.2,.8,r)+.3;
 }else{c=cIri*(.35+.25*sin(uv.y*9.+t));}
 c*=1.+pulse*.9;
 gl_FragColor=vec4(c*dim,A);
}`;

export const BLUR = HEAD + `varying vec2 q;uniform sampler2D tx;uniform vec2 d;
void main(){vec3 c=texture2D(tx,q).rgb*.2;
c+=(texture2D(tx,q+d).rgb+texture2D(tx,q-d).rgb)*.175;c+=(texture2D(tx,q+d*2.2).rgb+texture2D(tx,q-d*2.2).rgb)*.125;
c+=(texture2D(tx,q+d*3.6).rgb+texture2D(tx,q-d*3.6).rgb)*.1;gl_FragColor=vec4(c,1.);}`;

export const GLYPHS = HEAD + `
varying vec2 q;uniform sampler2D scene,bloom,atlas;uniform vec2 res,cell;uniform float asp,n,ramp;uniform vec3 rip[4];
float L(vec3 c){return dot(c,vec3(.32,.55,.13));}
vec3 S(vec2 u){return texture2D(scene,u).rgb;}
void main(){
 vec2 px=q*res,id=floor(px/cell),loc=fract(px/cell);
 vec2 u=(id+.5)*cell/res,k=cell/res;
 vec2 p=(u*2.-1.)*vec2(asp,1.);float glow=0.;
 for(int i=0;i<4;i++){float a=rip[i].z;if(a<4.){vec2 d=p-rip[i].xy;float r=length(d)+1e-4,w=r-a*.95;
  float s=sin(w*30.)*exp(-abs(w)*9.)*exp(-a*1.5);u+=d/r*s*.035/vec2(asp,1.);glow+=max(0.,s);}}
 vec3 c=(S(u)*2.+S(u+k*vec2(.28,.28))+S(u+k*vec2(-.28,.28))+S(u+k*vec2(.28,-.28))+S(u-k*.28))/6.;
 vec3 b=texture2D(bloom,u).rgb;
 c+=(b+.12)*glow*.7;
 float l=L(c);
 float gx=L(S(u+vec2(k.x,0.)))-L(S(u-vec2(k.x,0.))),gy=(L(S(u+vec2(0.,k.y)))-L(S(u-vec2(0.,k.y))));
 gy*=cell.x/cell.y;float m=length(vec2(gx,gy));
 float g=floor(clamp(pow(l*1.12,.78),0.,.999)*ramp);
 if(m>.36&&l>.12&&l<.6){float an=mod(atan(gy,gx)+1.5708,3.14159);g=ramp+mod(floor(an/.785398+.5),4.);}
 vec2 au=vec2((g+clamp(loc.x,.02,.98))/n,loc.y);
 float ink=texture2D(atlas,au).r;
 float mx=max(c.r,max(c.g,c.b));vec3 hot=c/max(mx,.001)*pow(mx,.62);
 vec3 o=hot*ink*1.25+c*.13+b*.42;
 vec2 vg=q-.5;o*=1.-dot(vg,vg)*.55;
 gl_FragColor=vec4(o,1.);
}`;

// --- Veil bettas: ink on light paper ------------------------------------------

/** Pale water with soft light. `turn` goes round a circle, so it loops cleanly. Alpha 0 means "no fish here". */
export const PAPER = HEAD + NOISE + `
varying vec2 q;uniform float asp;uniform vec2 turn;uniform vec3 top,bottom,tint;
void main(){
 vec2 p=(q*2.-1.)*vec2(asp,1.);
 vec3 c=mix(bottom,top,smoothstep(-1.,1.,p.y+.25*(vn(p*.8+turn*.5)-.5)));
 float wash=fbm(p*.75+turn*.55+3.);
 c=mix(c,tint,smoothstep(.5,.85,wash)*.34);
 float shaft=pow(vn(vec2((p.x+p.y*.45)*1.7+turn.x*.5,turn.y*.5+8.)),2.5);
 c+=(1.-c)*shaft*.55*smoothstep(-1.2,1.,p.y);
 gl_FragColor=vec4(c,0.);
}`;

export const VEIL_VERTEX = `attribute vec3 a;attribute vec3 b;attribute vec3 c;uniform float asp;varying vec3 N;varying vec2 uv;varying float part;
void main(){N=b;uv=c.xy;part=c.z;float k=1./(1.-a.z*.34);gl_Position=vec4(a.x*k/asp,a.y*k,0.,1.);}`;

/** `part`: 0 body, 1 tail, 2 tail underlayer, 3 dorsal, 4 anal, 5 ventrals, 6 pectoral, 9 eye. */
export const VEIL = HEAD + NOISE + `
varying vec3 N;varying vec2 uv;varying float part;
uniform vec3 cBody,cBelly,cRoot,cMid,cEdge,cSheen;uniform float seed,gloss;
void main(){
 vec3 n=normalize(N);vec3 L=normalize(vec3(-.35,.8,.5));float P=floor(part+.5);vec3 c;float A=1.;
 if(P<.5){
  if(n.z<-.02)discard;
  float s=uv.x,d=.5+.5*dot(n,L);
  c=mix(cBelly,cBody,smoothstep(-.75,.35,uv.y));
  vec2 g=vec2(s*30.,uv.y*6.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;
  float scale=smoothstep(.62,.12,length(f*vec2(1.,.9)+vec2(.18,0.))),head=smoothstep(.27,.2,s);
  c*=(.5+.72*d)*mix(.8+.34*scale,1.,head);
  c+=cSheen*(pow(1.-n.z,2.6)*.5+gloss*pow(max(0.,dot(n,normalize(L+vec3(0.,0.,1.)))),26.)*.55);
  c+=cSheen*scale*(1.-head)*.13*pow(.5+.5*sin(s*21.+uv.y*5.+seed),3.);
  c*=1.-.5*smoothstep(.016,.0,abs(s+.05*uv.y*uv.y-.24))*step(abs(uv.y),.8);
  c=mix(c,cRoot,smoothstep(.8,1.,s)*.8);
 }else if(P>8.5){
  float r=length(uv);if(r>1.||n.z<.05)discard;
  c=mix(cSheen*1.1,vec3(.02,.01,.03),smoothstep(.72,.6,r));c=mix(c,vec3(.02),smoothstep(.84,.95,r));
  c+=smoothstep(.3,.12,length(uv-vec2(.25,.35)));
 }else{
  float u=uv.x,r=abs(fract(uv.y+.5)-.5),r2=abs(fract(uv.y*2.+.5)-.5);
  float ray=max(smoothstep(.3,.05,r),smoothstep(.42,.7,u)*.75*smoothstep(.32,.06,r2));
  float grain=vn(vec2(uv.y*.7,u*4.)+seed);
  c=mix(cRoot,cMid,smoothstep(.04,.5,u+.12*(grain-.5)));
  c=mix(c,cEdge,smoothstep(.6,.98,u+.22*(grain-.5)));
  float face=abs(n.z),lit=.5+.5*dot(n*sign(n.z+1e-4),L);
  c*=(.62+.62*lit)*(.84+.2*ray);
  c+=cSheen*(pow(1.-face,2.2)*.34+pow(max(0.,dot(n*sign(n.z+1e-4),normalize(L+vec3(0.,0.,1.)))),18.)*.3*(.4+gloss));
  // Thin at the tip, dense where the cloth turns edge-on.
  A=mix(.96,.5,smoothstep(.1,1.,u))*(.76+.24*ray)*mix(1.35,1.,face);
  if(P>1.5&&P<2.5)A*=.62;
  if(P>5.5)A*=.5;
  A*=smoothstep(1.,.9,u);
 }
 gl_FragColor=vec4(c,clamp(A,0.,1.));
}`;

/** Dark characters on light paper. The scene's alpha says how much fish is in each cell. */
export const INK = HEAD + `
varying vec2 q;uniform sampler2D scene,atlas;uniform vec2 res,cell;uniform float n,ramp,light;
void main(){
 vec2 px=q*res,id=floor(px/cell),loc=fract(px/cell),u=(id+.5)*cell/res,k=cell/res;
 vec4 s=(texture2D(scene,u)*2.+texture2D(scene,u+k*.28)+texture2D(scene,u-k*.28)+texture2D(scene,u+k*vec2(.28,-.28))+texture2D(scene,u+k*vec2(-.28,.28)))/6.;
 float l=dot(s.rgb,vec3(.32,.55,.13));
 float dense=max(s.a*(.34+.7*(1.-l)),.03+.2*(1.-l)*(1.-s.a));
 vec2 e=fract(id*vec2(.1234,.3211));e+=dot(e,e.yx+19.19);
 float g=floor(clamp(pow(dense,.92)*ramp+(fract(e.x*e.y*97.)-.5)*(1.-s.a),0.,ramp-.01));
 float ax=texture2D(scene,u+vec2(k.x,0.)).a-texture2D(scene,u-vec2(k.x,0.)).a,ay=(texture2D(scene,u+vec2(0.,k.y)).a-texture2D(scene,u-vec2(0.,k.y)).a)*cell.x/cell.y;
 if(length(vec2(ax,ay))>.42&&s.a<.7){float an=mod(atan(ay,ax)+1.5708,3.14159);g=ramp+mod(floor(an/.785398+.5),4.);}
 float ink=texture2D(atlas,vec2((g+clamp(loc.x,.02,.98))/n,loc.y)).r;
 vec3 smooth_=texture2D(scene,q).rgb;
 vec3 ground=mix(smooth_,vec3(1.),.1*s.a);
 vec3 mark=mix(s.rgb*.8,s.rgb*.6,s.a);
 vec3 o=mix(ground,mark,ink*mix(.55,1.,s.a));
 vec2 v=q-.5;o*=1.-dot(v,v)*.16;
 gl_FragColor=vec4(o*light,1.);
}`;

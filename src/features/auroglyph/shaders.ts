/**
 * GLSL for Auroglyph. Pipeline per frame:
 *   WORD (3D scene) or MEDIA (camera/photo/video) -> 9:16 source texture
 *   GLYPH -> splits the source into cells and draws one character per cell
 * The source alpha channel carries the subject mask, so the background can recede.
 */
export const VERTEX = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); v=p; gl_Position=vec4(p*2.-1.,0,1); }`;

const HEAD = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform float T;
#define W1 .7853982
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`;

/** The visitor's word as standing slabs over wet ground, lit by one moving lamp. */
export const WORD = HEAD + `
uniform sampler2D S; uniform vec3 L;
float txt(vec3 p){
  vec2 c=clamp(p.xy,vec2(-.99,-1.49),vec2(.99,1.49));
  float d=texture(S,vec2(c.x*.5+.5,.5-c.y/3.)).r+length(p.xy-c);
  vec2 w=vec2(d,abs(p.z)-.3); return min(max(w.x,w.y),0.)+length(max(w,0.))-.015;
}
const float G=-1.66;
float march(vec3 ro,vec3 rd,int n){float t=.02;for(int i=0;i<n;i++){float d=txt(ro+rd*t);if(d<.004)return t;t+=max(d*.75,.004);if(t>11.)break;}return -1.;}
float shadow(vec3 p){vec3 d=L-p;float m=length(d);d/=m;float t=.05,s=1.;for(int i=0;i<26;i++){float h=txt(p+d*t);s=min(s,9.*h/t);t+=clamp(h,.03,.3);if(s<.02||t>m)break;}return clamp(s,0.,1.);}
vec3 sky(vec3 rd){float n=noise(rd.xy*vec2(3.,5.)+4.)*.6+noise(rd.xy*9.)*.4;
  return mix(vec3(.10,.02,.12),vec3(.01,.03,.09),smoothstep(-.2,.5,rd.y))+vec3(.0,.12,.17)*n*smoothstep(.5,0.,abs(rd.y));}
vec3 lit(vec3 p,vec3 rd){
  vec2 e=vec2(.008,0); vec3 n=normalize(vec3(txt(p+e.xyy)-txt(p-e.xyy),txt(p+e.yxy)-txt(p-e.yxy),txt(p+e.yyx)-txt(p-e.yyx)));
  vec3 l=L-p; float r2=dot(l,l); l/=sqrt(r2);
  float side=1.-abs(n.z); vec3 al=mix(vec3(.72,.74,.86),vec3(1.,.16,.5),smoothstep(.3,.8,side));
  al*=.72+.4*noise(p.xy*14.+p.z*9.);
  vec3 c=al*vec3(1.,.74,.42)*max(dot(n,l),0.)*5.2/(r2+.35)*shadow(p+n*.02);
  c+=al*vec3(.1,.2,.42)*(.65+.35*n.y)+al*vec3(0.,.65,.8)*max(dot(n,normalize(vec3(-1.,.5,-.1))),0.)*.6;
  c+=vec3(1.,.8,.5)*pow(max(dot(reflect(rd,n),l),0.),24.)*.7/(r2*.5+.4); return c;
}
vec3 lamp(vec3 ro,vec3 rd,float t){vec3 q=L-ro;float b=dot(q,rd);if(b<0.||(t>0.&&b>t))return vec3(0);float d=dot(q,q)-b*b;return vec3(1.,.66,.28)*(.011/(d+.006)+.035/(d+.2));}
void main(){
  vec2 u=(v*2.-1.)*vec2(.5625,1.); float a=.62*sin(T*W1);
  vec3 ro=vec3(sin(a)*5.5,.42,cos(a)*5.5),f=normalize(vec3(0,-.5,0)-ro),r=normalize(cross(f,vec3(0,1,0))),up=cross(r,f);
  vec3 rd=normalize(u.x*r+u.y*up+2.45*f),col; float t=march(ro+rd*3.2,rd,90); if(t>0.)t+=3.2;
  float g=rd.y<0.?(G-ro.y)/rd.y:-1.;
  if(t>0.&&(g<0.||t<g)) col=lit(ro+rd*t,rd);
  else if(g>0.){
    vec3 p=ro+rd*g; t=g; vec3 n=normalize(vec3((noise(p.xz*5.+T*0.)-.5)*.09,1.,(noise(p.zx*5.+9.)-.5)*.09)),q=reflect(rd,n);
    float h=march(p+n*.01,q,46); col=(h>0.?lit(p+q*h,q):sky(q)+lamp(p,q,-1.))*.55;
    vec3 l=L-p; float r2=dot(l,l); col+=vec3(.32,.2,.13)*(.5+.6*noise(p.xz*7.))*max(l.y/sqrt(r2),0.)*2.2/(r2+.4)*shadow(p+n*.02);
    col=mix(sky(rd),col,exp(-g*g*.006));
  } else {t=-1.; col=sky(rd);}
  col+=lamp(ro,rd,t); o=vec4(pow(col/(1.+col*.45),vec3(.78)),1);
}`;

/** Crops around the subject, extends the background past the frame, stores the mask in alpha. */
export const MEDIA = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D S,B,G; uniform vec3 C; uniform float M,Q;
void main(){
  vec2 u=vec2(C.x+(v.x-.5)*C.y*(M>.5?-1.:1.),.5-(v.y-.5)*C.z),k=clamp(u,.004,.996);
  float out_=max(-u.y,u.y-1.);
  vec3 c=textureLod(S,k,out_>0.?min(2.+out_*30.,6.):0.).rgb,b=texture(B,vec2(.25+.5*k.x,k.y)).rgb;
  if(out_>0.) c=mix(c,b,smoothstep(0.,.1,out_));
  float s=smoothstep(.1,.28,distance(c,b)); if(out_>0.) s*=1.-smoothstep(0.,.06,out_);
  s*=texture(G,k).r;
  o=vec4(c,mix(1.,s,Q));
}`;

/** The effect itself. */
export const GLYPH = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D S,A,O; uniform float C,F,N,T,R,Q,Y,E; uniform vec2 V,U; uniform int K; uniform bool W;
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float rnd(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 heat(float x){return clamp(vec3(x*2.6-.7,x*2.4-1.25,.55*sin(x*5.)+max(0.,x*4.-3.1)),0.,1.);}
void main(){
  vec2 px=vec2(v.x,1.-v.y)*U; float w=U.x/C; vec2 s=vec2(w,w*5./3.),id=floor(px/s),f=fract(px/s),d=s/U;
  vec2 c=(id+.5)*d; float at=c.y+c.x*.25; c.y=1.-c.y; float lod=max(log2(w/R),0.);
  vec3 raw=textureLod(S,v,0.).rgb; vec4 cell=textureLod(S,c,lod); vec3 src=cell.rgb; float m=cell.a;
  float e=clamp((lum(src)-V.x)/(V.y-V.x),0.,1.),l=pow(clamp(e*1.25-.02,0.,1.),.75);
  l=mix(l,mix(l*.24,.5+.5*l,m),Q);
  float near=smoothstep(.16,0.,F-at);
  float gx=lum(textureLod(S,c+vec2(d.x,0),lod).rgb)-lum(textureLod(S,c-vec2(d.x,0),lod).rgb);
  float gy=lum(textureLod(S,c+vec2(0,d.y),lod).rgb)-lum(textureLod(S,c-vec2(0,d.y),lod).rgb);
  float lv=K==3?1.-l:l,i=floor(min(lv,.999)*N);
  if(W) i=float((int(id.x)+int(id.y)*3)%int(N+.5));
  else if(length(vec2(gx,gy))>.3&&m>.4){float an=mod(atan(gy,gx)+3.14159265,3.14159265)/3.14159265; i=N+mod(floor(an*4.+.5),4.);}
  if(near>.05) i=floor(rnd(id+floor(T*18.))*N);
  float g=textureLod(A,vec2((i+f.x)/(N+4.),f.y),max(log2(48./w),0.)).r;
  vec3 hue=src/max(max(src.r,max(src.g,src.b)),.06),ink,bg=vec3(.012,.012,.022);
  if(K==0) ink=hue*(.2+1.35*l); else if(K==1) ink=vec3(1.,.63,.12)*(.12+1.05*l);
  else if(K==2) ink=heat(.2+.85*l); else {ink=vec3(.05,.04,.16);bg=vec3(.93,.92,.96);}
  vec3 glow=textureLod(S,v,4.).rgb,r=mix(bg,ink,g*(K==3?(W?.12+.88*lv:.35+.65*lv):(W?smoothstep(.06,.42,l):1.)));
  float air=mix(1.,.2+.8*m,Q);
  if(K==0) r+=(glow*glow*.2+src*.13)*air; else if(K==1) r+=vec3(1.,.5,.08)*lum(glow)*.14*air; else if(K==2) r+=heat(.2+.85*lum(glow))*.14*air;
  r=mix(r,K==3?vec3(1.,.3,.64)*(.4+.6*g):vec3(.55,1.,.98)*(g+.12),near*.85);
  r=at<F?r:raw;
  float z=min(1.,U.x/1080.); vec2 q=vec2((px.x-U.x*.5)/(1080.*z)+.5,(px.y-Y)/(240.*z)); if(q.y>0.&&q.y<1.&&q.x>0.&&q.x<1.){vec4 b=texture(O,q)*E; r=b.rgb+r*(1.-b.a);}
  o=vec4(r,1);
}`;

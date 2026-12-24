/* ================= PANDA ORANDA =================
   A chubby goldfish that dances for food. One ray-marched fish shader drawn for three
   fish; the dance is a 16 s loop at 120 bpm, so music at that tempo stays on the beat. */
const FISH=H+LIB+LIB3+`in vec2 q;out vec4 o;uniform float t,asp;
uniform vec4 p0,p1,p2,a0,a1,a2,b0,b1,b2,b3,b4,b5; // p: x y z size; a: yaw pitch roll mouth; b: bubble x y radius on
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float open_,phase;vec2 fu;vec2 best;
float fan(vec3 v,vec3 e1,vec3 e2,float R,float lo,float hi,float wv){vec3 n=normalize(cross(e1,e2));float x=dot(v,e1),y=dot(v,e2),r=length(vec2(x,y)),th=atan(y,x);
 float w=dot(v,n)+wv*r*sin(r*11.-phase*1.3+th*2.2);R*=1.+.035*sin(th*34.)+.05*sin(th*9.);fu=vec2(r/R,th);
 return max(max(abs(w)-.013*(1.-.5*r/R),r-R),max(lo-th,th-hi)*max(r,.05))*.62;}
vec2 pick2(vec2 a,vec2 b,vec2 u){if(b.x<a.x){best=u;return b;}return a;}
vec2 map(vec3 q){q.z+=.13*sin(phase-q.x*3.2)*smoothstep(.15,-.95,q.x);vec3 a=vec3(q.xy,abs(q.z));best=vec2(0.);
 float b=ell(q-vec3(-.12,-.01,0.),vec3(.44,.355,.315));b=smn(b,ell(q-vec3(-.55,.05,0.),vec3(.25,.13,.09)),.12);
 float h=ell(q-vec3(.25,.03,0.),vec3(.27,.255,.25));h=smn(h,ell(a-vec3(.23,.19,.05),vec3(.20,.145,.17)),.06);h=smn(h,length(a-vec3(.31,-.075,.135))-.140,.05);
 h=smn(h,ell(q-vec3(.47,-.055,0.),vec3(.105,.085,.095)),.06);float wen=smoothstep(.00,.16,q.y+.10*(a.z-.1))*smoothstep(-.02,.12,q.x);
 h-=wen*.017*(sin(q.x*38.+1.)*sin(q.y*36.)*sin(q.z*37.+.7)+.35*sin(q.x*71.)*sin(q.y*67.+2.)*sin(q.z*69.));b=smn(b,h,.07);
 vec3 m=q-vec3(.572,-.058,0.);float R=.030+.034*open_;b=smn(b,length(vec2(length(m.yz*vec2(1.,1.08))-R,m.x))-.021,.022);
 float cav=length(m*vec3(.55,1.,1.08))-R*.86;vec2 d=vec2(b,1.);if(-cav>b)d=vec2(-cav,4.);
 d=pick2(d,vec2(length(a-vec3(.365,.070,.222))-.056,2.),vec2(0.));
 // dorsal
 {float x=q.x,y0=.315-.55*(x+.10)*(x+.10),H=.30*smoothstep(.20,.06,x)*smoothstep(-.62,-.15,x)*(1.+.07*sin(x*46.))*(1.+.12*sin(phase+x*5.)),u=(q.y-y0)/max(H,.02);
  float s=max(max(abs(q.z-.055*u*sin(x*9.+phase))-.012,q.y-y0-H),max(y0-.08-q.y,max(x-.20,-.58-x)))*.6;d=pick2(d,vec2(s,3.),vec2(clamp(u,0.,1.),x*3.-u*.5));}
 // twin tail, side and belly fins
 float k=fan(a-vec3(-.68,.05,.015),normalize(vec3(-1.,0.,.42)),vec3(0.,1.,0.),.56+.17*abs(sin(1.4*atan(a.y-.05,-(a.x+.68)))),-1.22,1.22,.13);d=pick2(d,vec2(k,3.),fu);
 float f=-.25+.60*sin(phase*2.);vec3 e=normalize(vec3(-.30,sin(f),cos(f)));k=fan(a-vec3(.02,-.12,.25),e,vec3(0.,cos(f),-sin(f)),.40,-.85,.80,.07);d=pick2(d,vec2(k,3.),fu);
 vec3 g=normalize(vec3(-.35,-.85,.42+.10*sin(phase*2.+1.)));k=fan(a-vec3(-.14,-.30,.10),g,normalize(cross(vec3(1.,0.,0.),g)),.31,-.62,.62,.06);d=pick2(d,vec2(k,3.),fu);
 return d;}
mat3 turn(vec3 a){float c=cos(a.x),s=-sin(a.x),d=cos(a.y),e=sin(a.y),f=cos(a.z),g=sin(a.z);
 return mat3(c,0.,-s, 0.,1.,0., s,0.,c)*mat3(d,e,0.,-e,d,0.,0.,0.,1.)*mat3(1.,0.,0.,0.,f,g,0.,-g,f);}
vec3 back(vec2 p){vec3 c=mix(vec3(.050,.125,.120),vec3(.17,.30,.27),smoothstep(-1.1,1.1,p.y+.25*p.x));c+=vec3(.20,.24,.20)*exp(-dot(p-vec2(-.35*asp,1.05),p-vec2(-.35*asp,1.05))*1.1);
 vec2 u=p*2.6;float a=0.;for(int i=0;i<3;i++){u+=vec2(sin(u.y*1.3+t*.5+float(i)),cos(u.x*1.2-t*.4+float(i)*2.));a+=pow(1.-abs(sin(u.x+u.y*.6)),8.);}c*=1.+.30*a*smoothstep(-.9,1.,p.y);
 float s=smoothstep(-.80,-.86,p.y+.03*sin(p.x*3.));c=mix(c,vec3(.17,.155,.13)*(.55+.6*vn(p*vec2(38.,70.))),s*.8);return c;}
void one(vec4 P,vec4 A,float id,vec3 ro,vec3 rd,inout float tb,inout vec3 col){
 vec3 oc=ro-P.xyz;float R=1.52*P.w,B=dot(oc,rd),C=dot(oc,oc)-R*R,D=B*B-C;if(D<0.)return;D=sqrt(D);float s=max(0.,-B-D),e=min(tb,-B+D);if(e<s)return;
 mat3 M=turn(A.xyz);open_=A.w;phase=t*6.2832+id*1.7;vec3 lo=oc*M/P.w,ld=rd*M/P.w;vec2 d=vec2(1.);bool hit=false;
 for(int i=0;i<90;i++){d=map(lo+ld*s);if(d.x<.0012){hit=true;break;}s+=d.x*P.w*.92;if(s>e)break;}if(!hit)return;tb=s;vec3 x=lo+ld*s;vec2 u=best;
 vec2 k=vec2(1.,-1.)*.0022;vec3 n=normalize(k.xyy*map(x+k.xyy).x+k.yyx*map(x+k.yyx).x+k.yxy*map(x+k.yxy).x+k.xxx*map(x+k.xxx).x);vec3 N=normalize(M*n),V=-rd;if(d.y==3.&&dot(N,V)<0.)N=-N;
 vec3 head=id<.5?vec3(1.,.40,.28):id<1.5?vec3(1.,.40,.34):vec3(1.,.23,.09),body=vec3(.94,.86,.80),patch_=id<.5?vec3(.028,.026,.034):id<1.5?vec3(.95,.055,.030):vec3(.030,.026,.032),fin=id<1.5?vec3(.020,.019,.028):vec3(.80,.10,.035);
 vec3 L=normalize(vec3(-.35,.85,.62)),hv=normalize(L+V);float df=dot(N,L),w=clamp(df*.6+.4,0.,1.),fr=pow(1.-max(0.,dot(N,V)),3.);vec3 c;float gl=.35;
 if(d.y<1.5){float hd=smoothstep(.00,.16,x.x+.05*sin(x.y*9.)+.03*n3(x*9.)),pt=smoothstep(.50,.60,n3(x*vec3(3.4,3.0,3.4)+id*7.+vec3(1.3,.4,0.))+.30*x.y-.05);
  c=mix(mix(body,patch_,pt),head*mix(vec3(1.),vec3(1.,1.75,2.2),smoothstep(.06,-.16,x.y)),hd);
  vec2 g=vec2(x.x*17.,atan(x.y,abs(x.z)+.001)*6.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;float sc=smoothstep(.60,.20,length(f+vec2(.12,0.)));c*=mix(1.,.72+.42*sc,1.-hd);
  c=mix(c,vec3(1.,.50,.46),.55*exp(-dot(vec2(x.x-.33,x.y+.10),vec2(x.x-.33,x.y+.10))*70.));float lip=smoothstep(.10,.045,length(x-vec3(.572,-.058,0.)));c=mix(c,vec3(.98,.30,.28),lip*.7);
  c*=.30+1.05*w*w;c+=head*hd*.10*(1.-abs(df))+c*fr*.5;gl=.55;}
 else if(d.y<2.5){c=vec3(.006)+vec3(.10,.05,.03)*fr;c+=vec3(2.2)*smoothstep(.955,.985,dot(N,normalize(L+V*.9)))+vec3(.35)*smoothstep(.94,.98,dot(N,normalize(vec3(.35,-.35,1.))));gl=0.;}
 else if(d.y<3.5){float ray=.5+.5*cos(u.y*34.);c=fin*(.55+1.1*ray)*(.35+.95*w)+mix(vec3(.10,.012,.012),vec3(.05,.055,.085),u.x)*(.25+.9*ray)*smoothstep(1.05,.2,u.x)*.9;c+=vec3(.20,.22,.30)*fr*.9+vec3(.30,.31,.38)*smoothstep(.86,1.,u.x)*.22;gl=.30;}
 else{c=vec3(.10,.012,.014);gl=0.;}
 c+=vec3(1.,.98,.94)*pow(max(0.,dot(N,hv)),42.)*gl;c+=vec3(.05,.10,.085)*clamp(-N.y,0.,1.)*.6;
 col=mix(c*1.05,back(vec2(0.)),clamp((-P.z)*.16,0.,.5));}
vec3 bub(vec3 c,vec2 p,vec4 b){if(b.w<=0.)return c;float d=length(p-b.xy)/b.z;c+=b.w*(vec3(.75,.95,.92)*smoothstep(.22,.0,abs(d-.90))*.55+vec3(1.5)*smoothstep(.22,.08,length(p-b.xy-vec2(-.35,.38)*b.z)/b.z)+vec3(.05)*step(d,1.));return c;}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);vec3 ro=vec3(0.,0.,5.2),rd=normalize(vec3(p*min(1.,.62+.70/max(asp,.5)*.30),-2.7)),c=back(p);float tb=20.;
 float sh=exp(-pow((p.x-p0.x*.5)/(.30*p0.w),2.)-pow((p.y+.90)/.05,2.));c*=1.-.45*sh;
 one(p0,a0,0.,ro,rd,tb,c);one(p1,a1,1.,ro,rd,tb,c);one(p2,a2,2.,ro,rd,tb,c);
 c=bub(c,p,b0);c=bub(c,p,b1);c=bub(c,p,b2);c=bub(c,p,b3);c=bub(c,p,b4);c=bub(c,p,b5);o=vec4(c*.92,1.);}`;

/* ---------- The dance ---------- */
const DEG=Math.PI/180,LOOP=16;
const HERO=[ // t, yaw, x, y, size (yaw 0 looks right, 90 looks at you)
 [0,90,0,.02,1.28],[3.7,90,0,.02,1.28],[4.7,14,.20,.05,1.12],[5.7,8,.42,.05,1.10],[6.7,160,.12,.12,1.10],[7.6,170,-.36,.12,1.08],[8.5,90,0,.62,.98],[12,90,0,.62,.98],[13,90,0,.05,1.30],[14.9,90,0,-.02,2.05],[15.4,90,0,-.02,2.05],[16,90,0,.02,1.28]];
const BLOOPS=[1,1.5,3,3.5,5,6.5,9,9.5,11,11.5,13,13.5,14.5,15,15.25];
const key=(K,t)=>{let i=0;while(i<K.length-2&&t>=K[i+1][0])i++;const a=K[i],b=K[i+1],u=clamp((t-a[0])/(b[0]-a[0]),0,1),e=u*u*(3-2*u);return a.map((v,j)=>v+(b[j]-v)*e)};
const mouth=(t,off=0)=>{let m=0;for(const b of BLOOPS){const x=t-b-off;if(x>0&&x<.4)m=Math.max(m,sm(x/.07)*(1-sm((x-.15)/.2)))}return .16+.84*m};
function pose(T){const t=((T%LOOP)+LOOP)%LOOP,beat=t*2,hop=Math.abs(Math.sin(Math.PI*beat)),h=key(HERO,t),front=Math.sin(h[1]*DEG)**4;
  const look=t>8.3&&t<12.2?sm((t-8.3)/.4)*(1-sm((t-11.8)/.4)):0,nod=Math.sin(Math.PI*beat/2);
  const rise=sm((t-7.9)/.7)*(1-sm((t-12)/.7)),side=(x,o)=>({p:[x,-3.1+2.35*rise+.05*Math.abs(Math.sin(Math.PI*(beat+o))),-.35,.80],a:[(90+(28*nod*look)-x*16)*DEG,.05,.10*nod,mouth(t,.12*o)]});
  const l=side(-.52,1),r=side(.52,2),p=[h[2],h[3]+.05*hop,0,h[4]*(1+.018*hop)],a=[(h[1]+(28*look+9*(1-look)*front)*nod)*DEG,.05*Math.sin(t*2.1),.13*nod*front*(1-look*.5),mouth(t)];
  const bubbles=[];BLOOPS.forEach((b,i)=>{const x=t-b-.12;if(x>0&&x<2.2){const q=key(HERO,b),dir=Math.cos(q[1]*DEG),k=2.7/(5.2-q[4]*.57*Math.sin(q[1]*DEG));bubbles.push([(q[2]+dir*q[4]*.6)*k*.95+.05*Math.sin(x*6+i*2)+(i%2?.10:-.07)*x,(q[3]-.02)*k+.04+.50*x+.06*x*x,(.026+.012*(i%3))*sm(x/.15),1-sm((x-1.7)/.5)])}});
  while(bubbles.length<6)bubbles.push([0,0,1,0]);const u={t,p0:p,a0:a,p1:l.p,a1:l.a,p2:r.p,a2:r.a};bubbles.slice(-6).forEach((b,i)=>u['b'+i]=b);return u}

/* ================= PLAYER ================= */
const Q={bl:prog(QV,F_BL),pick:prog(QV,F_PICK),out:prog(QV,F_OUT)};
let scene=prog(QV,FISH),T=0;
function finish(){
  full(Q.bl,G.b1a,{src:G.s.t},{d:[1/G.b1a.w,0],cut:.30});full(Q.bl,G.b1b,{src:G.b1a.t},{d:[0,1/G.b1a.h],cut:0});
  full(Q.bl,G.b2a,{src:G.b1b.t},{d:[1/G.b2a.w,0],cut:0});full(Q.bl,G.b2b,{src:G.b2a.t},{d:[0,1/G.b2a.h],cut:0});
  const grid=[W/cw,Hh/ch],s=sty==='clasico'?1:0;full(Q.pick,G.pick,{scn:G.s.t,vec_:vecT},{grid,sty:s});
  full(Q.out,null,{scn:G.s.t,pick:G.pick.t,atlas:atl,b1:G.b1b.t,b2:G.b2b.t},{res:[W,Hh],cell:[cw,ch],grid,t:T,fade:sm(fade),sty:s})}
host.ready((k,v)=>{if(k==='estilo'){const m=+v?'clasico':'seda';if(m!==sty)nsty=m}});
if(nsty){sty=nsty;nsty=null}
resize();
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(resize,150)});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();setTimeout(()=>location.reload(),800)});
const slow=matchMedia('(prefers-reduced-motion: reduce)').matches?.35:1;let last=performance.now(),avg=16,seen=0;
function frame(n){requestAnimationFrame(frame);if(host.skip(n-last)){if(!host.on)last=n;return}const raw=n-last;last=n;if(document.hidden)return;const dt=clamp(raw/1000,.001,.04)*slow,fd=Math.min(.12,raw/1000);T+=dt;
  if(nsty){fade-=fd*2.6;if(fade<=0){fade=0;sty=nsty;nsty=null;resize();seen=-30;avg=16}}else fade=Math.min(1,fade+fd*1.1);
  full(scene,G.s,{},{asp,...pose(T)});finish();
  if(raw<250){avg=mix(avg,raw,.04);if(++seen>70&&avg>Math.max(22,1400/host.cap)&&scale>.42){scale*=.82;view();seen=0;avg=16}}}
requestAnimationFrame(frame);
})();

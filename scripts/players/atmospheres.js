/* ================= MINERAL ATMOSPHERES =================
   Not a stone in front of you, but the place its light would make. Each scene is one
   full-screen shader built on the optical effect of its mineral:
     opal       colour patches that switch on with the angle (diffraction)
     labrador   sheets that light up when the angle matches (labradorescence)
     malachite  rings growing from several centres
     lapis      gold flakes and pale veils in blue rock
     amethyst   colour gathered at the crystal tips
     bismuth    stepped terraces under a thin oxide film (interference)
   Uniforms: t seconds, asp width / height. Output is linear light; the character
   engine adds the glow and picks the letters. */
const AIR=H+LIB+LIB3+`
in vec2 q;out vec4 o;uniform float t,asp;
mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=r2(.6)*p*2.03+7.1;a*=.5;}return s;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
// slow-floating dust, nearer layers larger and faster
vec3 dust(vec2 p,vec3 c,float n){vec3 s=vec3(0.);for(int i=0;i<3;i++){float z=1.+float(i)*.8;vec2 g=p*n*z+vec2(sin(t*.11+float(i)*2.)*.7+float(i)*13.,-t*(.09+.05*float(i)));vec2 id=floor(g);float r=h1(id);
  vec2 f=fract(g)-.5-(vec2(h1(id+3.),h1(id+9.))-.5)*.7;s+=c*step(.80,r)*smoothstep(.075,.0,length(f))*pow(.5+.5*sin(t*(.4+r)+r*50.),3.);}return s;}
`;

const OPAL=AIR+`
vec3 fire(vec3 x,vec3 view,float seed,float cloud){vec3 g=x+seed,i0=floor(g);float a=9.,b=9.;vec3 id=vec3(0.);
 for(int k=0;k<27;k++){vec3 i=i0+vec3(k%3,(k/3)%3,k/9)-1.,v=i+h3(i)-g;float d=dot(v,v);if(d<a){b=a;a=d;id=i;}else b=min(b,d);}
 vec3 r=h3(id+31.),G=normalize(r-.5);float w=abs(dot(G,view));float on=smoothstep(.52,.92,w)*smoothstep(.02,.22,sqrt(b)-sqrt(a));
 float x1=clamp((w-.5)*1.7+(r.x-.5)*.5,0.,1.);
 vec3 c=mix(vec3(.05,.22,1.),vec3(.0,.95,.85),smoothstep(.0,.35,x1));c=mix(c,vec3(.35,1.,.25),smoothstep(.35,.58,x1));c=mix(c,vec3(1.,.62,.06),smoothstep(.62,.80,x1));c=mix(c,vec3(1.,.12,.10),smoothstep(.84,1.,x1));
 float line=.65+.35*sin(dot(x,G)*34.);return c*on*line*(.35+1.1*cloud)*(.4+r.z);}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);vec2 w=vec2(fb(p*.75+vec2(t*.030,1.)),fb(p*.75+vec2(4.,-t*.026)));vec2 u=p+(w-.5)*1.9;
 float c1=fb(u*1.15-t*.020),c2=fb(u*2.6+c1*2.+t*.03);float cl=smoothstep(.34,.78,c1*.7+c2*.42);
 // the light circles the storm; a gust now and then sweeps it faster
 float gust=pow(.5+.5*sin(t*.21),6.);vec3 V=normalize(vec3(sin(t*.17+w.x*4.),cos(t*.13+w.y*4.),.55+.4*sin(t*.09)));
 vec3 c=mix(vec3(.004,.007,.018),vec3(.016,.034,.075),c1)+vec3(.05,.09,.16)*pow(cl,2.)*.5;
 c+=fire(vec3(u*1.9,t*.035),V,3.,cl)*1.05;c+=fire(vec3(u*3.7+5.,t*.05),normalize(V+vec3(.3,0.,0.)),17.,cl)*.55;c+=fire(vec3(u*.95-3.,t*.02),normalize(V-vec3(0.,.3,0.)),41.,cl)*.45;
 float front=sin(t*.21)*asp*1.2;c+=vec3(.55,.80,1.)*gust*exp(-abs(p.x+p.y*.4+(c2-.5)*1.4-front)*3.2)*(.12+cl)*.8;
 c*=.55+.6*cl;c+=dust(p,vec3(.5,.8,1.),4.2)*.7;o=vec4(c,1.);}`;

const LABRADOR=AIR+`
vec3 pea(float x){vec3 c=mix(vec3(.03,.14,1.),vec3(.0,.80,.95),smoothstep(.0,.36,x));c=mix(c,vec3(.25,1.,.42),smoothstep(.38,.60,x));c=mix(c,vec3(1.,.66,.12),smoothstep(.66,.86,x));return mix(c,vec3(1.,.26,.22),smoothstep(.90,1.05,x));}
float ridge(float x,float s,float seed){return fb(vec2(x*s+seed,seed))*.8+.2*abs(vn(vec2(x*s*4.+seed,2.))-.5);}
vec3 heaven(vec2 p){vec3 c=mix(vec3(.010,.016,.040),vec3(.003,.005,.016),smoothstep(-.4,1.,p.y));
 vec2 g=p*13.,id=floor(g);float s=h1(id);c+=vec3(.8,.9,1.)*step(.90,s)*smoothstep(.10,.0,length(fract(g)-.5-(vec2(h1(id+2.),h1(id+5.))-.5)*.6))*(.35+.65*pow(.5+.5*sin(t*(.6+s)+s*90.),2.));
 for(int k=0;k<5;k++){float f=float(k);float x=p.x+.30*(vn(vec2(p.y*1.1+f*3.,t*.09+f))-.5)+.10*sin(p.y*3.+t*.2+f);
  float y0=-.30+.17*f+.52*(fb(vec2(x*.62+f*5.3+t*.028,f*2.+t*.012))-.5);float d=p.y-y0;
  float fold=.25+1.1*pow(vn(vec2(x*(9.+f*3.)+f*9.+t*.22,t*.12+f)),1.6)+.35*vn(vec2(x*38.,t*.5+f*4.));
  float veil=smoothstep(-.035,.05,d)*exp(-max(d,0.)*(2.3-.22*f))*fold;
  // the sheet only lights where its angle meets yours, as the stone does
  float an=vn(vec2(x*.8+f*4.-t*.05,f*3.+t*.045));float on=smoothstep(.36,.70,an);c+=pea(clamp(d*.85+an*.55-.12+.05*f,0.,1.))*veil*on*.62;}
 return c;}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);float H0=-.44;bool wet=p.y<H0;vec2 s=p;float dep=0.;
 if(wet){dep=(H0-p.y);float k=1./(dep+.06);s.y=2.*H0-p.y;s.x+=(vn(vec2(p.x*7.*k*.12,k*2.2+t*.55))-.5)*.16*smoothstep(.0,.25,dep)+(vn(vec2(p.x*26.,p.y*70.+t*1.1))-.5)*.02;s.y+=(vn(vec2(p.x*3.,k*3.1-t*.4))-.5)*.14*smoothstep(.0,.3,dep);}
 vec3 c=heaven(s);
 for(int i=0;i<2;i++){float f=float(i);float h=H0+(i==0?.44:.25)*ridge(s.x+f*3.,i==0?.9:1.6,11.+f*8.)-(i==0?.02:.03);
  if(s.y<h){vec2 g=vec2(s.x*(7.+f*3.)+s.y*3.,(s.y)*(13.+f*4.)),b0=floor(g);float a=9.;vec2 id=b0;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 e=b0+vec2(x,y);vec2 v=e+vec2(h1(e),h1(e+7.))-g;float d=dot(v,v);if(d<a){a=d;id=e;}}
   float r=h1(id+f*20.),an=.5+.5*sin(t*.35+r*6.3+s.x*1.4);vec3 rock=vec3(.010,.013,.018)*(1.+1.4*r)*(1.+f*-.3);
   c=rock+pea(fract(r*3.+.1*s.x)*.72)*pow(an,9.)*(.16+.5*r)*smoothstep(.0,.10,h-s.y+.03)*(i==0?.55:.8)+pea(.2)*smoothstep(.035,.0,h-s.y)*.10;}}
 if(wet){c*=vec3(.80,.95,1.05)*mix(1.,.55,smoothstep(0.,.6,dep));c+=vec3(.25,.6,.8)*pow(vn(vec2(p.x*30.,p.y*120.+t*1.4)),9.)*.35*smoothstep(.02,.2,dep);}
 o=vec4(c*1.25,1.);}`;

const MALACHITE=AIR+`
float field(vec2 p,out float id){float a=9.,b=9.;id=0.;for(int i=0;i<8;i++){float f=float(i);vec2 c=vec2(sin(f*2.4+t*.031*(1.+.3*f)),cos(f*1.7+t*.027*(1.2+.2*f)))*vec2(asp*.95,.95);float s=.55+.75*h1(vec2(f,3.));
  float d=length((p-c)*vec2(1.,1.+.25*sin(f*3.)))/s;if(d<a){b=a;a=d;id=f;}else b=min(b,d);}return smin(a,b,.16);}
float band(vec2 p,out float m,out float id){vec2 w=vec2(fb(p*1.1+t*.018),fb(p*1.1+9.-t*.015))-.5;m=field(p+w*.62,id);float ph=m*30.-t*.42;return sin(ph)+.52*sin(ph*.41+id*2.)+.34*sin(ph*2.6+1.);}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);float m,id,a,b;float w=band(p,m,id);vec2 e=vec2(.006,0.);float dx=band(p+e,a,b)-w,dy=band(p+e.yx,a,b)-w;
 vec3 n=normalize(vec3(-dx*2.6,-dy*2.6,.16));vec3 L=normalize(vec3(sin(t*.19)*1.3,cos(t*.15)*.9,.62)),h=normalize(L+vec3(0.,0.,1.));
 vec3 c=mix(vec3(.0,.030,.022),vec3(.006,.20,.115),smoothstep(-1.4,.0,w));c=mix(c,vec3(.02,.52,.29),smoothstep(-.1,.8,w));c=mix(c,vec3(.42,1.,.68),smoothstep(.85,1.75,w));
 float fine=.86+.14*sin(m*230.);c*=fine*(.30+.95*max(0.,dot(n,L)));
 float silk=pow(max(0.,dot(n,h)),16.);c+=mix(vec3(.30,1.,.62),vec3(1.,.93,.62),.35)*silk*.75;
 // a swell of light travels outward with the rings
 float swell=pow(.5+.5*sin(m*3.2-t*.30+id),5.);c*=.50+1.15*swell;c+=vec3(.05,.42,.26)*swell*.10;
 c+=dust(p,vec3(1.,.86,.45),3.4)*.9;o=vec4(c*1.15,1.);}`;

const LAPIS=AIR+`
vec3 flakes(vec2 p,float s,float seed,float k,vec2 l){vec2 g=p*s+seed,id=floor(g);vec3 r=h3(vec3(id,seed));vec2 f=(fract(g)-.5-(r.xy-.5)*.6)*r2(r.z*6.3);float on=step(1.-k,h1(id+seed*3.));
 float d=max(abs(f.x)*(1.+r.x),abs(f.y)*(1.+r.y));vec2 face=normalize(r.yz-.5);float glint=pow(.5+.5*dot(face,l),10.);float tw=pow(.5+.5*sin(t*(.35+r.x*.9)+r.y*40.),8.);
 return vec3(1.,.72,.24)*on*(smoothstep(.16,.09,d)*(.12+1.5*glint+1.1*tw)+exp(-dot(f,f)*46.)*(glint+tw)*.55);}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);float a=t*.012;vec2 u=(p-vec2(.35*asp,-1.55))*r2(a);vec2 l=vec2(cos(t*.23),sin(t*.23));
 vec2 w=vec2(fb(u*.9+t*.010),fb(u*.9+5.));float n=fb(u*1.3+w*1.6),n2=fb(u*3.6+w*2.4+8.);
 vec3 c=mix(vec3(.002,.005,.040),vec3(.012,.060,.42),smoothstep(.26,.74,n));c=mix(c,vec3(.10,.07,.46),smoothstep(.5,.85,n2)*.45);c*=.55+.8*n2;
 float veil=smoothstep(.56,.86,fb(u*vec2(1.5,3.4)+w*3.+t*.014));c+=vec3(.42,.55,.95)*veil*.26*(.4+n2);
 float way=exp(-pow(dot(p,normalize(vec2(-.45,1.)))-.12+.35*(n-.5),2.)*5.5);c+=vec3(.16,.20,.62)*way*n2*.55;
 c+=flakes(u,7.,1.,.10+.14*way,l)*1.25;c+=flakes(u,15.,5.,.10+.26*way,l)*.85;c+=flakes(u*1.02,31.,9.,.09+.34*way,l)*.60;
 // the edge of a world made of the same stone
 float R=1.62;vec2 k=p-vec2(-.15*asp,-2.16);float d=length(k)-R;if(d<0.){float z=sqrt(max(0.,R*R-dot(k,k)));vec3 N=vec3(k,z)/R;vec2 s=vec2(atan(N.x,N.z)+t*.020,N.y*1.4)*2.2;float m=fb(s*1.6+fb(s*2.)*1.4);vec3 Lw=normalize(vec3(-.55,.75,.42));float df=max(0.,dot(N,Lw));
  c=mix(vec3(.004,.010,.075),vec3(.03,.15,.80),smoothstep(.3,.72,m))*(.05+1.15*df)+vec3(.55,.66,.95)*smoothstep(.62,.86,fb(s*vec2(2.,5.)+4.))*.32*df+flakes(s,9.,21.,.20,l)*(.25+df)+vec3(.12,.34,1.)*pow(1.-N.z,3.)*(.25+.9*df);}
 else c+=vec3(.10,.28,1.)*exp(-d*7.)*.55*smoothstep(-1.2,.9,-p.x+.5);
 o=vec4(c*1.2,1.);}`;

const AMETHYST=AIR+`
vec2 way(float z){return vec2(sin(z*.23)*.75+sin(z*.11+1.)*.5,sin(z*.17+2.)*.14);}
// one hexagonal crystal: y runs along it, h is its height
float crystal(vec3 p,float r,float h){float x=abs(p.x),z=abs(p.z),k=max(x,x*.5+z*.866);return max(max(k-r,k*.86+(p.y-h)*.50),-p.y-.6);}
float gT;
float map(vec3 p){vec2 w=way(p.z);float top=step(0.,p.y-w.y);float y=1.42-abs(p.y-w.y);vec2 c=vec2(.74,.74);vec2 id=floor(p.xz/c);float d=y+.10;gT=0.;
 vec2 f=p.xz/c-id;vec2 o2=step(.5,f)*2.-1.;
 for(int i=0;i<4;i++){vec2 g=id+vec2(i%2,i/2)*o2;vec3 r=h3(vec3(g,top*7.+1.));vec2 m=(g+.5+(r.xy-.5)*.5)*c;float clear=smoothstep(.18,1.25,abs(m.x-way(m.y).x));
  float h=(.22+1.15*r.z*r.z)*clear+.10;vec3 u=vec3(p.x-m.x,y,p.z-m.y);u.x+=u.y*(r.x-.5)*.75;u.z+=u.y*(r.y-.5)*.75;u.xz*=r2(r.z*6.);float e=crystal(u,.10+.17*r.x*clear+.03,h);if(e<d){d=e;gT=clamp(u.y/h,0.,1.);}}
 return d;}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);float z0=t*.34;vec2 a=way(z0),b=way(z0+1.6);vec3 ro=vec3(a.x,a.y+.05*sin(t*.3),z0);vec3 F=normalize(vec3(b.x-a.x,(b.y-a.y)*.6,1.6)),R=normalize(cross(vec3(.10*sin(t*.13),1.,0.),F)),U=cross(F,R);
 vec3 rd=normalize(p.x*R+p.y*U+1.25*F);float s=.05,d=1.,g=0.;for(int i=0;i<96;i++){d=map(ro+rd*s);g+=exp(-d*7.)*gT*gT*.013*exp(-s*.16);if(d<.002||s>15.)break;s+=d*.72;}
 // a lantern drifts ahead, always out of reach
 float lz=z0+3.6+1.0*sin(t*.27);vec3 lp=vec3(way(lz)+vec2(.38*sin(t*.5),.24*cos(t*.37)),lz);
 vec3 fog=vec3(.035,.010,.095),c=fog*.8;
 if(s<15.){vec3 x=ro+rd*s;map(x);float tip=gT;vec2 k=vec2(.002,-.002);vec3 n=normalize(k.xyy*map(x+k.xyy)+k.yyx*map(x+k.yyx)+k.yxy*map(x+k.yxy)+k.xxx*map(x+k.xxx));
  vec3 L=lp-x;float r=length(L);L/=r;float df=max(0.,dot(n,L)),sp=pow(max(0.,dot(reflect(rd,n),L)),28.),fr=pow(1.-max(0.,dot(-rd,n)),3.);
  vec3 body=mix(vec3(.13,.055,.27),vec3(.40,.10,.95),pow(tip,.8));float at=2.6/(1.+r*r*.75);
  c=body*(.055+.95*df*at)+vec3(.55,.22,1.)*pow(tip,2.5)*(.16+.55*at*(.5+.5*dot(n,-L)))+vec3(1.,.90,1.)*sp*at*1.3+vec3(.50,.35,1.)*fr*(.10+.35*at);
  c+=vec3(1.,.92,1.)*step(.985,h3(floor(x*34.)).x)*pow(max(0.,dot(n,normalize(L-rd))),6.)*at;c=mix(fog,c,exp(-s*s*.016));}
 c+=vec3(.42,.12,1.)*g;vec3 oc=lp-ro;float tb=dot(oc,rd),dl=dot(oc,oc)-tb*tb;if(tb<s)c+=vec3(1.,.80,.95)*(.010/(dl+.004)+.05/(dl+.35));
 c+=dust(p+vec2(t*.02,0.),vec3(.85,.65,1.),3.6)*.55;o=vec4(c*1.15,1.);}`;

const BISMUTH=AIR+`
float gK;vec2 gI;
float height(vec2 p){float h=0.;gK=0.;gI=vec2(0.);for(int l=0;l<2;l++){float s=l==0?2.6:1.05;vec2 u=p/s+float(l)*3.37;vec2 id=floor(u),f=abs(fract(u)-.5)*2.;float r=h1(id+float(l)*17.);float m=max(f.x,f.y);float n=l==0?9.:6.;
  float k=clamp(floor((1.-m)*(n+1.)),0.,n);float up=r>.42?1.:-.55;float a=(l==0?.95:.30)*(.35+r);h+=k/n*a*up;gK+=k*(l==0?1.:.7);gI+=id;}return h;}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);float z0=t*.30;vec3 ro=vec3(1.4*sin(t*.045),2.05+.25*sin(t*.11),z0);float yaw=.35*sin(t*.06);vec3 F=normalize(vec3(sin(yaw),-.52+.06*sin(t*.09),cos(yaw))),R=normalize(cross(vec3(.12*sin(t*.07),1.,0.),F)),U=cross(F,R);
 vec3 rd=normalize(p.x*R+p.y*U+1.35*F);float s=rd.y<0.?max(0.,(1.7-ro.y)/rd.y):20.,h=0.;bool hit=false;float pr=s;
 if(rd.y<-.02||ro.y<1.9)for(int i=0;i<150;i++){vec3 x=ro+rd*s;h=height(x.xz);float d=x.y-h;if(d<.0025){hit=true;break;}pr=s;s+=max(.010+s*.0016,d*.30);if(s>17.)break;}
 vec3 sky=mix(vec3(.050,.012,.060),vec3(.006,.008,.026),smoothstep(-.35,.75,p.y+.2*(fb(p*1.2+t*.03)-.5)));vec3 c=sky;
 if(hit){for(int i=0;i<5;i++){float m=(pr+s)*.5;vec3 x=ro+rd*m;if(x.y<height(x.xz))s=m;else pr=m;}
  vec3 x=ro+rd*pr;h=height(x.xz);float k=gK;vec2 id=gI;vec3 xs=ro+rd*s;float drop=height(xs.xz)-xs.y;bool wall=drop>.012;vec3 n=vec3(0.,1.,0.);
  if(wall){float e=.012;float gx=height(xs.xz+vec2(e,0.))-height(xs.xz-vec2(e,0.)),gz=height(xs.xz+vec2(0.,e))-height(xs.xz-vec2(0.,e));n=abs(gx)>abs(gz)?vec3(-sign(gx),0.,0.):vec3(0.,0.,-sign(gz));height(xs.xz);k=gK;id=gI;}
  // film thickness sets the colour: the step, the angle, and a slow tide
  float w=.105*k+.34*fb(xs.xz*.55+t*.02)+.24*(1.-abs(dot(n,rd)))+.05*h1(id)-t*.024;vec3 f=pow(film(w)*.90+.10,vec3(1.5));f=mix(f,dot(f,vec3(.36,.42,.22))*vec3(1.08,.92,.96),.40)*vec3(1.05,.86,1.);
  vec3 L=normalize(vec3(sin(t*.13)*.9,.75,.6)),r=reflect(rd,n);float df=max(0.,dot(n,L)),sp=pow(max(0.,dot(r,L)),22.);float refl=.35+.65*smoothstep(-.1,.5,r.y);float edge=0.;
  float ln=.90+.10*sin((xs.x+xs.z)*70.);c=f*(.07+.42*df+.34*refl)*ln*(wall?.50:1.)+vec3(1.,.95,.92)*sp*.8;
  float ao=clamp(.35+.65*(xs.y+.5)*.9,.25,1.);c*=ao;float sweep=pow(.5+.5*sin(xs.z*.55+xs.x*.3-t*.45),12.);c+=f*sweep*.55;
  c=mix(c,vec3(.075,.020,.085),1.-exp(-s*s*.012));}
 c+=dust(p,vec3(1.,.75,.9),3.2)*.45;o=vec4(c*.95,1.);}`;

const SCENES={'opal-storm':OPAL,'labrador-aurora':LABRADOR,'malachite-tide':MALACHITE,'lapis-night':LAPIS,'amethyst-cavern':AMETHYST,'bismuth-city':BISMUTH};

/* ================= PLAYER ================= */
const Q={bl:prog(QV,F_BL),pick:prog(QV,F_PICK),out:prog(QV,F_OUT)};
const chosen=()=>SCENES[location.hash.slice(1)]||OPAL;
let scene=prog(QV,chosen()),T=rnd(20,400);
addEventListener('hashchange',()=>location.reload());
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
  full(scene,G.s,{},{t:T,asp});finish();
  if(raw<250){avg=mix(avg,raw,.04);if(++seen>70&&avg>Math.max(22,1400/host.cap)&&scale>.42){scale*=.82;view();seen=0;avg=16}}}
requestAnimationFrame(frame);
})();

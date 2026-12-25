/* ================= UNDERGROUND =================
   Four scenes that carry on the site's first wallpapers: programmer jokes told as places.
     kernel-panic  a skull made of a crashing terminal (after CrakSociety and WSL)
     iced-syntax   a code tag worn as jewelry (after Jewerly.dev and DevIcon)
     night-shift   a crew living inside a computer (after AIsteRoid, Proud OF Work, Gaming/Fosil)
     phish-tank    a goldfish in a top hat with bad intentions (after Fish-ING .exe)
   Uniforms: t seconds, asp width / height, clk hours and minutes. Output is linear light. */
const AIR=H+LIB+LIB3+`
in vec2 q;out vec4 o;uniform float t,asp;uniform vec2 clk;
const vec3 CY=vec3(.0,.95,1.),MG=vec3(1.,.03,.42),GR=vec3(.16,1.,.05),OR=vec3(1.,.30,.07);
mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=r2(.6)*p*2.03+7.1;a*=.5;}return s;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 u=p-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.))-r;}
float box(vec3 p,vec3 b,float r){vec3 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;}
float seg(vec2 p,vec2 a,vec2 b){vec2 u=p-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.));}
// a torn row now and then, in bursts, the way a failing screen does it
float tear(float y,float amt){float b=floor(t*1.1),on=step(.62,h1(vec2(b,3.)))*step(fract(t*1.1),.34);float r=floor(y*46.);return (h1(vec2(r,floor(t*15.)))-.5)*step(.66,h1(vec2(r,floor(t*9.)+5.)))*on*amt;}
`;

const PANIC=AIR+`
float open_;float gm;
float skull(vec3 p){vec3 s=vec3(abs(p.x),p.y,p.z);
 float d=(length((p-vec3(0.,.30,-.10))*vec3(1.06,1.,.88))-.80);
 d=smin(d,length((s-vec3(.27,-.16,.40))*vec3(1.,1.15,1.))-.31,.28);
 d=smin(d,box(p-vec3(0.,-.44,.46),vec3(.25,.15,.20),.10),.16);
 d=smin(d,cap(s,vec3(.40,-.22,.60),vec3(.70,-.10,.05),.075),.10);
 d=smin(d,cap(s,vec3(.12,.12,.70),vec3(.50,.13,.50),.075),.12);
 d=smax(d,-(length((s-vec3(1.04,.06,.32))*vec3(1.,.75,.65))-.34),.14);
 d=smax(d,-(length((s-vec3(.285,-.075,.80))*vec3(1.,1.12,.50))-.205),.05);
 d=smax(d,-max(length((s-vec3(.055,-.33,.80))*vec3(1.35,.80,.55))-.105,-1.),.03);gm=0.;
 float crack=abs(p.x-.24-.07*sin(p.y*17.)-.04*sin(p.y*41.))+max(0.,.45-p.y)*.5;d+=smoothstep(.022,.0,crack)*.022*step(0.,p.z);
 vec3 j=p-vec3(0.,-.20,.02);j.yz*=r2(open_);vec3 js=vec3(abs(j.x),j.yz);
 float w=smin(cap(js,vec3(.55,.02,.0),vec3(.46,-.44,.22),.075),cap(js,vec3(.46,-.44,.22),vec3(.0,-.66,.70),.105),.12);d=min(d,w);
 // teeth on two arcs, the lower one moves with the jaw
 for(int k=0;k<2;k++){vec3 e=k==0?p-vec3(0.,-.60,.26):j-vec3(0.,-.46,.24);float a=atan(e.x,e.z),r=length(e.xz);float id=clamp(floor(a/.215),-5.,4.);float u=(a-(id+.5)*.215)*.40;
  float te=box(vec3(u,e.y,r-.40),vec3(.039,k==0?.082:.070,.04),.022);if(te<d){d=te;gm=1.;}}
 return d;}
vec3 noise_(vec2 p){vec3 c=vec3(.004,.009,.013);for(int k=0;k<2;k++){float n=k==0?58.:104.;float row=floor(p.y*n);float r=h1(vec2(row,float(k)));float v=(r-.5)*1.1;float x=p.x*(1.6+r*5.)+t*v+r*40.;float id=floor(x);float s=h1(vec2(id,row));
  float len=.25+.75*h1(vec2(id,row+9.));float on=step(.80,s)*step(fract(x),len)*step(abs(fract(p.y*n)-.5),.30);float blink=step(.25,h1(vec2(id+row,floor(t*2.+r*8.))));
  vec3 k1=r<.40?vec3(.10,.42,.50):r<.62?vec3(.10,.55,.30):r<.72?vec3(.75,.09,.08):r<.80?vec3(.60,.48,.22):vec3(.30,.40,.44);c+=k1*on*blink*(k==0?.36:.20);}return c;}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);float fit=min(1.,asp*1.05);float tr=tear(q.y,.55);vec2 b=p;p.x+=tr;p/=fit;
 float laugh=smoothstep(.55,.95,sin(t*.42))*(.5+.5*sin(t*9.));open_=-.05-.20*laugh-.03*sin(t*.8);
 vec3 c=noise_(b+vec2(tr*2.,0.));float yaw=.42*sin(t*.23)+.10*sin(t*.61);vec3 ro=vec3(0.,-.10,4.1),rd=normalize(vec3(p*vec2(1.,1.)*.98,-3.1));
 mat2 m=r2(yaw),n2=r2(.10+.07*sin(t*.31)-.05*laugh);ro.yz*=n2;rd.yz*=n2;ro.xz*=m;rd.xz*=m;
 float s=2.6,d=1.;float tb=dot(ro,rd),dd=dot(ro,ro)-tb*tb;bool hit=false;
 if(dd<1.9)for(int i=0;i<80;i++){d=skull(ro+rd*s);if(d<.0018){hit=true;break;}s+=d*.80;if(s>5.8)break;}
 float alarm=pow(.5+.5*sin(t*2.1),3.);
 if(hit){vec3 x=ro+rd*s;skull(x);float g=gm;vec2 k=vec2(.0022,-.0022);vec3 n=normalize(k.xyy*skull(x+k.xyy)+k.yyx*skull(x+k.yyx)+k.yxy*skull(x+k.yxy)+k.xxx*skull(x+k.xxx));
  vec3 L=normalize(vec3(-.55,.70,.75));L.yz*=n2;L.xz*=m;vec3 R=normalize(vec3(.95,-.12,.05));R.yz*=n2;R.xz*=m;
  float ao=clamp(skull(x+n*.16)/.16,0.,1.)*.75+.25;float df=max(0.,dot(n,L)),fr=pow(1.-max(0.,dot(n,-rd)),2.6);
  vec3 bone=mix(vec3(.34,.50,.55),vec3(.62,.78,.78),g);float grit=.72+.5*n3(x*13.);c=bone*(.030+.80*pow(df,1.25)*ao)*grit+CY*fr*.42*ao+vec3(1.,.05,.04)*pow(max(0.,dot(n,R)),1.6)*(.18+.75*alarm)*ao;
  float so=0.;for(int e=0;e<2;e++)so+=smoothstep(.23,.13,length((vec3(abs(x.x),x.yz)-vec3(.285,-.075,.62))*vec3(1.,1.12,.55)));c*=1.-.86*min(so,1.);c*=.80+.20*step(.35,fract(q.y*74.));}
 // two eyes that stay on you
 for(int e=0;e<2;e++){vec3 y=vec3(e==0?-.285:.285,-.085,.52);vec3 u=y-ro;float a=dot(u,rd),l=dot(u,u)-a*a;float bl=step(.04,fract(t*.19+.02*float(e)));if(!hit||a<s+.16)c+=GR*bl*(.0011/(l+.0011)+.0042/(l+.022))*(.85+.25*sin(t*13.+float(e)));}
 c+=vec3(1.,.04,.03)*alarm*.05*(1.-smoothstep(.0,1.4,length(b-vec2(asp,0.))));
 c*=1.+tr*2.5;o=vec4(c*1.25,1.);}`;

const ICED=AIR+`
float gm;vec3 gs;
float tag(vec2 p){vec2 s=vec2(abs(p.x),p.y);float d=min(seg(s,vec2(.36,.36),vec2(.86,0.)),seg(s,vec2(.86,0.),vec2(.36,-.36)));return min(d,seg(p,vec2(-.17,-.56),vec2(.17,.56)))-.092;}
float link(vec3 p,float le,float r1,float r){vec3 u=vec3(p.x,max(abs(p.y)-le,0.),p.z);return length(vec2(length(u.xy)-r1,u.z))-r;}
float chain(vec3 p){vec3 s=vec3(abs(p.x),p.yz);vec2 a=vec2(.10,.96),dir=normalize(vec2(.50,1.));vec2 u=s.xy-a;float v=dot(u,dir),w=dot(u,vec2(dir.y,-dir.x))+.045*v*v;const float K=.150;float id=max(0.,floor(v/K+.5));vec3 l=vec3(w,v-id*K,p.z);float od=mod(id,2.);l.xz*=r2(od*1.35+.30);return link(l,.045,.070,.031);}
float map(vec3 p){float d2=tag(p.xy);float d=length(max(vec2(d2,abs(p.z)-.085)+.02,0.))+min(max(d2,abs(p.z)-.085)+.02,0.)-.02;gm=d2<-.022&&p.z>.0?1.:0.;
 float inset=smoothstep(-.020,-.030,d2)*step(0.,p.z)*.012;d+=inset;
 float b=box(p-vec3(.17,.74,0.),vec3(.060-.05*(p.y-.74),.135,.05),.02);float ri=link((p-vec3(.17,.585,0.)).zyx,.0,.050,.017);
 vec3 c=p-vec3(.17,0.,0.);float ch=chain(c);if(b<d){d=b;gm=1.;}if(ri<d){d=ri;gm=0.;}if(ch<d){d=ch;gm=2.;}return d;}
// colour bars breaking out of a dead signal, kept to the sides
vec3 bars(vec2 p){vec3 c=vec3(0.);float side=smoothstep(.42,1.05,abs(p.x)/max(asp,.75));for(int k=0;k<3;k++){float f=float(k);vec2 z=vec2(k==0?3.1:k==1?6.:11.,k==0?4.6:k==1?17.:30.);float tick=floor(t*(.55+.5*f)+f*.37);vec2 g=vec2(p.x*z.x+f*3.,p.y*z.y);vec2 id=floor(g);float r=h1(id+tick*vec2(3.1,1.7));float on=step(1.-(.40-.05*f)*side,r);
  float h=h1(id+f*7.+tick);vec3 k1=h<.22?CY:h<.44?MG:h<.58?vec3(1.,.85,.05):h<.74?GR:h<.88?vec3(.18,.12,1.):vec3(1.,.12,.05);float scan=.65+.35*step(.5,fract(p.y*60.));c+=k1*on*scan*(k==0?.42:.60)*(.5+.5*h1(id+2.));}
 return c*smoothstep(-.75,-.25,p.y);}
vec3 env(vec3 r){float a=smoothstep(.62,.80,r.y)*1.15+smoothstep(.86,.98,abs(r.x))*.6+smoothstep(.10,.0,abs(r.y-.12))*.35;vec3 c=vec3(.75,.88,1.)*a+vec3(.02,.03,.05);c+=CY*smoothstep(.35,.9,r.x)*.55+MG*smoothstep(.35,.9,-r.x)*.55;return c;}
vec3 lit(vec3 x,vec3 n,vec3 rd,float m){vec3 r=reflect(rd,n);if(m<.5)return env(r)*.62+vec3(.05,.06,.08);
 if(m>1.5){vec3 g=h3(floor(x*46.))-.5;vec3 r3=reflect(rd,normalize(n+g*.9));float tw=pow(.5+.5*sin(t*1.8+g.x*60.+dot(x,vec3(9.))),18.);return env(r3)*.62+vec3(1.)*tw*.8;}
 // brilliant-cut stones: a flat table and eight tilted facets, each with its own fire
 vec2 g=x.xy/.082+vec2(floor(x.y/.082)*.5,0.),id=floor(g),f=fract(g)-.5;float l=length(f),a=floor(atan(f.y,f.x)/.7854+.5)*.7854;vec3 h=h3(vec3(id,3.));vec3 fn=l<.20?normalize(vec3((h.xy-.5)*.35,1.)):normalize(vec3(cos(a),sin(a),.95)*vec3(.9,.9,1.)+vec3((h.xy-.5)*.3,0.));
 fn=normalize(vec3(fn.xy,fn.z*(n.z>.3?1.:.4)));vec3 r3=reflect(rd,fn);float edge=smoothstep(.50,.42,l);
 float ph=dot(r3,vec3(5.,3.,2.))+h.x*6.+t*.35;vec3 fire=film(ph)*pow(.5+.5*sin(ph*5.+a),6.);float tw=pow(.5+.5*sin(t*(1.1+h.y*1.6)+h.z*50.+a*2.),26.);
 return (env(r3)*.62+fire*.80+vec3(1.)*tw*2.4)*(.06+.94*edge)+vec3(.012,.018,.03);}
bool march(vec3 ro,vec3 rd,mat2 A,mat2 B,int n,out vec3 col){col=vec3(0.);float s=1.2;vec3 pv=vec3(.0,2.5,0.);for(int i=0;i<84;i++){if(i>=n)break;vec3 x=ro+rd*s;x-=pv;x.xy=A*x.xy;x+=pv;x.xz=B*x.xz;float d=map(x);if(d<.0022){float m=gm;vec2 k=vec2(.002,-.002);vec3 nn=normalize(k.xyy*map(x+k.xyy)+k.yyx*map(x+k.yyx)+k.yxy*map(x+k.yxy)+k.xxx*map(x+k.xxx));vec3 v=rd;v.xy=A*v.xy;v.xz=B*v.xz;col=lit(x,nn,v,m);return true;}s+=d*.78;if(s>7.)break;}return false;}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);float tr=tear(q.y,.35);float fit=min(1.,asp*.98);vec3 ro=vec3(0.,.26,3.9),rd=normalize(vec3((p+vec2(0.,-.10))/fit,-3.05));
 mat2 A=r2(.085*sin(t*.9)),B=r2(.55*sin(t*.47)+.18*sin(t*1.1));vec3 c=mix(vec3(.012,.018,.030),vec3(.0,.002,.006),smoothstep(-.6,.9,p.y))+bars(p+vec2(tr,0.));
 c+=vec3(.10,.16,.24)*exp(-dot(p,p)*1.6)*.30;vec3 k;const float FL=-.86;
 if(march(ro,rd,A,B,84,k))c=k;
 else if(rd.y<0.){float s=(FL-ro.y)/rd.y;vec3 x=ro+rd*s;if(x.z>-3.4){float fd=smoothstep(-3.4,-.8,x.z);vec3 n=normalize(vec3((vn(x.xz*7.)-.5)*.05,1.,(vn(x.xz*7.+9.)-.5)*.05));vec3 r=reflect(rd,n);vec3 rc;vec3 fl=vec3(.020,.030,.046)*fd;vec2 bp=vec2(p.x+(n.x)*2.,-1.5-p.y*1.);fl+=bars(vec2(bp.x,abs(bp.y)-.6))*.22*fd;
   if(march(x,r,A,B,56,rc))fl+=rc*.85*mix(vec3(1.),film(x.x*1.4+.2),.45);c=mix(c*.6,fl,fd);}}
 o=vec4(c*1.12,1.);}`;

const SHIFT=AIR+`
float gm;vec3 gp;
float dig(vec2 p,int n){ // seven bars; p in a 1 x 2 cell
 int b=n==0?63:n==1?6:n==2?91:n==3?79:n==4?102:n==5?109:n==6?125:n==7?7:n==8?127:111;float d=9.;
 if((b&1)!=0)d=min(d,seg(p,vec2(-.3,.8),vec2(.3,.8)));if((b&2)!=0)d=min(d,seg(p,vec2(.38,.7),vec2(.38,.1)));if((b&4)!=0)d=min(d,seg(p,vec2(.38,-.1),vec2(.38,-.7)));if((b&8)!=0)d=min(d,seg(p,vec2(-.3,-.8),vec2(.3,-.8)));
 if((b&16)!=0)d=min(d,seg(p,vec2(-.38,-.1),vec2(-.38,-.7)));if((b&32)!=0)d=min(d,seg(p,vec2(-.38,.7),vec2(-.38,.1)));if((b&64)!=0)d=min(d,seg(p,vec2(-.3,0.),vec2(.3,0.)));return d;}
vec3 cable(float x,float k){float a=k*1.7;float y=-.80+.62*smoothstep(1.55,.25,x)*smoothstep(-.4,.6,x)+.10*sin(x*1.6+a)+.045*cos(a*2.);float z=.98+.11*sin(a*1.9+x*1.3)-.25*smoothstep(1.,.2,x);return vec3(x,y,z);}
// one worker: feet at the origin, about .46 tall
float man(vec3 p,float ph,float hit,float walk){float st=sin(ph)*walk*.09;float bob=abs(cos(ph))*walk*.012;float d=min(cap(p,vec3(-.035,.16,0.),vec3(-.04+st,.02,0.),.030),cap(p,vec3(.035,.16,0.),vec3(.04-st,.02,0.),.030));p.y-=bob;
 float b=cap(p,vec3(0.,.19,0.),vec3(0.,.29,0.),.062);if(b<d){d=b;gm=2.;}else gm=3.;float ar=-1.2+1.9*hit;vec3 h=vec3(.15*cos(ar)+.02,.27+.15*sin(ar),.05);float a=min(cap(p,vec3(.06,.28,.02),h,.022),cap(p,vec3(-.06,.28,.02),h-vec3(.03,.02,0.),.022));if(a<d){d=a;gm=2.;}
 float he=length(p-vec3(0.,.395,0.))-.060;if(he<d){d=he;gm=4.;}float hm=max(length(p-vec3(0.,.41,0.))-.074,-(p.y-.405));hm=min(hm,max(length(p.xz-vec2(.02,0.))-.092,abs(p.y-.408)-.009));if(hm<d){d=hm;gm=5.;}
 vec3 tl=h+vec3(cos(ar),sin(ar),0.)*.13;float tk=min(cap(p,h,tl,.010),box(p-tl,vec3(.022,.045,.022),.005));if(tk<d){d=tk;gm=6.;}return d;}
float crew(vec3 p){float best=9.,m=0.;for(int i=0;i<5;i++){vec3 w;float ph=0.,hit=0.,wk=0.,dir=1.;float f=float(i);float beat=pow(.5+.5*sin(t*4.2+f*2.1),3.);
  if(i==0){float u=sin(t*.28);w=vec3(-.55+.62*u,.235,.62);ph=t*6.;wk=1.;dir=sign(cos(t*.28));hit=.35;}
  else if(i==1){w=vec3(-1.72,-1.10,1.05);hit=beat;}
  else if(i==2){w=vec3(1.06,-1.10,1.42);hit=beat;dir=-1.;}
  else if(i==3){float u=fract(t*.045);w=vec3(mix(-1.1,.5,u),-1.10,1.34);ph=t*7.;wk=1.;hit=.6;}
  else{w=vec3(1.72,-.52+.12*sin(t*.5),.62);hit=.45+.3*sin(t*2.);}
  vec3 l=(p-w)/1.18;l.x*=dir;if(length(l-vec3(0.,.24,0.))>.42){best=min(best,length(p-w-vec3(0.,.28,0.))-.42);continue;}float d=man(l,ph,hit,wk)*1.18;if(d<best){best=d;m=gm;}}
 gm=m;return best;}
float map(vec3 p){float d=min(p.z,p.y+1.10);gm=0.;gp=p;d=min(d,min(2.42-p.x,p.x+2.42));d=min(d,1.38-p.y);
 float g=box(p-vec3(-.42,-.12,.50),vec3(1.16,.35,.42),.04);float fin=max(g,-(abs(fract(p.x*9.)-.5)*.11-.028)*step(.42,abs(p.x+.42))*step(.86,p.z));if(fin<d){d=fin;gm=1.;}
 float leg=box(p-vec3(-.42,-.80,.30),vec3(.10,.40,.12),.02);if(leg<d){d=leg;gm=0.;}
 if(p.x>-.2)for(int k=0;k<6;k++){vec3 c=cable(clamp(p.x,.45,2.4),float(k));float e=(length(p-c)-.046)*.62;if(e<d){d=e;gm=7.+float(k)*.1;}}
 for(int k=0;k<2;k++){float f=float(k);float x0=-1.05+.30*f;float e=length(vec2(length(p.xy-vec2(x0+.32,.36))-.42-.02*f,p.z-.40-.12*f))-.048;e=max(e,.22-p.y);if(e<d){d=e;gm=8.;}}
 float rp=max(length(p.xz-vec2(1.72,.62))-.012,max(p.y-.52,-.05+.12*sin(t*.5)-p.y));if(rp<d){d=rp;gm=0.;}vec3 s=p;float cr=crew(s);float m=gm;float cd=cr;gm=0.;float keep=d;if(cd<keep){d=cd;}
 gp=vec3(cd<keep?m:-1.,0.,0.);return d;}
float mat(vec3 p){float d=min(p.z,p.y+1.10);float m=0.;d=min(d,min(min(2.42-p.x,p.x+2.42),1.38-p.y));float g=box(p-vec3(-.42,-.12,.50),vec3(1.16,.35,.42),.04);if(g<d){d=g;m=1.;}
 for(int k=0;k<6;k++){vec3 c=cable(clamp(p.x,.45,2.4),float(k));float e=length(p-c)-.046;if(p.x>-.2&&e<d+.004){d=e;m=7.+float(k)*.1;}}
 for(int k=0;k<2;k++){float f=float(k);float x0=-1.05+.30*f;float e=max(length(vec2(length(p.xy-vec2(x0+.32,.36))-.42-.02*f,p.z-.40-.12*f))-.048,.22-p.y);if(e<d+.004){d=e;m=8.;}}
 float cr=crew(p);if(cr<d+.003)m=gm;return m;}
vec3 fan(vec2 p,vec3 k,float sp){float r=length(p),a=atan(p.y,p.x);float ring=exp(-pow((r-.50)*24.,2.))*1.5+exp(-abs(r-.50)*9.)*.28;float bl=smoothstep(.15,.6,.5+.5*sin(a*7.+r*5.-t*sp))*step(r,.45)*step(.12,r);return k*ring+vec3(.05,.07,.12)*bl+k*bl*.10+k*smoothstep(.11,.08,r)*.35;}
vec3 wall(vec2 p){vec3 c=vec3(.010,.012,.026);vec2 g=p*7.;vec2 id=floor(g),f=fract(g);float r=h1(id);float ln=r<.5?abs(f.y-.5):r<.8?abs(f.x-.5):abs(f.x+f.y-1.)*.7;float pul=pow(.5+.5*sin(t*1.1-(r<.5?p.x:p.y)*5.+r*20.),10.);c+=mix(vec3(.02,.05,.10),vec3(.05,.55,.60),pul)*smoothstep(.09,.03,ln)*step(.35,h1(id+4.));
 c+=fan(p-vec2(-1.78,.62),vec3(.55,.12,1.),5.)+fan(p-vec2(.62,.70),vec3(.05,.55,1.),-4.2);
 // the wall clock keeps the viewer's own time
 vec2 u=(p-vec2(1.68,.83))/.215;float fr=max(abs(u.x)-2.75,abs(u.y)-1.35);if(fr<.12){c=vec3(.004,.008,.012)+CY*smoothstep(.12,.0,abs(fr))*.55;float d=9.;int hh=int(clk.x),mm=int(clk.y);d=min(d,dig(u-vec2(-1.95,0.),hh/10));d=min(d,dig(u-vec2(-.85,0.),hh%10));d=min(d,dig(u-vec2(.85,0.),mm/10));d=min(d,dig(u-vec2(1.95,0.),mm%10));if(fract(t*.5)<.5)d=min(d,min(length(u-vec2(0.,.35)),length(u-vec2(0.,-.35))));c+=vec3(1.,.10,.06)*(smoothstep(.17,.07,d)*1.5+exp(-d*7.)*.22);}
 return c;}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);float por=smoothstep(1.2,.6,asp);vec3 ta=vec3(mix(.12*sin(t*.11),.75+.55*sin(t*.13),por),mix(-.06,-.02,por),.4),ro=ta+vec3(.75*sin(t*.09),.42+.12*sin(t*.13),mix(3.55,3.7,por));vec3 F=normalize(ta-ro),Ri=normalize(cross(F,vec3(0.,1.,0.))),U=cross(Ri,F);float z=mix(2.45,2.6,por)*min(1.,mix(asp/1.78,1.,por)+.0);vec3 rd=normalize(p.x*Ri+p.y*U+z*F);
 float s=.9,d=1.;vec3 gl=vec3(0.);bool hit=false;for(int i=0;i<90;i++){vec3 x=ro+rd*s;d=map(x);if(d<.0022){hit=true;break;}s+=d*.85;if(s>7.)break;}
 vec3 c=vec3(.006,.005,.014);
 if(hit){vec3 x=ro+rd*s;float m=mat(x);vec2 k=vec2(.0025,-.0025);vec3 n=normalize(k.xyy*map(x+k.xyy)+k.yyx*map(x+k.yyx)+k.yxy*map(x+k.yxy)+k.xxx*map(x+k.xxx));
  vec3 a=vec3(.05,.06,.09),e=vec3(0.);
  if(m<.5){if(x.z<.02)e=wall(x.xy);else{a=vec3(.05,.05,.085);float gr=smoothstep(.46,.5,abs(fract(x.x*4.)-.5))+smoothstep(.46,.5,abs(fract(x.z*4.)-.5));e=vec3(.02,.10,.12)*gr*step(x.y,-1.05);}}
  else if(m<1.5){a=vec3(.09,.09,.12);vec2 u=x.xy-vec2(-.42,-.12);float f=max(abs(u.x)-.40,abs(u.y)-.23);if(x.z>.90){float w=smoothstep(.02,-.01,f);float ch=.5+.5*sin((abs(u.x)*1.+abs(u.y))*52.-t*2.4);e+=OR*(w*(.35+1.1*smoothstep(.25,.75,ch))*(.8+.2*sin(t*1.7))+exp(-max(f,0.)*16.)*.30);}e+=OR*smoothstep(.02,.0,abs(x.y-.215))*.7*step(.88,x.z);}
  else if(m<2.5)a=vec3(.85,.42,.06);else if(m<3.5)a=vec3(.10,.18,.42);else if(m<4.5)a=vec3(.85,.52,.36);else if(m<5.5){a=vec3(1.,.72,.05);e=a*.30;}else if(m<6.5){a=vec3(.7,.8,.9);e=vec3(.1);}
  else if(m<7.9){float id=floor((m-7.)*10.+.5);float pu=pow(.5+.5*sin(x.x*3.6-t*(2.1+.23*id)+id*2.3),7.);vec3 kc=mod(id,2.)<.5?vec3(.05,.62,1.):vec3(.60,.12,1.);a=kc*.5;e=kc*(.20+1.5*pu)+vec3(.8,1.,1.)*pu*pu*.5;}
  else{float an=atan(x.y-.36,x.x);float pu=pow(.5+.5*sin(an*4.+t*2.),6.);a=vec3(.05,.35,.4);e=CY*(.22+1.0*pu);}
  vec3 l1=vec3(-.42,-.12,1.55)-x,l2=vec3(-1.78,.62,.5)-x,l3=vec3(1.4,.9,1.6)-x,l4=vec3(1.3,-.55,1.5)-x;
  vec3 li=OR*max(0.,dot(n,normalize(l1))*.7+.3)/(.4+dot(l1,l1))*.55+vec3(.55,.18,1.)*max(0.,dot(n,normalize(l2)))/(.4+dot(l2,l2))*.75+vec3(.45,.75,1.)*max(0.,dot(n,normalize(l3))*.8+.2)/(.5+dot(l3,l3))*2.1+vec3(.15,.65,1.)*max(0.,dot(n,normalize(l4)))/(.3+dot(l4,l4))*.6;
  float ao=clamp(map(x+n*.10)/.10,0.,1.)*.6+.4;c=a*li*ao*1.7+a*vec3(.10,.14,.22)+e;}
 // sparks where the two hammers land
 for(int k=0;k<2;k++){vec3 w=k==0?vec3(-1.47,-.80,1.1):vec3(.80,-.80,1.45);float ph=fract((t*4.2+(k==0?2.1:4.2))/6.2832-.25);vec3 u=w-ro;float sc=z/dot(u,F);vec2 h=vec2(dot(u,Ri),dot(u,U))*sc;for(int i=0;i<7;i++){float a=float(i)*.9+h1(vec2(float(i),floor((t*4.2)/6.2832)))*2.;vec2 g=h+vec2(cos(a),abs(sin(a))*1.2-ph*1.2)*ph*.26;c+=vec3(1.,.65,.2)*.00022/(dot(p-g,p-g)+.00012)*smoothstep(.7,.0,ph);}}
 // the glass panel: one long reflection that slides as you move
 float gls=smoothstep(.05,.0,abs(p.x*.8+p.y*.55-.95+.2*sin(t*.09)))*.035;c+=vec3(.6,.8,1.)*gls;
 o=vec4(c*1.25,1.);}`;

const PHISH=AIR+`
float gm;float wag;
float fish(vec3 p){vec3 s=vec3(p.xy,abs(p.z));vec3 b=p;b.z+=.10*sin(p.x*4.+wag)*smoothstep(.0,-.8,p.x);float d=(length(b*vec3(.82,1.12,1.45))-.40)*.80;gm=0.;
 d=smin(d,length((s-vec3(.30,-.10,.10))*vec3(1.,1.3,1.1))-.17,.12);
 float mo=length((p-vec3(.545,-.11,0.))*vec3(1.,2.6+1.*sin(t*2.6),1.))-.075;d=smax(d,-mo,.03);
 // tail and fins: thin sheets with rays
 vec3 u=p-vec3(-.46,.02,0.);u.z+=.16*sin(wag+u.x*3.4);float a=atan(u.y,-u.x),r=length(u.xy);float lobe=.50+.20*cos(a*3.4+3.14)+.04*sin(a*24.);float tl=max(max(r-lobe,abs(a)-1.05),abs(u.z)-.012-.012*sin(a*26.));tl=max(tl,-u.x*-1.-.06)*.62;if(tl<d){d=tl;gm=1.;}
 vec3 e=p-vec3(-.02,.30,0.);e.z+=.04*sin(wag+e.x*4.);float dr=max(max(length((e-vec2(-.04,.02).xyy*vec3(1.,1.,0.))*vec3(.75,1.,1.))-.25-.02*sin(e.x*60.),abs(e.z)-.014),-e.y-.03)*.7;if(dr<d){d=dr;gm=1.;}
 vec3 f=s-vec3(.12,-.20,.26);f.yz*=r2(.7+.35*sin(t*5.));float pf=max(length(f*vec3(1.1,1.,1.)+vec3(.10,.08,0.))-.16,abs(f.z)-.012)*.7;if(pf<d){d=pf;gm=1.;}
 float ey=length(s-vec3(.30,.075,.235))-.108;if(ey<d){d=ey;gm=2.;}
 vec3 br=s-vec3(.32,.180,.255);br.xy*=r2(.42);float bw=box(br,vec3(.125,.026,.05),.018);if(bw<d){d=bw;gm=3.;}
 // the hat
 vec3 h=p-vec3(.10,.37,0.);h.xy*=r2(-.20);float hb=max(length(h.xz)-.255,abs(h.y)-.016);float hc=max(length(h.xz)-.155-.05*(h.y-.15),abs(h.y-.17)-.17);float ha=min(hb,hc)-.008;if(ha<d){d=ha;gm=h.y<.085&&h.y>.016?5.:4.;}return d;}
vec3 city(vec2 p){vec3 c=mix(vec3(.030,.012,.060),vec3(.004,.006,.020),smoothstep(-.4,1.1,p.y));for(int k=0;k<3;k++){float f=float(k);float n=3.2+f*1.4;float x=p.x*n+f*7.3;float id=floor(x);float h=-.05+.85*h1(vec2(id,f+2.))-f*.10;vec2 u=vec2(fract(x),p.y);if(u.y<h&&u.x>.05&&u.x<.95){c=vec3(.010,.010,.028)*(1.+f);vec2 g=vec2(u.x*6.,p.y*22.);vec2 w=floor(g);float r=h1(w+id*7.+f*30.);vec3 kc=r<.70?vec3(.9,.55,.2):r<.85?CY:MG;c+=kc*step(.55,r)*step(.2,fract(g.x))*step(.35,fract(g.y))*.55*step(.04,h1(w+floor(t*.3+r*9.)));
   float sg=h1(vec2(id,f+20.));if(sg>.62&&abs(u.y-h+.24)<.10&&abs(u.x-.5)<.33)c=mix(CY,MG,step(.8,sg))*(.75+.6*step(.5,fract(p.y*26.)))*(.8+.2*step(.1,h1(vec2(floor(t*7.),id))));}}
 for(int k=0;k<2;k++){float n=k==0?46.:80.;float id=floor(p.x*n);float r=h1(vec2(id,float(k)));float y=fract(p.y*.55+t*(1.0+r*.7)+r*9.);c+=vec3(.35,.55,.85)*smoothstep(.0,.10,y)*smoothstep(.16,.10,y)*step(.62,r)*step(abs(fract(p.x*n)-.5),.22)*.45;}return c;}
vec3 screen(vec2 u,vec2 b,float seed){vec2 a=abs(u)-b;float fr=max(a.x,a.y);if(fr>.035)return vec3(-1.);if(fr>0.)return vec3(.016,.018,.026)+vec3(.05,.4,.45)*smoothstep(.012,.0,abs(fr-.02))*.4;vec2 g=vec2(u.x*26.,u.y*22.+floor(t*3.)*1.);vec2 id=floor(g);float row=h1(vec2(id.y,seed));float ind=floor(row*4.);float x=id.x+13.*b.x*2.;float on=step(ind,x)*step(x,ind+4.+row*b.x*44.)*step(.22,h1(id+seed));vec3 k=row<.45?GR:row<.65?CY:row<.8?MG:vec3(1.,.7,.2);return vec3(.006,.014,.016)+k*on*step(.25,fract(g.y))*.42;}
float tube(vec2 p,int k){if(k==0){vec2 u=p-vec2(-.98,.52);return max(abs(length(u*vec2(1.,.9))-.36),-.0)+step(0.,u.x-.18)*9.;}if(k==1){vec2 u=p-vec2(.98,.52);return abs(length(u*vec2(1.,.9))-.36)+step(0.,-u.x-.18)*9.;}if(k==2)return abs(p.y+1.0+.09*sin(p.x*4.5)+.05*sin(p.x*9.))+step(p.x,.55)*9.;return abs(p.y+1.04+.07*sin(p.x*5.+1.))+step(-.55,p.x)*9.;}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);float fit=min(.84,asp*1.02);p=p/fit;p.y-=.02;float DK=-.80;vec3 c;
 if(p.y>DK){c=city(p*vec2(.8,1.));float mul=step(.055,abs(abs(p.x)-1.62))*step(.03,abs(p.y-.92));c=mix(vec3(.008,.008,.014),c,mul);vec3 a=screen((p-vec2(-1.58,-.32))*mat2(1.,.06,0.,1.),vec2(.50,.34),2.);if(a.x>=0.)c=a;a=screen((p-vec2(1.58,-.32))*mat2(1.,-.06,0.,1.),vec2(.50,.34),7.);if(a.x>=0.)c=a;}
 else{float v=(DK-p.y);vec2 g=vec2(p.x/(1.+v*1.4),1./(v+.24));float wd=fb(vec2(g.x*3.,g.y*9.));c=vec3(.060,.030,.020)*(.4+1.1*wd)*(1.-.5*smoothstep(.48,.5,abs(fract(g.y*1.3)-.5)));c+=GR*exp(-pow(p.x*1.1,2.)-v*3.)*.10+vec3(.1,.6,.8)*exp(-pow(p.x*1.6,2.)-v*5.)*.30;
  vec2 kb=(p-vec2(-1.35,-1.02))*mat2(1.,.10,.0,1.);if(abs(kb.x)<.52&&abs(kb.y)<.11){vec2 kk=vec2(kb.x*15.,kb.y*20.);vec2 f=abs(fract(kk)-.5);vec2 id=floor(kk);c=vec3(.012,.014,.018)+GR*step(.40,max(f.x,f.y))*.26+GR*step(.965,h1(id+floor(t*7.)))*.9;}}
 // the tank
 vec2 u=p-vec2(0.,-.06);float W=.84,Ht=.80;float curve=.05*(1.-u.x*u.x/(W*W));float in_=max(abs(u.x)-W,abs(u.y+curve*sign(u.y))-Ht+.05);
 float lid=max(abs(u.x)-W-.05,abs(u.y-Ht-.01)-.075),base=max(abs(u.x)-W-.07,abs(u.y+Ht+.02)-.095);
 if(in_<0.){float lv=.60+.012*sin(u.x*11.+t*2.)+.008*sin(u.x*23.-t*3.);vec3 bk=c*.35;if(u.y<lv){float dp=(lv-u.y);vec3 wa=mix(vec3(.06,.52,.62),vec3(.004,.10,.17),smoothstep(0.,1.3,dp));float ca=pow(vn(vec2(u.x*6.+sin(u.y*3.+t),u.y*2.-t*.5))*vn(vec2(u.x*9.-t*.6,u.y*3.)),1.6);wa+=vec3(.3,.9,1.)*ca*.75*exp(-dp*1.2);float ry=pow(.5+.5*sin(u.x*9./(1.+dp*.5)+sin(t*.4)*2.),6.);wa+=vec3(.15,.55,.62)*ry*exp(-dp*1.5)*.35;
   c=bk*.35+wa*.62;
   // gravel, plants
   float gy=-.63+.05*fb(vec2(u.x*5.,1.));for(int i=0;i<7;i++){float f=float(i);float x0=-.70+f*.235+.05*sin(f*5.);if(abs(x0)<.24)x0+=.42*sign(x0+.01);float hgt=.28+.30*h1(vec2(f,8.));float y=(u.y-gy)/hgt;float sw=.06*sin(t*1.1+f+y*2.5)*y;float wd=.030*(1.-y*.8)*(1.+.8*sin(y*22.));if(y>-.1&&y<1.)c=mix(c,mix(vec3(.02,.42,.10),i%3==1?vec3(.75,.06,.42):vec3(.35,.95,.20),y)*(.45+.6*y),smoothstep(.012,.0,abs(u.x-x0-sw)-wd));}
   if(u.y<gy){vec2 g=u*vec2(17.,20.);vec2 id=floor(g);float r=h1(id);c=mix(vec3(.030,.045,.060),vec3(.13,.20,.24),r)*(1.2-length(fract(g)-.5))+CY*step(.965,r)*.5;}
   for(int i=0;i<12;i++){float f=float(i);float r=h1(vec2(f,2.));float y=fract(t*(.09+.07*r)+r);vec2 bpos=vec2(-.62+.06*sin(f*3.+t*1.5)+.10*r,mix(-.60,lv,y));if(i>5)bpos.x+=1.18;float d=length(u-bpos);float R=.010+.013*r;c+=vec3(.5,.95,1.)*smoothstep(.008,.0,abs(d-R))*.7;}
  }else{c=bk*.8;c+=vec3(.5,.95,1.)*smoothstep(.05,.0,u.y-lv)*.35;}
  c+=vec3(.5,.9,1.)*exp(-abs(u.y-lv)*70.)*.75;
  // the bait: an envelope on a hook
  float bx=.50+.05*sin(t*.7),by=.12+.10*sin(t*.45);vec2 e=u-vec2(bx,by-.12);float ln=max(abs(u.x-bx-.012*sin(u.y*6.+t)),by-u.y);c+=vec3(.75,.85,.9)*smoothstep(.007,.0,ln)*.8;float hk=max(abs(length(u-vec2(bx-.03,by-.012))-.034),u.y-by);c+=vec3(1.)*smoothstep(.011,.003,hk);e*=r2(.14*sin(t*.9));vec2 ea=abs(e)-vec2(.125,.082);float ev=max(ea.x,ea.y);if(ev<0.){float fl=min(abs(e.y-.082+.115*(1.-abs(e.x)/.125)),-ev);c=vec3(.95,.88,.70)*(.42+.25*step(.0,e.y));c=mix(c,vec3(.03),smoothstep(.013,.005,fl));c=mix(c,vec3(1.,.05,.12),smoothstep(.030,.020,length(e+vec2(0.,.018))));}
  // the fish
  wag=t*4.2;float tu=.5*sin(t*.37);vec3 ps=vec3(-.10+.12*sin(t*.31),-.06+.07*sin(t*.73),0.);vec3 ro=vec3(u,3.)-ps,rd=vec3(0.,0.,-1.);float fx=-.62-.38*tu;ro.xz*=r2(-fx);rd.xz*=r2(-fx);ro.xy*=r2(.10*sin(t*.73+1.));rd.xy*=r2(.10*sin(t*.73+1.));ro/=.80;
  float s=1.8,d=1.;bool hit=false;if(length(u-ps.xy)<1.0)for(int i=0;i<64;i++){d=fish(ro+rd*s);if(d<.002){hit=true;break;}s+=d*.8;if(s>4.2)break;}
  if(hit){vec3 x=ro+rd*s;float g;fish(x);g=gm;vec2 k=vec2(.0025,-.0025);vec3 n=normalize(k.xyy*fish(x+k.xyy)+k.yyx*fish(x+k.yyx)+k.yxy*fish(x+k.yxy)+k.xxx*fish(x+k.xxx));vec3 L=vec3(-.2,.85,.55);L.xz*=r2(-fx);L=normalize(L);float df=.35+.65*max(0.,dot(n,L)),fr=pow(1.-max(0.,dot(n,-rd)),2.5);vec3 a;
   if(g<.5){vec2 sc=vec2(x.x*13.,x.y*13.+step(.5,fract(x.x*6.5))*.5);float sl=smoothstep(.25,.55,length(fract(sc)-.5));a=mix(vec3(1.,.20,.015),vec3(1.,.62,.12),smoothstep(.10,-.30,x.y));a*=1.-.35*sl;}
   else if(g<1.5){float a2=x.x<-.4?atan(x.y-.02,-x.x-.46)*24.:x.x*62.;a=mix(vec3(1.,.16,.02),vec3(1.,.70,.22),.5+.5*sin(a2))*1.05;}
   else if(g<2.5){vec3 e=vec3(x.xy,abs(x.z))-vec3(.30,.075,.235);vec2 lk=vec2(.040,-.006);float r=length(vec2(e.x-lk.x,e.y-lk.y));a=vec3(.92,.97,.95);if(r<.062)a=vec3(.04,.75,.35);if(r<.036)a=vec3(.0);df=.55+.45*df;}
   else if(g<3.5)a=vec3(.05,.015,.005);else if(g<4.5)a=vec3(.030,.030,.045);else a=MG*.9;
   c=a*df*.95+(g>3.4&&g<4.6?vec3(.35,.65,.9):vec3(.3,.8,.9))*fr*(g>3.4?.55:.22);if(g>1.5&&g<2.5)c+=vec3(1.)*smoothstep(.97,.995,dot(n,normalize(L+vec3(0.,0.,.4))));}
  c+=vec3(.6,.9,1.)*(smoothstep(.10,.0,abs(u.x+W-.08))*.10+smoothstep(.03,.0,abs(u.x-W+.10))*.14);}
 else if(lid<0.||base<0.){float y=lid<0.?(u.y-Ht)/.08:(u.y+Ht)/.1;c=vec3(.020,.022,.030)*(1.2+y)+CY*smoothstep(.02,.0,abs(lid<0.?u.y-Ht+.055:u.y+Ht-.055))*.6;}
 else c+=CY*exp(-max(in_,0.)*9.)*.10;
 // lit hoses carry the catch away
 for(int k=0;k<4;k++){float d=tube(p,k);float al=k<2?atan(p.y-.52,p.x-(k==0?-.98:.98)):p.x*2.2;float pu=pow(.5+.5*sin(al*(k==1?-1.:1.)*3.+t*3.2),5.);if(d<.050&&in_>0.){float h=1.-pow(d/.050,2.);c=GR*(.12+.95*pu)*(.35+.65*h)+vec3(.7,1.,.7)*pow(h,8.)*.35;if(abs(fract(al*1.3)-.5)>.44)c=vec3(.03,.035,.045)*(.5+h);}else if(in_>0.)c+=GR*exp(-d*10.)*(.04+.14*pu);}
 o=vec4(c*1.18,1.);}`;

const SCENES={'kernel-panic':PANIC,'iced-syntax':ICED,'night-shift':SHIFT,'phish-tank':PHISH};

/* ---------- Terminal lines: real letters over the picture, only for kernel-panic ---------- */
const LOG=[['[ALERT]','#ff2b22',' intrusion detected','#6fb0b8'],['','',' reverse_shell ... denied','#4d8f98'],['[ALERT]','#ff2b22',' not syncing: init is gone','#6fb0b8'],['','',' CPU: 0  PID: 1  tainted','#4d8f98'],['KEY','#39ff14',' 0xA3B9F7 rotated','#5fd07a'],['[ALERT]','#ff2b22',' nobody is watching the logs','#6fb0b8'],['','',' who approved this deploy?','#c9a45a'],['OK','#39ff14',' it works on my machine','#5fd07a'],['[ALERT]','#ff2b22',' coffee level critical','#6fb0b8'],['','',' retry in 3 2 1','#4d8f98']];
const F_WORD=H+`in vec2 q;out vec4 o;uniform sampler2D txt;uniform float k;void main(){vec4 c=texture(txt,vec2(q.x,1.-q.y));o=vec4(c.rgb*k,c.a*k);}`;
const slug=location.hash.slice(1),panic=!SCENES[slug]||slug==='kernel-panic';
let word=null,said=-1;
function speak(){
  if(!word){const c=document.createElement('canvas');word={c,x:c.getContext('2d'),t:null}}
  const step=Math.floor(T*11);if(step===said&&word.t&&word.c.width===W&&word.c.height===Hh)return;said=step;
  const {c,x}=word,narrow=asp<1,f=Math.max(12,Math.round(Math.min(W/(narrow?27:74),Hh/30)));if(c.width!==W||c.height!==Hh){c.width=W;c.height=Hh;if(word.t)gl.deleteTexture(word.t);word.t=null}
  x.clearRect(0,0,W,Hh);x.font=`600 ${f}px Consolas,"Cascadia Mono",Menlo,"DejaVu Sans Mono",monospace`;x.textBaseline='top';
  const each=34,line=Math.floor(step/each),part=step%each,rows=narrow?5:7,x0=Math.round(W*(narrow?.06:.045)),lh=Math.round(f*1.62),y0=narrow?Math.round(Hh*.06):Math.round(Hh*.09);
  for(let r=0;r<rows;r++){const n=line-rows+1+r;if(n<0)continue;const e=LOG[n%LOG.length],s=e[0]+e[2],cut=r===rows-1?part*1.6:99;x.globalAlpha=.30+.70*(r+1)/rows;const a=e[0].slice(0,cut),b=e[2].slice(0,Math.max(0,cut-e[0].length));x.fillStyle=e[1]||'#fff';x.fillText(a,x0,y0+r*lh);x.fillStyle=e[3];x.fillText(b,x0+x.measureText(e[0]).width,y0+r*lh);if(r===rows-1&&step%8<5){x.fillStyle='#39ff14';x.fillRect(x0+x.measureText(s.slice(0,cut)).width+f*.15,y0+r*lh,f*.5,f)}}
  // the verdict, stamped across the bottom
  const big=Math.round(Math.min(W/(narrow?9.2:15),Hh/9)),on=Math.sin(T*2.1)>-.75;x.globalAlpha=on?1:.18;x.font=`700 ${big}px Consolas,"Cascadia Mono",Menlo,"DejaVu Sans Mono",monospace`;x.textAlign='center';x.fillStyle='#ff2b22';x.shadowColor='#ff2b22';x.shadowBlur=big*.35;x.fillText('KERNEL PANIC',W/2,Hh*(narrow?.80:.845));x.shadowBlur=0;x.textAlign='left';x.globalAlpha=1;
  gl.activeTexture(gl.TEXTURE0);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  if(!word.t){word.t=tex(W,Hh,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR)}gl.bindTexture(gl.TEXTURE_2D,word.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
}

/* ================= PLAYER ================= */
const Q={bl:prog(QV,F_BL),pick:prog(QV,F_PICK),out:prog(QV,F_OUT),word:prog(QV,F_WORD)};
let scene=prog(QV,SCENES[slug]||PANIC),T=rnd(20,400);
addEventListener('hashchange',()=>location.reload());
function finish(){
  full(Q.bl,G.b1a,{src:G.s.t},{d:[1/G.b1a.w,0],cut:.30});full(Q.bl,G.b1b,{src:G.b1a.t},{d:[0,1/G.b1a.h],cut:0});
  full(Q.bl,G.b2a,{src:G.b1b.t},{d:[1/G.b2a.w,0],cut:0});full(Q.bl,G.b2b,{src:G.b2a.t},{d:[0,1/G.b2a.h],cut:0});
  const grid=[W/cw,Hh/ch],s=sty==='clasico'?1:0;full(Q.pick,G.pick,{scn:G.s.t,vec_:vecT},{grid,sty:s});
  full(Q.out,null,{scn:G.s.t,pick:G.pick.t,atlas:atl,b1:G.b1b.t,b2:G.b2b.t},{res:[W,Hh],cell:[cw,ch],grid,t:T,fade:sm(fade),sty:s});
  if(panic){speak();gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);full(Q.word,null,{txt:word.t},{k:sm(fade)});gl.disable(gl.BLEND)}}
host.ready((k,v)=>{if(k==='estilo'){const m=+v?'clasico':'seda';if(m!==sty)nsty=m}});
if(nsty){sty=nsty;nsty=null}
resize();
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(resize,150)});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();setTimeout(()=>location.reload(),800)});
const slow=matchMedia('(prefers-reduced-motion: reduce)').matches?.35:1;let last=performance.now(),avg=16,seen=0;
function frame(n){requestAnimationFrame(frame);if(host.skip(n-last)){if(!host.on)last=n;return}const raw=n-last;last=n;if(document.hidden)return;const dt=clamp(raw/1000,.001,.04)*slow,fd=Math.min(.12,raw/1000);T+=dt;
  if(nsty){fade-=fd*2.6;if(fade<=0){fade=0;sty=nsty;nsty=null;resize();seen=-30;avg=16}}else fade=Math.min(1,fade+fd*1.1);
  const now=new Date();full(scene,G.s,{},{t:T,asp,clk:[now.getHours(),now.getMinutes()]});finish();
  if(raw<250){avg=mix(avg,raw,.04);if(++seen>70&&avg>Math.max(22,1400/host.cap)&&scale>.42){scale*=.82;view();seen=0;avg=16}}}
requestAnimationFrame(frame);
})();

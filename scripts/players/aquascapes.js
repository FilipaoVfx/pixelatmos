/* ================= AQUASCAPES =================
   A planted tank at night with one betta as its brightest point. Everything lives in the
   space used by the veil bettas (x right, y up, z towards you) and shares one depth
   buffer, so the fish really swims in front of and behind the wood.
   VEIL comes from src/features/bettas/veil.ts, bundled by build.mjs. */
const rgb=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.0));
const GARDENS={
 'moonlit-blossom':{top:[.030,.155,.300],deep:[.003,.014,.045],moon:[.72,.88,1.0],leafA:[.26,.018,.075],leafB:[1.0,.30,.40],grassA:[.006,.040,.046],grassB:[.05,.25,.22],sand:[.30,.27,.25],
  fish:{body:'#dfe8ff',belly:'#ffffff',root:'#c9d4ff',mid:'#b4c6ff',edge:'#6f93ff',sheen:'#ffffff',gloss:.7,size:.92,veil:1.04,phase:.4},seed:2.1},
 'emerald-garden':{top:[.030,.180,.150],deep:[.002,.020,.022],moon:[.80,1.0,.86],leafA:[.008,.075,.030],leafB:[.26,.80,.20],grassA:[.008,.055,.020],grassB:[.16,.46,.10],sand:[.26,.25,.19],
  fish:{body:'#e0102a',belly:'#ff3b3b',root:'#b0061c',mid:'#ff1f35',edge:'#ff8a4a',sheen:'#ffd0b0',gloss:.7,size:.92,veil:1.06,phase:1.9},seed:4.4},
 'ember-grove':{top:[.085,.070,.230],deep:[.008,.008,.040],moon:[1.0,.86,.78],leafA:[.22,.028,.006],leafB:[1.0,.43,.055],grassA:[.030,.022,.050],grassB:[.30,.14,.16],sand:[.30,.24,.24],
  fish:{body:'#12b8e8',belly:'#7ff0ff',root:'#0a62d8',mid:'#1b8dff',edge:'#7df6ff',sheen:'#e0ffff',gloss:.8,size:.92,veil:1.04,phase:3.2},seed:5.9},
 // A zen tank that arrives in someone's hands; story.js tells that part
 'still-water':{zen:true,top:[.150,.500,.600],deep:[.030,.190,.170],moon:[1.0,1.0,.90],leafA:[.030,.150,.035],leafB:[.52,.96,.26],grassA:[.020,.150,.035],grassB:[.46,.95,.22],sand:[.86,.80,.62],
  fish:{body:'#d8fff6',belly:'#ffffff',root:'#0b6f74',mid:'#7a6bff',edge:'#d9fff4',sheen:'#ffffff',gloss:.9,size:.80,veil:1.32,flow:1.5,phase:2.6},seed:3.2}};
const conf=GARDENS[location.hash.slice(1)]||GARDENS['moonlit-blossom'],D=conf.lava?'#define LAVA\n':conf.zen?'#define ZEN\n':'';

const SPACE=`const float PK=.34;vec4 proj(vec3 p,float asp){float k=1./(1.-p.z*PK);return vec4(p.x*k/asp,p.y*k,-p.z*.42,1.);}`;
const WATER=`uniform vec3 top,deep,moonC;uniform float t,asp;
#ifdef LAVA
vec3 water(vec2 p){float h=p.y+.42;return mix(deep,top,smoothstep(-.1,1.3,p.y))+vec3(.62,.075,.012)*exp(-max(h,0.)*2.3)*.55+vec3(.20,.015,.006)*exp(-abs(p.y-.1)*1.6)*.35;}
float crack(vec2 u){float a=vn(u*1.7+vec2(0.,2.)),b=vn(u*3.9+a*2.);return pow(1.-abs(a*1.2+b*.8-1.),7.);}
vec3 molten(vec2 u){float k=crack(u),w=vn(u*.9+7.);return vec3(.16,.012,.004)+vec3(1.25,.17,.018)*smoothstep(.05,.75,k+w*.45)+vec3(1.1,.75,.22)*smoothstep(.55,1.,k*(.55+w*.8));}
#else
vec3 water(vec2 p){return mix(deep,top,smoothstep(-1.15,1.25,p.y+.25*p.x*.4))+top*.55*exp(-dot(p-vec2(.38*asp,1.15),p-vec2(.38*asp,1.15))*.9);}
#endif
vec3 haze(vec3 c,vec3 p){float f=clamp((.42-p.z)*.52,0.,.82);return mix(c,water(p.xy)*.9,f*f*.9+f*.1);}
float caustic(vec2 p){vec2 q=p*3.1;float a=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.3+t*.55+float(i)),cos(q.x*1.2-t*.47+float(i)*2.));a+=pow(1.-abs(sin(q.x+q.y*.6)),7.);}return a*.6;}
`;
// Water, moon through the surface, light shafts, far plants
const F_WATER=H+D+LIB+WATER+`in vec2 q;out vec4 o;
float ribbon(vec2 p,float s,float seed){float x=p.x*s+seed,i=floor(x),r=h1(vec2(i,seed));float h=-.55+1.15*r;float f=fract(x)-.5+.34*sin(p.y*2.4+t*.35+r*9.)*smoothstep(-1.,.6,p.y)-(r-.5)*.4;float w=.20*(1.-smoothstep(-1.,h,p.y));return smoothstep(w,w-.09,abs(f))*step(p.y,h);}
#ifdef LAVA
float ridge(float x,float s){return vn(vec2(x*2.1+s,s))*.60+vn(vec2(x*6.3+s,s+4.))*.26+vn(vec2(x*17.+s,s+9.))*.14;}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);vec3 c=water(p);float w=min(1.,asp),x0=asp>1.?.66*asp:.62*asp;
 // Smoke lit from below
 float a=vn(p*vec2(1.3,2.1)+vec2(t*.035,-t*.05)),b=vn(p*vec2(3.1,4.6)+a*1.7+vec2(-t*.05,-t*.09)),e=vn(p*vec2(8.,11.)+b*2.-t*.12);float sm=a*.5+b*.34+e*.16;
 c*=.22+1.25*smoothstep(.25,.85,sm);c+=vec3(.34,.022,.008)*exp(-dot(p*vec2(.8,.8)-vec2(0.,.10),p*vec2(.8,.8)-vec2(0.,.10))*1.5)*(.25+.9*smoothstep(.3,.8,sm));c*=1.-.55*exp(-dot(p*vec2(1.7,1.),p*vec2(1.7,1.))*1.6);c+=vec3(.42,.040,.010)*smoothstep(.52,.80,sm)*exp(-max(0.,p.y+.1)*1.5)*.8;
 // The volcano, its fountain and the rivers on its side
 float vx=p.x-x0,cone=-.42+.66*exp(-abs(vx)*(2.6/w))*(.90+.16*ridge(p.x,2.))-.10*smoothstep(.10*w,.0,abs(vx)),rim=-.42+.66*exp(-.10*2.6)*.92;
 float up=p.y-rim+.10;c+=vec3(1.4,.26,.04)*exp(-vx*vx*(26.+60.*max(0.,.5-up))/(w*w))*exp(-max(0.,up)*2.4)*smoothstep(-.06,.05,up)*(.45+.9*vn(vec2(vx*13.,p.y*5.-t*2.2)));
 for(int i=0;i<3;i++){float f=float(i);vec2 g=vec2(vx*(17.+f*7.)/w,p.y*(9.+f*4.)-t*(2.1+f*.8));vec2 id=floor(g);float r=h1(id+f*31.);vec2 o2=fract(g)-.5-(vec2(h1(id+3.),h1(id+8.))-.5)*.6;c+=vec3(2.2,.60,.10)*step(.80,r)*smoothstep(.20,.0,length(o2))*exp(-vx*vx*9./(w*w))*exp(-max(0.,up)*2.2)*step(0.,up);}
 float in1=smoothstep(.006,-.006,p.y-cone);vec3 rock=vec3(.020,.008,.010)+vec3(.13,.014,.006)*vn(p*vec2(16.,26.));
 float dy=max(0.,rim-p.y),s1=vx+(.34*dy+.10*dy*sin(p.y*12.))*w,s2=vx-(.62*dy+.12*dy*sin(p.y*9.+1.))*w;float riv=max(smoothstep(.008+.020*w*dy,.0,abs(s1)),smoothstep(.007+.026*w*dy,.0,abs(s2)));
 rock+=vec3(1.7,.32,.045)*riv*(.45+.9*vn(vec2(p.x*20.,p.y*9.+t*.5)));c=mix(c,rock,in1);
 // Nearer obsidian peaks with a lava fall on each side
 float side=abs(p.x+.06*w)/asp,pk=-.52+.92*smoothstep(.62,1.10,side)*(.35+.95*ridge(p.x,11.));float in2=smoothstep(.005,-.005,p.y-pk);
 vec3 k2=vec3(.008,.005,.008)+vec3(.10,.012,.006)*exp(-(p.y+.45)*3.)+vec3(.035,.010,.050)*smoothstep(.05,.0,pk-p.y);
 float f1=p.x+.79*asp+.012*sin(p.y*13.),f2=p.x-.86*asp+.010*sin(p.y*11.+2.);float fall=smoothstep(.030,.006,abs(f1))+smoothstep(.022,.004,abs(f2));
 k2+=vec3(1.9,.40,.06)*fall*(.45+1.*vn(vec2(p.x*60.,p.y*5.+t*1.5)))*smoothstep(.02,.10,pk-p.y);k2+=vec3(.55,.06,.01)*(exp(-abs(f1)*13.)+exp(-abs(f2)*15.))*.35;c=mix(c,k2,in2);
 // Lava sea up to the horizon
 float hz=-.40;if(p.y<hz){float d=.16/(hz-p.y+.045);vec2 u=vec2(p.x*d*2.6,d*3.4+t*.05);vec3 l=molten(u);c=mix(l*.80,c*.85,smoothstep(1.0,3.0,d));}
 if(p.y>hz)c*=mix(.42,1.,smoothstep(.0,.55,p.y-hz));c+=vec3(.60,.075,.012)*exp(-abs(p.y-hz)*22.)*.16;
 float srf=.965-vn(vec2(p.x*3.,t*.5))*.04;c+=vec3(.30,.10,.22)*smoothstep(.020,.0,abs(p.y-srf))*.5;c=mix(c,deep*.4,smoothstep(srf,srf+.02,p.y)*.8);
 o=vec4(c,1.);}
#else
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);vec3 c=water(p);vec2 m=vec2(.38*asp,.80);
 float wob=vn(vec2(p.x*3.,t*.5))*.07+vn(vec2(p.x*9.+4.,t*.9))*.03;float srf=.965-wob*.6;
 vec2 d=(p-m)*vec2(1.,1.35)+vec2(.05*sin(p.y*26.+t*1.6),0.)*(.3+vn(vec2(p.y*7.,t*.6)));float r=length(d);
 c+=moonC*(smoothstep(.150,.125,r)*1.35+exp(-r*r*16.)*.42+exp(-r*2.1)*.17);
 float a=atan(p.x-m.x,1.75-p.y);float sh=vn(vec2(a*9.+t*.06,t*.09))*vn(vec2(a*21.-t*.05,3.));c+=moonC*top*smoothstep(.16,.62,sh)*smoothstep(-1.1,.9,p.y)*3.2;
 c+=moonC*smoothstep(.030,.0,abs(p.y-srf))*(.35+.8*vn(vec2(p.x*6.,t*.8)))*.75;c=mix(c,deep*.6,smoothstep(srf,srf+.02,p.y)*.75);
 c=mix(c,mix(deep,top,.30)*.62,ribbon(p,5.5,3.)*.55);c=mix(c,mix(deep,top,.18)*.48,ribbon(p*1.02+.3,3.4,11.)*.62);
#ifdef ZEN
 {vec3 g=vec3(.34,.78,.30);c=mix(c,mix(water(p),g,.42)*.95,ribbon(p+vec2(1.7,.05),4.4,5.)*.60);c=mix(c,mix(water(p),g,.55)*.80,ribbon(p*1.03+vec2(.6,-.06),2.9,21.)*.62);
 float a2=atan(p.x+.25*asp,2.3-p.y),s2=vn(vec2(a2*7.+t*.05,2.))*vn(vec2(a2*17.-t*.06,9.));c+=vec3(1.,1.,.82)*smoothstep(.16,.60,s2)*smoothstep(-1.,1.,p.y)*.44;c+=vec3(.7,.85,.75)*exp(-pow((p.y-1.)*3.2,2.))*(.35+.65*vn(vec2(p.x*5.+t*.2,p.y*16.+t*.6)));}
#endif
 o=vec4(c,1.);}
#endif`;
// Wood, stones and sand
const V_SOLID=H+`layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in vec3 m;uniform float asp,sx,mx;out vec3 X,N,M;`+SPACE+`void main(){vec3 p=a;if(m.x<1.5)p.x=p.x*sx+mx;X=p;N=n;M=m;gl_Position=proj(p,asp);}`;
const F_SOLID=H+D+LIB+LIB3+WATER+`in vec3 X,N,M;out vec4 o;uniform vec3 fishP,fishC,sandC,leafB;
#ifdef LAVA
void main(){vec3 n=normalize(cross(dFdx(X),dFdy(X)));if(n.z<0.)n=-n;vec3 c;float hot=exp(-(X.y+.80)*1.5);
 if(M.x>2.5){vec3 L=normalize(vec3(-.60,.42,.68));float d=max(0.,dot(n,L)),row=M.z*15.,u=M.y*8.5+.5*mod(floor(row),2.),br=h1(vec2(floor(u),floor(row)));vec2 f=abs(vec2(fract(u),fract(row))-.5);
  float mortar=smoothstep(.50,.36,f.x)*smoothstep(.50,.30,f.y),lum=(.030+.62*pow(d,2.1))*(.66+.42*br);
  if(M.x<3.5){lum*=mix(.30,1.,mortar);vec2 w=vec2(fract(M.y*5.2+.5)-.5,fract(M.z*3.6+.35)-.5);float win=step(abs(w.x),.085)*step(abs(w.y+.05),.20-w.x*w.x*9.),fr=step(abs(w.x),.17)*step(abs(w.y+.05),.29-w.x*w.x*5.);
   c=vec3(lum);c=mix(c,vec3(1.1)*(.25+.75*d),fr*.85);c=mix(c,vec3(1.35,.10,.03)*(.75+.25*sin(t*1.7+floor(M.y*5.2+.5)*3.+floor(M.z*3.6)*5.)),win);
   if(n.z>.8&&X.z>.20&&abs(X.x)<.155&&X.y<-.27){float ar=length(vec2(X.x,max(0.,X.y+.40)));if(ar<.150){c=vec3(1.05);if(ar<.115){vec2 b=abs(fract(vec2(X.x,X.y)*18.)-.5);c=vec3(1.25,.13,.03)*(.35+.65*smoothstep(-.35,-.75,X.y));if(min(b.x,b.y)<.12)c=vec3(.02);}}}}
  else{float tl=fract(M.z*13.);c=vec3(1.,.13,.10)*(.10+.95*d)*(.45+.75*smoothstep(.0,.6,tl))+vec3(.55)*pow(d,3.)*smoothstep(.6,.95,tl);}
  c+=vec3(.75,.055,.012)*hot*(.25+.75*max(0.,dot(n,normalize(vec3(.5,-.4,.5)))));vec2 sh=(X.xy-fishP.xy+vec2(0.,.12))*vec2(1.,1.15);c*=1.-.80*exp(-dot(sh,sh)*3.6)*smoothstep(-.02,.22,fishP.z-X.z);}
 else if(M.x<1.5){float g=n3(X*vec3(9.,5.,9.)),v=pow(1.-abs(n3(X*vec3(5.5,2.6,5.5))*2.-1.),9.);c=vec3(.010,.009,.013)*(1.+g);
  c+=vec3(.85,.105,.016)*pow(max(0.,dot(n,normalize(vec3(.25,-.55,.60)))),2.)*(.10+.55*hot)*(.5+g);
  c+=vec3(.95,.16,.03)*pow(max(0.,dot(n,normalize(vec3(.95,.05,.25)))),5.)*.55;c+=vec3(.42)*pow(max(0.,dot(n,normalize(vec3(-.65,.60,.45)))),3.)*(.4+g);
  c+=vec3(1.6,.24,.03)*smoothstep(.45,.95,v)*(.10+.90*hot)*(.7+.3*sin(t*.8+X.y*5.));}
 else{float path=X.x-.16-.24*sin(X.z*2.1),wd=.25+.07*sin(X.z*5.+1.),bank=smoothstep(wd+.05,wd-.05,abs(path)+.09*(n3(vec3(X.xz*6.,2.))-.5));float g=n3(vec3(X.xz*13.,1.)),v=crack(X.xz*vec2(2.4,3.)+3.);
  c=vec3(.016,.010,.011)*(.5+1.4*g)+vec3(.50,.055,.010)*exp(-max(0.,abs(path)-wd)*5.)*(.25+.9*g)+vec3(1.1,.13,.015)*smoothstep(.55,1.,v)*.55;c=mix(c,molten(X.xz*vec2(3.,2.2)+vec2(0.,-t*.10))*1.05,bank);o=vec4(c,1.);return;}
 vec3 fd=fishP-X;c+=vec3(1.,.08,.03)*exp(-dot(fd,fd)*8.)*.06;float f=clamp((.42-X.z)*.34,0.,.6);o=vec4(mix(c,water(X.xy)*.55,f*f),1.);}
#else
void main(){vec3 n=normalize(N),L=normalize(vec3(.38*asp-X.x,1.5-X.y,.55));float d=max(0.,dot(n,L)),ca=caustic(X.xz*vec2(1.,1.5)+X.y*.3);vec3 c;
 if(M.x<.5){float g=n3(vec3(M.y*16.,M.z*2.4,3.))*.6+n3(vec3(M.y*34.,M.z*5.,7.))*.4;c=mix(vec3(.030,.017,.014),vec3(.30,.185,.130),g*g);c*=.16+1.9*d*(.65+.8*ca);
  float moss=smoothstep(.52,.72,n3(X*7.))*smoothstep(-.1,.7,n.y);c=mix(c,leafB*.20*(.2+d*1.3),moss*.7);c+=moonC*pow(1.-abs(n.z),3.)*top*1.1;}
 else if(M.x<1.5){float g=n3(X*9.)*.6+n3(X*23.)*.4;c=mix(vec3(.050,.052,.060),vec3(.24,.23,.23),g)*moonC*(.22+2.5*d*(.50+1.1*ca));c+=moonC*top*pow(1.-abs(n.z),3.)*1.3;}
 else if(M.x>2.5){c=vec3(.75,1.,.90)*(.65+.35*sin(t*1.1));}
 else{float g=n3(vec3(X.xz*42.,1.))*.5+n3(vec3(X.xz*7.,4.))*.5;c=sandC*moonC*(.42+.8*g)*(.34+1.75*ca+.25*vn(X.xz*2.));c*=smoothstep(1.45,.2,abs(X.x-.12*asp)/asp+.12);}
 vec3 fd=fishP-X;c+=fishC*exp(-dot(fd,fd)*7.)*.10;o=vec4(haze(c,X),1.);}
#endif`;
// Leaves and grass: one small card each
const V_LEAF=H+D+LIB+`layout(location=0)in vec2 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;uniform float asp,t,sx,mx,kind;uniform vec3 fishP,fishV;out vec2 u;out vec3 X;out vec4 S;out float K;`+SPACE+`
void main(){vec3 p=b.xyz;float r=fract(b.w);K=floor(b.w);u=a;
 if(kind<.5){p.x=p.x*sx+mx;float w=.6+.4*sin(t*.31+p.x*1.3);vec3 sway=vec3(sin(t*.75+p.x*2.1+r*2.+p.y*1.5),.45*sin(t*.93+p.x*3.+r*5.),.6*cos(t*.67+p.y*2.7+r*4.))*.020*w;vec3 d=p-fishP;float k=exp(-dot(d,d)*9.);sway+=(normalize(d+.001)*.050+fishV*.06)*k;p+=sway;
  float an=r*6.2832+.5*sin(t*.8+r*20.);vec2 e=mat2(cos(an),-sin(an),sin(an),cos(an))*(a*vec2(1.,.62));p.xy+=e*(.0135+.0115*c.w);X=p;S=vec4(c.xyz,r);}
 else if(kind>3.5){p.x=p.x*sx+mx;float an=c.y+.05*sin(t*.7+r*20.+p.x*2.)*(1.+abs(c.y));vec3 d=p-fishP;an-=sign(d.x)*exp(-dot(d,d)*6.)*.12;float h=c.x,y=a.y*.5+.5;vec2 e=vec2(a.x*h*c.z,h*y);e.y-=h*.30*y*y*abs(sin(an));p.xy+=mat2(cos(an),-sin(an),sin(an),cos(an))*e;p.z+=.10*h*y*sin(r*40.);X=p;S=vec4(an,y,0.,r);}
 else if(kind>2.5){float an=t*.16+c.x+.05*sin(t*.7+r*30.);vec3 k=vec3(-sin(an),0.,cos(an));p=vec3(.18+1.30*cos(an)*mix(.55,1.,min(1.,asp*.6)),.30+b.y+.05*sin(t*.5+r*9.),-.62+.30*sin(an)+b.z);p.x+=b.x;float w=sin(t*9.+r*40.);p.xy+=vec2(a.x*sign(k.x)*.030*(.35+.65*abs(k.x)),a.y*.0085*(1.+.0*w)+a.x*sign(k.x)*.004*sin(an*2.));X=p;S=vec4(0.,1.,0.,r);}
 else if(kind>1.5){float s=.018+.016*r,f=fract(t*s+c.w*7.);p.x=p.x*sx+mx+.16*sin(t*.42+r*30.)+.10*sin(t*.9+r*11.);
#ifdef LAVA
 f=fract(t*(.05+.07*r)+c.w*7.);p.x+=.35*(r-.5)+.10*sin(f*9.+r*20.);p.y=mix(-.86,1.05,f*f*.4+f*.6);
#else
 p.y=mix(b.y,-.84,f);
#endif
 p.z+=.10*sin(t*.5+r*17.);vec3 d=p-fishP;p+=(normalize(d+.001)*.07+fishV*.08)*exp(-dot(d,d)*10.);float an=t*(.5+r)+r*40.;vec2 e=mat2(cos(an),-sin(an),sin(an),cos(an))*(a*vec2(1.,.25+.55*abs(sin(t*.8+r*25.))));
#ifdef LAVA
 p.xy+=e*(.004+.007*c.w)*smoothstep(0.,.04,f)*smoothstep(1.,.55,f);
#else
 p.xy+=e*.017*smoothstep(0.,.04,f)*smoothstep(1.,.93,f);
#endif
 X=p;S=vec4(c.xyz,r);}
 else{float h=c.x;float y=a.y*.5+.5;float bend=(sin(t*.62+p.x*2.4+p.z*2.+r*3.)*.45+.35*sin(t*1.1+r*9.)+(r-.5)*.9)*h*.55;vec3 d=p-fishP;bend+=sign(d.x)*exp(-dot(d,d)*5.)*.05;p.x+=bend*y*y+a.x*(.0065+.004*r)*(1.-.75*y);p.y+=h*y;X=p;S=vec4(0.,y,0.,r);}
 gl_Position=proj(p,asp);}`;
const F_LEAF=H+D+LIB+LIB3+WATER+`in vec2 u;in vec3 X;in vec4 S;in float K;out vec4 o;uniform vec3 colA,colB,fishP,fishC;uniform float kind;
void main(){if((kind<.5||(kind>1.5&&kind<3.5))&&dot(u,u)>1.)discard;if(kind>3.5&&abs(u.x)>1.-u.y*u.y*(u.y>0.?1.:.55))discard;
#ifdef LAVA
 o=vec4(vec3(2.3,.50,.07)*(.45+.75*sin(X.y*9.+S.w*40.)*sin(X.y*9.+S.w*40.)),1.);return;
#endif
 vec3 c;float ca=caustic(X.xz*vec2(1.,1.4)+X.y*.5);
 if(kind<.5||(kind>1.5&&kind<2.5)){vec3 cA=colA,cB=colB;if(K>.5&&K<1.5){cA=vec3(.34,.17,.13);cB=vec3(1.,.84,.66);}else if(K>1.5&&K<2.5){cA=vec3(.12,.17,.02);cB=vec3(.88,.92,.22);}else if(K>2.5){cA=vec3(.03,.20,.13);cB=vec3(.48,.94,.62);}
  vec3 n=normalize(S.xyz);float up=.5+.5*dot(n,normalize(vec3(.35,.85,.40)));float lit=up*up*(.42+.85*ca);c=mix(cA,cB,clamp(.10+.95*lit+.22*(S.w-.5),0.,1.))*(.20+1.15*lit);c+=moonC*colB*pow(max(0.,up-.55)*2.2,3.)*.28;c*=.80+.35*u.y;}
 else if(kind>3.5){float rib=smoothstep(.10,.02,abs(u.x)),side=u.x>0.?1.:.80;c=mix(colA*1.4,mix(colB,vec3(.86,1.,.55),K*.35),.30+.60*S.y)*side*(.50+.55*S.y+.55*ca)*(.90+.2*S.w)+vec3(.55,.75,.35)*rib*.25;}
 else if(kind>2.5){c=(S.w>.42?vec3(1.35,.34,.12):mix(vec3(.7,.9,.85),vec3(.10,1.2,1.2),smoothstep(.45,.0,abs(u.y-.15))))*(.65+.5*ca);}
 else{c=mix(colA,colB,S.y*(.45+.7*S.w))*(.45+2.1*S.y*(.45+1.0*ca));c+=moonC*colB*smoothstep(.75,1.,S.y)*.35;}
 vec3 d=fishP-X;c+=(fishC*.5+colB*.5)*exp(-dot(d,d)*8.)*.20;o=vec4(haze(c,X),1.);}`;
// The betta
const V_FISH=H+D+`layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec3 c;uniform float asp;out vec3 X,N;out vec3 U;`+SPACE+`void main(){vec3 p=a;
#ifdef LAVA
 p.x-=.12;p.y+=.02;
#elif defined(ZEN)
 p.y+=.16;
#endif
 X=p;N=b;U=c;gl_Position=proj(p,asp);}`;
const F_FISH=H+D+LIB+WATER+`in vec3 X,N,U;out vec4 o;uniform vec3 cBody,cBelly,cRoot,cMid,cEdge,cSheen;uniform float seed,gloss;
void main(){vec3 n=normalize(N),L=normalize(vec3(.38*asp-X.x,1.5-X.y,.75)),hv=normalize(L+vec3(0.,0.,1.));float P=floor(U.z+.5),ca=caustic(X.xy*1.3);vec3 c;float A=1.;
 if(P<.5){if(n.z<-.02)discard;float s=U.x,d=.5+.5*dot(n,L);c=mix(cBelly,cBody,smoothstep(-.75,.35,U.y));vec2 g=vec2(s*30.,U.y*6.);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;
  float sc=smoothstep(.62,.12,length(f*vec2(1.,.9)+vec2(.18,0.))),hd=smoothstep(.27,.2,s);c*=mix(top*1.4+.42,moonC*1.12,d)*(.20+1.30*d*d)*mix(.62+.50*sc,1.,hd)*(.78+.62*ca);
  c+=cSheen*(pow(max(0.,1.-n.z),2.4)*.40+gloss*pow(max(0.,dot(n,hv)),24.)*.85)+cSheen*sc*(1.-hd)*.22*pow(.5+.5*sin(s*21.+U.y*5.+t*.6),3.);
  c*=1.-.55*smoothstep(.016,.0,abs(s+.05*U.y*U.y-.24))*step(abs(U.y),.8);c=mix(c,cRoot*.8,smoothstep(.82,1.,s)*.7);}
 else if(P>8.5){float r=length(U.xy);if(r>1.||n.z<.05)discard;c=mix(cSheen*.9,vec3(.004),smoothstep(.72,.6,r));c=mix(c,vec3(.004),smoothstep(.84,.95,r));c+=1.4*smoothstep(.3,.12,length(U.xy-vec2(.25,.35)));}
 else{float u=U.x,r=abs(fract(U.y+.5)-.5),r2=abs(fract(U.y*2.+.5)-.5),ray=max(smoothstep(.3,.05,r),smoothstep(.42,.7,u)*.75*smoothstep(.32,.06,r2)),g=vn(vec2(U.y*.7,u*4.)+seed);
  c=mix(cRoot,cMid,smoothstep(.04,.5,u+.12*(g-.5)));c=mix(c,cEdge,smoothstep(.55,.98,u+.22*(g-.5)));float fc=abs(n.z);vec3 m=n*sign(n.z+1e-4);float lit=.5+.5*dot(m,L);
  // Moonlight comes through the cloth as well as off it
  c*=(.26+.95*lit*lit+.42*ca*(1.-u*.4))*(.55+.75*ray);c+=cSheen*(pow(max(0.,1.-fc),2.2)*.26+pow(max(0.,dot(m,hv)),16.)*.42*gloss);
  A=mix(.92,.34,smoothstep(.1,1.,u))*(.42+.58*ray)*mix(1.5,.92,fc);if(P>1.5&&P<2.5)A*=.55;if(P>5.5)A*=.45;A*=smoothstep(1.,.88,u);}
#ifdef LAVA
 {vec3 K=normalize(vec3(-.45,.62,.64));float key=max(0.,dot(n,K));
 if(P<.5){float x=U.x,v=U.y,hd=smoothstep(.275,.245,x);vec2 g=vec2(x*13.,v*2.9);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;float e=length(f*vec2(1.05,.95)+vec2(.20,0.)),rimS=smoothstep(.34,.47,e)*smoothstep(.66,.52,e),in_=smoothstep(.46,.10,e);
  float lit=.20+.95*pow(.5+.5*dot(n,K),1.7);vec3 sc=vec3(.30,.020,.012)*in_*lit*1.6+vec3(1.02)*rimS*lit*lit*1.25;
  vec3 face=vec3(.70,.055,.035)*(.30+lit)+vec3(1.)*pow(key,2.6)*.85;float mo=smoothstep(.012,.003,abs(v+.16-.6*x))*step(x,.060);face=mix(face,vec3(.02),mo);face*=1.-.96*smoothstep(.62,.50,length(vec2((x-.125)*7.6,v-.24)));
  float gd=abs(x+.05*v*v-.245),gill=smoothstep(.013,.004,gd)*step(abs(v),.82);c=mix(sc,face,hd);c=mix(c,vec3(1.15),gill*lit);c*=1.-.85*smoothstep(.012,.004,abs(x+.05*v*v-.268))*step(abs(v),.8);
  c+=vec3(1.)*pow(max(0.,1.-n.z),2.4)*.55+vec3(1.)*pow(key,40.)*.9;}
 else if(P>8.5){float r=length(U.xy);c=mix(vec3(1.25),vec3(1.3,.10,.03),smoothstep(.86,.78,r));c=mix(c,vec3(.0),smoothstep(.56,.48,r));c+=1.4*smoothstep(.24,.14,length(U.xy-vec2(.22,.26)));}
 else{float u=U.x,rr=abs(fract(U.y+.5)-.5),r2=abs(fract(U.y*2.+.5)-.5),ry=smoothstep(.17,.05,rr),fine=smoothstep(.45,.70,u)*smoothstep(.20,.06,r2);float fc=abs(n.z),lit=.45+.75*pow(.5+.5*dot(n*sign(n.z+1e-4),K),1.5);
  vec3 cloth=mix(vec3(.10,.006,.005),vec3(.50,.036,.020),smoothstep(.0,.8,u));c=cloth*lit;c+=vec3(1.)*max(ry,fine*.45)*mix(.22,.80,smoothstep(.10,.95,u))*lit;c+=vec3(1.)*smoothstep(.945,.985,u)*.40+vec3(.8,.10,.06)*pow(max(0.,1.-fc),2.)*.5;
  A=mix(1.,.93,u)*smoothstep(1.,.965,u);if(P>5.5)A*=.9;}}
#elif defined(ZEN)
 {vec3 K=normalize(vec3(-.15,.85,.50));float key=max(0.,dot(n,K)),wrap=.5+.5*dot(n,K);
 if(P<.5){float x=U.x,v=U.y;vec3 sk=mix(vec3(1.,.93,.86),vec3(.52,.93,.95),smoothstep(.12,.50,x+.10*v));sk=mix(sk,vec3(.44,.34,1.),smoothstep(.42,1.,x+.08*sin(v*3.)));sk=mix(sk,vec3(1.,.80,.84),smoothstep(.05,-.85,v)*.75);sk=mix(sk,sk*vec3(.55,.72,.95),smoothstep(.45,1.,v)*.55);
  float hd=smoothstep(.30,.22,x);vec2 g=vec2(x*22.,v*4.4);g.x+=.5*mod(floor(g.y),2.);float e=length(fract(g)-.5+vec2(.20,0.)),sc=smoothstep(.62,.30,e);vec3 ir=.5+.5*cos(6.2832*(vec3(.0,.33,.62)+x*1.1+v*.35+wrap*.7+t*.03));
  c=sk*sk*(.46+.92*pow(wrap,1.3));c*=mix(.84+.24*sc,1.,hd);c+=ir*vec3(.55,.75,.9)*(1.-hd)*sc*.20*wrap;
  float gd=abs(x+.05*v*v-.245);c*=1.-.35*smoothstep(.016,.003,gd)*step(abs(v),.75);float mo=smoothstep(.010,.003,abs(v+.16-.6*x))*step(x,.055);c*=1.-.65*mo;c*=1.-.55*smoothstep(.60,.42,length(vec2((x-.125)*7.6,v-.24)));
  c+=vec3(1.)*(pow(max(0.,1.-n.z),2.8)*.35+pow(key,34.)*.55);}
 else if(P>8.5){float r=length(U.xy);c=mix(vec3(.95,.90,.72),vec3(.16,.40,.52),smoothstep(.95,.70,r));c=mix(c,vec3(.01),smoothstep(.64,.56,r));c+=1.6*smoothstep(.26,.14,length(U.xy-vec2(.22,.28)));}
 else{float u=U.x,w=vn(vec2(U.y*.55,u*2.2+t*.05)),uu=clamp(u+.16*(w-.5),0.,1.),rr=abs(fract(U.y+.5)-.5),ry=smoothstep(.24,.03,rr),fc=abs(n.z),lt=.5+.5*dot(n*sign(n.z+1e-4),K);
  vec3 cl=mix(vec3(.26,.16,.92),vec3(.06,.52,.96),smoothstep(.02,.38,uu));cl=mix(cl,vec3(.56,.62,1.),smoothstep(.36,.62,uu));cl=mix(cl,vec3(1.,.42,.66),smoothstep(.60,.95,uu));
  c=cl*(.46+.80*pow(lt,1.2))*(.90+.20*ry);c+=cl*pow(max(0.,1.-fc),1.6)*.40+vec3(1.,.95,.98)*(ry*.16*smoothstep(.1,.8,u)+smoothstep(.93,.99,u)*.25);
  A=mix(1.,.62,smoothstep(.35,1.,u))*(.84+.16*ry)*mix(1.45,.95,fc)*smoothstep(1.,.86+.10*vn(vec2(U.y*2.3,3.)),u);if(P>1.5&&P<2.5)A*=.80;if(P>5.5)A*=.60;}
 c=mix(c,water(X.xy),clamp((.10-X.z)*.22,0.,.22));}
#else
 c=mix(c,water(X.xy),clamp((.25-X.z)*.34,0.,.34));
#endif
 if(!(dot(c,c)<1e4))c=vec3(0.);o=vec4(c*1.25,clamp(A,0.,1.));}`;
// Suspended specks, bubbles and the veil of light in front of everything
const F_AIR=H+D+LIB+WATER+`in vec2 q;out vec4 o;void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);vec3 c=vec3(0.);vec2 m=vec2(.38*asp,1.75);
#ifdef LAVA
 m=vec2(.30*min(1.,asp),-2.);
#endif
 float a=atan(p.x-m.x,m.y-p.y);
 float sh=vn(vec2(a*7.-t*.05,t*.07+9.))*vn(vec2(a*17.+t*.04,5.));c+=moonC*top*smoothstep(.20,.70,sh)*smoothstep(-1.2,1.,p.y)*.42;
 for(int i=0;i<3;i++){float z=1.+float(i)*.8;vec2 g=p*3.7*z+vec2(sin(t*.12+float(i)*2.)*.6+float(i)*13.,t*(.05-.035*float(i)));vec2 id=floor(g);float r=h1(id);vec2 f=fract(g)-.5-(vec2(h1(id+3.),h1(id+9.))-.5)*.7;c+=moonC*step(.76,r)*smoothstep(.055,.0,length(f))*pow(.5+.5*sin(t*(.4+r)+r*50.),3.)*.55;}
 for(int i=0;i<2;i++){float f=float(i);float x0=(i==0?-.62:.74)*asp;vec2 g=vec2((p.x-x0-.05*sin(p.y*5.+t*1.3+f*3.))*13.,p.y*6.-t*1.5-f*3.);if(abs(g.x)<1.){float id=floor(g.y),r=h1(vec2(id,f*7.+2.));vec2 b=vec2(g.x-(r-.5)*1.1,(fract(g.y)-.5)*2.2);float d=length(b),R=.10+.20*r;c+=moonC*step(.35,r)*(smoothstep(.07,.0,abs(d-R))*.45+smoothstep(.08,.0,length(b-vec2(-.35,.35)*R))*.9)*smoothstep(-1.,-.7,p.y);}}
 o=vec4(c,1.);}`;

/* ---------- Building the garden ---------- */
let sr=Math.round(conf.seed*7919);const R=()=>(sr=(sr*1664525+1013904223)>>>0)/4294967296,RR=(a,b)=>a+(b-a)*R();
const v3=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sandY=(x,z)=>-.80+.050*Math.sin(x*1.9+conf.seed)+.030*Math.sin(x*4.3+z*3.)-.10*z*z*Math.sign(z)+.05*Math.exp(-((x+.35)**2)*3);
const PADS=[[-.98,.30,.05,.40,.17,.34],[-.42,.62,-.12,.52,.21,.40],[.20,.70,.10,.50,.19,.38],[.74,.50,-.10,.40,.16,.32],[-1.36,.02,-.12,.26,.11,.22],[-.06,.36,.30,.26,.11,.22],[1.12,.24,.12,.27,.11,.22]];
const solid=[],solidI=[];
function tube(pts,rad,sides=10){const base=solid.length/9;for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],T=nrm(v3(b,a,-1)),S=nrm(crs(T,[.13,.21,1])),U=crs(S,T);
  for(let j=0;j<=sides;j++){const an=j/sides*TAU,n=[0,1,2].map(c=>S[c]*Math.cos(an)+U[c]*Math.sin(an)),r=rad(i/(pts.length-1))*(1+.20*Math.sin(an*3+i*.6)+.10*Math.sin(an*5-i*.9));solid.push(...v3(pts[i],n,r),...n,0,j/sides,i*.28)}}
  for(let i=0;i<pts.length-1;i++)for(let j=0;j<sides;j++){const a=base+i*(sides+1)+j,b=a+sides+1;solidI.push(a,b,a+1,a+1,b,b+1)}}
function curve(P,n){const o=[];for(let s=0;s<P.length-1;s++){const p0=P[Math.max(0,s-1)],p1=P[s],p2=P[s+1],p3=P[Math.min(P.length-1,s+2)];for(let i=0;i<n;i++){const t=i/n;o.push([0,1,2].map(c=>.5*((2*p1[c])+(-p0[c]+p2[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t*t+(-p0[c]+3*p1[c]-3*p2[c]+p3[c])*t*t*t)))}}o.push(P[P.length-1]);return o}
const leaf=[];
function shard(x,z,h,r,lx,lz){const y=sandY(x,z)-.08,b=solid.length/9,N=5+Math.floor(R()*3),a0=RR(0,TAU),ks=Array.from({length:N},()=>RR(.7,1.2)),cut=RR(.62,.84);
  const ring=(f,k)=>{for(let j=0;j<=N;j++){const a=a0+j/N*TAU,q=r*k*ks[j%N];solid.push(x+lx*f+Math.cos(a)*q,y+h*f+(f>.5?RR(-.02,.02)*(j%N?1:0):0),z+lz*f+Math.sin(a)*q,Math.cos(a),0,Math.sin(a),0,j/N,f)}};
  ring(0,1.15);ring(.34,1);ring(cut,.62);ring(1,.02);for(let i=0;i<3;i++)for(let j=0;j<N;j++){const a=b+i*(N+1)+j,c=a+N+1;solidI.push(a,c,a+1,a+1,c,c+1)}}
const prism=(m,cx,cz,y0,y1,r0,r1,N,a0,sz=1)=>{const w=2*Math.sin(Math.PI/N);for(let j=0;j<N;j++){const b=solid.length/9,P=(k,r,y)=>{const a=a0+k/N*TAU;return[cx+Math.cos(a)*r,y,cz+Math.sin(a)*r*sz]};
    const q=[P(j,r0,y0),P(j+1,r0,y0),P(j,r1,y1),P(j+1,r1,y1)],mid=a0+(j+.5)/N*TAU;q.forEach((v,i)=>solid.push(...v,Math.cos(mid),0,Math.sin(mid),m,(i%2-.5)*w*(i<2?r0:r1),v[1]));solidI.push(b,b+2,b+1,b+1,b+2,b+3)}
    if(r1>.004){const b=solid.length/9;for(let j=0;j<=N;j++){const a=a0+j/N*TAU;solid.push(cx+Math.cos(a)*r1,y1,cz+Math.sin(a)*r1*sz,0,1,0,m,0,y1)}for(let j=1;j<N;j++)solidI.push(b,b+j,b+j+1)}};
if(conf.lava){
  // The castle: keep, gatehouse and six towers on a rock, small enough for the fish to swim around
  const Q4=Math.PI/4,crown=(cx,cz,y,r,n,sz=1)=>{for(let j=0;j<n;j++){const a=j/n*TAU+.2;prism(3,cx+Math.cos(a)*r,cz+Math.sin(a)*r*sz,y,y+.050,.026,.026,4,a+Q4)}};
  const tower=(x,z,r,y0,y1,roof,N=8)=>{prism(3,x,z,y0,y1,r*1.06,r*.94,N,.39);prism(3,x,z,y1,y1+.055,r*.96,r*1.30,N,.39);prism(3,x,z,y1+.055,y1+.085,r*1.30,r*1.30,N,.39);crown(x,z,y1+.08,r*1.16,N);if(roof)prism(4,x,z,y1+.085,y1+.085+roof,r*1.02,.003,N,.39)};
  prism(1,0,0,-1.0,-.66,.86,.66,11,.2,.62);prism(1,0,0,-.66,-.585,.62,.56,9,.7,.62);
  prism(3,0,0,-.60,-.20,.56,.55,4,Q4,.62);for(let i=0;i<9;i++)for(const z of [-.24,.24])prism(3,-.36+i*.09,z,-.20,-.145,.030,.030,4,Q4);
  tower(-.41,.23,.092,-.62,.00,.27);tower(.41,.23,.092,-.62,.00,.27);tower(-.41,-.23,.080,-.62,.12,.27);tower(.41,-.23,.080,-.62,.12,.27);
  tower(-.17,.25,.070,-.62,-.12,.20);tower(.17,.25,.070,-.62,-.12,.20);
  prism(3,0,-.03,-.22,.30,.235,.205,4,Q4);prism(3,0,-.03,.30,.35,.21,.255,4,Q4);for(let i=0;i<4;i++)for(const [a,b] of [[1,0],[0,1]])for(const k of [-1,1]){const e=-.15+i*.10;prism(3,a?e:k*.165,-.03+(a?k*.165:e),.35,.405,.028,.028,4,Q4)}
  tower(0,-.03,.105,.35,.50,.28);
  for(const [x,z,h,r,l] of [[-1.38,-.30,1.02,.15,-.16],[-1.20,.10,.56,.11,-.10],[-1.60,.0,.74,.14,-.2],[1.22,-.45,.70,.13,.14],[1.40,-.05,.92,.15,.20],[1.12,.12,.40,.09,.10],[1.62,.10,.75,.13,.2],[-.98,.45,.30,.08,-.05],[.86,.40,.26,.07,.06]])shard(x,z,h,r,l,RR(-.06,.06));
  for(let i=0;i<34;i++){const x=RR(-2.4,2.4);if(Math.abs(x)<.85)continue;shard(x,RR(-1.1,.6),RR(.06,.30),RR(.025,.07),RR(-.08,.08),RR(-.04,.04))}
}else if(conf.zen){
  const ball=(x,y,z,rx,ry,rz,tint,n)=>{for(let i=0;i<n;i++){let d=nrm([RR(-1,1),RR(-1,1),RR(-1,1)]);const lump=1+.16*Math.sin(d[0]*8+x*9)*Math.sin(d[2]*7+z*5)+.09*Math.sin(d[0]*17+d[1]*13),r=Math.pow(R(),.28)*lump;leaf.push(x+d[0]*rx*r,y+d[1]*ry*r,z+d[2]*rz*r,tint+R()*.999,d[0],d[1]*1.2+(r-.6)*.9,d[2],R())}};
  const tree=(x,z,g,h,r,cone,tint)=>{const lean=RR(-.05,.05),top=[x+lean,g+h,z];tube(curve([[x,g-.10,z],[x+lean*.3+RR(-.015,.015),g+h*.5,z],top],7),u=>mix(.024,.012,u)*(r/.15),7);
    if(cone)for(let i=0;i<6;i++){const k=i/5,w=r*(1.05-.92*k);ball(x+lean*(.6+k*.6),g+h*.55+k*r*2.5,z,w,r*.30,w,tint,Math.round(520*(1.1-k)*(r/.13)**2))}
    else{ball(top[0],top[1]+r*.35,z,r,r*.86,r,tint,Math.round(2100*(r/.17)**2));ball(top[0]-r*.62,top[1]+r*.05,z+.03,r*.58,r*.46,r*.55,tint,Math.round(720*(r/.17)**2));ball(top[0]+r*.66,top[1]+r*.02,z+.02,r*.54,r*.44,r*.5,tint,Math.round(660*(r/.17)**2))}};
  tree(-.66,-.38,-.42,.40,.185,0,0);tree(-.28,-.42,-.55,.42,.125,1,3);tree(-1.02,-.30,-.52,.34,.150,0,3);tree(-1.46,-.40,-.56,.52,.150,1,0);tree(.70,-.44,-.45,.46,.215,0,0);tree(1.08,-.32,-.55,.34,.130,1,3);tree(1.52,-.42,-.55,.60,.190,0,0);tree(.30,-.52,-.66,.44,.110,0,3);tree(-1.85,-.3,-.6,.5,.17,0,0);tree(1.95,-.3,-.6,.42,.16,1,0);
  // driftwood leaning on the rocks
  tube(curve([[-1.10,-.74,.10],[-.80,-.52,.02],[-.45,-.40,-.12],[-.16,-.16,-.20]],8),u=>mix(.060,.018,u),8);tube(curve([[1.02,-.76,.10],[.72,-.56,.0],[.40,-.44,-.10],[.20,-.22,-.24]],8),u=>mix(.055,.016,u),8);tube(curve([[-.45,-.40,-.12],[-.40,-.22,-.05],[-.52,-.02,-.02]],7),u=>mix(.022,.007,u),6);
  // moss and soft bushes
  for(const [x,y,z,rx,ry,rz,tint,n] of [[-.86,-.44,.02,.17,.10,.14,0,900],[-.50,-.46,.05,.14,.08,.12,2,700],[.66,-.45,.0,.18,.10,.14,0,900],[.98,-.50,.06,.14,.09,.12,2,650],[-1.30,-.58,.10,.20,.19,.16,1,1500],[-.98,-.16,-.30,.13,.12,.12,1,700],[1.30,-.60,.12,.15,.13,.13,1,900],[-.46,-.75,.46,.105,.065,.09,0,620],[-.98,-.76,.50,.135,.080,.11,0,800],[.52,-.74,.40,.145,.090,.12,2,900],[.98,-.76,.52,.125,.070,.11,0,720],[1.42,-.72,.40,.18,.12,.14,0,900],[-1.52,-.72,.42,.18,.13,.14,0,900],[-.22,-.77,.34,.07,.04,.06,3,300],[.24,-.60,-.30,.12,.08,.10,3,500]])ball(x,y,z,rx,ry,rz,tint,n);
}else{
const trunk=curve([[-.52,-.98,.02],[-.44,-.62,.10],[-.66,-.30,.04],[-.46,.02,-.06],[-.20,.30,.02],[-.02,.50,.0]],12);
tube(trunk,u=>mix(.105,.028,Math.pow(u,.75))*(1+1.1*Math.exp(-u*16)));
for(let i=0;i<6;i++){const a=i/6*TAU+.3,l=RR(.18,.34);tube(curve([[-.52,-.86,.02],[-.52+Math.cos(a)*l*.5,-.83,.02+Math.sin(a)*l*.4],[-.52+Math.cos(a)*l,-.93,.02+Math.sin(a)*l*.8]],6),u=>mix(.045,.012,u),7)}
for(const [x,y,z,rx,ry,rz] of PADS){const from=trunk[Math.min(trunk.length-1,Math.round(mix(26,trunk.length-3,clamp((y+.1)/.8,0,1))))];const c=[x,y-ry*.45,z],mid=[mix(from[0],x,.5)+RR(-.06,.06),mix(from[1],y,.35)-.02,mix(from[2],z,.5)+RR(-.06,.06)];const br=curve([from,mid,c],10);tube(br,u=>mix(.026,.009,u),7);
  for(let i=0;i<9;i++){const a=RR(0,TAU),k=RR(.45,.95),s=br[Math.round(RR(11,19))];tube(curve([s,[mix(s[0],x+Math.cos(a)*rx*k,.5),mix(s[1],y,.4),mix(s[2],z+Math.sin(a)*rz*k,.5)],[x+Math.cos(a)*rx*k,y+RR(-.3,.35)*ry,z+Math.sin(a)*rz*k]],5),u=>mix(.0085,.003,u),5)}
  const n=Math.round(19000*rx*rz);for(let i=0;i<n;i++){let d=nrm([RR(-1,1),RR(-1,1),RR(-1,1)]);const lump=1+.20*Math.sin(d[0]*7+x*9)*Math.sin(d[2]*6+z*5)+.10*Math.sin(d[0]*15+d[1]*11),r=Math.pow(R(),.30)*lump;if(d[1]<-.2)d[1]*=.45;leaf.push(x+d[0]*rx*r,y+d[1]*ry*r,z+d[2]*rz*r,R(),d[0],d[1]*1.3+(r-.6)*.9,d[2],R())}}
}
if(conf.zen){ // a stone lantern
  const x=-.02,z=-.34,g=sandY(x,z),q=Math.PI/4;prism(1,x,z,g-.05,g+.045,.135,.120,6,0);prism(1,x,z,g+.045,g+.30,.046,.040,8,0);prism(1,x,z,g+.30,g+.345,.075,.118,6,0);prism(1,x,z,g+.345,g+.365,.118,.118,6,0);
  for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]])prism(1,x+a*.052,z+b*.052,g+.365,g+.475,.018,.018,4,q);prism(3,x,z,g+.367,g+.473,.052,.052,4,q);prism(1,x,z,g+.475,g+.495,.175,.180,6,0);prism(1,x,z,g+.495,g+.575,.180,.040,6,0);prism(1,x,z,g+.575,g+.625,.030,.012,6,0)}
// loose leaves on the way down
const petal=[];for(let i=0;i<(conf.lava?260:110);i++){const P=PADS[i%PADS.length];conf.zen&&i>26||petal.push(P[0]+RR(-1,1)*P[3],P[1]-P[4]*.6,P[2]+RR(-1,1)*P[5],R(),RR(-.4,.4),1,.4,R())}
for(const [x,z,r,dy=0] of conf.zen?[[-.62,-.35,.34],[-.95,-.15,.26],[-.38,-.10,.20],[-.78,.12,.15],[.62,-.40,.32],[.92,-.18,.24],[.42,-.16,.15],[1.42,-.35,.30],[-1.55,-.30,.28],[.70,.10,.12],[-1.28,.30,.12],
  ...Array.from({length:64},(_,i)=>{const x=-1.75+3.5*((i*.6180339)%1),q=(i*.7548776)%1;return[x,.62+.30*q,.022+.034*((i*.3819)%1)]})]:conf.lava?[[-.95,.40,.13],[.92,.45,.12],[-1.3,.3,.17],[1.32,.35,.15],[-.62,.62,.08],[.60,.66,.07]]:[[-.95,.18,.15],[-.10,.34,.11],[.10,.10,.17],[.42,.30,.10],[.95,-.05,.20],[-1.25,-.2,.17],[1.32,.25,.13]]){const base=solid.length/9,y=sandY(x,z)+r*.32+dy,sx1=RR(.9,1.35),s0=RR(0,9);const A=r<.06?8:18,B=r<.06?5:12;
  const at=(i,j)=>{const a=i/A*TAU,b=j/B*Math.PI,d=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)],k=r*(1+.16*Math.sin(d[0]*4+s0)*Math.cos(d[2]*5+s0)+.09*Math.sin(d[1]*9+d[0]*7+s0));return[x+d[0]*k*sx1,y+d[1]*k*.72,z+d[2]*k*.8]};
  for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){const p=at(i,j),u=v3(at(i+.5,j),at(i-.5,j),-1),v=v3(at(i,Math.min(B,j+.5)),at(i,Math.max(0,j-.5)),-1);let n=nrm(crs(v,u));const o=[p[0]-x,p[1]-y,p[2]-z];if(n[0]*o[0]+n[1]*o[1]+n[2]*o[2]<0)n=n.map(c=>-c);solid.push(...p,...n,1,0,0)}
  for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=base+i*(B+1)+j,b=a+B+1;solidI.push(a,b,a+1,a+1,b,b+1)}}
{const base=solid.length/9,A=90,B=26;for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){const x=mix(-3.4,3.4,i/A),z=mix(-1.5,1.15,j/B),e=.02;solid.push(x,sandY(x,z),z,...nrm([-(sandY(x+e,z)-sandY(x-e,z))/(2*e),1,-(sandY(x,z+e)-sandY(x,z-e))/(2*e)]),2,0,0)}
 for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=base+i*(B+1)+j,b=a+B+1;solidI.push(a,b,a+1,a+1,b,b+1)}}
const school=[];for(let i=0;i<16;i++)school.push(RR(-.10,.10),RR(-.11,.11),RR(-.08,.08),R(),RR(0,.62)+(i%2)*.02,0,0,R());
const blade=[];if(conf.zen){const plant=(x,z,n,h,w,tint,y)=>{for(let i=0;i<n;i++){const a=((i+.5)/n*2-1)*1.25+RR(-.10,.10);blade.push(x+RR(-.02,.02),(y??sandY(x,z))-.01,z+RR(-.05,.05),tint+R()*.999,h*(1-.32*Math.abs(a)/1.25)*RR(.8,1.1),a,w*RR(.85,1.15),0)}};
  plant(-.98,.36,15,.40,.085,0);plant(-.66,.20,11,.30,.095,1);plant(1.02,.34,13,.36,.085,0);plant(.40,-.02,9,.22,.10,1,-.52);plant(-.30,-.02,9,.21,.10,0,-.50);plant(-1.62,.34,14,.42,.08,1);plant(1.66,.30,13,.40,.085,0);plant(.74,.02,8,.19,.11,1,-.42)}
const grass=[];if(conf.zen)for(let i=0;i<8200;i++){const x=RR(-2.7,2.7),z=RR(-1.3,.62),path=Math.exp(-((x-.06-.20*Math.sin(z*2.2))**2)*(z>0?5.5:14));if(path+RR(-.2,.2)>.36)continue;const clump=Math.sin(x*3.1+1.2)+Math.sin(x*1.3-z*3.),tall=(Math.abs(x)>1.22&&R()<.40)||(z<-.45&&R()<.15);if(!tall&&clump+RR(-.8,.8)<-.35)continue;grass.push(x,sandY(x,z)-.01,z,R(),tall?RR(.24,.66)*(z<-.4?1.1:.92):RR(.035,.10),0,0,0)}
else if(!conf.lava)for(let i=0;i<7600;i++){const x=RR(-2.9,2.9),z=RR(-1.25,.72);const patch=Math.sin(x*2.3+conf.seed*2)+Math.sin(x*1.1-z*3.1)+.8*Math.sin(z*4.+x*.7);const path=Math.exp(-((x-.30-.25*Math.sin(z*2))**2)*9);if(patch+RR(-.7,.7)<-.15+path*3)continue;const tall=Math.abs(x)>1.15&&R()<.30;grass.push(x,sandY(x,z)-.01,z,R(),tall?RR(.20,.62):RR(.045,.13)*(1+.5*Math.max(0,patch)),0,0,0)}

function buffer(kind,data){const b=gl.createBuffer();gl.bindBuffer(kind,b);gl.bufferData(kind,data,gl.STATIC_DRAW);return b}
function attr(i,n,stride,off,div){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride,off);if(div)gl.vertexAttribDivisor(i,1)}
const A_=gl.ARRAY_BUFFER,E_=gl.ELEMENT_ARRAY_BUFFER;
const vSolid=gl.createVertexArray();gl.bindVertexArray(vSolid);buffer(A_,new Float32Array(solid));for(let i=0;i<3;i++)attr(i,3,36,i*12);buffer(E_,new Uint32Array(solidI));
const cards=data=>{const v=gl.createVertexArray();gl.bindVertexArray(v);buffer(A_,new Float32Array([-1,-1,1,-1,-1,1,1,1]));attr(0,2,8,0);buffer(A_,new Float32Array(data));attr(1,4,32,0,1);attr(2,4,32,16,1);return{v,n:data.length/8}};
const cLeaf=cards(leaf),cGrass=cards(grass),cPetal=cards(petal),cSchool=cards(school),cBlade=cards(blade);
const vFish=gl.createVertexArray();gl.bindVertexArray(vFish);const bFish=gl.createBuffer();gl.bindBuffer(A_,bFish);for(let i=0;i<3;i++)attr(i,3,36,i*12);buffer(E_,VEIL.VEIL_INDICES);gl.bindVertexArray(null);

const F_MONO=H+LIB+`in vec2 q;out vec4 o;uniform sampler2D scn,pick,atlas,b1,b2;uniform vec2 res,cell,grid;uniform float t,fade,sty;
vec3 tone(float m){vec3 c=mix(vec3(.16,.010,.008),vec3(.86,.055,.035),smoothstep(.02,.34,m));c=mix(c,vec3(1.,.34,.25),smoothstep(.32,.62,m));return mix(c,vec3(1.,.97,.94),smoothstep(.58,.92,m));}
float Y(vec2 u){vec3 c=texture(scn,u).rgb;return dot(c,vec3(.40,.44,.16));}
void main(){vec2 px=gl_FragCoord.xy,id=floor(px/cell),l=(px-id*cell)/cell;float g=floor(texelFetch(pick,ivec2(id),0).r*255.+.5);
 float ink=texelFetch(atlas,ivec2(int(g*cell.x+floor(l.x*cell.x)),int(cell.y-1.-floor(l.y*cell.y))),0).r;vec2 u=(id+.5)/grid,h=.25/grid;
 float m=(Y(u+h)+Y(u-h)+Y(u+vec2(h.x,-h.y))+Y(u+vec2(-h.x,h.y)))*.25;m=pow(clamp(m*1.10,0.,1.25),.92);
 vec3 c=tone(m)*(.30+1.05*smoothstep(.0,.45,m));vec3 r=c*ink*1.55+vec3(.030,.003,.003)*smoothstep(.03,.3,m)+vec3(1.,.08,.05)*dot(texture(b2,q).rgb,vec3(.33))*.05;
 vec2 v=q-.5;r*=1.-dot(v,v)*.45;o=vec4(pow(1.-exp(-r*1.6*fade),vec3(.94)),1.);}`;
if(conf.lava)resize=(own=>()=>{own();const d=Math.min(2,devicePixelRatio||1);ch=Math.max(8,Math.round((sty==='clasico'?(small()?11:16):(small()?7.5:9.6))*d));cw=Math.max(4,Math.round(ch*.54));view();atlas()})(resize);

// The room is the slowest program to build. Start it first and do not ask for its status, so the
// browser can work on it while the others compile.
const room=conf.zen&&(()=>{gl.getExtension('KHR_parallel_shader_compile');const p=gl.createProgram(),c={};for(const [k,s] of [[gl.VERTEX_SHADER,QV],[gl.FRAGMENT_SHADER,STORY.F_ROOM]]){const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(p,o)}gl.linkProgram(p);return{p,u:n=>n in c?c[n]:(c[n]=gl.getUniformLocation(p,n))}})();
// The story draws both cell sizes over one scene; large cells are exactly two by two small ones
let big=null;
if(conf.zen)resize=(own=>()=>{own();const d=Math.min(2,devicePixelRatio||1);ch=Math.max(6,Math.round((small()?7:9)*d));cw=Math.max(4,Math.round(ch*.54));view()})(resize);
if(conf.zen)view=(own=>()=>{own();if(big){kill(big.room);kill(big.pick);gl.deleteTexture(big.atl);gl.deleteTexture(big.vec)}
  const a=atl,v=vecT;atl=null;cw*=2;ch*=2;atlas();big={atl,vec:vecT,room:rt(G.s.w*.6,G.s.h*.6,'h'),pick:rt(Math.ceil(W/cw),Math.ceil(Hh/ch),'b')};cw/=2;ch/=2;atl=a;vecT=v;atlas();
  gl.bindTexture(gl.TEXTURE_2D,G.s.t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D)})(view);

/* ================= PLAYER ================= */
const Q={bl:prog(QV,F_BL),pick:prog(QV,F_PICK),out:prog(QV,conf.lava?F_MONO:F_OUT)},P={w:prog(QV,F_WATER),s:prog(V_SOLID,F_SOLID),l:prog(V_LEAF,F_LEAF),f:prog(V_FISH,F_FISH),a:prog(QV,F_AIR)};
const F=conf.fish,look={scene:'veil',path:'around',paper:['','',''],fish:[F],seed:conf.seed},pose=new VEIL.VeilPose(),FC={cBody:rgb(F.body),cBelly:rgb(F.belly),cRoot:rgb(F.root),cMid:rgb(F.mid),cEdge:rgb(F.edge),cSheen:rgb(F.sheen)};
let T=conf.zen?0:rnd(20,400),was=null;const glow=FC.cMid.map((v,i)=>Math.min(1,v*.6+FC.cBelly[i]*.4));
addEventListener('hashchange',()=>location.reload());
function scene(dt){
  const S=G.s,sx=Math.min(1,.30+asp*.42),mx=asp<1?.10:0,W0={t:T,asp,top:conf.top,deep:conf.deep,moonC:conf.moon};
  pose.update(T,look,0,asp,false);const h=VEIL.headAt(T-.9,look,0,asp,false),fv=was?h.map((v,i)=>(v-was[i])/Math.max(dt,.004)):[0,0,0];was=h;const near={fishP:h,fishV:fv.map(v=>clamp(v,-1,1)),fishC:glow};
  full(P.w,S,{},W0);
  gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
  pass(P.s,S,{},{...W0,sx,mx,fishP:h,fishC:glow,sandC:conf.sand,leafB:conf.leafB});gl.bindVertexArray(vSolid);gl.drawElements(gl.TRIANGLES,solidI.length,gl.UNSIGNED_INT,0);
  pass(P.l,S,{},{...W0,...near,sx,mx,kind:1,colA:conf.grassA,colB:conf.grassB});gl.bindVertexArray(cGrass.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,cGrass.n);
  pass(P.l,S,{},{...W0,...near,sx,mx,kind:0,colA:conf.leafA,colB:conf.leafB});gl.bindVertexArray(cLeaf.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,cLeaf.n);
  gl.uniform1f(P.l.u('kind'),2);gl.bindVertexArray(cPetal.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,cPetal.n);
  if(conf.zen){gl.uniform1f(P.l.u('kind'),3);gl.bindVertexArray(cSchool.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,cSchool.n);gl.uniform1f(P.l.u('kind'),4);gl.bindVertexArray(cBlade.v);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,cBlade.n)}
  pass(P.f,S,{},{...W0,...FC,seed:conf.seed,gloss:F.gloss});gl.bindVertexArray(vFish);gl.bindBuffer(A_,bFish);gl.bufferData(A_,pose.data,gl.DYNAMIC_DRAW);
  const [b0,bn]=VEIL.VEIL_BODY_RANGE,all=VEIL.VEIL_INDICES.length;gl.drawElements(gl.TRIANGLES,bn,gl.UNSIGNED_SHORT,b0*2);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawElements(gl.TRIANGLES,b0,gl.UNSIGNED_SHORT,0);gl.drawElements(gl.TRIANGLES,all-b0-bn,gl.UNSIGNED_SHORT,(b0+bn)*2);gl.depthMask(true);gl.disable(gl.DEPTH_TEST);
  gl.blendFunc(gl.ONE,gl.ONE);full(P.a,S,{},W0);gl.disable(gl.BLEND);
}
if(conf.zen){Q.room=room;Q.two=prog(QV,STORY.F_TWO)}
function tell(){const f=STORY.frame(T,asp,G.s.h,big.room.h);let src=G.s;
  gl.bindTexture(gl.TEXTURE_2D,G.s.t);gl.generateMipmap(gl.TEXTURE_2D);
  if(!f.inside){full(Q.room,big.room,{aqua:G.s.t},f.u);src=big.room}
  full(Q.bl,G.b1a,{src:src.t},{d:[1/G.b1a.w,0],cut:.30});full(Q.bl,G.b1b,{src:G.b1a.t},{d:[0,1/G.b1a.h],cut:0});full(Q.bl,G.b2a,{src:G.b1b.t},{d:[1/G.b2a.w,0],cut:0});full(Q.bl,G.b2b,{src:G.b2a.t},{d:[0,1/G.b2a.h],cut:0});
  const grid=[W/cw,Hh/ch];if(f.rad>0)full(Q.pick,G.pick,{scn:src.t,vec_:vecT},{grid,sty:0});if(f.rad<asp+1.5)full(Q.pick,big.pick,{scn:src.t,vec_:big.vec},{grid:grid.map(v=>v/2),sty:0});
  full(Q.two,null,{scn:src.t,pick:G.pick.t,atlas:atl,pickC:big.pick.t,atlasC:big.atl,b1:G.b1b.t,b2:G.b2b.t},{res:[W,Hh],cell:[cw,ch],grid,mid:f.mid,t:T,fade:sm(fade)*f.dark,rad:f.rad,flash:f.flash})}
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
  scene(dt);conf.zen?tell():finish();
  if(raw<250){avg=mix(avg,raw,.04);if(++seen>70&&avg>Math.max(22,1400/host.cap)&&scale>.42){scale*=.82;view();seen=0;avg=16}}}
requestAnimationFrame(frame);
})();

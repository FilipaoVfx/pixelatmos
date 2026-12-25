/* ================= STILL WATER =================
   Someone carries a fish tank across a room and sets it on a table. That touch sends out
   a ripple that splits every large character into four small ones, while the camera moves
   through the glass into the aquarium. The tank in the room shows the real aquarium, so
   there is no cut between the two. */
const STORY=(()=>{
const LOOP=44,TOUCH=10.2,INSIDE=14.6,BOWL=.205,HOLD=.36,TOP=.765;
const F_ROOM=H+LIB+`in vec2 q;out vec4 o;uniform float asp,t,lod,foc,span,lens,pz,sun;uniform vec3 cam,hip,chest,head,shA,shB,elA,elB,wrA,wrB,knA,knB,anA,anB,bowl;uniform sampler2D aqua;
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,1e-3);}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 u=p-a,v=b-a;float h=clamp(dot(u,v)/dot(v,v),0.,1.);return length(u-v*h)-mix(r,s,h);}
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float bx(vec3 p,vec3 b,float r){vec3 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;}
vec2 u2(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 person(vec3 p){vec2 r;
 float leg=smn(min(cap(p,hip+vec3(0.,-.02,.085),knA,.094,.074),cap(p,hip+vec3(0.,-.02,-.085),knB,.094,.074)),min(cap(p,knA,anA+vec3(0.,.02,0.),.074,.062),cap(p,knB,anB+vec3(0.,.02,0.),.074,.062)),.03);r=vec2(leg,3.);
 r=u2(r,vec2(min(ell(p-anA-vec3(.045,-.035,0.),vec3(.125,.048,.05)),ell(p-anB-vec3(.045,-.035,0.),vec3(.125,.048,.05))),4.));
 vec3 a=p;a.z*=.80;float to=cap(a,hip+vec3(-.005,-.12,0.),chest,.142,.134);to=smn(to,cap(p,shA,shB,.058,.058),.10);
 float ar=min(smn(cap(p,shA,elA,.054,.046),cap(p,elA,mix(elA,wrA,.72),.050,.043),.03),smn(cap(p,shB,elB,.054,.046),cap(p,elB,mix(elB,wrB,.72),.050,.043),.03));r=u2(r,vec2(to,2.));r=u2(r,vec2(ar,8.));
 r=u2(r,vec2(min(smn(cap(p,mix(elA,wrA,.78),wrA,.030,.028),ell(p-wrA-vec3(.03,0.,0.),vec3(.060,.030,.042)),.02),smn(cap(p,mix(elB,wrB,.78),wrB,.030,.028),ell(p-wrB-vec3(.03,0.,0.),vec3(.060,.030,.042)),.02)),1.));
 vec3 h=(p-head)/1.24;float f=smn(ell(h,vec3(.092,.122,.080)),ell(h-vec3(.026,-.066,0.),vec3(.062,.062,.056)),.03);f=smn(f,cap(h,vec3(.084,.012,0.),vec3(.106,-.020,0.),.010,.014),.014);f=smn(f,ell(h-vec3(.084,-.062,0.),vec3(.016,.014,.024)),.012);f*=1.24;f=smn(f,cap(p,chest+vec3(.0,.07,0.),head+vec3(-.018,-.09,0.),.046,.042),.03);f=smn(f,ell(vec3(h.x+.004,h.y+.004,abs(h.z)-.083),vec3(.020,.030,.012))*1.24,.008);r=u2(r,vec2(f,1.));
 float hz=h.z+.022,wv=.006*sin(h.z*95.+h.y*30.)+.004*sin(h.y*70.+h.z*40.);float hr=max(ell(h-vec3(-.022,.030,0.),vec3(.114,.120,.104))+wv,h.x*.80-h.y*.62-.018+.34*abs(hz)-.055*smoothstep(.055,.085,abs(h.z)));hr=smn(hr,cap(vec3(h.xy,h.z),vec3(.070,.098,-.022),vec3(.074,.052,.052),.020,.010),.02);hr=smn(hr,cap(vec3(h.xy,abs(h.z)),vec3(.012,.060,.086),vec3(.006,-.050,.092),.020,.010),.02);hr=min(hr,ell(h-vec3(-.120,.070,0.),vec3(.048,.052,.048)));r=u2(r,vec2(hr*1.24,5.));return r;}
vec2 room(vec3 p){vec2 r=vec2(bx(p-vec3(0.,.735,0.),vec3(.82,.030,.29),.010),6.);vec3 a=vec3(abs(p.x)-.70,p.y-.35,abs(p.z)-.21);r=u2(r,vec2(bx(a,vec3(.030,.36,.030),.006),6.));
 vec3 c=p-vec3(.47,.805,.06);r=u2(r,vec2(max(length(c.xz)-.044-.02*c.y,abs(c.y)-.042),7.));
 r=u2(r,vec2(min(min(p.y,p.z+4.6),min(2.75-p.y,2.3-abs(p.x))),0.));return r;}
vec3 loc(vec3 p){return vec3(p.z-pz,p.y,p.x);}
vec2 map(vec3 p){vec2 r=room(p);vec3 l=loc(p);float b=length((l-vec3(.12,.95,0.))*vec3(1.,.62,1.))-.82;if(b<r.x)r=b>.12?u2(r,vec2(b,2.)):u2(r,person(l));return r;}
// The round window at the end of the room, with a garden outside
vec3 garden(vec2 u){vec3 c=mix(vec3(1.,.60,.26),vec3(.36,.74,1.),smoothstep(-.7,.7,u.y+.3*u.x));c+=vec3(1.,.75,.35)*exp(-dot(u-vec2(-.52,.30),u-vec2(-.52,.30))*16.)*.9;float lf=0.;
 for(int i=0;i<3;i++){float f=float(i);vec2 g=vec2(u.x*(3.4+f*1.7)+.18*sin(u.y*1.6+t*.35+f*2.)+f*5.,u.y);float id=floor(g.x),r=h1(vec2(id,f+3.));float st=smoothstep(.07,.03,abs(fract(g.x)-.5-.2*(r-.5)))*step(.45,r);lf=max(lf,st*(.45+.2*f));}
 float le=vn(u*vec2(7.,4.)+vec2(t*.10,0.))*vn(u*vec2(15.,8.)-vec2(t*.13,2.));lf=max(lf,smoothstep(.30,.46,le)*.75);return mix(c,vec3(.10,.52,.20),lf*.88);}
vec3 wall(vec3 x,vec3 n){vec3 c;
 if(n.z>.7){vec2 u=x.xy-vec2(0.,1.42);float d=length(u);c=vec3(.070,.225,.310)*(.8+.3*vn(x.xy*vec2(3.,40.)));c+=vec3(.95,.50,.26)*exp(-max(0.,d-1.22)*3.6)*.34;if(d<1.22){c=garden(u/1.2)*.80;float m=min(abs(u.x),abs(u.y));c=mix(c,vec3(.46,.13,.08),smoothstep(.022,.014,m));}c=mix(c,vec3(.80,.20,.12),smoothstep(.06,.045,abs(d-1.26)));}
 else if(abs(n.x)>.7){vec2 g=vec2(x.z/.92,(x.y-.3)/.62),f=abs(fract(g)-.5);float bar=max(smoothstep(.470,.482,f.x),smoothstep(.462,.476,f.y));float day=x.x<0.?.40:.17;c=vec3(1.,.66,.26)*day*(.55+.45*vn(vec2(x.z*2.+t*.05,x.y*2.)))*step(.3,x.y)*step(x.y,2.4);c=mix(c,vec3(.34,.13,.07),bar*step(.3,x.y));c=mix(vec3(.30,.085,.045),c,step(.3,x.y)*step(x.y,2.4));c+=vec3(.030,.012,.0);}
 else if(n.y<-.5)c=vec3(.24,.115,.065)*(.6+.4*smoothstep(.42,.40,abs(fract(x.z*.9)-.5)));
 else{float pl=floor(x.x*4.6);c=vec3(.42,.205,.090)*(.60+.35*h1(vec2(pl,7.))+.30*vn(vec2(x.z*2.2,x.x*46.)));c*=1.-.6*smoothstep(.455,.49,abs(fract(x.x*4.6)-.5));
  float rf=exp(-x.x*x.x*1.1)*smoothstep(.6,-4.6,x.z);c+=vec3(1.,.58,.32)*rf*.28;vec2 w=vec2(x.x+1.25-.35*(x.z+2.),x.z*.55);float pane=smoothstep(.62,.55,abs(w.x))*smoothstep(.40,.46,abs(fract(w.x*1.65+.25)-.5)+.44*step(.0,1.))*smoothstep(.47,.42,abs(fract(w.y)-.5));c+=vec3(1.,.84,.50)*pane*.42;
  vec2 f3=(x.xz-vec2(0.,pz+.05))*vec2(2.4,2.0);c*=1.-.62*exp(-dot(f3,f3));vec2 f4=x.xz*vec2(1.,2.2);c*=1.-.45*exp(-dot(f4,f4)*1.3);}
 return c;}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);vec3 ro=cam,rd=normalize(vec3(p,-foc));
 float tb=(bowl.z-ro.z)/rd.z;vec2 bp=(ro+rd*tb).xy-bowl.xy;float bd=length(bp)/${BOWL};bool glass=tb>0.&&bd<1.;
 float s=.02,mt=-1.;vec2 d;for(int i=0;i<76;i++){d=map(ro+rd*s);if(d.x<.0009*s){mt=d.y;break;}s+=d.x*.92;if(s>14.)break;}
 vec3 x=ro+rd*s,c=vec3(.2,.35,.28),tl=vec3(.40,1.,.92);
 if(mt>-.5){vec3 n=vec3(0.);for(int i=min(0,int(t));i<4;i++){vec3 e=.5773*(2.*vec3(((i+3)>>1)&1,(i>>1)&1,i&1)-1.);n+=e*map(x+.0012*e).x;}n=normalize(n);
  if(mt<.5)c=wall(x,n)*(1.+sun*.60);
  else{vec3 L=normalize(vec3(-.70,.62,.50)),F=normalize(vec3(.25,.25,1.)),B=normalize(vec3(-.15,.35,-1.));float df=max(0.,dot(n,L)),rim=pow(max(0.,1.-max(0.,-dot(n,rd))),2.2);vec3 td=bowl-x;float tt=max(0.,dot(n,normalize(td+vec3(0.,0.,.02))))*exp(-dot(td,td)*4.);
   vec3 l=loc(x),al=mt<1.5?vec3(1.24,.84,.60):mt<2.5?vec3(1.,.95,.86):mt<3.5?vec3(.13,.27,.80):mt<4.5?vec3(.92,.14,.12):mt<5.5?vec3(.40,.12,.045):mt<6.5?vec3(.60,.28,.12):vec3(.98,.28,.22);
   if(mt>1.5&&mt<2.5){float fo=sin(l.z*38.+2.5*sin(l.y*9.+l.z*6.))*smoothstep(.0,.4,chest.y+.10-l.y);al=mix(al,vec3(.95,.20,.18),smoothstep(.27,.32,abs(fract(l.y*7.4)-.5)));al*=.90+.16*fo;float zz=abs(l.z),nk=abs(zz-.070-.10*max(0.,l.y-chest.y+.10)),bib=step(l.y,chest.y-.10)*smoothstep(.112,.104,zz-.10*max(0.,chest.y-.26-l.y)),st=smoothstep(.022,.014,nk)*step(chest.y-.12,l.y);if(l.x>-.02)al=mix(al,vec3(1.,.66,.06)*(.92+.16*fo),max(bib,st));}
   if(mt>7.5){al=mix(vec3(1.,.95,.86),vec3(.95,.20,.18),smoothstep(.27,.32,abs(fract(l.y*7.4)-.5)));}
   if(mt>5.5&&mt<6.5)al*=.78+.40*vn(vec2(x.x*3.,x.z*40.+x.y*30.));
   float edge=smoothstep(.0,.45,max(0.,-dot(n,rd)));c=al*(1.+sun*.28)*(.20+.62*df+.36*max(0.,dot(n,F))+.12*max(0.,n.y))*mix(.42,1.,edge)+al*tl*tt*1.2+vec3(1.,.82,.58)*rim*max(0.,dot(n,B)+.25)*.85;if(mt>4.5&&mt<5.5)c+=vec3(.5,.62,.56)*pow(max(0.,dot(n,normalize(L-rd))),16.)*.55;
   if(mt<1.5&&l.y>head.y-.17){vec3 h=(l-head)/1.24;float sd=h.z;h.z=abs(h.z);float bk=mix(7.,.80,smoothstep(.0,.016,abs(fract(t*.19+.15)-.5))),ey=length((h.yz-vec2(.008,.037))*vec2(bk,1.)),pu=length((vec2(h.y,sd)-vec2(.003,sign(sd)*.036))*vec2(bk,1.)),hl=length(vec2(h.y,sd)-vec2(.010,sign(sd)*.036-.005));if(h.x>.03){c=mix(c,vec3(1.05),smoothstep(.0235,.0205,ey));c=mix(c,vec3(.05,.03,.04),max(smoothstep(.0145,.0120,pu)*step(ey,.022),smoothstep(.0028,.0010,abs(ey-.0228))*.8));c=mix(c,vec3(1.3),smoothstep(.0050,.0030,hl)*step(bk,1.));float br=length((h.yz-vec2(.047-6.*(h.z-.036)*(h.z-.036),.037))*vec2(4.6,1.));c=mix(c,vec3(.20,.06,.03),smoothstep(.027,.021,br));
     float mo=abs(h.y+.071-11.*h.z*h.z);c=mix(c,vec3(.55,.06,.07),smoothstep(.0065,.0035,mo)*smoothstep(.034,.029,h.z));c=mix(c,vec3(1.,.32,.30),exp(-dot(h.yz-vec2(-.030,.056),h.yz-vec2(-.030,.056))*2600.)*.62);c*=1.-.30*smoothstep(.020,.008,length((h.yz-vec2(-.036,.0))*vec2(1.8,1.)));}}}}
 // The bowl: the real aquarium, bent by the glass, with the window shining on it
 if(glass&&tb<s-.004){vec2 r=bp/${BOWL};float z=sqrt(max(0.,1.-dot(r,r))),open_=smoothstep(.70,.73,r.y),on=min(1.,lens*1.4);vec2 b=r*mix(1.,.82+.34*dot(r,r),lens)*${BOWL}/span;vec2 uv=vec2(b.x/mix(asp,max(asp,1.),min(1.,lens*3.)),b.y)*.5+.5;
  vec3 g=textureLod(aqua,clamp(1.-abs(1.-abs(uv)),.002,.998),lod).rgb*mix(1.,1.18,on);g=mix(g,g*vec3(.75,1.,.95)+vec3(.03,.10,.09),pow(1.-z,2.)*on);
  float wl=smoothstep(.030,.0,abs(r.y-.62-.012*sin(r.x*9.+t*3.)));g+=vec3(.8,1.,.95)*wl*.55*on;vec3 air=c*.80+vec3(.10,.16,.14);g=mix(g,air,smoothstep(.62,.64,r.y)*on);g=mix(g,c,open_*on*step(.0,1.)*.65);
  g+=vec3(.95,1.,.97)*smoothstep(.80,1.,sqrt(dot(r,r)))*on*.62*(.45+.55*smoothstep(-.4,.8,-r.x+r.y));
  vec2 w=(r-vec2(-.42,.30))*mat2(.95,-.30,.30,.95);w.x+=.35*w.y*w.y;vec2 a=abs(w)-vec2(.17,.21);float win=smoothstep(.02,.0,max(a.x,a.y))*step(.018,min(abs(w.x),abs(w.y)));g+=vec3(.95,1.,.96)*win*on*.62;g+=vec3(.7,1.,.9)*smoothstep(.10,.0,abs(length(r-vec2(.12,-.10))-.80))*smoothstep(.2,.9,r.x-r.y)*on*.35;
  float rimr=smoothstep(.030,.012,abs(r.y-.71))*step(abs(r.x),.71);g=mix(g,vec3(.95,1.,.97),rimr*on*.85);if(r.y>.73&&on>.5)g=c;c=g;}
 if(!(dot(c,c)<1e4))c=vec3(0.);o=vec4(clamp(c,0.,6.),1.);}`;
// Large cells, small cells, and the ripple that turns one into the other
const F_TWO=H+LIB+`in vec2 q;out vec4 o;uniform sampler2D scn,pick,atlas,pickC,atlasC,b1,b2;uniform vec2 res,cell,grid,mid;uniform float t,fade,rad,flash;
vec3 avg(vec2 u,vec2 h){return(texture(scn,u+h).rgb+texture(scn,u-h).rgb+texture(scn,u+vec2(h.x,-h.y)).rgb+texture(scn,u+vec2(-h.x,h.y)).rgb)*.25;}
void main(){vec2 px=gl_FragCoord.xy,big=cell*2.,ib=floor(px/big),lb=(px-ib*big)/big,id=floor(px/cell),l=(px-id*cell)/cell;float asp=res.x/res.y;
 vec2 ub=(ib+.5)*big/res;float dist=length((ub-mid)*vec2(asp,1.))+.10*(h1(ib)-.5)+.05*sin(atan(ub.y-mid.y,(ub.x-mid.x)*asp)*5.+t);float in_=rad-dist;vec3 r;
 if(in_<0.){float g=floor(texelFetch(pickC,ivec2(ib),0).r*255.+.5);float ink=texelFetch(atlasC,ivec2(int(g*big.x+floor(lb.x*big.x)),int(big.y-1.-floor(lb.y*big.y))),0).r;vec3 c=avg(ub,.25*big/res);float m=max(dot(c,vec3(.32,.46,.22)),max(c.r,max(c.g,c.b))*.76);m=pow(min(m*1.12,1.2),.80);
  vec3 k=c/max(max(c.r,max(c.g,c.b)),.001);k=clamp(mix(vec3(dot(k,vec3(.30,.55,.15))),k,1.55),0.,1.);vec3 col=k*pow(m,.62)*1.10;r=col*ink*1.95+col*.17+vec3(.6,1.,.9)*ink*exp(in_*16.)*flash*1.2;}
 else{float g=floor(texelFetch(pick,ivec2(id),0).r*255.+.5);float ink=texelFetch(atlas,ivec2(int(g*cell.x+floor(l.x*cell.x)),int(cell.y-1.-floor(l.y*cell.y))),0).r;vec2 u=(id+.5)/grid;vec3 c=avg(u,.25/grid),hi=texture(scn,q).rgb;float m=max(c.r,max(c.g,c.b));
  r=c/max(m,.001)*pow(m,.72)*ink*1.32+hi*.38+texture(b1,q).rgb*.20+texture(b2,q).rgb*.22;r+=vec3(.55,1.,.92)*(ink*.9+.10)*exp(-in_*9.)*flash;}
 vec2 v=q-.5;r*=1.-dot(v,v)*.55;r=1.-exp(-r*1.4*fade);r+=(h1(px+fract(t))-.5)*.010;o=vec4(r,1.);}`;

const ez=u=>{u=Math.max(0,Math.min(1,u));return u*u*u*(u*(u*6-15)+10)},se=(t,a,b)=>ez((t-a)/(b-a)),mx=(a,b,k)=>a+(b-a)*k,m3=(a,b,k)=>a.map((v,i)=>mx(v,b[i],k));
const V=.44,WALK=7.4,STOP=8.6,Z1=-HOLD-.02;
// Slow steady walk that eases to a stop; distance drives the steps, so feet hold the floor
const left=t=>t>=STOP?0:t<=WALK?V*(WALK-t)+V*(STOP-WALK)/2:V*(STOP-t)**2/(2*(STOP-WALK));
function joint(a,b,l1,l2,side){let d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d),D=Math.min(L,(l1+l2)*.999),k=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-k*k));d=d.map(v=>v/L);const n=side(d),q=n[0]*d[0]+n[1]*d[1]+n[2]*d[2];let u=n.map((v,i)=>v-d[i]*q);const U=Math.hypot(...u)||1;u=u.map(v=>v/U);return[a.map((v,i)=>v+d[i]*k+u[i]*h),a.map((v,i)=>v+d[i]*D)]}
// Joints in the walker's own space: x forward, y up, z to the side
function body(t){
  const S=.54,D=S/.6,ph=-left(t)/D,go=1-se(t,WALK+.3,STOP+.15),low=se(t,8.7,TOUCH),up=se(t,TOUCH+.25,TOUCH+2),bend=low*(1-up*.9);
  const bob=.014*Math.cos(ph*4*Math.PI)*go,sway=.018*Math.sin(ph*2*Math.PI)*go,hip=[-.04*bend,.905+bob-.045*bend,sway],chest=[-.03+.13*bend,hip[1]+.455-.02*bend,sway*.3],head=[chest[0]+.045+.03*bend,chest[1]+.300-.014*bend,sway*.2];
  const foot=(o,z,rest)=>{const p=((ph+o)%1+1)%1,st=p<.6,u=st?p/.6:(p-.6)/.4,fx=st?mx(S/2,-S/2,u):mx(-S/2,S/2,u*u*(3-2*u)),fy=st?0:.095*Math.sin(Math.PI*u);return[mx(rest,fx,go),.085+fy*go,z]};
  const aA=foot(0,.090,.04),aB=foot(.5,-.090,-.03),kn=()=>[1,.12,0],[kA,fA]=joint([hip[0],hip[1]-.02,hip[2]+.085],aA,.425,.425,kn),[kB,fB]=joint([hip[0],hip[1]-.02,hip[2]-.085],aB,.425,.425,kn);
  return{hip,chest,head,aA:fA,aB:fB,kA,kB,bob,low,up,ph,go,sway}}
function frame(T,asp,texH,H){const t=((T%LOOP)+LOOP)%LOOP,b=body(t),pz=Z1-left(t),tall=asp<1;
  const by=mx(1.13,TOP+BOWL*.93,b.low)+b.bob*.8*(1-b.low),bowl=[b.sway*.5,by,pz+HOLD],R=BOWL;
  const grip=k=>[HOLD+.015,by-.055,b.sway*.5+k*(R+.012)],rest=k=>[.13,.80,k*.30],sh=k=>[b.chest[0]+.01,b.chest[1]+.045,b.chest[2]+k*.168],el=k=>()=>[-.35,-.9,k*.55];
  const hand=k=>m3(grip(k),rest(k),b.up),[eA,hA]=joint(sh(1),hand(1),.275,.265,el(1)),[eB,hB]=joint(sh(-1),hand(-1),.275,.265,el(-1));
  // The camera backs away more slowly than the person walks, so they grow; then it goes through the glass
  const foc=2.6,go=se(t,TOUCH+.35,INSIDE),rh=R*.97/Math.hypot(1,asp),d0=tall?mx(4.9,2.75,se(t,-3,STOP+1)):mx(5.0,2.0,se(t,-3,STOP+1)),z0=pz+d0,dA=z0-bowl[2],dB=rh*foc,d=Math.exp(mx(Math.log(dA),Math.log(dB),go)),pan=go<1?1-(d-dB)/(dA-dB):1;
  const cam=[mx(.05*Math.sin(t*.23),bowl[0],pan),mx(1.27,bowl[1],pan),bowl[2]+d],hv=d/foc,span=Math.min(R,hv),lens=Math.max(0,Math.min(1,(hv-R)/(R*.9))),out=se(t,LOOP-3.2,LOOP-1.2),mid=[(bowl[0]-cam[0])/hv/asp*.5+.5,(bowl[1]-R-cam[1])/hv*.5+.5];
  const on=t>TOUCH?1:0,fl=asp+1.8,rad=!on||out>=1?-1:-.1+(t<INSIDE+1?Math.pow(se(t,TOUCH,TOUCH+3.6),.8):1-out)*fl;
  return{t,inside:t>=INSIDE,rad,flash:t<INSIDE+1?Math.max(0,1-(t-TOUCH)/3.8):.5,mid:t<INSIDE+1?[mx(mid[0],.5,go),mx(mid[1],.42,go)]:[.5,.45],dark:Math.min(1,t/1.1)*(1-se(t,LOOP-1,LOOP-.05)),
    u:{t,asp,foc,pz,cam,hip:b.hip,chest:b.chest,head:b.head,shA:sh(1),shB:sh(-1),elA:eA,elB:eB,wrA:hA,wrB:hB,knA:b.kA,knB:b.kB,anA:b.aA,anB:b.aB,bowl,span,lens,sun:se(t,TOUCH,TOUCH+2.4),lod:Math.max(0,Math.log2(texH*hv/(span*H)))}}}
return{F_ROOM,F_TWO,frame,LOOP}})();

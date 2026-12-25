/* ================= STILL WATER =================
   Someone carries a fish tank across a room and sets it on a table. That touch sends out
   a ripple that splits every large character into four small ones, while the camera moves
   through the glass into the aquarium. The tank in the room shows the real aquarium, so
   there is no cut between the two. */
const STORY=(()=>{
const LOOP=44,TOUCH=10.2,INSIDE=14.4,TABLE=1.5,HOLD=.50,TANK=[.33,.15];
const F_ROOM=H+LIB+`in vec2 q;out vec4 o;uniform float asp,t,lod,foc,glow;uniform vec3 cam,hip,chest,head,shA,shB,elA,elB,wrA,wrB,knA,knB,anA,anB,tank,tankH;uniform vec4 crop;uniform sampler2D aqua;
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,1e-3);}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 u=p-a,v=b-a;float h=clamp(dot(u,v)/dot(v,v),0.,1.);return length(u-v*h)-mix(r,s,h);}
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float bx(vec3 p,vec3 b,float r){vec3 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;}
vec2 u2(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 person(vec3 p){vec2 r;
 float leg=smn(min(cap(p,hip+vec3(0.,-.02,.085),knA,.094,.074),cap(p,hip+vec3(0.,-.02,-.085),knB,.094,.074)),min(cap(p,knA,anA+vec3(0.,.02,0.),.074,.062),cap(p,knB,anB+vec3(0.,.02,0.),.074,.062)),.03);r=vec2(leg,3.);
 r=u2(r,vec2(min(ell(p-anA-vec3(.045,-.035,0.),vec3(.125,.048,.05)),ell(p-anB-vec3(.045,-.035,0.),vec3(.125,.048,.05))),4.));
 vec3 a=p;a.z*=.80;float to=cap(a,hip+vec3(-.005,-.10,0.),chest,.160,.142);to=smn(to,cap(p,shA,shB,.074,.074),.09);
 float ar=min(smn(cap(p,shA,elA,.066,.056),cap(p,elA,mix(elA,wrA,.80),.056,.050),.03),smn(cap(p,shB,elB,.066,.056),cap(p,elB,mix(elB,wrB,.80),.056,.050),.03));r=u2(r,vec2(smn(to,ar,.035),2.));
 r=u2(r,vec2(min(smn(cap(p,mix(elA,wrA,.78),wrA,.030,.028),ell(p-wrA-vec3(.03,0.,0.),vec3(.060,.030,.042)),.02),smn(cap(p,mix(elB,wrB,.78),wrB,.030,.028),ell(p-wrB-vec3(.03,0.,0.),vec3(.060,.030,.042)),.02)),1.));
 vec3 h=p-head;float f=smn(ell(h,vec3(.092,.122,.080)),ell(h-vec3(.026,-.066,0.),vec3(.062,.062,.056)),.03);f=smn(f,cap(h,vec3(.084,.012,0.),vec3(.106,-.020,0.),.010,.014),.014);f=smn(f,ell(h-vec3(.084,-.062,0.),vec3(.016,.014,.024)),.012);f=smn(f,cap(p,chest+vec3(.0,.07,0.),head+vec3(-.018,-.09,0.),.054,.048),.03);r=u2(r,vec2(f,1.));
 float hr=max(ell(h-vec3(-.020,.030,0.),vec3(.108,.112,.096)),h.x*.80-h.y*.62-.030);hr=min(hr,ell(h-vec3(-.120,.070,0.),vec3(.048,.052,.048)));r=u2(r,vec2(hr,5.));return r;}
vec2 room(vec3 p){vec2 r=vec2(bx(p-vec3(${TABLE.toFixed(2)},.715,0.),vec3(.70,.025,.34),.008),6.);vec3 a=vec3(abs(p.x-${TABLE.toFixed(2)})-.60,p.y-.35,abs(p.z)-.27);r=u2(r,vec2(bx(a,vec3(.028,.35,.028),.006),6.));r=u2(r,vec2(bx(vec3(p.x-${TABLE.toFixed(2)},p.y-.64,abs(p.z)-.27),vec3(.60,.030,.014),.004),6.));
 vec3 c=p-vec3(${(TABLE+.53).toFixed(2)},.785,.12);float cu=max(length(c.xz)-.042-.10*(c.y+.045)*.3,abs(c.y)-.045);r=u2(r,vec2(max(cu,-(max(length(c.xz)-.034,-(c.y-.0)))),7.));
 r=u2(r,vec2(min(p.y,p.z+1.45),0.));return r;}
vec2 map(vec3 p){vec2 r=room(p);float b=length((p-vec3(hip.x+.15,.95,0.))*vec3(1.,.62,1.))-.80;if(b<r.x)r=b>.12?u2(r,vec2(b,2.)):u2(r,person(p));return r;}
vec3 shoji(vec2 u){float in_=step(.30,u.y)*step(u.y,2.35);vec2 g=vec2(u.x/.90,(u.y-.30)/.41),f=abs(fract(g)-.5);vec2 s=abs(fract(vec2(u.x/.30,g.y))-.5);float bar=max(smoothstep(.470,.482,f.x),max(smoothstep(.462,.476,s.x)*.8,smoothstep(.462,.474,s.y)*.8));
 float leaf=vn(vec2(u.x*3.1+sin(t*.25+u.y*3.)*.12,u.y*5.2-u.x*1.7))*vn(vec2(u.x*7.+3.,u.y*2.3+sin(t*.31)*.1));float light=.145+.20*exp(-abs(u.x-.5)*.45)*smoothstep(.1,1.8,u.y);light*=1.-.50*smoothstep(.30,.52,leaf);
 vec3 c=vec3(.46,.95,.72)*light;c=mix(c,vec3(.020,.050,.040),bar);return mix(vec3(.050,.105,.082),c,in_);}
void main(){vec2 p=(q*2.-1.)*vec2(asp,1.);vec3 ro=cam,rd=normalize(vec3(p,-foc));
 // The glass box, found exactly
 vec3 m=1./rd,n0=m*(ro-tank),k=abs(m)*tankH,a=-n0-k,b=-n0+k;float tn=max(a.x,max(a.y,a.z)),tf=min(b.x,min(b.y,b.z));bool glass=tn<tf&&tn>0.;
 float s=.02,mt=-1.;vec2 d;for(int i=0;i<96;i++){d=map(ro+rd*s);if(d.x<.0009*s){mt=d.y;break;}s+=d.x*.92;if(s>12.)break;}
 vec3 x=ro+rd*s,c=vec3(0.),tl=vec3(.30,1.,.86)*glow;
 if(mt>-.5){vec2 e=vec2(1.,-1.)*.0012;vec3 n=normalize(e.xyy*map(x+e.xyy).x+e.yyx*map(x+e.yyx).x+e.yxy*map(x+e.yxy).x+e.xxx*map(x+e.xxx).x);
  vec3 L=normalize(vec3(-.35,.75,.62)),R=normalize(vec3(-.75,.35,-.55));float df=max(0.,dot(n,L)),rim=pow(max(0.,1.-max(0.,-dot(n,rd))),2.5);vec3 td=tank-x;float tt=max(0.,dot(n,normalize(td)))*exp(-dot(td,td)*1.9);
  if(mt<.5){if(n.z>.7){c=shoji(x.xy);vec2 sd=(x.xy-vec2(hip.x+.12,1.2))*vec2(1.6,.62);c*=1.-.62*exp(-dot(sd,sd)*2.4);}
   else{float pl=floor(x.z*4.2),gr=smoothstep(.03,.0,abs(fract(x.z*4.2)-.5)-.47),jt=smoothstep(.012,.0,abs(fract(x.x*.42+h1(vec2(pl,2.)))-.5)-.0);c=vec3(.13,.27,.20)*(.55+.45*h1(vec2(pl,7.))+.35*vn(vec2(x.x*2.2,x.z*46.)));c*=1.-.75*max(1.-smoothstep(.0,.05,abs(fract(x.z*4.2)-.5+.5)),jt);
    c+=vec3(.30,.62,.47)*.22*smoothstep(1.6,-1.45,x.z)*(.4+.6*smoothstep(.47,.44,abs(fract(x.x/.90)-.5)));vec2 f1=(x.xz-anA.xz)*vec2(4.,7.),f2=(x.xz-anB.xz)*vec2(4.,7.),f3=(x.xz-vec2(hip.x+.1,0.))*vec2(1.6,3.2);c*=1.-.55*exp(-dot(f3,f3))-.35*max(exp(-dot(f1,f1)),exp(-dot(f2,f2)));vec2 f4=(x.xz-vec2(${TABLE.toFixed(2)},0.))*vec2(1.1,2.2);c*=1.-.45*exp(-dot(f4,f4)*1.2);}}
  else{vec3 al=mt<1.5?vec3(1.05,1.,.90):mt<2.5?vec3(.90,.98,.93):mt<3.5?vec3(.20,.42,.37):mt<4.5?vec3(.80,.86,.80):mt<5.5?vec3(.022,.034,.032):mt<6.5?vec3(.50,.62,.47):vec3(.85,.95,.88);
   if(mt>1.5&&mt<2.5){float fo=sin(x.y*46.+x.x*22.+3.*sin(x.x*15.+x.z*9.))*smoothstep(.0,.35,chest.y+.10-x.y);al*=.90+.14*fo;}if(mt>5.5&&mt<6.5)al*=.72+.45*vn(vec2(x.x*3.,x.z*40.+x.y*30.));
   c=al*(.13+.92*df*mix(df,1.,.35)+.12*max(0.,n.y))+al*tl*tt*1.05+vec3(.55,.95,.80)*rim*max(0.,dot(n,R)+.35)*.80;if(mt>4.5&&mt<5.5)c+=vec3(.42,.62,.55)*pow(max(0.,dot(n,normalize(L-rd))),18.)*.5;
   if(mt<1.5){c+=al*vec3(.62,.86,.78)*.50*pow(max(0.,dot(n,normalize(vec3(.80,.25,.55)))),1.2);vec3 h=x-head;float ey=length((h-vec3(.074,.018,sign(h.z)*.042))*vec3(.8,1.5,1.));c=mix(c,vec3(.02,.03,.03),smoothstep(.021,.013,ey));float br=length((h-vec3(.078,.050,sign(h.z)*.044))*vec3(.6,2.6,1.));c=mix(c,vec3(.04,.05,.045),smoothstep(.026,.014,br));float mo=length((h-vec3(.090,-.062,0.))*vec3(1.,3.6,.8));c*=1.-.55*smoothstep(.026,.012,mo);}}}
 // Water, frame and shine of the tank in front of whatever is behind it
 if(glass&&tn<s-.004){vec3 y=ro+rd*tn-tank,r=y/tankH;vec3 g;bool front=a.z>=a.x&&a.z>=a.y;vec2 fu=vec2(r.x,r.y);
  if(front){vec2 uv=(fu*crop.xy)*.5+.5;uv.y+=crop.z*sin(uv.x*7.+t*5.);g=textureLod(aqua,clamp(abs(uv),.002,.998),lod).rgb*mix(1.,1.45,min(1.,lod*.5));}
  else{g=vec3(.10,.36,.32)*(.5+.5*r.y)+vec3(.05,.16,.14);if(a.y>a.x&&a.y>a.z)g=vec3(.35,.80,.70)*(.45+.55*vn(x.xz*20.+t));}
  vec3 er=abs(r);float ed=front?max(smoothstep(.0,1.,(er.x-1.)*tankH.x*160.+2.4),smoothstep(.0,1.,(er.y-1.)*tankH.y*160.+2.4)):0.;g=mix(g,vec3(.80,1.,.94),ed*.85*crop.w);if(front)g+=vec3(.6,.9,.85)*smoothstep(.05,.0,abs(fu.x*.8+fu.y*.35+.55))*.10*crop.w;c=g;
  // the near hand stays in front of the glass
 }
 if(!(dot(c,c)<1e4))c=vec3(0.);o=vec4(clamp(c,0.,6.),1.);}`;
// Large cells, small cells, and the ripple that turns one into the other
const F_TWO=H+LIB+`in vec2 q;out vec4 o;uniform sampler2D scn,pick,atlas,pickC,atlasC,b1,b2;uniform vec2 res,cell,grid,mid;uniform float t,fade,rad,flash;
vec3 mint(float m){vec3 c=mix(vec3(.006,.040,.032),vec3(.050,.36,.27),smoothstep(.02,.36,m));c=mix(c,vec3(.42,.90,.70),smoothstep(.32,.66,m));return mix(c,vec3(.95,1.,.97),smoothstep(.60,.95,m));}
vec3 avg(vec2 u,vec2 h){return(texture(scn,u+h).rgb+texture(scn,u-h).rgb+texture(scn,u+vec2(h.x,-h.y)).rgb+texture(scn,u+vec2(-h.x,h.y)).rgb)*.25;}
void main(){vec2 px=gl_FragCoord.xy,big=cell*2.,ib=floor(px/big),lb=(px-ib*big)/big,id=floor(px/cell),l=(px-id*cell)/cell;float asp=res.x/res.y;
 vec2 ub=(ib+.5)*big/res;float dist=length((ub-mid)*vec2(asp,1.))+.10*(h1(ib)-.5)+.05*sin(atan(ub.y-mid.y,(ub.x-mid.x)*asp)*5.+t);float in_=rad-dist;vec3 r;
 if(in_<0.){float g=floor(texelFetch(pickC,ivec2(ib),0).r*255.+.5);float ink=texelFetch(atlasC,ivec2(int(g*big.x+floor(lb.x*big.x)),int(big.y-1.-floor(lb.y*big.y))),0).r;vec3 c=avg(ub,.25*big/res);float m=max(dot(c,vec3(.32,.46,.22)),max(c.r,max(c.g,c.b))*.76);m=pow(min(m*1.12,1.2),.80);
  vec3 col=mix(mint(m)*(.40+.95*smoothstep(.0,.5,m)),c/max(max(c.r,max(c.g,c.b)),.001)*pow(m,.8),.34);r=col*ink*1.75+vec3(.6,1.,.9)*ink*exp(in_*16.)*flash*1.2;}
 else{float g=floor(texelFetch(pick,ivec2(id),0).r*255.+.5);float ink=texelFetch(atlas,ivec2(int(g*cell.x+floor(l.x*cell.x)),int(cell.y-1.-floor(l.y*cell.y))),0).r;vec2 u=(id+.5)/grid;vec3 c=avg(u,.25/grid),hi=texture(scn,q).rgb;float m=max(c.r,max(c.g,c.b));
  r=c/max(m,.001)*pow(m,.72)*ink*1.50+hi*.30+texture(b1,q).rgb*.26+texture(b2,q).rgb*.32;r+=vec3(.55,1.,.92)*(ink*.9+.10)*exp(-in_*9.)*flash;}
 vec2 v=q-.5;r*=1.-dot(v,v)*.55;r=1.-exp(-r*1.4*fade);r+=(h1(px+fract(t))-.5)*.010;o=vec4(r,1.);}`;

const ez=u=>{u=Math.max(0,Math.min(1,u));return u*u*u*(u*(u*6-15)+10)},se=(t,a,b)=>ez((t-a)/(b-a)),mx=(a,b,k)=>a+(b-a)*k,m3=(a,b,k)=>a.map((v,i)=>mx(v,b[i],k));
const V=.44,WALK=7.4,STOP=8.6,X1=TABLE-HOLD;
// Slow steady walk that eases to a stop; distance drives the steps, so feet hold the floor
const left=t=>t>=STOP?0:t<=WALK?V*(WALK-t)+V*(STOP-WALK)/2:V*(STOP-t)**2/(2*(STOP-WALK));
function joint(a,b,l1,l2,side){let d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d),D=Math.min(L,(l1+l2)*.999),k=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-k*k));d=d.map(v=>v/L);const n=side(d),q=n[0]*d[0]+n[1]*d[1]+n[2]*d[2];let u=n.map((v,i)=>v-d[i]*q);const U=Math.hypot(...u)||1;u=u.map(v=>v/U);return[a.map((v,i)=>v+d[i]*k+u[i]*h),a.map((v,i)=>v+d[i]*D)]}
function body(t){
  const x=X1-left(t),S=.54,D=S/.6,ph=-left(t)/D,go=1-se(t,WALK+.3,STOP+.15),low=se(t,8.7,TOUCH),up=se(t,TOUCH+.25,TOUCH+2),bend=low*(1-up*.85);
  const bob=.014*Math.cos(ph*4*Math.PI)*go,hip=[x-.05*bend,.905+bob-.075*bend,0],chest=[x-.035+.235*bend,hip[1]+.455-.055*bend,0],head=[chest[0]+.055+.045*bend+.012*Math.sin(ph*2*Math.PI)*go,chest[1]+.265-.028*bend,0];
  const foot=(o,z,rest)=>{const p=((ph+o)%1+1)%1,st=p<.6,u=st?p/.6:(p-.6)/.4,fx=st?mx(S/2,-S/2,u):mx(-S/2,S/2,u*u*(3-2*u)),fy=st?0:.095*Math.sin(Math.PI*u);return[x+mx(rest,fx,go),.085+fy*go,z]};
  const aA=foot(0,.085,.07),aB=foot(.5,-.085,-.09),kn=()=>[1,.12,0],[kA,fA]=joint([hip[0],hip[1]-.02,.085],aA,.425,.425,kn),[kB,fB]=joint([hip[0],hip[1]-.02,-.085],aB,.425,.425,kn);
  return{x,hip,chest,head,aA:fA,aB:fB,kA,kB,bob,low,up,ph,go}}
function frame(T,asp,texH,H){const t=((T%LOOP)+LOOP)%LOOP,b=body(t),tall=asp<1,fa=tall?Math.max(.5,asp):Math.max(1.15,Math.min(1.85,asp)),hy=tall?.27:TANK[0]/fa,hx=hy*fa,hold=tall?.36:HOLD;
  const ty=mx(tall?.96:1.03,.742,b.low)+hy+b.bob*.8*(1-b.low),tank=[b.x+hold+.012*Math.sin(b.ph*4*Math.PI)*b.go,ty,.02];
  const grip=z=>z>0?[tank[0]-hx+Math.min(.15,hx*.9),ty-hy+.045+.02*b.low,tank[2]+TANK[1]+.030]:[tank[0]-hx+Math.min(.13,hx*.8),ty-hy-.022,z],rest=z=>[b.hip[0]+.03,.86,z],sh=z=>[b.chest[0]+.01,b.chest[1]+.045,z],wA=m3(grip(.10),rest(.27),b.up),wB=m3(grip(-.10),rest(-.27),b.up),el=()=>[-.75,-.75,.0];
  const [eA,hA]=joint(sh(.185),wA,.275,.265,el),[eB,hB]=joint(sh(-.185),wB,.275,.265,el);
  // Camera: walk beside the person, then go through the glass
  const go=se(t,TOUCH+.35,INSIDE),foc=3.3,half=asp<1?1.12:1.0,near=se(t,1,9)*.10,rh=Math.min(hy,hx/asp),z1=foc*rh+tank[2]+TANK[1],start=[b.x+(tall?.15:.34)+(tall?.02:.10)*Math.sin(t*.2),.93-near*.1,foc*(half-near)],end=[tank[0],tank[1],z1],k=go,zz=Math.exp(mx(Math.log(start[2]-tank[2]-TANK[1]),Math.log(foc*rh),k))+tank[2]+TANK[1],pan=k<1?1-(Math.exp(mx(Math.log(start[2]-tank[2]-TANK[1]),Math.log(foc*rh),k))-foc*rh)/(start[2]-tank[2]-TANK[1]-foc*rh):1,cam=[mx(start[0],end[0],pan),mx(start[1],end[1],pan),zz];
  const w=cam[2]-tank[2]-TANK[1],pxH=hy*foc/w*H,out=se(t,LOOP-3.2,LOOP-1.2),mid=[(tank[0]-cam[0])*foc/w/asp*.5+.5,(tank[1]-hy-cam[1])*foc/w*.5+.5];
  const on=t>TOUCH?1:0,full=asp+1.8,rad=!on||out>=1?-1:-.1+(t<INSIDE+1?Math.pow(se(t,TOUCH,TOUCH+3.6),.8):1-out)*full;
  return{t,inside:t>=INSIDE,rad,flash:t<INSIDE+1?Math.max(0,1-(t-TOUCH)/3.8):.5,mid:t<INSIDE+1?[mx(mid[0],.5,go),mx(mid[1],.42,go)]:[.5,.45],dark:Math.min(1,t/1.1)*(1-se(t,LOOP-1,LOOP-.05)),
    u:{t,asp,foc,cam,hip:b.hip,chest:b.chest,head:b.head,shA:sh(.185),shB:sh(-.185),elA:eA,elB:eB,wrA:hA,wrB:hB,knA:b.kA,knB:b.kB,anA:b.aA,anB:b.aB,tank,tankH:[hx,hy,TANK[1]],crop:[hx/(rh*asp),hy/rh,.004*(1-b.low),1-se(t,INSIDE-1.2,INSIDE-.1)],glow:.95,lod:Math.max(0,Math.log2(texH/Math.max(pxH*rh/hy,1)))}}}
return{F_ROOM,F_TWO,frame,LOOP}})();

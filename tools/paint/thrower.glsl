#define CAM vec3(-4.6,1.9,9.6)
#define TGT vec3(-.35,1.75,0)
#define FOC 1.36
#define EXPO .60
#define NEAR 5.
#define FAR 20.
#define STEP .8
#define KEYD normalize(vec3(.75,.30,-.42))
#define KEYC vec3(6.4,3.3,1.7)
#define RIMD normalize(vec3(-.7,.6,.6))
#define RIMC vec3(1.5,1.6,1.9)*.9
#define SKY vec3(.30,.27,.30)
#define GND vec3(.16,.12,.11)
#define FOGC vec3(.45,.30,.22)
#define FOG0 12.
#define FOGK .02
vec3 bg(vec2 uv){return vec3(0);}
float beam(vec3 p,vec3 a,vec3 b,float w){vec3 d=normalize(b-a);vec3 c=(a+b)*.5;vec3 e1=normalize(cross(d,abs(d.z)>.8?vec3(1,0,0):vec3(0,0,1))),e2=cross(d,e1);vec3 q=p-c;q=vec3(dot(q,e1),dot(q,d),dot(q,e2));return box(q,vec3(w,length(b-a)*.5,w),.025)+.012*noise(vec3(q.x*30.,q.y*2.,q.z*30.));}
const vec3 PV=vec3(0,2.75,0);
H map(vec3 p){
  H h=H(1e3,0);vec3 q=vec3(p.xy,abs(p.z));
  float gr=p.y+.10-.22*fbm(vec3(p.xz*.8,1.))+.05*p.x*p.x*.35+.03*p.z*p.z*.5;U(h,gr*.8,11);
  // рама
  float w=beam(q,vec3(-1.75,.18,.72),vec3(1.75,.18,.72),.12);
  w=min(w,beam(q,vec3(-1.35,.2,.72),vec3(-.02,2.95,.52),.095));w=min(w,beam(q,vec3(1.35,.2,.72),vec3(.02,2.95,.52),.095));
  w=min(w,beam(q,vec3(0,.2,.72),vec3(0,2.6,.55),.075));w=min(w,beam(q,vec3(-.72,1.5,.63),vec3(.72,1.5,.63),.065));
  vec3 s=vec3(abs(p.x),p.yz);w=min(w,beam(s,vec3(1.55,.2,-.95),vec3(1.55,.2,.95),.10));w=min(w,beam(s,vec3(.72,1.5,-.63),vec3(.72,1.5,.63),.06));
  U(h,w*.9,8);
  U(h,cyl((p-PV).xzy,.075,.78),4);
  // колёса
  vec3 c=vec3(abs(p.x)-1.35,p.y-.30,abs(p.z)-1.0);float R=length(c.xy),an=atan(c.y,c.x);float wh=max(abs(R-.36)-.055,abs(c.z)-.07);float sp=max(abs(sin(an*3.))*R/3.-.03,max(R-.36,abs(c.z)-.035));wh=min(wh,min(sp,max(R-.10,abs(c.z)-.11)));U(h,wh*.8,8);U(h,max(abs(R-.425)-.012,abs(c.z)-.075),4);
  // рычаг
  vec2 d=normalize(vec2(-.80,.60));vec3 lo=PV-vec3(d,0)*1.25,hi=PV+vec3(d,0)*2.75;
  U(h,(cap(p,lo,hi,.17,.075)+.012*noise(p*vec3(9.)))*.9,8);
  for(int i=0;i<4;i++){vec3 o=mix(lo,hi,.12+.2*float(i));vec3 r=p-o;float y=dot(r.xy,d);U(h,max(abs(length(r-vec3(d,0)*y)-.165+.022*float(i))-.02,abs(y)-.07),14);}
  // противовес: короб с камнями
  vec3 k=p-lo-vec3(0,-.62,0);float bx=box(k,vec3(.44,.36,.40),.03);bx=max(bx,-box(k-vec3(0,.12,0),vec3(.38,.36,.34),.02));U(h,bx+.01*step(.86,fract(k.y*5.)),8);
  U(h,box(vec3(abs(k.x)-.44,k.y,k.z),vec3(.02,.37,.42),.01)-.004+step(.09,abs(abs(k.z)-.25))*.03,4);
  vec3 sc=k-vec3(0,.36,0);U(h,(length(vec3(mod(sc.x+.13,.26)-.13,sc.y+.05*sin(sc.x*17.+sc.z*9.),mod(sc.z+.13,.26)-.13))-.15+max(0.,max(abs(sc.x)-.3,abs(sc.z)-.26))*2.)*.7,12);
  U(h,min(cap(vec3(k.x,k.y,abs(k.z)),vec3(-.0,.62,.12),vec3(.36,.30,.36),.025,.025),cap(vec3(k.x,k.y,abs(k.z)),vec3(0,.62,.12),vec3(-.36,.30,.36),.025,.025)),4);
  // праща с камнем
  vec3 pz=hi+vec3(-.32,-1.55,.0);U(h,cap(vec3(p.xy,abs(p.z)),hi,pz+vec3(0,.12,.17),.016,.016),14);
  U(h,length(p-pz)-.25+.06*fbm(p*5.),12);U(h,max(abs(length(p-pz)-.265)-.018,p.y-pz.y+.02),10);
  // ядра и канаты на земле
  U(h,min(min(length(p-vec3(-1.5,.22,1.95)),length(p-vec3(-1.02,.20,2.1))),length(p-vec3(-1.26,.55,2.0)))-.24+.05*fbm(p*5.),12);
  U(h,max(abs(length(p.xz-vec2(1.3,1.95))-.26+.0)-.06,abs(p.y-.12)-.1)+.015*sin(p.y*70.),14);
  return h;}
vec3 albedo(vec3 P,vec3 n,int m,out float r,out float mt,out float ss){r=.8;mt=0.;ss=0.;float N=fbm(P*6.);vec3 c=vec3(.3);
  if(m==8){c=mix(vec3(.11,.055,.028),vec3(.40,.22,.11),N*.6+.5*noise(P*vec3(22,22,22)));r=.75;}
  if(m==4){mt=.9;r=.45+.3*N;c=mix(vec3(.30,.29,.29),vec3(.30,.13,.06),smoothstep(.45,.7,N));}
  if(m==12){c=vec3(.26,.25,.25)*(.5+N);r=.9;} if(m==14){c=vec3(.42,.32,.19)*(.6+.7*noise(P*40.));}
  if(m==10){c=vec3(.16,.08,.04);r=.6;}
  if(m==11){c=mix(vec3(.62,.62,.66),vec3(.20,.14,.10),smoothstep(.50,.62,fbm(P*vec3(1.6,1.,2.6)+4.))*.85);r=.85;return c;}
  c=mix(c,vec3(.72,.73,.78),smoothstep(.62,.85,n.y+.25*(N-.5))*.85); // снег на верхних гранях
  return c;}

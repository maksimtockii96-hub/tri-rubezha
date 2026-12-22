#define CAM vec3(-5.6,1.6,10.4)
#define TGT vec3(0,2.65,0)
#define FOC 1.42
#define EXPO .60
#define NEAR 5.
#define FAR 20.
#define STEP .8
#define KEYD normalize(vec3(-.55,.42,.72))
#define KEYC vec3(5.2,3.4,2.2)
#define RIMD normalize(vec3(.8,.4,-.45))
#define RIMC vec3(3.2,1.7,.9)
#define SKY vec3(.30,.27,.30)
#define GND vec3(.16,.12,.11)
#define FOGC vec3(.45,.30,.22)
#define FOG0 12.
#define FOGK .02
vec3 bg(vec2 uv){return vec3(0);}
float beam(vec3 p,vec3 a,vec3 b,float w){vec3 d=normalize(b-a);vec3 c=(a+b)*.5;vec3 e1=normalize(cross(d,abs(d.z)>.8?vec3(1,0,0):vec3(0,0,1))),e2=cross(d,e1);vec3 q=p-c;q=vec3(dot(q,e1),dot(q,d),dot(q,e2));return box(q,vec3(w,length(b-a)*.5,w),.025)+.012*noise(vec3(q.x*30.,q.y*2.,q.z*30.));}
float wheel(vec3 c,float S){float R=length(c.xy)/S,an=atan(c.y,c.x),z=abs(c.z)/S;float wh=max(abs(R-.36)-.055,z-.07);float sp=max(abs(sin(an*3.))*R/3.-.03,max(R-.36,z-.035));return min(wh,min(sp,max(R-.10,z-.11)))*S;}
H map(vec3 p){
  H h=H(1e3,0);float gr=p.y+.10-.22*fbm(vec3(p.xz*.8,1.))+.05*p.x*p.x*.35+.03*p.z*p.z*.5;U(h,gr*.8,11);

  float tp=mix(1.12,.86,clamp(p.y/5.2,0.,1.));vec3 b=vec3(p.x/tp,p.y-2.75,p.z/tp);
  float body=box(b,vec3(1.,2.35,1.),.02);float pl=fract(p.y*4.2);float gp=.02*smoothstep(.10,.0,min(pl,1.-pl))+.012*noise(vec3(p.x*3.,floor(p.y*4.2)*3.1,p.z*3.)*3.);
  // бойницы и проём
  vec2 u=vec2(b.x,b.z);float wn=1e3;for(int i=0;i<3;i++){float y=-1.1+1.25*float(i);wn=min(wn,min(box(vec3(abs(b.x)-.42,b.y-y,b.z-1.),vec3(.10,.22,.3),.01),box(vec3(b.x+1.,b.y-y,abs(b.z)-.42),vec3(.3,.22,.10),.01)));}
  body=max(body+gp,-wn);U(h,body*.7,8);
  float bm=1e3;for(int i=0;i<5;i++){float y=-2.3+1.16*float(i);bm=min(bm,max(box(vec3(b.x,b.y-y,b.z),vec3(1.09,.075,1.09),.02),-box(b,vec3(.9,9.,.9),.0)));}
  bm=min(bm,box(vec3(abs(b.x)-1.02,b.y,abs(b.z)-1.02),vec3(.09,2.4,.09),.02));U(h,bm*.75,8);
  // шкуры и щиты спереди
  vec3 sh=vec3(b.x-.66*clamp(floor(b.x/.66+.5),-1.,1.),b.y-1.98,b.z-1.12);U(h,max(length(sh.xy)-.29,abs(sh.z)-.05+.15*dot(sh.xy,sh.xy))*.7,16);U(h,length(sh-vec3(0,0,.05))-.08,4);
  // откидной мост с цепями
  vec3 br=b-vec3(0,1.0,1.10);U(h,box(br,vec3(.50,.52,.045),.02)+.02*smoothstep(.1,.0,abs(fract(br.x*4.)-.5)),8);U(h,box(vec3(br.x,abs(br.y)-.34,br.z-.05),vec3(.52,.05,.03),.01),4);
  // зубцы
  float ct=max(abs(max(abs(b.x),abs(b.z))-1.06)-.06,abs(b.y-2.62)-.30);float cr=max(-(abs(fract(b.x*1.9+.5)-.5)-.17),b.y-2.62+.05);float cz=max(-(abs(fract(b.z*1.9+.5)-.5)-.17),0.);
  U(h,max(ct,(abs(b.z)>abs(b.x)?.22-abs(fract(b.x*1.9)-.5):.22-abs(fract(b.z*1.9)-.5))*step(2.62,b.y)*.5)*.6,8);
  // знамя
  U(h,cap(p,vec3(.2,5.3,0),vec3(.2,7.1,0),.035,.03),8);vec3 f=p-vec3(.2,6.7,0);U(h,max(abs(f.z+.12*sin(f.x*5.))-.02,max(max(-f.x,f.x-1.05),abs(f.y)-.30*(1.-.75*abs(fract(f.x*.95+.0)-.0)*step(.5,f.x)))) *.6,6);
  U(h,wheel(vec3(abs(p.x)-.72,p.y-.42,abs(p.z)-1.32),1.25)*.8,8);U(h,wheel(vec3(abs(p.z)-.72,p.y-.42,abs(p.x)-1.32),1.25)*.8,8);
  return h;}
vec3 albedo(vec3 P,vec3 n,int m,out float r,out float mt,out float ss){r=.8;mt=0.;ss=0.;float N=fbm(P*6.);vec3 c=vec3(.3);
  if(m==8){c=mix(vec3(.11,.055,.028),vec3(.40,.22,.11),N*.6+.5*noise(P*vec3(22,22,22)));r=.75;}
  if(m==4){mt=.9;r=.45+.3*N;c=mix(vec3(.30,.29,.29),vec3(.30,.13,.06),smoothstep(.45,.7,N));}
  if(m==12){c=vec3(.26,.25,.25)*(.5+N);r=.9;} if(m==14){c=vec3(.42,.32,.19)*(.6+.7*noise(P*40.));}
  if(m==6||m==16){c=vec3(.34,.035,.03)*(.7+.5*N);r=.8;}
  if(m==10){c=vec3(.16,.08,.04);r=.6;}
  if(m==11){c=mix(vec3(.62,.62,.66),vec3(.20,.14,.10),smoothstep(.50,.62,fbm(P*vec3(1.6,1.,2.6)+4.))*.85);r=.85;return c;}
  c=mix(c,vec3(.72,.73,.78),smoothstep(.62,.85,n.y+.25*(N-.5))*.85); // снег на верхних гранях
  return c;}

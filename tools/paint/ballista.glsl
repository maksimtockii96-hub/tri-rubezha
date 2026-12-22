#define CAM vec3(-4.4,2.3,8.2)
#define TGT vec3(-.15,1.35,0)
#define FOC 1.42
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
float wheel(vec3 c,float S){float R=length(c.xy)/S,an=atan(c.y,c.x),z=abs(c.z)/S;float wh=max(abs(R-.36)-.055,z-.07);float sp=max(abs(sin(an*3.))*R/3.-.03,max(R-.36,z-.035));return min(wh,min(sp,max(R-.10,z-.11)))*S;}
H map(vec3 p){
  H h=H(1e3,0);vec3 q=vec3(p.xy,abs(p.z));float gr=p.y+.10-.22*fbm(vec3(p.xz*.8,1.))+.05*p.x*p.x*.35+.03*p.z*p.z*.5;U(h,gr*.8,11);

  float w=beam(q,vec3(-1.3,.45,.55),vec3(1.5,.45,.55),.12);vec3 s=vec3(abs(p.x),p.yz);w=min(w,beam(s,vec3(1.0,.45,-.8),vec3(1.0,.45,.8),.10));
  w=min(w,beam(q,vec3(-.7,.5,.5),vec3(-.1,1.5,.12),.09));w=min(w,beam(q,vec3(.75,.5,.5),vec3(.1,1.5,.12),.09));
  // ложе, наклонённое вверх влево
  vec3 k=p-vec3(0,1.65,0);k.xy=rot(.26)*k.xy;
  w=min(w,box(k-vec3(.1,0,0),vec3(1.75,.10,.17),.03)+.01*noise(k*vec3(4,30,30)));w=min(w,box(vec3(k.x-.1,k.y-.13,abs(k.z)-.12),vec3(1.7,.05,.035),.01));
  w=min(w,box(k-vec3(-1.15,.12,0),vec3(.16,.36,.62),.04));U(h,w*.9,8);
  // железные скобы, пучки канатов
  U(h,cyl(vec3(k.x+1.15,k.y-.12,abs(k.z)-.42),.13,.47),14);U(h,cyl(vec3(k.x+1.15,abs(k.y-.12)-.42,abs(k.z)-.42),.17,.045),4);
  // плечи и тетива
  vec3 a=vec3(k.x,k.y-.12,abs(k.z));vec3 e=vec3(-.62,0,1.75);U(h,cap(a,vec3(-1.2,0,.42),e,.095,.05)*.9,8);U(h,cap(a,vec3(-.72,0,1.6),vec3(-.60,0,1.82),.075,.075),4);
  U(h,cap(a,e,vec3(.95,.02,.0),.018,.018),14);
  // стрела-оглобля
  vec3 r=k-vec3(0,.22,0);U(h,(length(r.yz)<9.?cap(r,vec3(-2.05,0,0),vec3(.95,0,0),.062,.062):9.),8);
  vec3 tp=r-vec3(-2.05,0,0);float cone=max(length(tp.yz)-.17*clamp((tp.x+.55)/.55,0.,1.),max(tp.x-.02,-tp.x-.55));U(h,cone*.7,4);
  U(h,max(max(abs(r.z)-.012,abs(r.y)-.17*smoothstep(.45,.62,r.x)),max(.45-r.x,r.x-.95))*.8,10);U(h,max(max(abs(r.y)-.012,abs(r.z)-.17*smoothstep(.45,.62,r.x)),max(.45-r.x,r.x-.95))*.8,10);
  // ворот
  U(h,cyl((k-vec3(1.55,.05,0)).xzy,.11,.42),8);vec3 g=vec3(k.x-1.55,k.y-.05,abs(k.z)-.45);g.xy=rot(.5)*g.xy;U(h,min(box(g,vec3(.42,.03,.03),.01),box(g,vec3(.03,.42,.03),.01)),4);
  U(h,wheel(vec3(abs(p.x-.05)-.95,p.y-.42,abs(p.z)-.88),1.15)*.8,8);U(h,max(abs(length(vec2(abs(p.x-.05)-.95,p.y-.42))-.49)-.014,abs(abs(p.z)-.88)-.085),4);
  U(h,(cap(p,vec3(-1.9,.16,1.75),vec3(.3,.12,2.15),.05,.05)),8);U(h,cap(p,vec3(-1.7,.18,2.05),vec3(.4,.14,2.35),.05,.05),8);
  return h;}
vec3 albedo(vec3 P,vec3 n,int m,out float r,out float mt,out float ss){r=.8;mt=0.;ss=0.;float N=fbm(P*6.);vec3 c=vec3(.3);
  if(m==8){c=mix(vec3(.11,.055,.028),vec3(.40,.22,.11),N*.6+.5*noise(P*vec3(22,22,22)));r=.75;}
  if(m==4){mt=.9;r=.45+.3*N;c=mix(vec3(.30,.29,.29),vec3(.30,.13,.06),smoothstep(.45,.7,N));}
  if(m==12){c=vec3(.26,.25,.25)*(.5+N);r=.9;} if(m==14){c=vec3(.42,.32,.19)*(.6+.7*noise(P*40.));}
  if(m==10){c=vec3(.16,.08,.04);r=.6;}
  if(m==11){c=mix(vec3(.62,.62,.66),vec3(.20,.14,.10),smoothstep(.50,.62,fbm(P*vec3(1.6,1.,2.6)+4.))*.85);r=.85;return c;}
  c=mix(c,vec3(.72,.73,.78),smoothstep(.62,.85,n.y+.25*(N-.5))*.85); // снег на верхних гранях
  return c;}

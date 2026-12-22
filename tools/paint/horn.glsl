#define CAM vec3(0,.6,8.)
#define TGT vec3(-.55,-.45,0)
#define FOC 1.18
#define EXPO .60
#define NEAR 4.
#define FAR 20.
#define STEP .8
#define KEYD normalize(vec3(-.6,.7,.6))
#define KEYC vec3(5.4,4.2,3.)
#define RIMD normalize(vec3(.8,.2,-.5))
#define RIMC vec3(3.4,1.6,.8)
#define SKY vec3(.30,.27,.30)
#define GND vec3(.16,.12,.11)
#define FOGC vec3(.45,.30,.22)
#define FOG0 12.
#define FOGK .02
vec3 bg(vec2 uv){return vec3(0);}
float beam(vec3 p,vec3 a,vec3 b,float w){vec3 d=normalize(b-a);vec3 c=(a+b)*.5;vec3 e1=normalize(cross(d,abs(d.z)>.8?vec3(1,0,0):vec3(0,0,1))),e2=cross(d,e1);vec3 q=p-c;q=vec3(dot(q,e1),dot(q,d),dot(q,e2));return box(q,vec3(w,length(b-a)*.5,w),.025)+.012*noise(vec3(q.x*30.,q.y*2.,q.z*30.));}
vec3 hq;float hR,hu;
H map(vec3 p){H h=H(1e3,0);p.xz=rot(-.75)*p.xz;p.xy=rot(-.35)*p.xy;p-=vec3(0,-.95,0);
  // дуга окружности радиуса 1.75, угол от раструба к мундштуку
  float an=atan(p.x,p.y+.1);float R=1.62;float u=clamp((an+1.75)/3.35,0.,1.);float a=u*3.35-1.75;vec3 c=vec3(sin(a)*R,cos(a)*R-.1,.35*u*u);
  float rr=mix(.60,.10,pow(u,.72));float d=length(p-c)-rr;hu=u;hR=rr;
  vec3 tn=normalize(vec3(cos(a),-sin(a),.0));float cut=u<.001?dot(p-c,-tn):-1.;
  float in_=length(p-c-tn*dot(p-c,tn)*step(u,.001))-rr*.84;if(u<.001)d=max(length(p-c-tn*dot(p-c,tn))-rr,cut);if(u<.14)d=max(d,-max(in_,u-.13));
  float carve=.012*smoothstep(.2,.8,sin(u*90.+3.*atan(p.z-c.z,length(p.xy)-R)));U(h,(d+.004*fbm(p*9.))*.75,15);
  float band=1e3;band=min(band,max(abs(length(p-c)-rr-.015)-.03,abs(u-.035)-.035));band=min(band,max(length(p-c)-rr-.035,abs(u-.40)-.022));band=min(band,max(length(p-c)-rr-.03,abs(u-.72)-.018));band=min(band,max(length(p-c)-rr-.04,.955-u));
  band=max(band,cut);if(u<.14)band=max(band,-in_);U(h,band*.6,9);
  // ремень
  vec3 A=vec3(sin(-.41)*R,cos(-.41)*R-.1+.33,.0),B=vec3(sin(.66)*R,cos(.66)*R-.1+.22,.2);float t=clamp((p.x-A.x)/(B.x-A.x),0.,1.);vec3 s=mix(A,B,t)+vec3(0,2.6*t*(1.-t),0);vec3 z=p-s;U(h,box(vec3(z.x,z.y,z.z),vec3(.055,.055,.10),.03)*.35,10);
  return h;}
vec3 albedo(vec3 P,vec3 n,int m,out float r,out float mt,out float ss){r=.4;mt=0.;ss=.3;map(P);float N=fbm(P*vec3(5.)),L=noise(vec3(hu*160.,N*3.,1.));vec3 c;
  if(m==15){c=mix(vec3(.72,.58,.38),vec3(.20,.11,.06),smoothstep(.35,1.,hu+.25*(N-.5)));c=mix(c,vec3(.30,.18,.09),.35*smoothstep(.55,.8,L));r=.30;return c;}
  if(m==9){mt=1.;r=.28+.2*N;return vec3(.75,.50,.19);}
  r=.6;return vec3(.24,.06,.035)*(.7+.6*N);}

float ridge(float x,float s){return fbm(vec3(x*s,s*3.1,1.))+.35*abs(fract(x*s*.55+.3)-.5);}
float firs(vec2 uv,float s,float seed,float base){float m=0.;for(int k=-1;k<=1;k++){float i=floor(uv.x*s)+float(k);float h=(.55+.45*hash(vec3(i,seed,2.)))*1.9/s;float cx=(i+.5+.5*(hash(vec3(i,seed,5.))-.5))/s;
  float y=(uv.y-base)/h;if(y>1.)continue;float ly=y*7.+noise(vec3(uv*40.,i));float w=(1.-y)*.30*(.55+.45*(1.-fract(ly)))*h*(1.+.7*(noise(vec3(uv*90.,seed))-.5));m=max(m,smoothstep(w,w*.75,abs(uv.x-cx)));}return max(m,step(uv.y,base+.01*noise(vec3(uv.x*20.,seed,0.))));}
vec3 mount(vec2 uv,vec3 top,vec3 mid,vec3 low,vec3 far,vec3 near,float hor){
  float cl=fbm(vec3(uv.x*2.2,uv.y*5.,4.)*1.4);
  vec3 c=mix(mid,top,smoothstep(hor,.5,uv.y));c=mix(low,c,smoothstep(hor-.05,hor+.28,uv.y));
  c=mix(c,low*1.15,smoothstep(.45,.8,cl)*.55);
  float m1=hor-.06+.30*ridge(uv.x+3.,1.7);
  float sn=fbm(vec3(uv*vec2(14,9),2.));
  if(uv.y<m1){float k=smoothstep(m1-.16,m1,uv.y);vec3 rock=mix(far,far*1.35,smoothstep(.4,.6,fbm(vec3(uv.x*18.-uv.y*22.,uv.y*9.,1.))));rock=mix(rock,vec3(.75,.80,.86)*length(low)*.8,smoothstep(.42,.6,sn)*k);c=mix(low,rock,.35+.5*k);}
  c=mix(c,mix(far*.6,low,.22)*(.8+.4*sn),firs(uv+vec2(1.3,0),8.,1.,hor-.20));
  c=mix(c,near*(.6+.9*fbm(vec3(uv*30.,1.)))+low*.03,firs(uv+vec2(.4,0),4.2,5.,hor-.36));
  return c;}
float flakes(vec2 uv,float s,float seed){vec2 g=uv*s;vec2 i=floor(g),f=fract(g)-.5;float r=hash(vec3(i,seed));vec2 o=(vec2(hash(vec3(i,seed+1.)),hash(vec3(i,seed+2.)))-.5)*.7;return smoothstep(.10*r+.02,.0,length((f-o)*vec2(1,.8)))*step(.62,r);}

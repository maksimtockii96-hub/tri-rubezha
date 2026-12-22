H map(vec3 p);
vec3 albedo(vec3 p,vec3 n,int m,out float rough,out float metal,out float sss);
vec3 bg(vec2 uv);
float md(vec3 p){return map(p).d;}
vec3 nrm(vec3 p,float e){vec2 k=vec2(1,-1);return normalize(k.xyy*md(p+k.xyy*e)+k.yyx*md(p+k.yyx*e)+k.yxy*md(p+k.yxy*e)+k.xxx*md(p+k.xxx*e));}
float shadow(vec3 ro,vec3 rd,float k){float r=1.,t=.04;for(int i=0;i<34;i++){float h=md(ro+rd*t);r=min(r,k*h/t);t+=clamp(h,.03,.35);if(r<.01||t>7.)break;}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
float ao(vec3 p,vec3 n){float s=0.,w=1.;for(int i=1;i<=5;i++){float h=.05+.13*float(i);s+=(h-md(p+n*h))*w;w*=.72;}return clamp(1.-.75*s,0.,1.);}
vec3 brdf(vec3 n,vec3 v,vec3 l,vec3 a,float r,float mt,float sss,vec3 lc,float sh){
  float nl=dot(n,l);vec3 h=normalize(v+l);float nh=max(dot(n,h),0.),nv=max(dot(n,v),.05);
  float al=r*r,d=nh*nh*(al*al-1.)+1.;float D=al*al/(PI*d*d);vec3 F0=mix(vec3(.04),a,mt);vec3 F=F0+(1.-F0)*pow(1.-max(dot(v,h),0.),5.);
  float k=(r+1.)*(r+1.)/8.;float G=1./((nv*(1.-k)+k)*(max(nl,0.)*(1.-k)+k)*4.);
  vec3 wrap=mix(vec3(max(nl,0.)),clamp((vec3(nl)+vec3(.42,.18,.10))/(1.+vec3(.42,.18,.10)),0.,1.),sss);
  vec3 shc=mix(vec3(sh),pow(vec3(sh),vec3(.65,1.,1.15)),sss);
  return ((1.-mt)*a*wrap/PI*shc+D*F*G*max(nl,0.)*sh)*lc;}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y; vec3 bgc=bg(uv);
  vec3 ro=CAM,ta=TGT;vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  vec3 rd=normalize(uv.x*r+uv.y*u+FOC*f);
  float t=NEAR;H h;bool hit=false;for(int i=0;i<150;i++){h=map(ro+rd*t);if(h.d<.0012*t*.4){hit=true;break;}t+=h.d*STEP;if(t>FAR)break;}
  vec3 c=bgc;
  if(hit){vec3 p=ro+rd*t;vec3 n=nrm(p,.0025);float ro_,mt,ss;vec3 a=albedo(p,n,h.m,ro_,mt,ss);vec3 v=-rd;
    float o=ao(p,n);float s1=shadow(p+n*.02,KEYD,9.);float s2=shadow(p+n*.02,RIMD,12.);
    c=brdf(n,v,KEYD,a,ro_,mt,ss,KEYC,s1)+brdf(n,v,RIMD,a,ro_,mt,ss*.5,RIMC,s2);
    float up=.5+.5*n.y;vec3 amb=mix(GND,SKY,up);c+=a*(1.-mt)*amb*o*o;
    vec3 rf=reflect(-v,n);vec3 env=mix(GND,SKY*1.6,smoothstep(-.3,.6,rf.y+.25*fbm(rf*3.)))+KEYC*.10*pow(max(dot(rf,KEYD),0.),6.);
    c+=env*mix(vec3(.04),a,mt)*o*mix(1.,.45,ro_)*(mt>.5?1.6:.5*pow(1.-max(dot(n,v),0.),3.));
    c=mix(c,FOGC,1.-exp(-max(t-FOG0,0.)*FOGK));
  }
  c=c*EXPO;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
  O=vec4(c,hit?1.:0.);
}

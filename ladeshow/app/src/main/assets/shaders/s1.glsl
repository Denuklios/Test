// Gewitter: verzweigte Blitze schlagen aus den Wolken ein; je voller, desto maechtiger
float ln1(float x, float s){ float i=floor(x); return mix(hash(vec2(i,s)),hash(vec2(i+1.0,s)),x-i)-0.5; }
// eckiger Zickzack wie bei echten Blitzen
float zig(float h, float s){ return ln1(h*5.0,s)+ln1(h*13.0,s+1.7)*0.45+ln1(h*34.0,s+3.1)*0.19+ln1(h*80.0,s+5.3)*0.08; }
// Abstand zu einem gezackten Ast von a nach b; h = Lage auf dem Ast
float arc(vec2 p, vec2 a, vec2 b, float amp, float s, out float h){
  vec2 ab=b-a; float L=length(ab); vec2 dir=ab/L; vec2 nor=vec2(-dir.y,dir.x);
  float u=dot(p-a,dir)/L; float v=dot(p-a,nor);
  h=clamp(u,0.0,1.0);
  float env=smoothstep(0.0,0.12,h);
  float o=zig(h,s)*amp*env;
  float sl=(zig(h+0.004,s)-zig(h-0.004,s))*amp*env/(0.008*L);
  float dv=v-o; float cor=mix(sqrt(1.0+min(sl*sl,9.0)),1.0,smoothstep(0.008,0.045,abs(dv)));
  return length(vec2(dv/cor, (u-h)*L));
}
// ein kompletter Blitz mit Aesten: x = heller Kern, y = Schein
vec2 strike(vec2 p, vec2 top, vec2 end, float s, float w){
  float h; float d=arc(p,top,end,0.17,s,h);
  float core=smoothstep(0.011*w,0.0025*w,d);
  float glow=0.0115*w/(d+0.011)+0.020*w/(d*d*18.0+0.09)*0.25;
  vec2 ab=end-top; vec2 nor=normalize(vec2(-ab.y,ab.x));
  for(int i=0;i<6;i++){
    float k=float(i);
    float at=0.10+0.125*k+hash(vec2(s,k))*0.07;
    vec2 b0=top+ab*at+nor*zig(at,s)*0.17*smoothstep(0.0,0.12,at);
    float side=mod(k+floor(s),2.0)<0.5?1.0:-1.0;
    vec2 b1=b0+vec2(side*(0.10+0.22*hash(vec2(k,s+2.0))), -(0.09+0.24*hash(vec2(s+4.0,k))));
    float bh; float bd=arc(p,b0,b1,0.07,s+k*7.3,bh);
    float bw=w*0.80*(1.0-bh*0.8);
    core=max(core,smoothstep(0.0055*bw,0.001*bw,bd)*(1.0-bh*0.5));
    glow+=0.0042*bw/(bd+0.012);
    // feine Nebenaeste
    vec2 m0=mix(b0,b1,0.45)+vec2(-(b1-b0).y,(b1-b0).x)/length(b1-b0)*zig(0.45,s+k*7.3)*0.07;
    vec2 m1=m0+vec2(side*(0.01+0.08*hash(vec2(k,s+9.0))), -(0.05+0.09*hash(vec2(k,s+11.0))));
    float mh; float md=arc(p,m0,m1,0.035,s+k*13.1,mh);
    core=max(core,smoothstep(0.0042*w,0.0008*w,md)*(1.0-mh)*0.8);
  }
  return vec2(core,glow);
}
float ridge(float x){ return 0.60+fbm(vec2(x*3.0,2.0))*0.20+0.025*abs(noise(vec2(x*40.0,1.0))-0.5); }
vec3 scene(vec2 p){
  float period=mix(1.5,0.85,lvl);
  float T=t/period; float c=floor(T), a=fract(T);
  float sd=c*7.13+3.0;
  // Einschlag: hell, zweimal nachflackern, dann ausklingen
  float on=smoothstep(0.97,0.55,a)*(0.85+0.35*step(0.45,noise(vec2(a*26.0,c))))+exp(-a*14.0)*0.5;
  on*=1.0-off;
  vec2 top=vec2((hash(vec2(sd,1.0))-0.5)*0.45, A*0.83);
  float ex=(hash(vec2(sd,2.0))-0.5)*0.6;
  vec2 end=vec2(ex, ridge(ex)-0.02);
  float flash=(exp(-a*7.0)+0.5*exp(-abs(a-0.28)*25.0))*(1.0-off);

  float water=0.47+fbm(vec2(p.x*4.0,9.0))*0.05;
  vec2 q=p;
  bool mirror=p.y<water;
  if(mirror){ q.y=2.0*water-p.y; q.x+=(fbm(vec2(p.x*9.0,p.y*60.0-t*2.5))-0.5)*0.07*(0.3+(water-p.y)*3.0); }

  vec3 col=mix(vec3(0.085,0.085,0.19),vec3(0.012,0.014,0.038),smoothstep(0.7,A*0.9,q.y));
  // schwere Wolken, von innen erleuchtet
  vec2 cq=vec2(q.x*2.0+t*0.07, q.y*3.0);
  float n=fbm(cq+vec2(fbm(cq*1.7-t*0.09), fbm(cq*1.7+4.0))*1.3);
  float n2=fbm(cq*3.1+vec2(t*0.12,0.0));
  float roof=smoothstep(A*0.62,A*0.80,q.y+(n-0.5)*0.55);
  vec3 cloud=mix(vec3(0.022,0.022,0.055),vec3(0.14,0.13,0.25),smoothstep(0.35,0.75,n))*(0.7+0.6*n2);
  col=mix(col,cloud,roof);
  float near=exp(-length((q-top)*vec2(1.0,1.5))*3.2);
  col+=vec3(0.55,0.50,0.95)*flash*near*(0.25+1.5*smoothstep(0.35,0.8,n)*n2*2.0)*(0.5+0.7*lvl);
  col+=vec3(0.16,0.15,0.34)*flash*(0.35+0.5*n);
  // Wetterleuchten in der Ferne
  float far=exp(-fract(T*1.7+0.4)*6.0);
  vec2 fp=vec2((hash(vec2(floor(T*1.7+0.4),8.0))-0.5)*0.9, A*(0.60+0.25*hash(vec2(floor(T*1.7+0.4),5.0))));
  col+=vec3(0.30,0.28,0.65)*far*exp(-length(q-fp)*5.0)*n*(0.4+lvl)*(1.0-off);

  vec2 s=strike(q,top,end,sd,0.75+0.6*lvl)*on;
  if(lvl>0.7){
    float T2=T+0.47; float c2_=floor(T2), a2=fract(T2);
    float on2=smoothstep(0.9,0.4,a2)*(1.0-off)*smoothstep(0.7,0.9,lvl);
    float sd2=c2_*11.7+19.0;
    float x2=(hash(vec2(sd2,1.0))<0.5?-0.34:0.34);
    s+=strike(q,vec2(x2*0.8,A*0.80),vec2(x2,ridge(x2)-0.02),sd2,0.55)*on2*0.7;
  }
  float ground=ridge(q.x);
  float vis=smoothstep(ground-0.004,ground+0.004,q.y);
  col+=vec3(0.42,0.38,1.0)*s.y*vis;
  col=mix(col,vec3(0.98,0.97,1.0),clamp(s.x*vis*1.5,0.0,1.0));
  // Landschaft, am Einschlag erleuchtet
  vec3 land=vec3(0.008,0.009,0.022)+vec3(0.12,0.11,0.28)*flash*exp(-abs(q.x)*2.0)*smoothstep(0.035,0.0,ground-q.y);
  col=mix(land,col,vis);
  col+=vec3(0.75,0.65,1.0)*on*exp(-length((q-end)*vec2(1.0,1.8))*16.0)*1.1;
  if(mirror){ col*=0.55; col+=vec3(0.006,0.008,0.022)+vec3(0.08,0.07,0.18)*flash*noise(vec2(p.x*20.0,p.y*200.0-t*4.0)); }
  // Regen
  vec2 rp=rot(0.22)*p; vec2 g=vec2(rp.x*85.0, rp.y*7.0+t*17.0);
  float rn=step(0.92,hash(floor(g)))*smoothstep(0.22,0.0,abs(fract(g.x)-0.5))*sin(fract(g.y)*3.14159);
  col+=vec3(0.45,0.5,0.75)*rn*(0.10+0.22*lvl+flash*0.35);
  return col;
}
